// 스테이지 = 직접 움직이거나 조작하는 화면(kind: 'explore' · 'game'). 대사(story)·마지막 선택(choice)은 빼고 셉니다.
// 왼쪽 위 상태표의 '스테이지' 칸 수와 지금 몇 번째인지(app/gauge.js drawStageGauge)에 씁니다.
export const stageSteps = (steps) => steps.filter((step) => step.kind === 'explore' || step.kind === 'game');
export function stageOf(steps, id) {
  const list = stageSteps(steps);
  return { stage: list.findIndex((step) => step.id === id) + 1, stageTotal: list.length };
}
