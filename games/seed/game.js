import { DIFFICULTY, FOODS, createFoodRound } from './round.js';
import { makeGuineaSprites, drawFood, drawKey } from './art.js';

export function createSeedGame({p,onFinish,report}) {
  let round,view,sprites,clock=0,finished=false,disposed=false;
  const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rect=(x,y,w,h,c)=>{p.noStroke();p.fill(c);p.rect(x,y,w,h);};
  function publish() {
    report({label:'포만감',value:`${view.fullness} / 100`,seconds:view.roundLeft,progress:view.fullness/100,
      food:view.food.name,combo:view.food.combo,completed:view.index,phase:view.phase,reaction:view.reaction,fullness:view.fullness});
  }
  function belt() {
    rect(0,93,640,38,'#343940');rect(0,95,640,3,'#b0b4b8');rect(0,126,640,4,'#969da3');
    const offset=(clock*35*DIFFICULTY)%22;
    for(let x=-22+offset;x<650;x+=22)rect(x,99,2,26,'#191e25');
    rect(294,129,52,102,'#91979a');rect(298,128,44,104,'#333941');
    for(let y=126+(clock*35*DIFFICULTY)%14;y<231;y+=14)rect(299,y,42,2,'#1b2026');
    for(let x=12;x<640;x+=55){rect(x,130,7,5,'#858a8e');rect(x+2,131,3,2,'#242b32');}
    // 음식은 화면 밖에서 지나오며 중앙 배출구에서는 하나씩만 나옵니다.
    const ids=Object.keys(FOODS);
    for(let i=0;i<8;i++){const x=(i*94+clock*28*DIFFICULTY)%752-56;drawFood(p,ids[i%7],x,111,18);}
    rect(283,141,74,42,'#776658');rect(289,147,62,36,'#b19a7c');rect(298,151,44,32,'#11151b');
    rect(277,132,86,11,'#e4c99c');
    for(let x=280;x<360;x+=16)rect(x,132,8,11,'#a66e50');
    rect(279,143,6,40,'#d4b98c');rect(355,143,6,40,'#d4b98c');
    rect(297,182,46,4,'#e2c797');
  }
  function portrait() {
    const bad=view.reaction==='wrong'||view.reaction==='poison'||view.reaction==='timeout';
    const mood=view.reaction==='timeout'?'wrong':view.reaction;
    const face=sprites.faces[mood]??sprites.front[view.fullness>=70?2:view.fullness>=35?1:0];
    rect(18,238,100,100,bad?'#d2746d':'#d9bd8d');rect(21,241,94,94,'#14161c');
    p.image(face,22,242,92,92);
    rect(125,238,17,100,'#b6b5a9');rect(128,241,11,94,'#262a30');
    const n=view.fullness/100,filled=Math.round(90*n);
    const color=n<.5?p.lerpColor(p.color('#d9534f'),p.color('#eda454'),n*2):p.lerpColor(p.color('#eda454'),p.color('#9acb73'),(n-.5)*2);
    rect(130,333-filled,7,filled,color);
    if(view.reaction==='poison') {p.noFill();p.stroke('#e87c7c');p.strokeWeight(2);p.rect(123,236,21,104);}
  }
  function commands() {
    const combo=view.food.combo,size=26,gap=7,total=combo.length*(size+gap)-gap;
    const shake=!reduced&&view.reaction==='wrong'?Math.sin(clock*100)*3:0;
    combo.forEach((key,i)=>drawKey(p,key,320-total/2+i*(size+gap)+shake,312,size,{
      done:i<view.index,active:i===view.index&&view.phase==='ready',wrong:view.reaction==='wrong',forbidden:view.food.forbidden}));
    rect(260,302,120,3,'#282d34');
    rect(260,302,120*(view.itemLeft/view.foodSeconds),3,view.itemLeft<1?'#e07871':'#d4b87f');
    p.textAlign(p.CENTER,p.CENTER);p.textSize(10);p.noStroke();
    const feedback={wrong:'다시!',poison:'앗, 금지 음식!',success:'+10',discard:'버리기',timeout:'시간 초과'};
    if(feedback[view.reaction]) {p.fill(view.reaction==='success'?'#badd94':view.reaction==='discard'?'#a9c4d6':'#ef9b91');p.text(feedback[view.reaction],320,290);}
  }
  function legend() {
    Object.values(FOODS).forEach((food,i)=>{
      const y=165+i*24;drawFood(p,food.id,484,y+7,18);
      if(food.forbidden){
        drawKey(p,'down',504,y,15,{forbidden:true});drawKey(p,'right',550,y,15,{forbidden:true});
        p.noStroke();p.fill('#efb4a3');p.textAlign(p.LEFT,p.CENTER);p.textSize(9);p.text('×7',523,y+7);p.text('×1',569,y+7);
      }else food.combo.forEach((key,j)=>drawKey(p,key,504+j*19,y,15));
    });
  }
  return {
    start() { round=createFoodRound();sprites=makeGuineaSprites(p);view=round.snapshot();disposed=false;finished=false;publish(); },
    update(dt,input) {
      if(disposed||finished)return;
      clock+=dt;round.tick(dt);
      for(const key of input.commands??[])round.press(key);
      view=round.snapshot();publish();
      if(view.outcome){finished=true;onFinish({success:view.outcome==='success',score:view.eaten,reason:view.outcome==='success'?'볼이 빵빵해졌어요. 이제 출발해요!':'60초가 지났어요. 한 번 더 도전해요.'});}
    },
    draw() {
      p.background('#080a0d');p.noSmooth();belt();portrait();legend();
      if(view.phase!=='settle')drawFood(p,view.food.id,320,view.phase==='arrival'?183+(1-view.phaseLeft/.4)*31:214,25);
      const mood=view.reaction==='timeout'?'wrong':view.reaction;
      const active=view.reactionLeft>0&&['chew','success','wrong','poison'].includes(view.reaction);
      const wobble=!reduced&&active?Math.round(Math.sin(clock*(mood==='wrong'?95:70))*(mood==='wrong'?3:1.3)):0;
      const squash=!reduced&&active?Math.sin(clock*55)*1.2:0;
      p.image(sprites.backs[mood]??sprites.backs.neutral,288+wobble,233+squash,64,64-squash);
      commands();
      p.fill('#bac1c9');p.noStroke();p.textSize(12);p.textAlign(p.RIGHT,p.TOP);p.text(`${Math.ceil(view.roundLeft)}`,500,20);
      p.noFill();p.stroke('#7c8794');p.strokeWeight(1);p.circle(469,26,10);p.line(469,26,469,23);p.line(469,26,472,26);
    },
    dispose() { disposed=true;round?.dispose(); if(sprites){[...sprites.front,...Object.values(sprites.faces),...Object.values(sprites.backs)].forEach(g=>g.remove());sprites=null;} },
  };
}
