import { createGuineaMotion, guineaFacing } from './draw.js';

export const HOME_PET = {
  hero:{x:245,y:428,w:112,h:128},size:144,speed:140,
  walk:{left:80,right:356,top:382,bottom:450},
};
const TIMES={react:.16,'portrait-fall':.38,'sprite-fall':.5,land:.12};
const NEXT={react:'portrait-fall','portrait-fall':'sprite-fall','sprite-fall':'land',land:'walking'};
const KEYS=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD','Space','Enter','KeyE']);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

// 홈과 닉네임 패널이 하나의 인스턴스를 공유합니다. DOM 교체는 낙하 단계/위치를 초기화하지 않습니다.
export function createHomePet({reduced=false}={}) {
  let phase='portrait',owner='menu',t=0,clock=0,x=HOME_PET.hero.x,y=HOME_PET.hero.y,direction='down';
  const motion=createGuineaMotion();
  return {
    click(){
      owner='guinea';
      if(phase==='portrait'){phase=reduced?'walking':'react';t=0;}
      else if(phase==='walking')motion.interact();
    },
    enterName(){owner='name';},
    release(){owner='menu';motion.reset();},
    acceptsKey(code){return owner==='guinea'&&KEYS.has(code);},
    update(dt,input={}) {
      if(!Number.isFinite(dt)||dt<=0)return;
      clock+=dt;
      let remaining=dt;
      while(remaining>1e-8&&TIMES[phase]) {
        const span=Math.min(remaining,TIMES[phase]-t);
        t+=span;remaining-=span;
        if(t>=TIMES[phase]-1e-8){phase=NEXT[phase];t=0;}
      }
      if(phase!=='walking')return;
      const dx=owner==='guinea'?(input.x??0):0,dy=owner==='guinea'?(input.y??0):0;
      const moving=!!(dx||dy),length=Math.hypot(dx,dy)||1,w=HOME_PET.walk;
      if(moving) {
        x=clamp(x+dx/length*HOME_PET.speed*remaining,w.left,w.right);
        y=clamp(y+dy/length*HOME_PET.speed*remaining,w.top,w.bottom);
        direction=guineaFacing(dx,dy,direction);
      }
      motion.update(remaining,moving);
      if(owner==='guinea'&&(input.commands??[]).includes('act'))motion.interact();
    },
    snapshot(){
      const hero={...HOME_PET.hero,visible:['portrait','react','portrait-fall'].includes(phase),sx:1,sy:1,rotation:0};
      const sprite={x,y,size:HOME_PET.size,visible:['sprite-fall','land','walking'].includes(phase),sx:1,sy:1};
      const q=TIMES[phase]?clamp(t/TIMES[phase],0,1):0;
      if(phase==='react'){const n=Math.sin(q*Math.PI);hero.y-=n*4;hero.sx+=n*.06;hero.sy-=n*.08;hero.rotation=-n*.05;}
      if(phase==='portrait-fall'){hero.y+=(680-hero.y)*q*q;hero.sy=1.05;hero.rotation=q*.1;}
      if(phase==='sprite-fall')sprite.y=-100+(y+100)*q*q;
      if(phase==='land'){const n=Math.sin(q*Math.PI);sprite.y+=n*4;sprite.sx+=n*.08;sprite.sy-=n*.08;}
      const showHint=phase==='portrait';
      const hitbox=hero.visible
        ?{x:hero.x-hero.w/2-5,y:hero.y-hero.h/2-5,w:hero.w+(showHint?50:10),h:hero.h+(showHint?26:10)}
        :{x:sprite.x-sprite.size/2,y:sprite.y-sprite.size/2,w:sprite.size,h:sprite.size};
      return {phase,owner,x,y,clock,direction,pose:motion.pose,hero,sprite,showHint,hitbox};
    },
  };
}
