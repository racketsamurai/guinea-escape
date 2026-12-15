import { HALL_DB } from './hall-config.js';
import { NAME_MAX, clampName } from './names.js';

// 명예의 전당 저장소. app/hall-config.js에 Supabase 주소·공개 키가 있으면 Supabase(온라인, 모두가 같은 목록)에,
// 비어 있으면 이 브라우저(localStorage)에만 저장합니다. 테이블·권한 만들기는 docs/명예의전당_supabase.sql.
//
// 한 사람(기니) = { id, name, comment, playtimeMs, food, dodgeMs, createdAt }
//  · playtimeMs = '시작하기'를 누른 순간부터 엔딩 화면이 뜬 순간까지(ms). 장면 이동으로 엔딩에 오면 null
//  · food = 먹이 게임 HARD 최고 기록(성공한 개수), dodgeMs = 글자 피하기 HARD 최고 기록(버틴 시간 ms). 안 했으면 null
// 등록할 때 받은 { id, token }으로만 그 사람의 게임 기록·소감을 바꿀 수 있습니다(token은 목록에 안 나옴).
// 12/15: 엔딩 화면에 들어오면 이름·플레이타임으로 자동 등록되고(app/main.js), 소감은 명예의 전당의 '소감 남기기'로 나중에 씁니다.

export const COMMENT_MAX = 60;
export const PEOPLE_PAGE = { cols: 3, rows: 6 }; // 사람 목록 한 쪽: 왼쪽 위부터 아래로 6명씩 3줄 = 18명, 다 차면 다음 쪽
export const RANK_PAGE = 8;                      // 순위 한 쪽
const LOCAL_KEY = 'guinea-hall-of-fame';
const TABLE = 'hall_entries';

// 소감: 앞뒤 공백·줄바꿈 정리, 60글자까지
export const cleanComment = (text = '') => [...String(text).replace(/\s+/g, ' ').trim()].slice(0, COMMENT_MAX).join('');
export const cleanName = (text = '') => clampName(String(text).replace(/\s+/g, ' ').trim()).trim() || '기니';

