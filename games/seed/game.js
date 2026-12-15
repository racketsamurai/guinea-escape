import { FOODS, HARD_FOODS, HARD, hardFoodSeconds, createFoodRound, ROUND_SECONDS, DISCARD_COUNT } from './round.js';
import { makeGuineaSprites, makeFoodBackdrop, drawMenuFood, drawKey, drawFoodGauge } from './art.js';
import { drawServingMachine } from './serving-art.js';
import { portraitState, portraitPose } from './presentation.js';
import { LAYOUT as L } from './layout.js';
import { COLORS, TEXT } from '../../app/game-theme.js';
import { art } from '../../app/art.js';
import { sound } from '../../app/sound.js';

// 반응(round.js reaction) → 효과음. 음식 하나를 다 먹으면(success) 사각사각, 진행도 +20 소리는 app/sound-hooks.js가 냅니다.
// 게임 성공(진행도 100)은 "성공!" 순간에 game-clear로 따로 냅니다.
const REACTION_SOUND={chew:'key-correct',discard:'key-correct',wrong:'key-wrong',poison:'poison-hit',timeout:'food-miss'};
function cue(before,after){
  if(after.servingIndex!==before.servingIndex)sound.play('food-drop');
  if(after.feedbackSerial===before.feedbackSerial)return;
  if(after.reaction==='success')sound.play('eat-munch');
  else if(REACTION_SOUND[after.reaction])sound.play(REACTION_SOUND[after.reaction]);
}

