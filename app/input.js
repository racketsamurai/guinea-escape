// act = 말하기·살펴보기(Space, Enter, E). 이동에는 영향을 주지 않고 단발 명령으로만 들어갑니다.
const directions={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',Space:'act',Enter:'act',Backspace:'backspace',KeyE:'act',KeyP:'preview'};
export function createGameInput(){
  const held=new Map(),pointers=new Map(),commands=[];
  return {
    keyDown(code,repeat=false){
      const digit=/^(?:Digit|Numpad)(\d)$/u.exec(code)?.[1];
      const key=directions[code] ?? (digit ? `digit${digit}` : null);if(!key)return false;
      // WASD only moves. Arrow presses also produce one-shot directions for
      // screens such as the diary, where arrows turn pages.
      if(!repeat&&!held.has(code)&&!['KeyW','KeyA','KeyS','KeyD'].includes(code))commands.push(key);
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
