import test from 'node:test';
import assert from 'node:assert/strict';
const mod=await import('../app/home-pet.js').catch(()=>({}));
function make(options){assert.equal(typeof mod.createHomePet,'function');return mod.createHomePet(options);}

test('the home starts with the moving game guinea already on the floor (no drop) and does not own menu keys',()=>{
  const pet=make(),s=pet.snapshot();
  assert.equal(s.phase,'walking');assert.equal(s.sprite.visible,true);assert.equal(s.sprite.size,144);
  assert.equal(s.x,245);assert.equal(s.y,428);
  assert.equal('hero' in s,false,'the old sitting portrait is gone');
  assert.equal(pet.acceptsKey('Space'),false);
  pet.update(1,{x:1,y:1,commands:['act']});
  assert.equal(pet.snapshot().x,245,'menu keys must not move the guinea');
});

test('the guinea floats up and down while idle, without changing its real position',()=>{
  const pet=make(),ys=[];
  for(let i=0;i<30;i++){pet.update(.1,{});ys.push(pet.snapshot().sprite.y);}
  assert.ok(Math.max(...ys)-Math.min(...ys)>=6,'it should bob a few pixels');
  assert.equal(pet.snapshot().y,428);
});

test('the guide cursor glides to the guinea, clicks it, and repeats',()=>{
  const pet=make(),D=mod.HOME_PET.demo;
  const at0=pet.snapshot().cursor;
  assert.equal(at0.visible,true);assert.equal(at0.pressed,false);
  let pressed=0,interacts=0,wasPressed=false,wasInteract=false;
  const near=[];
  for(let t=0;t<D.period*3;t+=.02){
    pet.update(.02,{});const s=pet.snapshot();
    if(s.cursor.pressed&&!wasPressed)pressed++;
    if(s.pose.mode==='interact'&&!wasInteract)interacts++;
    wasPressed=s.cursor.pressed;wasInteract=s.pose.mode==='interact';
    if(s.cursor.pressed)near.push(Math.hypot(s.cursor.x-s.x,s.cursor.y-s.y));
  }
  assert.equal(pressed,3,'one click per loop');
  assert.equal(interacts,3,'the guinea reacts to each click');
  assert.ok(near.every((d)=>d<50),'the cursor clicks on the guinea body');
  assert.ok(near.length&&pet.snapshot().direction==='up','the guinea faces away, so the poke lands on its back');
  assert.ok(Math.hypot(at0.x-245,at0.y-428)>80,'the cursor rests away from the guinea between clicks');
});

test('a real click hands arrows and space to the guinea and hides the guide cursor',()=>{
  const pet=make();pet.click();
  assert.equal(pet.acceptsKey('Space'),true);assert.equal(pet.acceptsKey('ArrowLeft'),true);
  assert.equal(pet.snapshot().cursor.visible,false);
  pet.update(.1,{x:-1,y:0,commands:[]});assert.ok(pet.snapshot().x<245);
  pet.release();
  assert.equal(pet.acceptsKey('Space'),false);assert.equal(pet.snapshot().cursor.visible,true,'the guide loop comes back');
});

test('name entry yields arrows and space while keeping the position',()=>{
  const pet=make();pet.click();pet.update(.3,{x:1,y:0,commands:[]});
  const before=pet.snapshot();pet.enterName();pet.update(.3,{x:1,y:0,commands:['act']});
  assert.equal(pet.acceptsKey('Space'),false);assert.equal(pet.acceptsKey('ArrowLeft'),false);
  assert.equal(pet.snapshot().owner,'name');assert.equal(pet.snapshot().x,before.x);
  pet.click();assert.equal(pet.acceptsKey('ArrowLeft'),true);
  pet.update(.1,{x:-1,y:0,commands:[]});assert.ok(pet.snapshot().x<before.x);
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

test('reduced motion keeps the guinea still with a static pointing cursor',()=>{
  const pet=make({reduced:true});pet.update(1,{});
  const s=pet.snapshot();
  assert.equal(s.sprite.y,428,'no floating');
  assert.equal(s.cursor.visible,true);
  pet.update(2,{});assert.equal(pet.snapshot().cursor.x,s.cursor.x,'the cursor does not move');
  const before=pet.snapshot();pet.update(NaN,{});pet.update(-1,{});assert.deepEqual(pet.snapshot(),before);
});

test('the home guinea cannot climb the slanted wall on the left',()=>{
  const pet=make();pet.click();
  for(let i=0;i<40;i++)pet.update(.1,{x:-1,y:-1,commands:[]});
  const s=pet.snapshot();
  assert.equal(s.x,80);assert.equal(s.y,mod.topAt(80));assert.ok(s.y>=394,'feet stay below the baseboard on the left');
  for(let i=0;i<40;i++)pet.update(.1,{x:1,y:-1,commands:[]});
  assert.equal(pet.snapshot().y,382,'the right side keeps the old top limit');
});
