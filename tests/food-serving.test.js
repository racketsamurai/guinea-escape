import test from 'node:test';
import assert from 'node:assert/strict';
import { createFoodRound, FOODS } from '../games/seed/round.js';

const ids = ['pepper', 'cucumber', 'hay', 'bokchoy', 'vitamin', 'seed', 'chocolate'];
function fixture() {
  let draws = 0;
  const round = createFoodRound({ nextFood: () => FOODS[ids[draws++ % ids.length]] });
  return { round, draws: () => draws };
}
function finish(round) {
  for (const key of round.snapshot().food.combo) round.press(key);
}

test('the belt previews the real next foods without consuming them on reads', () => {
  const { round, draws } = fixture();
  assert.equal(round.snapshot().food.id, 'pepper');
  assert.deepEqual(round.snapshot().upcoming.map((f) => f.id), ids.slice(1, 5));
  const before = draws();
  for (let i = 0; i < 20; i++) round.snapshot();
  assert.equal(draws(), before);
  const queue = round.snapshot().upcoming;
  queue.shift(); // returned arrays cannot mutate the round's real queue
  assert.equal(round.snapshot().upcoming.length, 4);
});

test('success, mistakes and timeouts all serve the head of the visible queue next', () => {
  const { round } = fixture();
  round.tick(.4);
  finish(round);
  round.tick(.35);
  assert.equal(round.snapshot().food.id, 'cucumber');
  assert.equal(round.snapshot().phase, 'arrival');
  round.tick(.4);
  round.press('down');
  round.tick(.35);
  assert.equal(round.snapshot().food.id, 'hay');
  round.tick(.4 + round.snapshot().foodSeconds + .35);
  assert.equal(round.snapshot().food.id, 'bokchoy');
  assert.deepEqual(round.snapshot().upcoming.map((f) => f.id), ['vitamin', 'seed', 'chocolate', 'pepper']);
});

test('arrival rejects input and keeps the whole food deadline for after the curtain opens', () => {
  const { round } = fixture();
  round.tick(.25);
  round.press('up');
  assert.equal(round.snapshot().index, 0);
  assert.equal(round.snapshot().itemLeft, round.snapshot().foodSeconds);
  round.tick(.15);
  assert.equal(round.snapshot().phase, 'ready');
});

test('a long frame still consumes exactly the same sequence as small frames', () => {
  const { round: a } = fixture(), { round: b } = fixture();
  a.tick(12);
  for(let i=0;i<120;i++)b.tick(.1);
  for(const key of ['food','upcoming','servingIndex','phase','fullness'])assert.deepEqual(a.snapshot()[key],b.snapshot()[key]);
  assert.ok(Math.abs(a.snapshot().itemLeft-b.snapshot().itemLeft)<1e-8);
});

test('discard consumes one queued forbidden food, and disposed rounds keep their queue frozen', () => {
  const order=['seed','chocolate','hay','pepper','cucumber','vitamin'];
  let index=0;
  const round=createFoodRound({nextFood:()=>FOODS[order[index++%order.length]]});
  round.tick(.4);finish(round);
  assert.equal(round.snapshot().reaction,'discard');
  round.tick(.35);
  assert.equal(round.snapshot().food.id,'chocolate');
  assert.equal(round.snapshot().servingIndex,1);
  const before=round.snapshot();round.dispose();round.tick(20);round.press('down');
  assert.deepEqual(round.snapshot(),before);
});

test('serving presentation progresses from the real belt food through hatch to outlet once', async () => {
  const { servingPose } = await import('../games/seed/presentation.js');
  const pose = (t) => servingPose({ phase: 'arrival', phaseLeft: .4 * (1 - t) });
  assert.equal(pose(0).stage, 'belt');
  assert.equal(pose(0).outletVisible, false);
  assert.equal(pose(.5).stage, 'drop');
  assert.ok(pose(.5).hatchOpen > 0);
  assert.equal(pose(.5).outletVisible, false);
  assert.equal(pose(.85).stage, 'outlet');
  assert.equal(pose(.85).beltVisible, false);
  assert.ok(pose(.85).outletProgress > 0);
  const ready = servingPose({ phase: 'ready' });
  assert.equal(ready.hatchOpen, 0);
  assert.equal(ready.outletProgress, 1);
  assert.equal(ready.outletVisible, true);
  assert.equal(servingPose({ phase: 'settle' }).outletVisible, false);
});

