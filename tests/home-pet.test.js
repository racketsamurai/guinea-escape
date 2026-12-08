import test from 'node:test';
import assert from 'node:assert/strict';
const mod=await import('../app/home-pet.js').catch(()=>({}));
function make(options){assert.equal(typeof mod.createHomePet,'function');return mod.createHomePet(options);}

test('the initial home guinea shows a click hint and does not own menu keys',()=>{
  const pet=make(),s=pet.snapshot();
  assert.equal(s.phase,'portrait');assert.equal(s.showHint,true);
  assert.equal(pet.acceptsKey('Space'),false);
  pet.update(1,{x:1,y:1,commands:['act']});
  assert.equal(pet.snapshot().phase,'portrait');
});

test('one click reacts, drops the original, drops the walker from above, and lands once',()=>{
  const pet=make();pet.click();
  assert.equal(pet.snapshot().phase,'react');assert.equal(pet.snapshot().showHint,false);
  assert.equal(pet.acceptsKey('Space'),true);assert.equal(pet.acceptsKey('Enter'),true);
  pet.update(.2,{});assert.equal(pet.snapshot().phase,'portrait-fall');
  assert.ok(pet.snapshot().hero.y>428);
  pet.click(); // clicking during the fall must not restart it
  assert.equal(pet.snapshot().phase,'portrait-fall');
  pet.update(.4,{});assert.equal(pet.snapshot().phase,'sprite-fall');
  assert.ok(pet.snapshot().sprite.y<428);
  pet.update(1,{});assert.equal(pet.snapshot().phase,'walking');
  const settled=pet.snapshot();pet.click();pet.update(.1,{});
  assert.equal(pet.snapshot().phase,'walking');assert.equal(pet.snapshot().x,settled.x);
});

test('name entry yields arrows and space while retaining the dropped state and position',()=>{
  const pet=make({reduced:true});pet.click();pet.update(.3,{x:1,y:0,commands:[]});
  const before=pet.snapshot();pet.enterName();pet.update(.3,{x:1,y:0,commands:['act']});
  assert.equal(pet.acceptsKey('Space'),false);assert.equal(pet.acceptsKey('ArrowLeft'),false);
  assert.equal(pet.snapshot().owner,'name');assert.equal(pet.snapshot().x,before.x);
  assert.equal(pet.snapshot().phase,'walking');
  pet.click();assert.equal(pet.acceptsKey('ArrowLeft'),true);
  assert.equal(pet.snapshot().x,before.x);assert.equal(pet.snapshot().phase,'walking');
  pet.update(.1,{x:-1,y:0,commands:[]});assert.ok(pet.snapshot().x<before.x);
});

test('opening name entry halfway through the drop does not replay or steal focus on landing',()=>{
  const pet=make();pet.click();pet.update(.2,{});pet.enterName();pet.update(3,{x:1,commands:['act']});
  assert.equal(pet.snapshot().phase,'walking');assert.equal(pet.snapshot().owner,'name');
  assert.equal(pet.acceptsKey('Space'),false);assert.equal(pet.snapshot().x,245);
});

test('walking is bounded, diagonal speed is normalized, and space plays the existing interaction',()=>{
  const a=make({reduced:true}),b=make({reduced:true});a.click();b.click();
  a.update(.1,{x:1,y:0,commands:[]});b.update(.1,{x:1,y:-1,commands:[]});
  assert.ok(Math.abs(Math.hypot(b.snapshot().x-245,b.snapshot().y-428)-(a.snapshot().x-245))<1e-8);
  a.update(30,{x:1,y:1,commands:[]});
  assert.ok(a.snapshot().x<=356);assert.ok(a.snapshot().y<=450);
  a.update(.05,{commands:['act']});assert.equal(a.snapshot().pose.mode,'interact');
  a.release();const stopped=a.snapshot().x;a.update(.2,{x:-1,commands:['act']});
  assert.equal(a.snapshot().x,stopped);assert.equal(a.acceptsKey('Space'),false);
});

test('reduced motion replaces immediately with the same sized, controllable game guinea',()=>{
  const pet=make({reduced:true});pet.click();const s=pet.snapshot();
  assert.equal(s.phase,'walking');assert.equal(s.hero.visible,false);assert.equal(s.sprite.visible,true);
  assert.equal(s.sprite.size,144);assert.equal(s.sprite.y,428);
  const before=pet.snapshot();pet.update(NaN,{});pet.update(-1,{});assert.deepEqual(pet.snapshot(),before);
});
