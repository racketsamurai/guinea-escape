import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHallStore, formatPlaytime, formatDodge, formatWhen, newestFirst, ranking, paginate, pageOfEntry, pinnedPages, cleanComment, better, peoplePerPage } from '../app/hall-store.js';
import { hallPageCount, ARCADE } from '../app/hall-view.js';
import { boardHtml, boardDetailHtml, BOARD_PAGE } from '../app/home-board.js';
import { createFoodRound, HARD, HARD_FOODS, FOODS, hardFoodSeconds } from '../games/seed/round.js';
import { createEndlessDodge, dodgeSpeed, DODGE_HARD } from '../games/arcade/dodge-hard.js';

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
let n = 0;
const ids = () => `id-${++n}`;

test('playtime and dodge records read as Korean time', () => {
  assert.equal(formatPlaytime(754000), '12분 34초');
  assert.equal(formatPlaytime(3725000), '1시간 2분 5초');
  assert.equal(formatPlaytime(9000), '9초');
  assert.equal(formatPlaytime(null), '기록 없음');
  assert.equal(formatDodge(12345), '12.3초');
});

test('rankings sort high to low, share places on ties, and skip people without a record', () => {
  const e = (id, food, createdAt) => ({ id, food, createdAt });
  const r = ranking([e('a', 5, '1'), e('b', null, '2'), e('c', 9, '3'), e('d', 5, '4')], 'food');
  assert.deepEqual(r.map((x) => [x.entry.id, x.rank]), [['c', 1], ['a', 2], ['d', 2]]);
});

test('people list pages hold 18 names and clamp out-of-range pages', () => {
  const list = Array.from({ length: 40 }, (_, i) => ({ id: `p${i}` }));
  assert.equal(peoplePerPage(), 18);
  assert.deepEqual(paginate(list, 9, 18).page, 2);
  assert.equal(paginate(list, 2, 18).items.length, 4);
  assert.equal(pageOfEntry(list, 'p20'), 1);
  assert.equal(hallPageCount({ tab: 'people', entries: list }), 3);
  assert.equal(hallPageCount({ tab: 'food', entries: [] }), 1);
});

test('comments are trimmed to one line of 60 characters; only better records replace old ones', () => {
  assert.equal(cleanComment('  안녕\n  기니  '), '안녕 기니');
  assert.equal([...cleanComment('가'.repeat(80))].length, 60);
  assert.equal(better(null, 3), 3); assert.equal(better(5, 3), 5); assert.equal(better(5, null), 5);
});

test('without Supabase settings the hall saves in this browser, and records only go up with the right token', async () => {
  const store = createHallStore({ config: { url: '', key: '' }, storage: memory(), uuid: ids });
  assert.equal(store.online, false);
  const me = await store.register({ name: '  씩씩한 당근 ', comment: '재밌어요', playtimeMs: 600000.4, food: 3 });
  await store.record(me, { food: 2, dodgeMs: 4000 });      // 먹이는 더 낮아서 그대로, 글자 피하기는 새로
  await store.record({ id: me.id, token: 'wrong' }, { food: 99 }); // token이 틀리면 안 바뀜
  await store.comment({ id: me.id, token: 'wrong' }, '남의 소감');  // 소감도 token이 맞아야
  await store.comment(me, '  또  하고 싶어요 ');
  const [entry] = await store.list();
  assert.deepEqual({ name: entry.name, comment: entry.comment, playtimeMs: entry.playtimeMs, food: entry.food, dodgeMs: entry.dodgeMs },
    { name: '씩씩한 당근', comment: '또 하고 싶어요', playtimeMs: 600000, food: 3, dodgeMs: 4000 });
  assert.equal('token' in entry, false);
});

