// 게임 규칙만 관리합니다. 그림은 art.js에서 교체합니다.
export const DIFFICULTY = 1.69; // 1.3 × 1.3 (기존 3초 기준 1.69배 빠름)
export const FOOD_SECONDS = 3 / DIFFICULTY;
export const FOODS = {
  hay: { id:'hay', name:'건초', combo:['left','up','right'] },
  pepper: { id:'pepper', name:'파프리카', combo:['up','right','down','left'] },
  cucumber: { id:'cucumber', name:'오이', combo:['right','up','left','down'] },
  vitamin: { id:'vitamin', name:'비타민C', combo:['up','left','down','right','up'] },
  bokchoy: { id:'bokchoy', name:'청경채', combo:['left','down','right','up'] },
  chocolate: { id:'chocolate', name:'초콜릿', combo:[...Array(7).fill('down'),'right'], forbidden:true },
  seed: { id:'seed', name:'해바라기씨', combo:[...Array(7).fill('down'),'right'], forbidden:true },
};
// 진행도 점수: 먹으면 +20, 틀리거나 시간 초과 -10, 금지 음식 버리기 실패 -30. 0 아래로는 안 내려감(10·20에서 -30이면 0).
export const SCORE = { eat: 20, miss: 10, poison: 30 };
export const ARROWS ={left:'←', up:'↑', right:'→', down:'↓'};
export const SERVING_SECONDS = .4;

export function createFoodRound({nextFood, initialFullness=0, foodSeconds=FOOD_SECONDS, roundSeconds=60, random=Math.random}={}) {
  let bag = ['hay','pepper','cucumber','chocolate','vitamin','bokchoy','seed'];
  function drawFood() {
    if (!bag.length) bag = Object.keys(FOODS).sort(() => random()-.5);
    return FOODS[bag.shift()];
  }
  const draw = nextFood ?? drawFood;
  // 벨트에 보이는 네 음식이 바로 다음 출제 목록입니다. snapshot/draw는 난수를 소비하지 않습니다.
  let food=draw();
  const upcoming=Array.from({length:4},()=>draw());
  let servingIndex=0, fullness=initialFullness, index=0, phase='arrival', phaseLeft=SERVING_SECONDS;
  let elapsed=0, itemLeft=foodSeconds, reaction='neutral', reactionLeft=0;
  let outcome=null, disposed=false, eaten=0, streak=0, lastKey=null, feedbackSerial=0;
  function react(type) { reaction=type; reactionLeft=type==='chew'?.14:.42; feedbackSerial++; }
  function settle(type) {
    react(type); index=0; phase='settle'; phaseLeft=.35;
    if(fullness>=100) { fullness=100; outcome='success'; }
  }
  return {
    press(key) {
      if(disposed || outcome || phase!=='ready' || !ARROWS[key]) return;
      lastKey=key;
      if(key!==food.combo[index]) {
        if(food.forbidden) { fullness=Math.max(0,fullness-SCORE.poison); streak=0; settle('poison'); } // 금지 음식 버리기 실패 -30(0 아래로는 안 내려감)
        else { fullness=Math.max(0,fullness-SCORE.miss); streak=0; settle('wrong'); } // 틀리면 -10, 이 음식은 놓치고 다음 음식으로(전체 시간은 계속 흐름)
      }
      else {
        index++; react('chew');
        if(index===food.combo.length) {
          if(food.forbidden) settle('discard');
          else { fullness+=SCORE.eat; eaten++; streak++; settle('success'); }
        }
      }
    },
    tick(dt) {
      if(disposed || outcome || !Number.isFinite(dt) || dt<=0) return;
      const duration=Math.min(dt,Math.max(0,roundSeconds-elapsed));
      elapsed+=duration;
      reactionLeft=Math.max(0,reactionLeft-duration);
      if(!reactionLeft) reaction='neutral';
      let remaining=duration;
      while(remaining>1e-8 && !outcome) {
        const span=Math.min(remaining, phase==='ready'?itemLeft:phaseLeft);
        remaining-=span;
        if(phase==='ready') {
          itemLeft=Math.max(0,itemLeft-span);
          if(itemLeft<1e-8) { fullness=Math.max(0,fullness-SCORE.miss); streak=0; settle('timeout'); }
        } else {
          phaseLeft=Math.max(0,phaseLeft-span);
          if(phaseLeft<1e-8) {
            if(phase==='settle') {
              food=upcoming.shift(); upcoming.push(draw()); servingIndex++;
              phase='arrival'; phaseLeft=SERVING_SECONDS; index=0; lastKey=null; itemLeft=foodSeconds;
            }
            else { phase='ready'; itemLeft=foodSeconds; }
          }
        }
      }
      if(elapsed>=roundSeconds && !outcome) outcome='failure';
    },
    snapshot() { return {food,upcoming:[...upcoming],servingIndex,fullness,index,phase,phaseLeft,itemLeft,foodSeconds,elapsed,roundLeft:Math.max(0,roundSeconds-elapsed),reaction,reactionLeft,outcome,eaten,streak,lastKey,feedbackSerial}; },
    dispose() { disposed=true; },
  };
}
