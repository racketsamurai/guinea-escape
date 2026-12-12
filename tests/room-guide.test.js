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
  room.update(.5, { x: 0, y: 0, commands: ['act'] });
  room.update(.5, { x: 0, y: 0, commands: ['act'] });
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
  room.update(.5, { x: 0, y: 0, commands: ['act'] });
  room.update(.5, { x: 0, y: 0, commands: ['act'] });
  assert.equal(room.pointer(320, 180), true, 'a click closes the overlay');
  assert.equal(reports.at(-1).guide, false);
});