test('with Supabase settings the hall talks to the REST API with the public key', async () => {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, method: init.method ?? 'GET', headers: init.headers, body: init.body && JSON.parse(init.body) });
    if (url.includes('hall_entries?select')) return { ok: true, status: 200, json: async () => [{ id: 'x', name: '기니', comment: '', playtime_ms: 1000, food_hard: 4, dodge_hard_ms: null, created_at: '2026-12-14' }] };
    return { ok: true, status: 204, json: async () => null };
  };
  const store = createHallStore({ config: { url: 'https://demo.supabase.co/', key: 'sb_publishable_test' }, fetchImpl, uuid: ids });
  assert.equal(store.online, true);
  const list = await store.list();
  assert.deepEqual(list[0], { id: 'x', name: '기니', comment: '', playtimeMs: 1000, food: 4, dodgeMs: null, createdAt: '2026-12-14' });
  const me = await store.register({ name: '기니', comment: '안녕', playtimeMs: 5000 });
  await store.record(me, { food: 7 });
  await store.comment(me, '재밌었어요');
  assert.match(calls[3].url, /rpc\/hall_comment$/);
  assert.deepEqual(calls[3].body, { p_id: me.id, p_token: me.token, p_comment: '재밌었어요' });
  assert.match(calls[0].url, /^https:\/\/demo\.supabase\.co\/rest\/v1\/hall_entries\?select=id,name,comment/);
  assert.equal(calls[0].headers.apikey, 'sb_publishable_test');
  assert.equal(calls[1].method, 'POST'); assert.equal(calls[1].headers.Prefer, 'return=minimal');
  assert.deepEqual(calls[1].body, { id: me.id, token: me.token, name: '기니', comment: '안녕', playtime_ms: 5000, food_hard: null, dodge_hard_ms: null });
  assert.match(calls[2].url, /rpc\/hall_record$/);
  assert.deepEqual(calls[2].body, { p_id: me.id, p_token: me.token, p_food: 7, p_dodge_ms: null });
  const failing = createHallStore({ config: { url: 'https://demo.supabase.co', key: 'k' }, fetchImpl: async () => ({ ok: false, status: 500 }) });
  await assert.rejects(failing.list(), /서버 오류/);
});

test('food HARD: 1.8 seconds a food, forbidden food is ↓×7 then →, and the first mistake ends it', () => {
  assert.equal(HARD.foodSeconds, 1.8);
  assert.deepEqual(HARD_FOODS.chocolate.combo, ['down', 'down', 'down', 'down', 'down', 'down', 'down', 'right']);
  assert.deepEqual(HARD_FOODS.hay.combo, FOODS.hay.combo);
  const order = ['hay', 'chocolate', 'pepper'];
  const round = createFoodRound({ foods: HARD_FOODS, foodSeconds: HARD.foodSeconds, endless: true, nextFood: () => HARD_FOODS[order.shift() ?? 'hay'] });
  const ready = () => { for (let i = 0; i < 20 && round.snapshot().phase !== 'ready'; i++) round.tick(.1); };
  ready(); for (const k of HARD_FOODS.hay.combo) round.press(k);
  ready(); for (const k of HARD_FOODS.chocolate.combo) round.press(k);
  assert.equal(round.snapshot().cleared, 2);
  round.tick(200); // 시간 제한 없음: 오래 기다려도 다음 음식이 나와 있으면 시간 초과로 끝
  ready();
  const s = round.snapshot();
  assert.equal(s.outcome, 'over');
  assert.equal(s.cleared, 2);
  const wrong = createFoodRound({ foods: HARD_FOODS, foodSeconds: HARD.foodSeconds, endless: true, nextFood: () => HARD_FOODS.hay });
  for (let i = 0; i < 20 && wrong.snapshot().phase !== 'ready'; i++) wrong.tick(.1);
  wrong.press('down');
  assert.equal(wrong.snapshot().outcome, 'over');
});

test('food HARD gets 0.1 s faster every 5 cleared foods and stops at 1.0 s', () => {
  assert.deepEqual([0, 4, 5, 9, 10, 25, 40, 1000].map(hardFoodSeconds), [1.8, 1.8, 1.7, 1.7, 1.6, 1.3, 1, 1]);
  const round = createFoodRound({ foods: HARD_FOODS, foodSeconds: HARD.foodSeconds, endless: true, speedUp: hardFoodSeconds, nextFood: () => HARD_FOODS.hay });
  const ready = () => { for (let i = 0; i < 40 && round.snapshot().phase !== 'ready'; i++) round.tick(.05); };
  for (let n = 0; n < 5; n++) { ready(); assert.equal(round.snapshot().itemLeft, 1.8); for (const k of HARD_FOODS.hay.combo) round.press(k); }
  ready();
  assert.equal(round.snapshot().cleared, 5);
  assert.equal(round.snapshot().foodSeconds, 1.7);
  assert.ok(Math.abs(round.snapshot().itemLeft - 1.7) < 1e-9);
  assert.deepEqual(ARCADE.food.rules, ['먹이를 끝없이 먹어요', '갈수록 빨라져요', '한 번이라도 틀리면 끝']);
  assert.equal(ARCADE.dodge.rules[0], '글자가 끝없이 날아와요');
});

