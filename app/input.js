const directions={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down'};
export function createGameInput(){
  const held=new Map(),pointers=new Map(),commands=[];
  return {
    keyDown(code,repeat=false){
      const key=directions[code];if(!key)return false;
      if(!repeat&&!held.has(code))commands.push(key);
      held.set(code,key);return true;
    },
    keyUp(code){held.delete(code);},
    pointerDown(id,key){if(!['left','right','up','down'].includes(key))return;if(!pointers.has(id))commands.push(key);pointers.set(id,key);},
    pointerUp(id){pointers.delete(id);},
    clear(){held.clear();pointers.clear();commands.length=0;},
    read(){const keys=new Set([...held.values(),...pointers.values()]);return {x:Number(keys.has('right'))-Number(keys.has('left')),y:Number(keys.has('down'))-Number(keys.has('up')),commands:commands.splice(0)};},
  };
}
