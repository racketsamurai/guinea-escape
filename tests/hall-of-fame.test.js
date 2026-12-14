import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHallStore, formatPlaytime, formatDodge, ranking, paginate, pageOfEntry, cleanComment, better, peoplePerPage } from '../app/hall-store.js';
import { hallPageCount } from '../app/hall-view.js';
import { createFoodRound, HARD, HARD_FOODS, FOODS } from '../games/seed/round.js';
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
  const [entry] = await store.list();
  assert.deepEqual({ name: entry.name, comment: entry.comment, playtimeMs: entry.playtimeMs, food: entry.food, dodgeMs: entry.dodgeMs },
    { name: '씩씩한 당근', comment: '재밌어요', playtimeMs: 600000, food: 3, dodgeMs: 4000 });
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

test('ending: buttons read 처음으로 · 명예의 전당 · 게임 즐기기, and the ending no longer goes home by itself', () => {
  const main = readFileSync(new URL('../app/main.js', import.meta.url), 'utf8');
  assert.match(main, /button\('home', '처음으로'.*button\('hall', '명예의 전당'.*button\('arcade', '게임 즐기기'/);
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
