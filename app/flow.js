import { SATIETY, clampSatiety, satietyBefore, satietyOnEnter } from './satiety.js';

/** Shared lifecycle. Games report a result; only this controller changes scenes.
 *  kind: story(대사) | game(안내 → 게임 → 결과) | explore(조감도 이동 장면: 안내·결과 없이 바로 시작하고 끝나면 다음 장면)
 *  step.successPopup: false → 게임 성공 시 결과 팝업 없이 바로 다음 장면(실패 팝업은 그대로)
 *  step.satietyOnSuccess: 숫자 → 성공하면 포만도(state.satiety, app/satiety.js)가 그 값이 됨 */
export function createFlow({ steps, createGame, clearInput = () => {}, onChange = () => {} }) {
  if (!steps?.length) throw new Error('At least one story/game step is required.');
  const fresh = () => ({ screen: 'home', index: 0, lineIndex: 0, result: null, results: {}, satiety: SATIETY.start, satietyFrom: SATIETY.start, endingChoice: null });
  let state = fresh();
  let active = null;
  let generation = 0;

  const snapshot = () => ({ ...state, step: steps[state.index] ?? null,
    result: state.result && { ...state.result }, results: structuredClone(state.results) });
  const notify = () => onChange(snapshot());
  function dispose() {
    generation++;
    const old = active;
    active = null;
    old?.dispose();
    clearInput();
  }
  function enter(index) {
    dispose();
    state.index = index;
    state.lineIndex = 0;
    state.result = null;
    Object.assign(state, satietyOnEnter(steps[index], state)); // 단계마다 조금씩 배가 고파짐(story/script.js satietyOnEnter)
    const kind = steps[index]?.kind;
    state.screen = index >= steps.length ? 'ending' : kind === 'choice' ? 'choice' : kind === 'game' || kind === 'explore' ? 'brief' : 'story';
    if (kind === 'explore') { play(); return; } // 조감도 이동 장면은 안내 없이 바로 시작
    notify();
  }
  function play() {
    if (state.screen !== 'brief') return;
    dispose();
    state.screen = 'game';
    state.result = null;
    const token = generation;
    const stepId = steps[state.index].id;
    const finish = (result) => {
      if (token !== generation || state.screen !== 'game') return;
      if (typeof result?.success !== 'boolean') throw new Error('Game result needs success: true or false.');
      state.result = { success: result.success, score: Number(result.score) || 0, reason: result.reason ?? '' };
      const step = steps[state.index];
      if (result.success) state.results[stepId] = { ...state.result };
      if (result.success && step.satietyOnSuccess != null) { state.satietyFrom = state.satiety; state.satiety = clampSatiety(step.satietyOnSuccess); }
      if (result.success && (step.kind === 'explore' || step.successPopup === false)) { enter(state.index + 1); return; } // 결과 팝업 없이 다음 장면
      dispose();
      state.screen = 'result';
      notify();
    };
    active = createGame(stepId, finish, { satiety: state.satiety, satietyFrom: state.satietyFrom });
    for (const name of ['start', 'update', 'draw', 'dispose']) {
      if (typeof active?.[name] !== 'function') throw new Error(`${stepId} needs ${name}().`);
    }
    notify();
    active.start();
  }
  return {
    getState: snapshot,
    start() { state.results = {}; state.satiety = state.satietyFrom = SATIETY.start; enter(0); },
    home() { dispose(); state = fresh(); notify(); },
    next() {
      if (state.screen === 'story') {
        const lines = steps[state.index].lines ?? [];
        if (state.lineIndex + 1 < lines.length) { state.lineIndex++; clearInput(); notify(); }
        else if (steps[state.index]?.id === 'human-ending') enter(steps.length);
        else enter(state.index + 1);
      } else if (state.screen === 'result' && state.result.success) enter(state.index + 1);
    },
    chooseEnding(choice) {
      if (state.screen !== 'choice' || !['human','guinea'].includes(choice)) return;
      state.endingChoice = choice;
      const target = steps.findIndex((step) => step.id === (choice === 'human' ? 'human-ending' : 'guinea-ending'));
      if (target >= 0) enter(target);
    },
    play,
    // 대사 화면에서 앞 대사로(← 키)
    prev() { if (state.screen === 'story' && state.lineIndex > 0) { state.lineIndex--; clearInput(); notify(); } },
    retry() { if (state.screen === 'result') { state.screen = 'brief'; play(); } },
    jump(id) { // 'ending' = 엔딩 화면(테스트용 장면 이동)
      const index = id === 'ending' ? steps.length : steps.findIndex((step) => step.id === id);
      if (index < 0) return;
      state.results = {};
      Object.assign(state, satietyBefore(steps, index)); // 중간 장면부터 볼 때도 그 앞까지의 포만도로 맞춤
      enter(index);
    },
    // 돌아다니는 장면(explore)에서 기니를 눌렀을 때: 게임이 pet(x, y)를 갖고 있고 기니를 맞혔으면 true(코드 좌표 640×360)
    pet(x, y) { return state.screen === 'game' && steps[state.index]?.kind === 'explore' && !!active?.pet?.(x, y); },
    // 마우스가 기니 위에 있는지만 확인(움찔 없음): 커서 모양·문지르기 하트용
    guineaAt(x, y) { return state.screen === 'game' && steps[state.index]?.kind === 'explore' && !!active?.guineaAt?.(x, y); },
    pointer(x, y) { return state.screen === 'game' && !!active?.pointer?.(x, y); },
    update(dt, input) { if (state.screen === 'game') active?.update(dt, input); },
    draw() { if (state.screen === 'game') active?.draw(); },
    dispose,
  };
}
