import { createGuineaMotion, guineaFacing } from './draw.js';

// 홈 화면 기니: 처음부터 게임 속 이동 기니(assets/guinea-moving)가 둥실둥실 떠 있습니다.
// 아무도 조작하지 않을 때는 기니가 뒤돌아 있고(12/15), 픽셀 커서가 다가와 엉덩이를 콕 찌르는 장면이 계속 반복됩니다(실제 마우스 커서는 그대로).
// 기니를 직접 클릭하면 방향키로 걷기·Space로 상호작용, 그동안 안내 커서는 숨습니다.
export const HOME_PET = {
  start:{x:245,y:428},size:144,speed:140,
  walk:{left:80,right:356,top:382,bottom:450},
  // 왼쪽 벽 아래 걸레받이가 오른쪽으로 갈수록 올라가는 사선이라, 위쪽 한계도 x에 따라 바꿈(12/15: 벽을 타지 않게).
  // 발끝(가운데+58)이 바닥 시작선(대략 460-0.18x)보다 6px 아래 → y ≥ 408-0.18x
  wallFoot:{y0:408,slope:-.18},
  float:{amp:5,speed:2.2},   // 둥실둥실: 위아래 5px, 약 2.9초에 한 번
  hop:{time:.32,height:12},  // 눌렸을 때 폴짝
  // 안내 커서 한 바퀴(초): 쉬기 → 기니 쪽으로 이동 → 클릭 → 돌아가기 → 쉬기
  demo:{period:3.6,moveIn:[.35,1.25],click:1.45,press:.2,moveOut:[1.85,2.75],rest:{dx:104,dy:76},aim:{dx:8,dy:38}}, // aim = 뒤돈 기니의 엉덩이
  facing:'up', // 처음·메뉴로 돌아올 때 뒷모습
};
const KEYS=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD','Space','Enter','KeyE']);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const ease=(q)=>q*q*(3-2*q);
// 이 x에서 올라갈 수 있는 가장 위(벽 사선 아래)
export const topAt=(x)=>Math.max(HOME_PET.walk.top,Math.ceil(HOME_PET.wallFoot.y0+HOME_PET.wallFoot.slope*x));

// 홈과 닉네임 패널이 하나의 인스턴스를 공유합니다. 화면(DOM)이 바뀌어도 위치는 그대로입니다.
export function createHomePet({reduced=false}={}) {
  let owner='menu',clock=0,demoT=0,hopLeft=0,moving=false;
  let x=HOME_PET.start.x,y=HOME_PET.start.y,direction=HOME_PET.facing;
  const motion=createGuineaMotion();
  const hop=()=>{if(!reduced)hopLeft=HOME_PET.hop.time;};
  const demoOn=()=>owner!=='guinea';
  function cursor() {
    const d=HOME_PET.demo,rest={x:x+d.rest.dx,y:y+d.rest.dy},aim={x:x+d.aim.dx,y:y+d.aim.dy};
    if(!demoOn())return {visible:false,x:aim.x,y:aim.y,pressed:false};
    if(reduced)return {visible:true,x:aim.x,y:aim.y,pressed:false};
    const t=demoT,[i0,i1]=d.moveIn,[o0,o1]=d.moveOut;
    const q=t<i0?0:t<i1?ease((t-i0)/(i1-i0)):t<o0?1:t<o1?1-ease((t-o0)/(o1-o0)):0;
    return {visible:true,x:rest.x+(aim.x-rest.x)*q,y:rest.y+(aim.y-rest.y)*q,pressed:t>=d.click&&t<d.click+d.press};
  }
  return {
    click(){owner='guinea';motion.interact();hop();},
    enterName(){owner='name';},
    release(){owner='menu';motion.reset();demoT=0;direction=HOME_PET.facing;},
    acceptsKey(code){return owner==='guinea'&&KEYS.has(code);},
    update(dt,input={}) {
      if(!Number.isFinite(dt)||dt<=0)return;
      clock+=dt;hopLeft=Math.max(0,hopLeft-dt);
      const dx=owner==='guinea'?(input.x??0):0,dy=owner==='guinea'?(input.y??0):0;
      moving=!!(dx||dy);
      const length=Math.hypot(dx,dy)||1,w=HOME_PET.walk;
      if(moving) {
        x=clamp(x+dx/length*HOME_PET.speed*dt,w.left,w.right);
        y=clamp(y+dy/length*HOME_PET.speed*dt,topAt(x),w.bottom);
        direction=guineaFacing(dx,dy,direction);
      }
      motion.update(dt,moving);
      if(owner==='guinea'&&(input.commands??[]).includes('act')){motion.interact();hop();}
      if(demoOn()&&!reduced) { // 안내 커서가 누르는 순간 기니가 살펴보기 + 폴짝
        const d=HOME_PET.demo,before=demoT,after=demoT+dt;
        if(Math.floor((after-d.click)/d.period)>Math.floor((before-d.click)/d.period)){motion.interact();hop();}
        demoT=after%d.period;
      }
    },
    snapshot(){
      const bob=reduced||moving?0:Math.sin(clock*HOME_PET.float.speed)*HOME_PET.float.amp;
      const h=HOME_PET.hop,lift=hopLeft>0?Math.sin((1-hopLeft/h.time)*Math.PI)*h.height:0;
      const sprite={x,y:y+bob-lift,size:HOME_PET.size,visible:true,sx:1,sy:1};
      const box=HOME_PET.size*.7;
      const hitbox={x:x-box/2,y:y-box/2,w:box,h:box};
      const pointer=cursor();
      return {phase:'walking',owner,x,y,clock,direction,pose:motion.pose,sprite,cursor:pointer,showHint:pointer.visible,hitbox,lift:bob-lift};
    },
  };
}
