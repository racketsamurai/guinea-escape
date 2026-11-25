// act = 말하기·살펴보기(Space, Enter, E). 이동에는 영향을 주지 않고 단발 명령으로만 들어갑니다.
const directions={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',Space:'act',Enter:'act',KeyE:'act',KeyP:'preview'};
export function createGameInput(){
  const held=new Map(),pointers=new Map(),commands=[];
  return {
    keyDown(code,repeat=false){
      const key=directions[code];if(!key)return false;
      if(!repeat&&!held.has(code))commands.push(key);
      held.set(code,key);return true;
    },
    keyUp(code){held.delete(code);},
    press(key){commands.push(key);},
    pointerDown(id,key){if(!['left','right','up','down','act'].includes(key))return;if(!pointers.has(id))commands.push(key);pointers.set(id,key);},
    pointerUp(id){pointers.delete(id);},
    clear(){held.clear();pointers.clear();commands.length=0;},
    read({wasdOnly=false}={}){const keys=wasdOnly?new Set([...held].filter(([code])=>['KeyW','KeyA','KeyS','KeyD'].includes(code)).map(([,key])=>key)):new Set([...held.values(),...pointers.values()]);return {x:Number(keys.has('right'))-Number(keys.has('left')),y:Number(keys.has('down'))-Number(keys.has('up')),commands:commands.splice(0)};},
  };
}
