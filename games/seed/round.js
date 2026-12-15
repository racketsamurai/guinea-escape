// 게임 규칙만 관리합니다. 그림은 art.js에서 교체합니다.
// 12/12 플레이 테스트 반영: 음식 하나 1.8초 → 2.5초, 전체 60초 → 120초, 금지 음식 버리기 ↓×7 → → ↓×5
export const FOOD_SECONDS = 2.5;
export const ROUND_SECONDS = 120;
export const DISCARD_COUNT = 5; // 금지 음식은 ↓를 이만큼 눌러 버림
export const FOODS = {
  hay: { id:'hay', name:'건초', combo:['left','up','right'] },
  pepper: { id:'pepper', name:'파프리카', combo:['up','right','down','left'] },
  cucumber: { id:'cucumber', name:'오이', combo:['right','up','left','down'] },
  vitamin: { id:'vitamin', name:'비타민C', combo:['up','left','down','right','up'] },
  bokchoy: { id:'bokchoy', name:'청경채', combo:['left','down','right','up'] },
  chocolate: { id:'chocolate', name:'초콜릿', combo:Array(DISCARD_COUNT).fill('down'), forbidden:true },
  seed: { id:'seed', name:'해바라기씨', combo:Array(DISCARD_COUNT).fill('down'), forbidden:true },
};
// 진행도 점수(12/12 2차 피드백: 게이지가 천천히 차게): 먹으면 +10, 틀리거나 시간 초과·금지 음식 버리기 실패 -10. 0 아래로는 안 내려감.
export const SCORE = { eat: 10, miss: 10, poison: 10 };
// 하드 모드(엔딩 뒤 '게임하기'): 음식 하나 1.8초에서 시작해 5개 성공할 때마다 0.1초씩 줄어듦(1.0초에서 멈춤, 12/15).
// 금지 음식은 ↓ 7번 + → 1번. 한 번이라도 틀리면(틀린 키·시간 초과·금지 음식 실패) 끝.
// 기록 = 먹은 음식 + 버린 금지 음식 개수(cleared). 5개 셀 때도 이 개수를 씀.
export const HARD = { foodSeconds: 1.8, speedEvery: 5, speedStep: .1, minSeconds: 1, discard: [...Array(7).fill('down'), 'right'] };
// 지금까지 cleared개 성공했을 때 음식 하나 제한시간(초)
export const hardFoodSeconds = (cleared) => Math.max(HARD.minSeconds, Math.round((HARD.foodSeconds - Math.floor(Math.max(0, cleared) / HARD.speedEvery) * HARD.speedStep) * 10) / 10);
export const HARD_FOODS = Object.fromEntries(Object.entries(FOODS).map(([id, food]) => [id, food.forbidden ? { ...food, combo: [...HARD.discard] } : food]));
export const ARROWS ={left:'←', up:'↑', right:'→', down:'↓'};
export const SERVING_SECONDS = .4;

// endless: true = 하드 모드(시간 제한 없음, 처음 틀리면 outcome 'over'). foods = 출제할 음식 표(하드 모드는 HARD_FOODS)
// speedUp(cleared) = 성공 개수에 따른 다음 음식 제한시간(하드 모드는 hardFoodSeconds). 없으면 foodSeconds 그대로
export function createFoodRound({nextFood, initialFullness=0, foodSeconds=FOOD_SECONDS, roundSeconds=ROUND_SECONDS, random=Math.random, foods=FOODS, endless=false, speedUp=null}={}) {
  if (endless) roundSeconds = Infinity;
  let bag = ['hay','pepper','cucumber','chocolate','vitamin','bokchoy','seed'];
  function drawFood() {
    if (!bag.length) bag = Object.keys(foods).sort(() => random()-.5);
    return foods[bag.shift()];
  }
  const draw = nextFood ?? drawFood;
  // 벨트에 보이는 네 음식이 바로 다음 출제 목록입니다. snapshot/draw는 난수를 소비하지 않습니다.
  let food=draw();
  const upcoming=Array.from({length:4},()=>draw());
  let servingIndex=0, fullness=initialFullness, index=0, phase='arrival', phaseLeft=SERVING_SECONDS;
  let elapsed=0, itemLeft=foodSeconds, reaction='neutral', reactionLeft=0;
  let outcome=null, disposed=false, eaten=0, discarded=0, streak=0, lastKey=null, feedbackSerial=0;
  function react(type) { reaction=type; reactionLeft=type==='chew'?.14:.42; feedbackSerial++; }
  function settle(type) {
    react(type); index=0; phase='settle'; phaseLeft=.35;
    if(endless) { fullness=Math.min(100,fullness); if(['wrong','poison','timeout'].includes(type)) outcome='over'; return; }
    if(fullness>=100) { fullness=100; outcome='success'; }
  }
  return {
    press(key) {
      if(disposed || outcome || phase!=='ready' || !ARROWS[key]) return;
      lastKey=key;
      if(key!==food.combo[index]) {
        if(food.forbidden) { fullness=Math.max(0,fullness-SCORE.poison); streak=0; settle('poison'); } // 금지 음식 버리기 실패 -10(0 아래로는 안 내려감)
        else { fullness=Math.max(0,fullness-SCORE.miss); streak=0; settle('wrong'); } // 틀리면 -10, 이 음식은 놓치고 다음 음식으로(전체 시간은 계속 흐름)
      }
      else {
        index++; react('chew');
        if(index===food.combo.length) {
          if(food.forbidden) { discarded++; settle('discard'); }
          else { fullness+=SCORE.eat; eaten++; streak++; settle('success'); }
          if(speedUp) foodSeconds=speedUp(eaten+discarded); // 다음 음식부터 적용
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
    snapshot() { return {food,upcoming:[...upcoming],servingIndex,fullness,index,phase,phaseLeft,itemLeft,foodSeconds,elapsed,roundLeft:Math.max(0,roundSeconds-elapsed),reaction,reactionLeft,outcome,eaten,discarded,cleared:eaten+discarded,streak,lastKey,feedbackSerial}; },
    dispose() { disposed=true; },
  };
}
