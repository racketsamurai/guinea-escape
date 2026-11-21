import test from 'node:test';
import assert from 'node:assert/strict';
const module=await import('../app/frame-time.js').catch(()=>({}));
test('command-game clocks count real elapsed time even at ten frames per second',()=>{
  assert.equal(typeof module.frameSeconds,'function');
  let total=0;for(let i=0;i<600;i++)total+=module.frameSeconds(100,'seed');
  assert.ok(Math.abs(total-60)<1e-8);
});
test('movement game retains its collision-safe step and returning tabs drop the suspended frame',()=>{
  assert.equal(typeof module.frameSeconds,'function');
  assert.equal(module.frameSeconds(100,'maze'),.05);
  assert.equal(module.frameSeconds(9000,'seed',true),0);
});
