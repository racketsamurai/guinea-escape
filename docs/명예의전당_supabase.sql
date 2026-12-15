-- 기니의 탈출 작전 · 명예의 전당 테이블 (app/hall-store.js)
-- Supabase 대시보드 → SQL Editor에 통째로 붙여 넣고 Run 하면 됩니다. 여러 번 실행해도 괜찮아요.
-- 공개 키(anon/publishable)로 할 수 있는 일: 목록 읽기(token 제외), 새로 등록하기, 자기 기록 올리기(token이 맞을 때만, 더 좋은 기록만),
-- 자기 소감 쓰기(token이 맞을 때만). 12/15: 엔딩에서 자동 등록 → 소감은 나중에 쓰므로 hall_comment 추가.
-- 고치기·지우기는 공개 키로 안 됩니다(대시보드 Table Editor에서 직접).

create table if not exists public.hall_entries (
  id uuid primary key,
  token uuid not null,                                                    -- 등록한 브라우저만 아는 값(기록 올리기용, 목록에 안 나옴)
  name text not null check (char_length(name) between 1 and 10),          -- 기니 이름(게임 이름 칸과 같은 10글자)
  comment text not null default '' check (char_length(comment) <= 60),    -- 소감
  playtime_ms integer check (playtime_ms >= 0),                           -- 시작하기 → 엔딩까지(ms)
  food_hard integer check (food_hard >= 0),                               -- 먹이 게임 HARD 최고 기록(개)
  dodge_hard_ms integer check (dodge_hard_ms >= 0),                       -- 글자 피하기 HARD 최고 기록(ms)
  created_at timestamptz not null default now()
);

alter table public.hall_entries enable row level security;

revoke all on public.hall_entries from anon, authenticated;
grant select (id, name, comment, playtime_ms, food_hard, dodge_hard_ms, created_at) on public.hall_entries to anon;
grant insert (id, token, name, comment, playtime_ms, food_hard, dodge_hard_ms) on public.hall_entries to anon;

drop policy if exists "hall read" on public.hall_entries;
create policy "hall read" on public.hall_entries for select to anon using (true);
drop policy if exists "hall write" on public.hall_entries;
create policy "hall write" on public.hall_entries for insert to anon with check (true);

-- 등록한 뒤 '게임 즐기기'에서 더 좋은 기록을 내면 올리기(token이 맞을 때만, 더 좋을 때만)
create or replace function public.hall_record(p_id uuid, p_token uuid, p_food integer, p_dodge_ms integer)
returns void
language sql
security definer
set search_path = public
as $$
  update public.hall_entries set
    food_hard = case when p_food is null or p_food < 0 then food_hard else greatest(coalesce(food_hard, 0), p_food) end,
    dodge_hard_ms = case when p_dodge_ms is null or p_dodge_ms < 0 then dodge_hard_ms else greatest(coalesce(dodge_hard_ms, 0), p_dodge_ms) end
  where id = p_id and token = p_token;
$$;

revoke all on function public.hall_record(uuid, uuid, integer, integer) from public;
grant execute on function public.hall_record(uuid, uuid, integer, integer) to anon;

-- 엔딩에서 자동 등록된 뒤 '소감 남기기'로 소감 쓰기·고치기(token이 맞을 때만, 60글자까지)
create or replace function public.hall_comment(p_id uuid, p_token uuid, p_comment text)
returns void
language sql
security definer
set search_path = public
as $$
  update public.hall_entries set comment = left(btrim(coalesce(p_comment, '')), 60)
  where id = p_id and token = p_token;
$$;

revoke all on function public.hall_comment(uuid, uuid, text) from public;
grant execute on function public.hall_comment(uuid, uuid, text) to anon;