test('food HARD timeout is 1.8 seconds', () => {
  const round = createFoodRound({ foods: HARD_FOODS, foodSeconds: HARD.foodSeconds, endless: true, nextFood: () => HARD_FOODS.hay });
  for (let i = 0; i < 20 && round.snapshot().phase !== 'ready'; i++) round.tick(.05);
  round.tick(1.7); assert.equal(round.snapshot().outcome, null);
  round.tick(.15); assert.equal(round.snapshot().outcome, 'over');
});

test('letter dodge HARD: "기" and "니" keep coming, it speeds up, and three hits end it', () => {
  assert.equal(dodgeSpeed(0), 1);
  assert.ok(dodgeSpeed(20) > dodgeSpeed(10));
  assert.equal(dodgeSpeed(1000), DODGE_HARD.maxSpeed);
  let seed = 7; const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ground = { y: 156, minX: 208, maxX: 432 };
  const still = createEndlessDodge({ ground, origins: [118, 320, 522], random });
  const seen = [];
  for (let i = 0; i < 2000 && !still.over; i++) { still.tick(1 / 60); for (const l of still.letters) if (!seen.includes(l)) seen.push(l); }
  assert.equal(still.over, true);
  assert.equal(still.lives, 0);
  assert.deepEqual(seen.slice(0, 4).map((l) => l.ch), ['기', '니', '기', '니']);
  // 계속 좌우로 뛰면 오래 버티고, 그동안 글자가 끝없이 나오며 점점 빨라짐
  const runner = createEndlessDodge({ ground, origins: [118, 320, 522], random, lives: Infinity });
  let dir = 1;
  for (let i = 0; i < 60 * 60; i++) { const g = runner.guinea; if (g.x >= ground.maxX) dir = -1; if (g.x <= ground.minX) dir = 1; runner.tick(1 / 60, { x: dir, jump: i % 50 === 0 }); }
  assert.ok(runner.launched > 150, `launched ${runner.launched}`);
  assert.ok(runner.speed > 2);
});

