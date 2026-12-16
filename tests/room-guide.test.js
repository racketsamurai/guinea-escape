import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOM, roomBlocked, createRoomScene } from '../games/room/game.js';
import { storySteps } from '../story/script.js';

test('the phone and the bowl block walking, but you can still reach them to look', () => {
  for (const id of ['phone', 'bowl']) {
    const s = ROOM.spots[id];
    assert.equal(roomBlocked(s.x, s.y), true, `${id}: cannot stand on it`);
    // 위·옆 어딘가에는 설 수 있고, 거기서 살펴볼 수 있음(reach 안)
    const free = [[0, -30], [0, -26], [30, -6], [-30, -6], [30, 0], [-30, 0]].map(([dx, dy]) => [s.x + dx, s.y + dy]).filter(([x, y]) => !roomBlocked(x, y));
    assert.ok(free.some(([x, y]) => Math.hypot(x - s.x, y - s.y) < ROOM.reach), `${id}: a free spot within reach`);
  }
  assert.equal(roomBlocked(ROOM.start.x, ROOM.start.y), false);
});

test('after the opening lines a see-through guide overlay shows; Space or a click closes it and only then the guinea can move', () => {
  const reports = [];
  const p = new Proxy({}, { get: () => () => {} });
  const room = createRoomScene({ p, report: (r) => reports.push(r), onFinish() {}, step: storySteps.find((s) => s.id === 'room') });
  room.start();
  for (const _ of storySteps.find((s) => s.id === 'room').opening.lines) room.update(.5, { x: 0, y: 0, commands: ['act'] }); // 첫 대사 모두 넘기기
  assert.equal(reports.at(-1).guide, true);
  assert.equal(reports.at(-1).talk, null);
  const before = room.guineaAt(ROOM.start.x, ROOM.start.y);
  room.update(.5, { x: 1, y: 0, commands: ['right'] }); // 카드가 떠 있으면 움직이지 않음
  assert.equal(room.guineaAt(ROOM.start.x, ROOM.start.y), before);
  room.update(.1, { x: 0, y: 0, commands: ['act'] });
  assert.equal(reports.at(-1).guide, false);
  assert.equal(room.pointer(10, 10), false, 'a click does nothing once the overlay is closed');
});

test('room talk: → goes to the next line, ← goes back (not right after the box opens)', () => {
  const reports = [];
  const p = new Proxy({}, { get: () => () => {} });
  const room = createRoomScene({ p, report: (r) => reports.push(r), onFinish() {}, step: storySteps.find((s) => s.id === 'room') });
  room.start();
  room.update(.1, { x: 0, y: 0, commands: ['right'] });
  assert.equal(reports.at(-1).talk.index, 0, 'ignored right after the box opens');
  room.update(.5, { x: 0, y: 0, commands: ['right'] });
  assert.equal(reports.at(-1).talk.index, 1);
  room.update(.1, { x: 0, y: 0, commands: ['left'] });
  assert.equal(reports.at(-1).talk.index, 0);
});

test('the room guide overlay explains each status row, moving and looking at any marked spot', () => {
  const G = storySteps.find((s) => s.id === 'room').guideOverlay;
  assert.equal(G.hud.length, 3, 'stage · satiety · time');
  assert.ok(G.move.includes('방향키'));
  assert.ok(G.look.includes('느낌표'), 'points at the marker, not one object');
  assert.ok(!G.look.includes('거울'));
  assert.ok(G.pet.includes('쓰다듬'), 'tells players they can pet the guinea');
  const reports = [];
  const p = new Proxy({}, { get: () => () => {} });
  const room = createRoomScene({ p, report: (r) => reports.push(r), onFinish() {}, step: storySteps.find((s) => s.id === 'room') });
  room.start();
  for (const _ of storySteps.find((s) => s.id === 'room').opening.lines) room.update(.5, { x: 0, y: 0, commands: ['act'] }); // 첫 대사 모두 넘기기
  assert.equal(room.pointer(320, 180), true, 'a click closes the overlay');
  assert.equal(reports.at(-1).guide, false);
});

test('night room: satiety fills 20 -> 100 first, then the lines, then walking to the door leaves for the hall', () => {
  const reports = [], finished = [];
  const p = new Proxy({}, { get: () => () => {} });
  const step = storySteps.find((s) => s.id === 'room-night');
  const room = createRoomScene({ p, report: (r) => reports.push(r), onFinish: (r) => finished.push(r), step, satiety: 100, satietyFrom: 20 });
  room.start();
  assert.equal(reports.at(-1).satiety, 20);
  assert.equal(reports.at(-1).talk, null, 'no talk while the fill plays');
  for (let i = 0; i < 400 && reports.at(-1).talk === null; i++) room.update(1 / 60, { x: 1, y: 0, commands: ['act'] });
  assert.equal(reports.at(-1).satiety, 100);
  assert.ok(room.guineaAt(step.start.x, step.start.y), 'the guinea did not move during the fill');
  assert.match(reports.at(-1).talk.text, /살겠/);
  for (let i = 0; i < 10 && reports.at(-1).talk; i++) room.update(.5, { x: 0, y: 0, commands: ['act'] });
  assert.equal(reports.at(-1).talk, null);
  for (let i = 0; i < 48; i++) room.update(1 / 60, { x: 1, y: 0, commands: [] });   // 오른쪽으로 96px(문 아래)
  for (let i = 0; i < 60; i++) room.update(1 / 60, { x: 0, y: -1, commands: [] }); // 위로(문 앞)
  room.update(.1, { x: 0, y: 0, commands: ['act'] });
  assert.equal(finished.length, 1, 'Space at the door finishes the night room');
});

test('처음 살펴보는 거울·휴대폰 느낌표 옆에는 Space 키도 뜬다', async () => {
  const { SPACE_HINT, ROOM } = await import('../games/room/game.js');
  assert.deepEqual(SPACE_HINT, ['mirror', 'phone']);
  for (const id of SPACE_HINT) assert.ok(ROOM.spots[id]?.mark, id);
});

test('도움말: 오른쪽 아래 소리 버튼 왼쪽에 버튼, 조작 안내 그림이 있다', async () => {
  const { readFileSync, existsSync } = await import('node:fs');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(html.indexOf('id="help-toggle"') < html.indexOf('id="sound-toggle"'));
  assert.match(html, /id="help-layer"[^>]*hidden/);
  assert.ok(existsSync(new URL('../assets/ui/help-controls.png', import.meta.url)));
});
