import test from 'node:test';
import assert from 'node:assert/strict';

const module = await import('../app/flow.js').catch(() => ({}));

function fixture() {
  assert.equal(typeof module.createFlow, 'function', 'The shared scene controller must exist');
  const games = [];
  let clears = 0;
  const flow = module.createFlow({
    steps: [
      { id: 'intro', kind: 'story', lines: [{ text: 'first' }, { text: 'second' }] },
      { id: 'seed', kind: 'game' },
      { id: 'bridge', kind: 'story', lines: [{ text: 'after game' }] },
      { id: 'maze', kind: 'game' },
    ],
    createGame(id, finish) {
      const game = { id, finish, starts: 0, updates: 0, disposals: 0,
        start() { this.starts++; }, update() { this.updates++; }, draw() {},
        dispose() { this.disposals++; } };
      games.push(game);
      return game;
    },
    clearInput() { clears++; },
  });
  return { flow, games, cleared: () => clears };
}

test('story advances into the game briefing; successful game returns to the next story', () => {
  const { flow, games } = fixture();
  flow.start();
  assert.equal(flow.getState().screen, 'story');
  flow.next();
  assert.equal(flow.getState().lineIndex, 1);
  flow.next();
  assert.equal(flow.getState().screen, 'brief');
  assert.equal(games.length, 0);
  flow.play();
  assert.equal(games[0].starts, 1);
  games[0].finish({ success: true, score: 3 });
  assert.equal(flow.getState().screen, 'result');
  flow.next();
  assert.equal(flow.getState().step.id, 'bridge');
  assert.equal(flow.getState().screen, 'story');
});

test('failure cannot skip the game, and retry creates a fresh game with cleared input', () => {
  const { flow, games, cleared } = fixture();
  flow.jump('seed'); flow.play();
  games[0].finish({ success: false, score: 1 });
  flow.next();
  assert.equal(flow.getState().screen, 'result');
  const before = cleared();
  flow.retry();
  assert.equal(flow.getState().screen, 'game');
  assert.equal(flow.getState().result, null);
  assert.equal(games.length, 2);
  assert.equal(games[0].disposals, 1);
  assert.equal(games[1].starts, 1);
  assert.ok(cleared() > before);
});

test('a callback from an old game cannot change a different scene or a retried game', () => {
  const { flow, games } = fixture();
  flow.jump('seed'); flow.play();
  const lateFinish = games[0].finish;
  flow.home();
  lateFinish({ success: true, score: 99 });
  assert.equal(flow.getState().screen, 'home');
  flow.jump('seed'); flow.play();
  lateFinish({ success: true, score: 99 });
  assert.equal(flow.getState().screen, 'game');
  assert.deepEqual(flow.getState().results, {});
});

test('finishing is accepted once; game update stops and resources are disposed', () => {
  const { flow, games } = fixture();
  flow.jump('seed'); flow.play();
  flow.update(0.1, {});
  games[0].finish({ success: true, score: 3 });
  games[0].finish({ success: false, score: 0 });
  flow.update(0.1, {});
  assert.equal(flow.getState().result.success, true);
  assert.equal(games[0].updates, 1);
  assert.equal(games[0].disposals, 1);
});

test('finishing the last game shows ending; restarting clears the old results', () => {
  const { flow, games } = fixture();
  flow.jump('maze'); flow.play();
  games[0].finish({ success: true, score: 1 });
  flow.next();
  assert.equal(flow.getState().screen, 'ending');
  flow.start();
  assert.equal(flow.getState().step.id, 'intro');
  assert.deepEqual(flow.getState().results, {});
});

test('an explore scene starts without a briefing and moves on to the next step without a result popup', () => {
  const games = [];
  const flow = module.createFlow({
    steps: [
      { id: 'room', kind: 'explore' },
      { id: 'seed', kind: 'game' },
    ],
    createGame(id, finish) {
      const game = { id, finish, disposals: 0, start() {}, update() {}, draw() {}, dispose() { this.disposals++; } };
      games.push(game);
      return game;
    },
  });
  flow.start();
  assert.equal(flow.getState().screen, 'game');
  assert.equal(games[0].id, 'room');
  games[0].finish({ success: true, score: 0 });
  assert.equal(games[0].disposals, 1);
  assert.equal(flow.getState().step.id, 'seed');
  assert.equal(flow.getState().screen, 'brief');
});

test('the test scene menu can jump straight to any step or the ending', () => {
  const { flow } = fixture();
  flow.jump('maze');
  assert.equal(flow.getState().step.id, 'maze');
  assert.equal(flow.getState().screen, 'brief');
  flow.jump('ending');
  assert.equal(flow.getState().screen, 'ending');
  flow.jump('nope');
  assert.equal(flow.getState().screen, 'ending');
});
