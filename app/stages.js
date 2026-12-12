// 스테이지 = 직접 움직이거나 조작하는 화면(kind: 'explore' · 'game'). 대사(story)·마지막 선택(choice)은 빼고 셉니다.
// 왼쪽 위 상태표의 '스테이지' 칸 수와 지금 몇 번째인지(app/gauge.js drawStageGauge)에 씁니다.
// sameStage: true인 단계(먹이 게임 뒤 다시 들어오는 기니의 방)는 따로 세지 않고 바로 앞 스테이지와 같은 칸으로 보여 줍니다.
export const stageSteps = (steps) => steps.filter((step) => (step.kind === 'explore' || step.kind === 'game') && !step.sameStage);
export function stageOf(steps, id) {
  const list = stageSteps(steps), at = steps.findIndex((step) => step.id === id);
  const owner = steps.slice(0, at + 1).reverse().find((step) => list.includes(step));
  return { stage: owner ? list.indexOf(owner) + 1 : 0, stageTotal: list.length };
}
