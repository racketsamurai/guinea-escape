// 화면 전환·게임 공통 이벤트에 효과음을 붙입니다. 게임 파일을 덜 고치도록 여기서 report·onFinish·update를 지켜봅니다.
// 게임 안에서만 아는 소리(먹이 키 입력, 방 물건 살펴보기)는 각 게임이 sound.play()를 직접 부릅니다.
import { sound } from './sound.js';
import { lookAt } from '../story/looks.js';

const WALKING = new Set(['room', 'room-night', 'hall', 'maze', 'office-investigation']); // 기니가 걸어다니는 게임(발소리)
const STEP_GAP = .26;                      // 기니 발소리 간격(초)
const GUARD_GAP = .6;                      // 경비원 발소리 간격(초)
const OWN_PROGRESS_SOUND = new Set(['press', 'office-investigation']); // 직접 점수를 올리는 게임은 자체 진행 효과음을 냄

// 장면이 바뀔 때 낼 소리 목록: [{ name, delay }]. prev·next는 flow 상태(snapshot).
export function screenSounds(prev, next) {
  if (!next) return [];
  const out = [], step = next.step;
  const same = !!prev && prev.screen === next.screen && prev.index === next.index;
  if (next.screen === 'story' && !(same && prev.lineIndex === next.lineIndex)) {
    const phone = lookAt(step?.lines, next.lineIndex, step?.look)?.phone;
    const wasSns = same && lookAt(step?.lines, prev.lineIndex, step?.look)?.phone?.kind === 'sns'; // 바로 앞 줄도 SNS였으면 넘기기, 아니면 휴대폰 열기
    if (phone?.kind === 'sns') out.push({ name: wasSns ? 'phone-swipe' : 'phone-open' });
    else if (phone?.kind === 'message') out.push({ name: 'phone-message' });
    else if (prev?.screen === 'story') out.push({ name: 'ui-talk-next' });
    if (!same && step?.id === 'outro') out.push({ name: 'mystery-sting', delay: .1 });
  } else if (prev?.screen === 'story' && next.screen !== 'story') out.push({ name: 'ui-talk-next' });
  if (next.screen === 'brief' && prev?.screen !== 'brief') out.push({ name: 'ui-popup', delay: .05 });
  if (next.screen === 'result' && prev?.screen !== 'result') out.push({ name: next.result?.success ? 'game-clear' : 'game-fail', delay: .25 });
  return out;
}

// createGame을 감쌉니다: make({ onFinish, report })가 진짜 게임을 만들고, 돌려받은 게임에 발소리를 더합니다.
// 게임이 onFinish에 sound: '이름'을 넣으면 그 소리를 냅니다(없으면 길찾기 실패는 결과로 짐작. 성공 소리는 길찾기가 문 앞에서 직접 냄).
// report 값으로 내는 소리: 대화창 넘김, 진행도가 한 번에 오름(progress-up), 남은 시간 경고. report에 still: true면 발소리를 멈춥니다(연출 중).
export function withSound(id, { onFinish, report }, make, play = sound.play) {
  let talkKey = null, talking = false, still = false, lastProgress, lastSecond, stepLeft = 0, guardLeft = GUARD_GAP;
  const hooked = {
    report(info = {}) {
      if (info.talk !== undefined) { // 이동 장면 대화창: 줄이 넘어가거나 닫히면 딸깍
        const talk = info.talk, key = talk ? `${talk.speaker}|${talk.text}|${talk.index}` : null;
        if (talkKey && key !== talkKey) play(talk?.look?.phone?.kind === 'message' ? 'phone-message' : 'ui-talk-next');
        talkKey = key; talking = !!talk;
      }
      if (info.still !== undefined) still = !!info.still;
      if (typeof info.progress === 'number' && !OWN_PROGRESS_SOUND.has(id)) { // 진행도 게이지가 한 번에 오름(방: 물건 확인, 먹이: +10). 이동으로 조금씩 오르는 건 소리 없음
        if (lastProgress !== undefined && info.progress - lastProgress >= .09) play('progress-up', { delay: .2 });
        lastProgress = info.progress;
      }
      if (info.seconds > 0) { // 남은 시간 10초, 5·4·3·2·1초
        const second = Math.ceil(info.seconds);
        if (lastSecond !== undefined && second < lastSecond && (second === 10 || second <= 5)) play('timer-warning');
        lastSecond = second;
      }
      return report(info);
    },
    onFinish(result) {
      let name = result?.sound;
      if (!name && id === 'maze' && !result?.success) name = /들켰/.test(result?.reason ?? '') ? 'spotted' : null;
      if (name) play(name);
      return onFinish(result);
    },
  };
  const game = make(hooked);
  return {
    ...game,
    update(dt, input = {}) {
      if (WALKING.has(id)) {
        if (!talking && !still && (input.x || input.y)) {
          stepLeft -= dt;
          if (stepLeft <= 0) { play('guinea-step'); stepLeft = STEP_GAP; }
        } else stepLeft = 0; // 멈췄다 다시 걸으면 바로 한 발
      }
      if (id === 'maze' && !still) { // 문 여는 연출 중엔 경비원도 멈춤
        guardLeft -= dt;
        if (guardLeft <= 0) { play('guard-step', { volume: .6 }); guardLeft = GUARD_GAP; }
      }
      return game.update(dt, input);
    },
  };
}
