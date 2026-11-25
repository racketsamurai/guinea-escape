import test from 'node:test';
import assert from 'node:assert/strict';
const module=await import('../app/input.js').catch(()=>({}));
function input(){assert.equal(typeof module.createGameInput,'function');return module.createGameInput();}
test('held keys move continuously but generate only one command per physical press',()=>{
  const i=input();i.keyDown('ArrowLeft');i.keyDown('ArrowLeft',true);
  assert.deepEqual(i.read(),{x:-1,y:0,commands:['left']});
  assert.deepEqual(i.read(),{x:-1,y:0,commands:[]});
  i.keyUp('ArrowLeft');i.keyDown('ArrowLeft');
  assert.deepEqual(i.read().commands,['left']);
});
test('rapid input order is preserved; clearing between scenes removes queued and held input',()=>{
  const i=input();for(const code of ['KeyA','KeyW','KeyD']){i.keyDown(code);i.keyUp(code);}
  assert.deepEqual(i.read().commands,['left','up','right']);
  i.keyDown('ArrowDown');i.clear();assert.deepEqual(i.read(),{x:0,y:0,commands:[]});
});
test('touch controls provide one command per pointer press and release their held movement',()=>{
  const i=input();i.pointerDown(1,'down');
  assert.deepEqual(i.read(),{x:0,y:1,commands:['down']});
  i.pointerUp(1);assert.deepEqual(i.read(),{x:0,y:0,commands:[]});
});
test('WASD-only mode ignores arrow keys and touch movement',()=>{
  const i=input();i.keyDown('ArrowLeft');i.keyDown('KeyD');i.pointerDown(1,'up');
  assert.deepEqual(i.read({wasdOnly:true}),{x:1,y:0,commands:['left','right','up']});
});
test('P toggles the maze layout preview command',()=>{
  const i=input();i.keyDown('KeyP');
  assert.deepEqual(i.read().commands,['preview']);
});