// 플레이타임 표시: 754000 → '12분 34초', 3725000 → '1시간 2분 5초'
export function formatPlaytime(ms) {
  if (ms == null || !Number.isFinite(Number(ms))) return '기록 없음';
  const total = Math.max(0, Math.round(Number(ms) / 1000)), h = Math.floor(total / 3600), m = Math.floor(total / 60) % 60, s = total % 60;
  return [h && `${h}시간`, (h || m) && `${m}분`, `${s}초`].filter(Boolean).join(' ');
}
export const formatDodge = (ms) => (ms == null ? '기록 없음' : `${(Math.floor(Number(ms) / 100) / 10).toFixed(1)}초`);
export const formatFood = (n) => (n == null ? '기록 없음' : `${n}개`);
// 등록한 날짜·시간(이 컴퓨터 시간대): '12월 15일 15:42'
export function formatWhen(iso) {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return '';
  const two = (n) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${two(d.getHours())}:${two(d.getMinutes())}`;
}
// 최근에 깬 사람이 위(홈 화면 목록)
export const newestFirst = (entries) => [...entries].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

// 순위: 기록이 있는 사람만, 높은 순(같으면 먼저 등록한 사람이 위). 같은 기록은 같은 등수
export function ranking(entries, field) {
  const list = entries.filter((e) => e[field] != null).sort((a, b) => b[field] - a[field] || String(a.createdAt).localeCompare(String(b.createdAt)));
  let rank = 0, last = null;
  return list.map((entry, i) => { if (entry[field] !== last) { rank = i + 1; last = entry[field]; } return { rank, entry }; });
}
// 쪽 나누기: page(0부터)를 범위 안으로 맞추고 그 쪽 항목과 전체 쪽 수를 돌려줌
export function paginate(list, page, size) {
  const pages = Math.max(1, Math.ceil(list.length / size)), at = Math.max(0, Math.min(pages - 1, page | 0));
  return { page: at, pages, items: list.slice(at * size, at * size + size) };
}
export const peoplePerPage = () => PEOPLE_PAGE.cols * PEOPLE_PAGE.rows;
// 쪽 나누기 + 내 칸 고정(12/15). 항목은 { item, pinned }.
//  where 'top'    : 내 이름은 매 쪽 맨 위, 나머지는 원래 순서대로 (size-1)명씩
//  where 'bottom' : 내 자리가 이 쪽에 들어오면 제자리, 아니면 맨 아래 한 칸을 차지(그 쪽엔 다른 사람 size-1명)
// isMe에 맞는 사람이 없으면 보통 쪽 나누기와 같음
export function pinnedPages(list, isMe, size, where = 'bottom') {
  const plain = (xs) => xs.map((item) => ({ item, pinned: false }));
  const meAt = list.findIndex(isMe), pages = [];
  if (meAt < 0) { for (let i = 0; i < list.length; i += size) pages.push(plain(list.slice(i, i + size))); return pages.length ? pages : [[]]; }
  const me = { item: list[meAt], pinned: true };
  if (where === 'top') {
    const rest = list.filter((_, i) => i !== meAt);
    for (let i = 0; i < rest.length || !pages.length; i += size - 1) pages.push([me, ...plain(rest.slice(i, i + size - 1))]);
    return pages;
  }
  for (let i = 0; i < list.length;) {
    if (meAt >= i && meAt < i + size) { pages.push(plain(list.slice(i, i + size))); i += size; }
    else { pages.push([...plain(list.slice(i, i + size - 1)), me]); i += size - 1; }
  }
  return pages;
}
export function pinnedPage(list, isMe, size, where, page) {
  const pages = pinnedPages(list, isMe, size, where), at = Math.max(0, Math.min(pages.length - 1, page | 0));
  return { page: at, pages: pages.length, items: pages[at] };
}
// 이 사람이 사람 목록 몇 쪽에 있는지(등록 순)
export const pageOfEntry = (entries, id) => Math.max(0, Math.floor(entries.findIndex((e) => e.id === id) / peoplePerPage()));
// 더 좋은 기록만 남김(둘 다 클수록 좋음)
export const better = (old, next) => (next == null ? old ?? null : old == null ? next : Math.max(old, next));

const fromRow = (row) => ({ id: row.id, name: row.name, comment: row.comment ?? '', playtimeMs: row.playtime_ms ?? null, food: row.food_hard ?? null, dodgeMs: row.dodge_hard_ms ?? null, createdAt: row.created_at });
const intOrNull = (n) => (n == null || !Number.isFinite(Number(n)) ? null : Math.max(0, Math.round(Number(n))));

export function createHallStore({ config = HALL_DB, fetchImpl = globalThis.fetch?.bind(globalThis), storage, uuid, now = () => new Date().toISOString() } = {}) {
  const online = !!(config?.url && config?.key);
  const makeId = uuid ?? (() => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`);
  const store = () => storage ?? (() => { try { return globalThis.localStorage ?? null; } catch { return null; } })();
  const base = online ? String(config.url).replace(/\/+$/, '') : '';
  const headers = (extra = {}) => ({ apikey: config.key, 'Content-Type': 'application/json', ...(String(config.key).startsWith('eyJ') ? { Authorization: `Bearer ${config.key}` } : {}), ...extra });
  async function call(path, init) {
    if (!fetchImpl) throw new Error('인터넷에 연결할 수 없어요.');
    const res = await fetchImpl(`${base}/rest/v1/${path}`, init);
    if (!res.ok) throw new Error(`명예의 전당 서버 오류(${res.status})`);
    return res.status === 204 ? null : res.json().catch(() => null);
  }
  const readLocal = () => { try { return JSON.parse(store()?.getItem(LOCAL_KEY) ?? '[]'); } catch { return []; } };
  const writeLocal = (rows) => { try { store()?.setItem(LOCAL_KEY, JSON.stringify(rows)); } catch { throw new Error('이 브라우저에 저장하지 못했어요.'); } };

  return {
    online,
    // 전체 목록(등록 순)
    async list() {
      if (!online) return readLocal().map(fromRow).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
      const rows = await call(`${TABLE}?select=id,name,comment,playtime_ms,food_hard,dodge_hard_ms,created_at&order=created_at.asc&limit=2000`, { headers: headers() });
      return (rows ?? []).map(fromRow);
    },
    // 등록: { id, token }을 돌려줌(이번 판의 게임 기록을 나중에 올릴 때 씀)
    async register({ name, comment, playtimeMs = null, food = null, dodgeMs = null }) {
      const row = { id: makeId(), token: makeId(), name: cleanName(name), comment: cleanComment(comment), playtime_ms: intOrNull(playtimeMs), food_hard: intOrNull(food), dodge_hard_ms: intOrNull(dodgeMs) };
      if (!online) writeLocal([...readLocal(), { ...row, created_at: now() }]);
      else await call(TABLE, { method: 'POST', headers: headers({ Prefer: 'return=minimal' }), body: JSON.stringify(row) });
      return { id: row.id, token: row.token };
    },
    // 등록한 사람의 하드 모드 기록 올리기(더 좋을 때만 바뀜)
    async record({ id, token }, { food = null, dodgeMs = null } = {}) {
      if (!online) {
        const rows = readLocal(), row = rows.find((r) => r.id === id && r.token === token);
        if (!row) return;
        row.food_hard = better(row.food_hard ?? null, intOrNull(food)); row.dodge_hard_ms = better(row.dodge_hard_ms ?? null, intOrNull(dodgeMs));
        writeLocal(rows); return;
      }
      await call('rpc/hall_record', { method: 'POST', headers: headers(), body: JSON.stringify({ p_id: id, p_token: token, p_food: intOrNull(food), p_dodge_ms: intOrNull(dodgeMs) }) });
    },
    // 등록한 사람의 소감 쓰기·고치기
    async comment({ id, token }, text) {
      const comment = cleanComment(text);
      if (!online) {
        const rows = readLocal(), row = rows.find((r) => r.id === id && r.token === token);
        if (!row) return;
        row.comment = comment; writeLocal(rows); return;
      }
      await call('rpc/hall_comment', { method: 'POST', headers: headers(), body: JSON.stringify({ p_id: id, p_token: token, p_comment: comment }) });
    },
  };
}