// 게이지(초상화 오른쪽 세로 막대) = 진행도(round.js의 fullness, 옛 ENERGY 0→100).
// 성공하면 결과 팝업 없이 "성공!" 뒤 화면이 닫히고, 다음 복도 장면(games/hall)에서 이 게이지가 포만도로 옮겨 갑니다.
export const SUCCESS_SECONDS = { hold: .55, close: .45 };
// mode: 'hard' = 엔딩 뒤 '게임 즐기기'의 하드 모드(round.js HARD). 처음 틀리면 "끝!"을 잠깐 보여 주고
// onFinish({ success: true, score: 먹은 음식 + 버린 금지 음식 개수, hard: true })로 끝납니다.
export const HARD_OVER_SECONDS = 1.3;
export function createSeedGame({p,onFinish,report,satiety=20,mode='story'}) {
  const hard=mode==='hard',foods=hard?HARD_FOODS:FOODS;
  let round,view,sprites,backdrop,clock=0,finished=false,disposed=false;
  let ending=null; // 성공 후 남은 연출 시간(초)
  const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rect=(x,y,w,h,c)=>{p.noStroke();p.fill(c);p.rect(x,y,w,h);};
  function publish() {
    report({seconds:view.roundLeft,progress:view.fullness/100,satiety,
      food:view.food.name,foodId:view.food.id,upcoming:view.upcoming.map((f)=>f.id),servingIndex:view.servingIndex,
      combo:view.food.combo,completed:view.index,phase:ending?'success':view.phase,reaction:view.reaction,progressValue:view.fullness});
  }
  function portrait() {
    const bad=view.reactionLeft>0&&['wrong','poison','timeout'].includes(view.reaction);
    const state=portraitState(view,reduced?0:clock);
    const face=sprites.faces[state]??sprites.front[state.startsWith('full-')?Number(state.at(-1)):view.fullness>=70?2:view.fullness>=35?1:0];
    const f=L.face,b=f.border;
    if(art.food['portrait-bg'])p.image(art.food['portrait-bg'],f.x,f.y,f.size,f.size);
    else {rect(f.x,f.y,f.size,f.size,'#825530');rect(f.x+b,f.y+b,f.inner,f.inner,'#ead6b2');}
    // 상반신을 낮추고 몸만 작게 움직입니다. 머리 위 공간과 창턱 아래 여분을 항상 확보합니다.
    const pose=portraitPose(view,clock,reduced,f.inner),body=pose.body,ctx=p.drawingContext;
    const origin={x:f.x+b,y:f.y+b-2};
    ctx.save();ctx.beginPath();ctx.rect(f.x+b+2,f.y+b+2,f.inner-4,f.inner-3);ctx.clip(); // 액자·창턱을 가리지 않게
    p.image(face,Math.round(origin.x+body.x),Math.round(origin.y+body.y),body.w,body.h);
    const paws=sprites.front[0],sourceX=(paws.width??144)/144,sourceY=(paws.height??144)/144;
    for(const paw of pose.paws)p.image(paws,Math.round(origin.x+paw.x),Math.round(origin.y+paw.y),paw.w,paw.h,paw.sx*sourceX,paw.sy*sourceY,paw.sw*sourceX,paw.sh*sourceY);
    ctx.restore();
    // 앞발이 닿는 아래 창턱은 몸보다 앞에 그립니다.
    rect(f.x+2,f.y+f.size-4,f.size-4,2,'#d0a36b');rect(f.x+2,f.y+f.size-2,f.size-4,2,'#75472c');
    if(bad){p.noFill();p.stroke('#d2746d');p.strokeWeight(2);p.rect(f.x+1,f.y+1,f.size-2,f.size-2);p.noStroke();}
    const m=L.gauge;
    drawFoodGauge(p,view.fullness);
    if(view.reaction==='poison') {p.noFill();p.stroke('#e87c7c');p.strokeWeight(2);p.rect(m.x-2,m.y-2,m.w+4,m.h+4);}
    if(ending) {const k=.5+.5*Math.sin(ending.t*18);p.noFill();p.stroke(`rgba(255,243,196,${(.4+k*.6).toFixed(3)})`);p.strokeWeight(2);p.rect(m.x-2,m.y-2,m.w+4,m.h+4);p.noStroke();} // 꽉 찬 게이지 반짝
  }
  function commands() {
    const combo=view.food.combo,{size,gap,y}=L.keys,total=combo.length*(size+gap)-gap;
    const shake=!reduced&&view.reaction==='wrong'?Math.sin(clock*100)*3:0;
    combo.forEach((key,i)=>drawKey(p,key,Math.round(320-total/2+i*(size+gap)+shake),y,size,{
      done:i<view.index,active:i===view.index&&view.phase==='ready',wrong:view.reaction==='wrong',forbidden:view.food.forbidden}));
    const bar=L.itemBar;
    if(view.phase==='ready'){ // 음식이 나와 있는 동안만(나오는 중·정리 중에는 시간이 안 흘러서 숨김)
      rect(bar.x,bar.y,bar.w,bar.h,'#282d34');
      rect(bar.x,bar.y,bar.w*(view.itemLeft/view.foodSeconds),bar.h,view.itemLeft<1?'#e07871':'#d4b87f');
    }
    p.textAlign(p.LEFT,p.CENTER);p.textSize(TEXT.body);p.noStroke();
    const feedback={wrong:'놓쳤어요!',poison:'앗, 금지 음식!',success:hard?'+1':'+10',discard:hard?'버리기 +1':'버리기',timeout:'시간 초과'};
    if(feedback[view.reaction]) {p.fill(view.reaction==='success'?'#badd94':view.reaction==='discard'?'#a9c4d6':'#ef9b91');p.text(feedback[view.reaction],L.feedback.x,L.feedback.y);}
  }
  function legend() {
    const g=L.legend;
    Object.values(foods).forEach((food,i)=>{
      const y=g.y+i*g.row;drawMenuFood(p,food,g.x+g.icon/2,y+g.icon/2,g.icon);
      if(food.forbidden&&hard){ // 하드 모드 금지 음식: ↓ ×7 → →
        const downs=HARD.discard.filter((k)=>k==='down').length;
        drawKey(p,'down',g.keyX,y,g.key,{forbidden:true});
        p.noStroke();p.fill('#efb4a3');p.textAlign(p.LEFT,p.CENTER);p.textSize(TEXT.small);p.text(`×${downs}`,g.keyX+g.key+3,y+g.key/2);
        drawKey(p,'right',g.keyX+g.key+26,y,g.key,{forbidden:true});
      }else if(food.forbidden){ // 금지 음식: ↓ × 5
        drawKey(p,'down',g.keyX,y,g.key,{forbidden:true});
        p.noStroke();p.fill('#efb4a3');p.textAlign(p.LEFT,p.CENTER);p.textSize(TEXT.small);p.text(`×${DISCARD_COUNT} 버리기`,g.keyX+g.key+4,y+g.key/2);
      }else food.combo.forEach((key,j)=>drawKey(p,key,g.keyX+j*g.keyStep,y,g.key));
    });
  }
  function timer() {
    const {right,y,size,iconX,iconR}=L.timer,left=Math.ceil(view.roundLeft),ink=left<=10?'#a8392c':'#3b2e25';
    p.fill(ink);p.noStroke();p.textSize(size);p.textAlign(p.RIGHT,p.CENTER);p.text(`${left}`,right,y-1);
    p.noFill();p.stroke(ink);p.strokeWeight(2);p.circle(iconX,y,iconR*2);p.line(iconX,y,iconX,y-iconR+4);p.line(iconX,y,iconX+iconR-4,y);
  }
  // 하드 모드 기록판(왼쪽 위): 지금까지 성공한 개수 + 지금 음식 하나 제한시간(5개마다 빨라짐)
  function hardCounter() {
    rect(8,8,124,50,'#17161b');rect(10,10,120,46,'#2b2430');rect(10,10,120,2,'#e8bc6c');
    p.noStroke();p.textAlign(p.LEFT,p.CENTER);p.textSize(TEXT.small);p.fill('#e8bc6c');p.text('먹이 게임 HARD',16,20);
    p.textSize(TEXT.body);p.fill('#fff0d2');p.text(`성공 ${view.cleared}개`,16,35);
    p.textSize(TEXT.small);p.fill('#c8b8a6');p.text(`하나에 ${view.foodSeconds.toFixed(1)}초`,16,49);
  }
  // 배경·벨트·배출구(UI 없음)
  function scene() {p.background(COLORS.void);p.noSmooth();p.image(backdrop,0,0,640,L.backdrop.h);drawServingMachine(p,view,{clock,reduced});}
  return {
    // UI 없는 장면(안내 팝업 뒤 배경): 배경·벨트·배출구와 기니 뒷모습. 초상화·게이지·키·조합표·타이머는 빼요.
    drawScene() {scene();const gn=L.guinea;p.image(sprites.backs.neutral,gn.x,gn.y,gn.size,gn.size);},
    start() { round=hard?createFoodRound({foods,foodSeconds:HARD.foodSeconds,endless:true,speedUp:hardFoodSeconds}):createFoodRound();sprites=makeGuineaSprites(p);backdrop=makeFoodBackdrop(p,Object.keys(FOODS),{h:L.backdrop.h,wallY:L.wall.y,wallH:L.wall.h,food:L.food.size});view=round.snapshot();disposed=false;finished=false;publish(); },
    update(dt,input) {
      if(disposed||finished)return;
      if(ending?.over){ending.t+=dt;publish();if(ending.t>=HARD_OVER_SECONDS){finished=true;onFinish({success:true,score:view.cleared,hard:true,reason:`${view.cleared}개 성공!`});}return;}
      if(ending){ending.t+=dt;publish();if(ending.t>=SUCCESS_SECONDS.hold+SUCCESS_SECONDS.close){finished=true;onFinish({success:true,score:view.eaten,reason:'볼이 빵빵해졌어요. 이제 출발해요!'});}return;}
      clock+=dt;round.tick(dt);
      for(const key of input.commands??[])round.press(key);
      const before=view;view=round.snapshot();cue(before,view);publish();
      if(view.outcome==='over'){ending={t:0,over:true};sound.play('game-fail',{delay:.2});} // 하드 모드: 처음 틀린 순간 끝
      else if(view.outcome==='success'){ending={t:0};sound.play('game-clear',{delay:.3});} // 결과 팝업 대신 짧은 성공 연출
      else if(view.outcome){finished=true;onFinish({success:false,score:view.eaten,reason:`${ROUND_SECONDS}초가 지났어요. 한 번 더 도전해요.`});}
    },
    draw() {
      scene();portrait();legend();
      const mood=view.reaction==='timeout'?'wrong':view.reaction;
      const active=view.reactionLeft>0&&['chew','success','wrong','poison'].includes(view.reaction);
      const wobble=!reduced&&active?Math.round(Math.sin(clock*(mood==='wrong'?95:70))*(mood==='wrong'?3:1.3)):0;
      const squash=!reduced&&active?Math.sin(clock*55)*1.2:0;
      const gn=L.guinea;
      p.image(sprites.backs[mood]??sprites.backs.neutral,gn.x+wobble,gn.y+squash,gn.size,gn.size-squash);
      commands(); // 남은 시간은 왼쪽 위 공통 상태표(app/gauge.js)에 나옴
      if(hard)hardCounter();
      if(ending?.over){ // 하드 모드 끝: "끝!" + 기록
        const a=Math.min(1,ending.t/.15)*255;p.noStroke();p.fill(23,22,27,a);p.rect(240,176,160,44);p.fill(20,22,28,a);p.rect(242,178,156,40);p.fill(239,155,145,a);p.rect(242,178,156,2);
        p.textAlign(p.CENTER,p.CENTER);p.textSize(20);p.text('끝!',320,192);p.textSize(TEXT.small);p.fill(255,240,210,a);p.text(`${view.cleared}개 성공`,320,208);
      }
      else if(ending){ // "성공!" → 화면 닫힘
        const a=Math.min(1,ending.t/.15)*255;p.noStroke();p.fill(23,22,27,a);p.rect(266,180,108,34);p.fill(20,22,28,a);p.rect(268,182,104,30);p.fill(186,221,148,a);p.rect(268,182,104,2);p.textAlign(p.CENTER,p.CENTER);p.textSize(20);p.text('성공!',320,198);
        const close=Math.max(0,Math.min(1,(ending.t-SUCCESS_SECONDS.hold)/SUCCESS_SECONDS.close));
        if(close>0){const ctx=p.drawingContext;ctx.save();ctx.globalAlpha=close;ctx.fillStyle=COLORS.void;ctx.fillRect(0,0,640,360);ctx.restore();}
      }
    },
    dispose() { disposed=true;round?.dispose(); const shared=new Set(Object.values(art.food)); if(!shared.has(backdrop))backdrop?.remove?.();backdrop=null; if(sprites){[...sprites.front,...Object.values(sprites.faces),...Object.values(sprites.backs)].forEach(g=>{if(!shared.has(g))g?.remove?.();});sprites=null;} },
  };
}
