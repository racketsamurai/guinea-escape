import test from 'node:test';
import assert from 'node:assert/strict';
const game = await import('../games/seed/round.js').catch(() => ({}));
function setup() {
  assert.equal(typeof game.createFoodRound, 'function');
  const round = game.createFoodRound({ nextFood: () => game.FOODS.hay });
  round.tick(0.4);
  return round;
}
const eat = (r) => ['left','up','right'].forEach((key) => r.press(key));
test('food counts and forbidden discard keys match the agreed rules', () => {
  setup();
  assert.deepEqual(Object.values(game.FOODS).map((f) => f.combo.length), [3,4,4,5,4,1,1]);
  assert.deepEqual(game.FOODS.chocolate.combo, ['down']);
});
test('a full combo adds ten only once, then blocks input until the next serving', () => {
  const r=setup(); eat(r); eat(r);
  assert.equal(r.snapshot().fullness,10);
  assert.equal(r.snapshot().reaction,'success');
  r.tick(0.8);
  assert.equal(r.snapshot().index,0);
});
test('a wrong key resets the current combo without deducting fullness', () => {
  const r=setup(); r.press('left'); r.press('right');
  assert.equal(r.snapshot().index,0);
  assert.equal(r.snapshot().reaction,'wrong');
  assert.equal(r.snapshot().fullness,0);
});
test('discarding forbidden food is safe, but eating it halves current fullness', () => {
  let next;
  const r=setup();
  eat(r); r.tick(0.8); eat(r);
  next = game.FOODS.chocolate;
  const q=game.createFoodRound({nextFood:()=>next, initialFullness:20});
  q.tick(0.4); q.press('down');
  assert.equal(q.snapshot().fullness,20);
  assert.equal(q.snapshot().reaction,'discard');
  q.tick(0.8); q.press('left');
  assert.equal(q.snapshot().fullness,10);
  assert.equal(q.snapshot().reaction,'poison');
});
test('three seconds starts after arrival; timeout deducts ten and proceeds', () => {
  const r=game.createFoodRound({nextFood:()=>game.FOODS.hay,initialFullness:20});
  r.tick(0.2); assert.equal(r.snapshot().itemLeft,3);
  r.tick(0.2); r.tick(2.9); assert.equal(r.snapshot().fullness,20);
  r.tick(0.11); assert.equal(r.snapshot().fullness,10);
  assert.equal(r.snapshot().reaction,'timeout');
});
test('ten good foods wins once; sixty-second deadline ends an unfinished round', () => {
  const r=setup();
  for(let i=0;i<10;i++){ eat(r); if(i<9) r.tick(0.8); }
  assert.equal(r.snapshot().outcome,'success');
  r.press('left'); r.tick(90);
  assert.equal(r.snapshot().fullness,100);
  const q=setup(); q.tick(60);
  assert.equal(q.snapshot().outcome,'failure');
});
test('disposing prevents later input and time from changing the round', () => {
  const r=setup(); const before=r.snapshot(); r.dispose(); eat(r); r.tick(3);
  assert.deepEqual(r.snapshot(),before);
});
