import { DIFFICULTY, FOODS, createFoodRound } from './round.js';
import { makeGuineaSprites, makeFoodBackdrop, drawFood, drawKey } from './art.js';
import { LAYOUT as L } from './layout.js';
import { COLORS, TEXT } from '../../app/game-theme.js';
import { art } from '../../app/art.js';
import { drawGauge, progressColor, SATIETY_COLOR } from '../../app/gauge.js';
import { SATIETY } from '../../app/satiety.js';
import { createSatietyRush } from './celebrate.js';

// 진행도 = 이 게임 안의 성공 진행(round.js의 fullness, 옛 ENERGY 0→100). 포만도 = 흐름 전체가 함께 쓰는 값(app/satiety.js).
export function createSeedGame({p,onFinish,report,satiety:startSatiety=SATIETY.start,step={}}) {
  let round,view,sprites,backdrop,clock=0,finished=false,disposed=false;
  let rush=null; // 성공 연출(celebrate.js). 있으면 게임 입력을 멈추고 연출만 진행합니다.
  const satietyGoal=step.satietyOnSuccess??SATIETY.full;
  const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rect=(x,y,w,h,c)=>{p.noStroke();p.fill(c);p.rect(x,y,w,h);};
  const satietyNow=()=>rush?rush.satiety:startSatiety;
  function publish() {
    report({label:'진행도',value:`${view.fullness} / 100`,seconds:view.roundLeft,progress:view.fullness/100,
      food:view.food.name,combo:view.food.combo,completed:view.index,phase:rush?'celebrate':view.phase,reaction:view.reaction,progressValue:view.fullness,satiety:satietyNow()});
  }
  // 왼쪽 위 게이지 두 줄: 진행도(위) · 포만도(아래). 자리는 layout.js의 gauges.
  function gauges() {
    const g=L.gauges,n=view.fullness/100;
    drawGauge(p,{x:g.x,y:g.progressY,w:g.w,label:'진행도',value:n,color:progressColor(p,n),text:`${view.fullness}`,warn:view.reaction==='poison'});
    drawGauge(p,{x:g.x,y:g.satietyY,w:g.w,label:'포만도',value:satietyNow()/100,color:SATIETY_COLOR,glow:rush?.glow??0});
  }
  // 현서 그림: 가로 벨트 48×57(코드 32×38), 세로 벨트 66×24(코드 44×16), 배출구 129×81(코드 86×54)를 이어 붙여 움직입니다.
  function beltArt(speed) {
    const {y,h}=L.belt,c=L.chute,g=L.gate,a=art.food,tw=32,th=16;
    for(let x=-tw+speed%tw;x<640;x+=tw)p.image(a.beltH,Math.round(x),y,tw,h);
    const ctx=p.drawingContext;ctx.save();ctx.beginPath();ctx.rect(c.x,c.y,c.w,c.h);ctx.clip();
    for(let yy=c.y-th+speed%th;yy<c.y+c.h;yy+=th)p.image(a.beltV,c.x,Math.round(yy),c.w,th);
    ctx.restore();
    const ids=Object.keys(FOODS);
    for(let i=0;i<8;i++){const x=(i*94+clock*28*DIFFICULTY)%752-56;drawFood(p,ids[i%7],x,L.belt.foodY,L.food.size);}
    p.image(a.gate,g.x,g.y,g.w,g.h);
  }
  function belt() {
    const {y,h}=L.belt,speed=clock*35*DIFFICULTY;
    if(art.food.beltH&&art.food.beltV&&art.food.gate)return beltArt(speed);
    rect(0,y,640,h,'#343940');rect(0,y+2,640,3,'#b0b4b8');rect(0,y+h-5,640,4,'#969da3');
    for(let x=-22+speed%22;x<650;x+=22)rect(x,y+6,2,h-12,'#191e25');
    const c=L.chute;
    rect(c.x-4,c.y,c.w+8,c.h,'#91979a');rect(c.x,c.y,c.w,c.h,'#333941');
    for(let yy=c.y+speed%14;yy<c.y+c.h-2;yy+=14)rect(c.x+1,yy,c.w-2,2,'#1b2026');
    for(let x=12;x<640;x+=55){rect(x,y+h-1,7,5,'#858a8e');rect(x+2,y+h,3,2,'#242b32');}
    // 음식은 화면 밖에서 지나오며 중앙 배출구에서는 하나씩만 나옵니다.
    const ids=Object.keys(FOODS);
    for(let i=0;i<8;i++){const x=(i*94+clock*28*DIFFICULTY)%752-56;drawFood(p,ids[i%7],x,L.belt.foodY,L.food.size);}
    const g=L.gate,gx=g.x,gy=g.y;
    rect(gx+6,gy+9,74,42,'#776658');rect(gx+12,gy+15,62,36,'#b19a7c');rect(gx+21,gy+19,44,32,'#11151b');
    rect(gx,gy,86,11,'#e4c99c');
    for(let x=gx+3;x<gx+83;x+=16)rect(x,gy,8,11,'#a66e50');
    rect(gx+2,gy+11,6,40,'#d4b98c');rect(gx+78,gy+11,6,40,'#d4b98c');
    rect(gx+20,gy+50,46,4,'#e2c797');
  }
  // 반응별 움직임(동작 줄이기 설정이면 멈춤). dx·dy는 위치, sx·sy는 가로·세로 배율.
  function motion() {
    const still={dx:0,dy:0,sx:1,sy:1};
    if(reduced||!(view.reactionLeft>0))return still;
    const t=clock,r=view.reaction==='timeout'?'wrong':view.reaction;
    if(r==='chew'){const n=Math.abs(Math.sin(t*48));return {dx:Math.sin(t*31)*1,dy:n*2.5,sx:1+n*.05,sy:1-n*.06};}
    if(r==='success')return {dx:0,dy:-Math.abs(Math.sin(t*18))*6,sx:1,sy:1};
    if(r==='wrong')return {dx:Math.round(Math.sin(t*95)*4),dy:0,sx:1,sy:1};
    if(r==='poison')return {dx:Math.round(Math.sin(t*120)*2),dy:1,sx:1.02,sy:.97};
    return still;
  }
  function portrait() {
    const bad=view.reaction==='wrong'||view.reaction==='poison'||view.reaction==='timeout';
    const mood=view.reaction==='timeout'?'wrong':view.reaction;
    const face=sprites.faces[mood]??sprites.front[view.fullness>=70?2:view.fullness>=35?1:0];
    const f=L.face,b=f.border;
    rect(f.x,f.y,f.size,f.size,bad?'#d2746d':'#d9bd8d');rect(f.x+b,f.y+b,f.inner,f.inner,'#14161c');
    // 정면 얼굴도 뒷모습과 같이 움직입니다: 먹을 때 오물오물(볼이 부풀며 위아래로 갉작), 틀리면 도리도리, 성공하면 폴짝.
    const mv=motion(),ctx=p.drawingContext,w=f.inner*mv.sx,h=f.inner*mv.sy;
    ctx.save();ctx.beginPath();ctx.rect(f.x+b,f.y+b,f.inner,f.inner);ctx.clip(); // 액자 밖으로 나가지 않게
    p.image(face,Math.round(f.x+b+(f.inner-w)/2+mv.dx),Math.round(f.y+b+f.inner-h+mv.dy),w,h);
    ctx.restore();
  }
  function commands() {
    const combo=view.food.combo,{size,gap,y}=L.keys,total=combo.length*(size+gap)-gap;
    const shake=!reduced&&view.reaction==='wrong'?Math.sin(clock*100)*3:0;
    combo.forEach((key,i)=>drawKey(p,key,Math.round(320-total/2+i*(size+gap)+shake),y,size,{
      done:i<view.index,active:i===view.index&&view.phase==='ready',wrong:view.reaction==='wrong',forbidden:view.food.forbidden}));
    const bar=L.itemBar;
    rect(bar.x,bar.y,bar.w,bar.h,'#282d34');
    rect(bar.x,bar.y,bar.w*(view.itemLeft/view.foodSeconds),bar.h,view.itemLeft<1?'#e07871':'#d4b87f');
    p.textAlign(p.LEFT,p.CENTER);p.textSize(TEXT.body);p.noStroke();
    const feedback={wrong:'놓쳤어요!',poison:'앗, 금지 음식!',success:'+10',discard:'버리기',timeout:'시간 초과'};
    if(feedback[view.reaction]) {p.fill(view.reaction==='success'?'#badd94':view.reaction==='discard'?'#a9c4d6':'#ef9b91');p.text(feedback[view.reaction],L.feedback.x,L.feedback.y);}
  }
  function legend() {
    const g=L.legend;
    Object.values(FOODS).forEach((food,i)=>{
      const y=g.y+i*g.row;drawFood(p,food.id,g.x+g.icon/2,y+g.icon/2,g.icon);
      if(food.forbidden){
        drawKey(p,'down',g.keyX,y,g.key,{forbidden:true});drawKey(p,'right',g.keyX+42,y,g.key,{forbidden:true});
        p.noStroke();p.fill('#efb4a3');p.textAlign(p.LEFT,p.CENTER);p.textSize(TEXT.small);p.text('×7',g.keyX+g.key+4,y+g.key/2);p.text('×1',g.keyX+42+g.key+4,y+g.key/2);
      }else food.combo.forEach((key,j)=>drawKey(p,key,g.keyX+j*g.keyStep,y,g.key));
    });
  }
  function timer() {
    const {right,y}=L.timer;
    p.fill('#3b2e25');p.noStroke();p.textSize(TEXT.body);p.textAlign(p.RIGHT,p.CENTER);p.text(`${Math.ceil(view.roundLeft)}`,right,y);
    p.noFill();p.stroke('#5a4636');p.strokeWeight(1);p.circle(right-31,y,10);p.line(right-31,y,right-31,y-3);p.line(right-31,y,right-28,y);
  }
  return {
    start() { round=createFoodRound();sprites=makeGuineaSprites(p);backdrop=makeFoodBackdrop(p,Object.keys(FOODS),{h:L.backdrop.h,wallY:L.wall.y,wallH:L.wall.h,food:L.food.size});view=round.snapshot();disposed=false;finished=false;publish(); },
    update(dt,input) {
      if(disposed||finished)return;
      if(rush){rush.update(dt);publish();if(rush.done){finished=true;onFinish({success:true,score:view.eaten,reason:'볼이 빵빵해졌어요. 이제 출발해요!'});}return;}
      clock+=dt;round.tick(dt);
      for(const key of input.commands??[])round.press(key);
      view=round.snapshot();publish();
      if(view.outcome==='success'){rush=createSatietyRush({from:startSatiety,to:satietyGoal,gauge:{x:L.gauges.x,y:L.gauges.satietyY,w:L.gauges.w},reduced});} // 결과 팝업 대신 성공 연출
      else if(view.outcome){finished=true;onFinish({success:false,score:view.eaten,reason:'60초가 지났어요. 한 번 더 도전해요.'});}
    },
    draw() {
      p.background(COLORS.void);p.noSmooth();p.image(backdrop,0,0,640,L.backdrop.h);belt();portrait();legend();
      const fd=L.food;
      if(view.phase!=='settle')drawFood(p,view.food.id,320,view.phase==='arrival'?fd.arriveFrom+(1-view.phaseLeft/.4)*(fd.restY-fd.arriveFrom):fd.restY,fd.size);
      const mood=view.reaction==='timeout'?'wrong':view.reaction;
      const active=view.reactionLeft>0&&['chew','success','wrong','poison'].includes(view.reaction);
      const wobble=!reduced&&active?Math.round(Math.sin(clock*(mood==='wrong'?95:70))*(mood==='wrong'?3:1.3)):0;
      const squash=!reduced&&active?Math.sin(clock*55)*1.2:0;
      const gn=L.guinea;
      p.image(sprites.backs[mood]??sprites.backs.neutral,gn.x+wobble,gn.y+squash,gn.size,gn.size-squash);
      commands();timer();gauges();
      if(rush)rush.draw(p,gauges);
    },
    dispose() { disposed=true;round?.dispose(); const shared=new Set(Object.values(art.food)); if(!shared.has(backdrop))backdrop?.remove?.();backdrop=null; if(sprites){[...sprites.front,...Object.values(sprites.faces),...Object.values(sprites.backs)].forEach(g=>{if(!shared.has(g))g.remove?.();});sprites=null;} },
  };
}
