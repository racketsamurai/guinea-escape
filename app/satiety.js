// 포만도(satiety): 기니가 얼마나 배부른지(0~100%). 흐름 전체에서 하나의 값을 함께 씁니다.
// - 값은 app/flow.js의 state.satiety에 있고, 화면에서는 flow.getState().satiety로 읽습니다.
// - 처음 시작·처음으로·장면 이동 때 SATIETY.start(20%)로 돌아갑니다.
// - story/script.js의 단계에 satietyOnSuccess: 100 처럼 적으면 그 단계를 성공했을 때 그 값이 됩니다(지금은 먹이 게임 seed).
// - state.satietyFrom은 가장 최근에 바뀌기 전 값입니다. 복도(games/hall)가 이 값 → satiety로 채우는 연출을 합니다.
// - 게임·이동 장면은 createGame(..., { satiety, satietyFrom })으로 현재 값을 받습니다.
// ※ 먹이 게임 안의 진행도(옛 ENERGY 0→100)는 games/seed/round.js의 fullness이고, 이 값과 다릅니다.
export const SATIETY = { start: 20, full: 100 };

export const clampSatiety = (value) => Math.max(0, Math.min(SATIETY.full, Math.round(Number(value) || 0)));

// steps[0..index) 중 성공 시 포만도를 바꾸는 단계를 차례로 적용한 값과 그 직전 값(장면 이동으로 중간부터 볼 때 사용).
export function satietyBefore(steps, index) {
  let satiety = SATIETY.start, satietyFrom = SATIETY.start;
  for (const step of steps.slice(0, Math.max(0, index))) {
    if (step?.satietyOnSuccess != null) { satietyFrom = satiety; satiety = clampSatiety(step.satietyOnSuccess); }
  }
  return { satiety, satietyFrom };
}
