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
  assert.deepEqual(Object.values(game.FOODS).map((f) => f.combo.length), [3,4,4,5,4,5,5]);
  for(const food of [game.FOODS.chocolate,game.FOODS.seed])
    assert.deepEqual(food.combo, Array(5).fill('down'));
});
test('a full combo adds twenty only once, then blocks input until the next serving', () => {
  const r=setup(); eat(r); eat(r);
  assert.equal(r.snapshot().fullness,20);
  assert.equal(r.snapshot().reaction,'success');
  r.tick(0.8);
  assert.equal(r.snapshot().index,0);
});
test('a wrong key deducts ten and skips to the next food while the round clock keeps running', () => {
  const r=game.createFoodRound({nextFood:()=>game.FOODS.hay,initialFullness:30}); r.tick(0.4);
  r.press('left'); r.press('right');
  assert.equal(r.snapshot().reaction,'wrong');
  assert.equal(r.snapshot().phase,'settle');
  assert.equal(r.snapshot().fullness,20);
  const left=r.snapshot().roundLeft; r.tick(0.1); assert.ok(r.snapshot().roundLeft<left);
  r.press('up'); assert.equal(r.snapshot().phase,'settle'); // 넘어가는 동안 입력 무시
  r.tick(0.25); assert.equal(r.snapshot().phase,'arrival');
  r.tick(0.4); assert.equal(r.snapshot().phase,'ready');
  assert.equal(r.snapshot().index,0);
  assert.ok(Math.abs(r.snapshot().itemLeft-game.FOOD_SECONDS)<1e-8); // 새 음식은 시간이 처음부터
});
test('discarding forbidden food is safe, but eating it takes thirty (never below zero)', () => {
  const q=game.createFoodRound({nextFood:()=>game.FOODS.chocolate, initialFullness:40});
  q.tick(0.4);
  for(let i=0;i<4;i++)q.press('down');
  assert.equal(q.snapshot().index,4);
  assert.equal(q.snapshot().phase,'ready');
  q.press('down');
  assert.equal(q.snapshot().fullness,40);
  assert.equal(q.snapshot().reaction,'discard');
  q.tick(0.8); q.press('left');
  assert.equal(q.snapshot().fullness,10);
  assert.equal(q.snapshot().reaction,'poison');
  for(const start of [10,20]){ // 10·20에서 -30이면 0
    const r=game.createFoodRound({nextFood:()=>game.FOODS.chocolate, initialFullness:start}); r.tick(0.4);
    r.press('left'); assert.equal(r.snapshot().fullness,0);
  }
});
test('each food gets 2.5 seconds (starts after arrival) and timeout deducts ten', () => {
  assert.equal(game.FOOD_SECONDS,2.5);
  const r=game.createFoodRound({nextFood:()=>game.FOODS.hay,initialFullness:20});
  r.tick(0.2); assert.ok(Math.abs(r.snapshot().itemLeft-2.5)<1e-8);
  r.tick(0.2); r.tick(2.5-.1); assert.equal(r.snapshot().fullness,20);
  r.tick(0.11); assert.equal(r.snapshot().fullness,10);
  assert.equal(r.snapshot().reaction,'timeout');
});

test('forbidden food: any key other than down before the fifth down counts as eating it', () => {
  for(const [food,downs,key] of [[game.FOODS.seed,2,'right'],[game.FOODS.chocolate,4,'left']]){
    const r=game.createFoodRound({nextFood:()=>food,initialFullness:40});r.tick(.4);
    for(let i=0;i<downs;i++)r.press('down');
    r.press(key);
    assert.equal(r.snapshot().reaction,'poison');
    assert.equal(r.snapshot().fullness,10);
  }
});
test('five good foods wins once; the 120-second deadline ends an unfinished round', () => {
  const r=setup();
  for(let i=0;i<5;i++){ eat(r); if(i<4) r.tick(0.8); }
  assert.equal(r.snapshot().outcome,'success');
  r.press('left'); r.tick(90);
  assert.equal(r.snapshot().fullness,100);
  const q=setup(); q.tick(119);
  assert.equal(q.snapshot().outcome,null);
  q.tick(1);
  assert.equal(q.snapshot().outcome,'failure');
});
test('disposing prevents later input and time from changing the round', () => {
  const r=setup(); const before=r.snapshot(); r.dispose(); eat(r); r.tick(3);
  assert.deepEqual(r.snapshot(),before);
});
