import { DIFFICULTY, FOODS, createFoodRound } from './round.js';
import { makeGuineaSprites, makeFoodBackdrop, drawCurtain, drawFood, drawKey } from './art.js';
import { LAYOUT as L } from './layout.js';
import { COLORS, TEXT } from '../../app/game-theme.js';
import { art } from '../../app/art.js';
import { sound } from '../../app/sound.js';

// 반응(round.js reaction) → 효과음. 음식 하나를 다 먹으면(success) 사각사각, 진행도 +10 소리는 app/sound-hooks.js가 냅니다.
// 게임 성공(진행도 100)은 "성공!" 순간에 game-clear로 따로 냅니다.
const REACTION_SOUND={chew:'key-correct',discard:'key-correct',wrong:'key-wrong',poison:'poison-hit',timeout:'food-miss'};
function cue(before,after){
  if(after.phase==='arrival'&&before.phase!=='arrival')sound.play('food-drop');
  if(after.feedbackSerial===before.feedbackSerial)return;
  if(after.reaction==='success')sound.play('eat-munch');
  else if(REACTION_SOUND[after.reaction])sound.play(REACTION_SOUND[after.reaction]);
}

// 게이지(초상화 오른쪽 세로 막대) = 진행도(round.js의 fullness, 옛 ENERGY 0→100).
// 성공하면 결과 팝업 없이 "성공!" 뒤 화면이 닫히고, 다음 복도 장면(games/hall)에서 이 게이지가 포만도로 옮겨 갑니다.
export const SUCCESS_SECONDS = { hold: .55, close: .45 };
export function createSeedGame({p,onFinish,report}) {
  let round,view,sprites,backdrop,clock=0,finished=false,disposed=false;
  let ending=null; // 성공 후 남은 연출 시간(초)
  const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rect=(x,y,w,h,c)=>{p.noStroke();p.fill(c);p.rect(x,y,w,h);};
  function publish() {
    report({seconds:view.roundLeft,progress:view.fullness/100,
      food:view.food.name,combo:view.food.combo,completed:view.index,phase:ending?'success':view.phase,reaction:view.reaction,progressValue:view.fullness});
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
    drawCurtain(p,{clock,phase:view.phase,phaseLeft:view.phaseLeft});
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
    const m=L.gauge;
    rect(m.x,m.y,m.w,m.h,'#b6b5a9');rect(m.x+2,m.y+2,m.w-4,m.h-4,'#262a30');
    const n=view.fullness/100,inner=m.h-8,filled=Math.round(inner*n);
    const color=n<.5?p.lerpColor(p.color(COLORS.danger),p.color(COLORS.warn),n*2):p.lerpColor(p.color(COLORS.warn),p.color(COLORS.ok),(n-.5)*2);
    rect(m.x+4,m.y+4+inner-filled,m.w-8,filled,color);
    if(view.reaction==='poison') {p.noFill();p.stroke('#e87c7c');p.strokeWeight(2);p.rect(m.x-2,m.y-2,m.w+4,m.h+4);}
    if(ending) {const k=.5+.5*Math.sin(ending.t*18);p.noFill();p.stroke(`rgba(255,243,196,${(.4+k*.6).toFixed(3)})`);p.strokeWeight(2);p.rect(m.x-2,m.y-2,m.w+4,m.h+4);p.noStroke();} // 꽉 찬 게이지 반짝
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
    const {right,y,size,iconX,iconR}=L.timer,left=Math.ceil(view.roundLeft),ink=left<=10?'#a8392c':'#3b2e25';
    p.fill(ink);p.noStroke();p.textSize(size);p.textAlign(p.RIGHT,p.CENTER);p.text(`${left}`,right,y-1);
    p.noFill();p.stroke(ink);p.strokeWeight(2);p.circle(iconX,y,iconR*2);p.line(iconX,y,iconX,y-iconR+4);p.line(iconX,y,iconX+iconR-4,y);
  }
  // 배경·벨트·배출구(UI 없음)
  function scene() {p.background(COLORS.void);p.noSmooth();p.image(backdrop,0,0,640,L.backdrop.h);belt();}
  return {
    // UI 없는 장면(안내 팝업 뒤 배경): 배경·벨트·배출구와 기니 뒷모습. 초상화·게이지·키·조합표·타이머는 빼요.
    drawScene() {scene();const gn=L.guinea;p.image(sprites.backs.neutral,gn.x,gn.y,gn.size,gn.size);},
    start() { round=createFoodRound();sprites=makeGuineaSprites(p);backdrop=makeFoodBackdrop(p,Object.keys(FOODS),{h:L.backdrop.h,wallY:L.wall.y,wallH:L.wall.h,food:L.food.size});view=round.snapshot();disposed=false;finished=false;publish(); },
    update(dt,input) {
      if(disposed||finished)return;
      if(ending){ending.t+=dt;publish();if(ending.t>=SUCCESS_SECONDS.hold+SUCCESS_SECONDS.close){finished=true;onFinish({success:true,score:view.eaten,reason:'볼이 빵빵해졌어요. 이제 출발해요!'});}return;}
      clock+=dt;round.tick(dt);
      for(const key of input.commands??[])round.press(key);
      const before=view;view=round.snapshot();cue(before,view);publish();
      if(view.outcome==='success'){ending={t:0};sound.play('game-clear',{delay:.3});} // 결과 팝업 대신 짧은 성공 연출
      else if(view.outcome){finished=true;onFinish({success:false,score:view.eaten,reason:'60초가 지났어요. 한 번 더 도전해요.'});}
    },
    draw() {
      scene();portrait();legend();
      const fd=L.food;
      if(view.phase!=='settle')drawFood(p,view.food.id,320,view.phase==='arrival'?fd.arriveFrom+(1-view.phaseLeft/.4)*(fd.restY-fd.arriveFrom):fd.restY,fd.size);
      const mood=view.reaction==='timeout'?'wrong':view.reaction;
      const active=view.reactionLeft>0&&['chew','success','wrong','poison'].includes(view.reaction);
      const wobble=!reduced&&active?Math.round(Math.sin(clock*(mood==='wrong'?95:70))*(mood==='wrong'?3:1.3)):0;
      const squash=!reduced&&active?Math.sin(clock*55)*1.2:0;
      const gn=L.guinea;
      p.image(sprites.backs[mood]??sprites.backs.neutral,gn.x+wobble,gn.y+squash,gn.size,gn.size-squash);
      commands();timer();
      if(ending){ // "성공!" → 화면 닫힘
        const a=Math.min(1,ending.t/.15)*255;p.noStroke();p.fill(23,22,27,a);p.rect(266,180,108,34);p.fill(20,22,28,a);p.rect(268,182,104,30);p.fill(186,221,148,a);p.rect(268,182,104,2);p.textAlign(p.CENTER,p.CENTER);p.textSize(20);p.text('성공!',320,198);
        const close=Math.max(0,Math.min(1,(ending.t-SUCCESS_SECONDS.hold)/SUCCESS_SECONDS.close));
        if(close>0){const ctx=p.drawingContext;ctx.save();ctx.globalAlpha=close;ctx.fillStyle=COLORS.void;ctx.fillRect(0,0,640,360);ctx.restore();}
      }
    },
    dispose() { disposed=true;round?.dispose(); const shared=new Set(Object.values(art.food)); if(!shared.has(backdrop))backdrop?.remove?.();backdrop=null; if(sprites){[...sprites.front,...Object.values(sprites.faces),...Object.values(sprites.backs)].forEach(g=>{if(!shared.has(g))g.remove?.();});sprites=null;} },
  };
}