test('ending: buttons read 처음으로 · 명예의 전당 · 게임하기(해골), it saves the player automatically, and it never goes home by itself', () => {
  const main = readFileSync(new URL('../app/main.js', import.meta.url), 'utf8');
  assert.match(main, /button\('home', '처음으로'.*button\('hall', '명예의 전당'.*button\('arcade', `<span class="btn-label">\$\{pxIcon\(SKULL_ICON\)\}게임하기/);
  assert.doesNotMatch(main, /게임 즐기기/);
  assert.match(main, /run\.playMs = endingAt - run\.startedAt; autoRegister\(\);/);
  assert.ok(readFileSync(new URL('../assets/ui/icon-skull.png', import.meta.url)).length > 0);
  assert.doesNotMatch(main, /처음부터 다시 해보기/);
  assert.doesNotMatch(main, /endingMs/);
  assert.match(main, /if \(state\.screen === 'ending'\) return; \/\/ 엔딩 뒤는 '처음으로'를 누를 때까지 그대로/);
});

test('the Supabase setup keeps the token private and lets the public key only read, add, and raise its own records', () => {
  const sql = readFileSync(new URL('../docs/명예의전당_supabase.sql', import.meta.url), 'utf8');
  assert.match(sql, /grant select \(id, name, comment, playtime_ms, food_hard, dodge_hard_ms, created_at\)/);
  assert.doesNotMatch(sql, /grant (update|delete)/);
  assert.match(sql, /where id = p_id and token = p_token/);
  assert.match(sql, /greatest\(/);
});

test('register time reads as month, day, and hour:minute', () => {
  assert.equal(formatWhen(new Date(2026, 11, 15, 9, 5).toISOString()), '12월 15일 09:05');
  assert.equal(formatWhen(''), '');
  assert.equal(formatWhen('not a date'), '');
});

test('home hall board: first clear first, 8 a page, numbered by clear order, with playtime; a name opens the detail card', () => {
  const safe = (t) => String(t).replace(/[&<>"']/g, '');
  const button = (action, label) => `<button data-action="${action}">${label}</button>`;
  const entries = Array.from({ length: 10 }, (_, i) => ({ id: `p${i}`, name: `기니${i}`, comment: i === 9 ? '최고!' : '', playtimeMs: 60000 * (i + 1), food: i === 9 ? 12 : null, dodgeMs: null, createdAt: new Date(2026, 11, 15, 10, i).toISOString() }));
  assert.equal(BOARD_PAGE, 8);
  assert.deepEqual(newestFirst(entries).map((e) => e.id).slice(0, 2), ['p9', 'p8']);
  const first = boardHtml({ entries, page: 0 }, safe);
  assert.equal((first.match(/class="board-row"/g) ?? []).length, 8);
  assert.match(first, /^[^]*?<span class="no">1<\/span><span class="nm">기니0<\/span><span class="tm">1분 0초<\/span>/);
  assert.doesNotMatch(first, /기니9/);
  assert.match(first, /1 \/ 2/);
  const second = boardHtml({ entries, page: 1 }, safe);
  assert.equal((second.match(/class="board-row"/g) ?? []).length, 2);
  assert.match(second, /<span class="no">10<\/span><span class="nm">기니9<\/span>/);
  assert.match(boardHtml({ entries: [], page: 0 }, safe), /아직 아무도 없어요/);
  assert.match(boardHtml({ entries: null, loading: true }, safe), /불러오는 중/);
  const detail = boardDetailHtml({ entries, detail: 'p9' }, safe, button);
  assert.match(detail, /No\.10/);
  assert.match(detail, /최고!/);
  assert.match(detail, /12개 · 1등/);
  assert.match(detail, /12월 15일 10:09/);
  assert.equal(boardDetailHtml({ entries, detail: null }, safe, button), '');
});

test('Supabase: a saved player can write their own comment later (token checked, 60 characters)', () => {
  const sql = readFileSync(new URL('../docs/명예의전당_supabase.sql', import.meta.url), 'utf8');
  assert.match(sql, /function public\.hall_comment\(p_id uuid, p_token uuid, p_comment text\)/);
  assert.match(sql, /left\(btrim\(coalesce\(p_comment, ''\)\), 60\)/);
  assert.match(sql, /grant execute on function public\.hall_comment\(uuid, uuid, text\) to anon/);
});

test('my row: pinned on top of every people page, and at the bottom of ranking pages that do not reach my place', () => {
  const ids = (page) => page.map(({ item, pinned }) => (pinned ? '*' : '') + item);
  const list = Array.from({ length: 20 }, (_, i) => i + 1);
  // 사람 목록: 4명씩, 내 번호 7은 매 쪽 맨 위, 나머지는 순서대로 3명씩
  const top = pinnedPages(list, (x) => x === 7, 4, 'top');
  assert.deepEqual(ids(top[0]), ['*7', '1', '2', '3']);
  assert.deepEqual(ids(top[1]), ['*7', '4', '5', '6']);
  assert.deepEqual(ids(top[2]), ['*7', '8', '9', '10']);
  assert.equal(top.length, 7);
  // 순위: 4칸씩, 내 등수 11 → 11이 없는 쪽은 3명 + 맨 아래 나, 11이 있는 쪽은 제자리
  const bottom = pinnedPages(list, (x) => x === 11, 4, 'bottom');
  assert.deepEqual(ids(bottom[0]), ['1', '2', '3', '*11']);
  assert.deepEqual(ids(bottom[1]), ['4', '5', '6', '*11']);
  assert.deepEqual(ids(bottom[2]), ['7', '8', '9', '*11']);
  assert.deepEqual(ids(bottom[3]), ['10', '11', '12', '13'], 'on my page I sit in my own place');
  assert.deepEqual(ids(bottom[4]), ['14', '15', '16', '*11']);
  assert.deepEqual(ids(bottom[6]), ['20', '*11']);
  assert.deepEqual(bottom.flat().filter((x) => !x.pinned).map((x) => x.item), list, 'nobody is skipped');
  // 내가 없으면 보통 쪽 나누기
  assert.deepEqual(pinnedPages(list, () => false, 8, 'bottom').map((p) => p.length), [8, 8, 4]);
  assert.equal(hallPageCount({ tab: 'people', entries: list.map((i) => ({ id: 'p' + i })) }, 'p7'), 2);
});