test('reduced motion keeps the same food and interactions without sliding or bobbing', async () => {
  const { servingPose, portraitState } = await import('../games/seed/presentation.js');
  assert.equal(servingPose({ phase: 'arrival', phaseLeft: .3 }, true).outletProgress, 1);
  assert.equal(portraitState({ fullness: 0, reaction: 'neutral', reactionLeft: 0 }, 0), 'full-0');
  assert.equal(portraitState({ fullness: 40, reaction: 'neutral', reactionLeft: 0 }, 0), 'full-1');
  assert.equal(portraitState({ fullness: 80, reaction: 'neutral', reactionLeft: 0 }, 0), 'full-2');
  assert.equal(portraitState({ fullness: 80, reaction: 'poison', reactionLeft: .2 }, 0), 'poison');
  assert.equal(portraitState({ fullness: 80, reaction: 'timeout', reactionLeft: .2 }, 0), 'wrong');
  assert.equal(portraitState({ fullness: 80, reaction: 'success', reactionLeft: 0 }, 0), 'full-2');
  assert.notEqual(
    portraitState({ fullness: 0, reaction: 'chew', reactionLeft: .14 }, 0),
    portraitState({ fullness: 0, reaction: 'chew', reactionLeft: .14 }, .09),
  );
});

test('partial image loading still provides every front and back expression', async () => {
  const { art }=await import('../app/art.js');
  const { makeGuineaSprites }=await import('../games/seed/art.js');
  const previous=art.food;
  const front={id:'front'},back={id:'back'};
  try {
    art.food={'face-full-0':front,'back-idle':back};
    const sprites=makeGuineaSprites({});
    assert.ok([...sprites.front,...Object.values(sprites.faces),...Object.values(sprites.backs)].every(Boolean));
    assert.equal(sprites.faces['chew-1'],front);
    assert.equal(sprites.backs.poison,back);
  } finally {art.food=previous;}
});

test('portrait keeps headroom, fills below the sill and fixes paws across every reaction', async () => {
  const { portraitPose }=await import('../games/seed/presentation.js');
  assert.equal(typeof portraitPose,'function');
  const still=portraitPose({reaction:'neutral',reactionLeft:0},0);
  assert.equal(still.body.y,14); // visible torso is tucked about halfway below the sill
  for(const paw of still.paws)assert.ok(Math.abs(paw.y+(137-paw.sy)/144*96-96)<1,'the visible fingertips rest on the bottom sill');
  for(const reaction of ['neutral','chew','success','wrong','timeout','poison','discard']) {
    for(let i=0;i<120;i++) {
      const pose=portraitPose({reaction,reactionLeft:.3},i/120);
      assert.deepEqual(pose.paws,still.paws,`${reaction}: paws must stay on the sill`);
      // Bounds of the real PNG's opaque pixels (144×144), relative to its draw origin.
      assert.ok(pose.body.y+6/144*pose.body.h>=4,`${reaction}: ears leave top breathing room`);
      assert.ok(pose.body.y+139/144*pose.body.h>=97,`${reaction}: no wallpaper opens below the body`);
      assert.ok(pose.body.x+9/144*pose.body.w>=2,`${reaction}: left ear stays within frame`);
      assert.ok(pose.body.x+137/144*pose.body.w<=94,`${reaction}: right ear stays within frame`);
    }
  }
  assert.deepEqual(portraitPose({reaction:'success',reactionLeft:.3},.1,true),still);
});
