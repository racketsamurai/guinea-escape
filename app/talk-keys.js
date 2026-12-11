// 이동 장면 대화창을 넘기는 키. Space = 다음, → ↓ = 다음, ← = 앞 대사.
// 방향키는 걷는 데도 쓰므로, 대화창이 막 뜬 직후(DELAY초)에는 방향키를 대사 넘기기로 받지 않습니다
// (걷다가 힌트 대사가 떴을 때 바로 지나가 버리지 않게).
export const TALK_KEY_DELAY = .35;
export function talkKey(command, talk, clock) {
  if (command === 'act') return 'next';
  if (!talk || clock - (talk.at ?? -Infinity) < TALK_KEY_DELAY) return null;
  if (command === 'right' || command === 'down') return 'next';
  if (command === 'left') return 'prev';
  return null;
}
