// 이름 칸은 최대 10글자(띄어쓰기 포함). 넘으면 더 입력되지 않습니다(따로 안내는 없음).
export const NAME_MAX = 10;
// 10글자까지만 남깁니다(한글·영어·이모지 모두 한 글자로 셈). 입력칸 maxlength가 놓친 경우를 위한 마지막 확인
export const clampName = (value = '') => [...String(value)].slice(0, NAME_MAX).join('');

// 이름 입력 화면의 랜덤 이름(긍정적인 형용사 + 음식). 이름 칸 최대 글자 수에 맞춥니다.
export const RANDOM_NAMES = [
  '씩씩한 당근', '용감한 브로콜리', '상냥한 파프리카', '행복한 오이', '반짝이는 딸기',
  '다정한 청경채', '명랑한 사과', '든든한 고구마', '활기찬 바나나', '슬기로운 감자',
  '따뜻한 호박', '싱그러운 상추', '늠름한 옥수수', '귀여운 블루베리', '즐거운 토마토',
  '당당한 양배추', '신나는 수박', '포근한 단호박', '빛나는 건초', '기특한 비타민',
];

// 랜덤 이름 하나. except를 주면 그 이름은 빼고 고릅니다(주사위를 눌렀을 때 같은 이름이 또 나오지 않게).
export function randomName(except, random = Math.random) {
  const pool = RANDOM_NAMES.filter((name) => name !== except);
  return pool[Math.floor(random() * pool.length) % pool.length];
}
