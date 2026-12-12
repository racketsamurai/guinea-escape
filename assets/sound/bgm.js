// 배경음악(BGM) 목록과 장면별 배치. 파일은 assets/sound/bgm/<id>.ogg (끊김 없이 반복되는 루프)
// 곡을 바꾸려면 tools/sound/make-bgm.mjs의 악보를 고치고 `node tools/sound/make-bgm.mjs 곡id`로 다시 만듭니다.
// 들어 보기·테마 고르기: /tools/sound-board.html
export const BGM = {
  'theme-a': { file: 'theme-a.ogg', title: '기니 테마 A — 통통 행진', mood: '밝고 통통 튀는 행진. 음 끝을 살짝 끌어올려(휘익) 기니 목소리처럼', bpm: 128 },
  'theme-b': { file: 'theme-b.ogg', title: '기니 테마 B — 오르골 왈츠', mood: '오르골 같은 3박자. 동글동글 귀엽고 차분함', bpm: 132 },
  'theme-c': { file: 'theme-c.ogg', title: '기니 테마 C — 팝콘 셔플', mood: '기분 좋을 때 폴짝 뛰는(팝콘) 옥타브 점프 + 살짝 스윙', bpm: 112 },
  cozy: { file: 'cozy.ogg', title: '기니의 방 — 아침 햇살', mood: '느긋한 아르페지오. 방 탐색·복도', bpm: 92 },
  munch: { file: 'munch.ogg', title: '한 입의 용기 — 오물오물 챌린지', mood: '빠르고 신나게. 먹이 게임', bpm: 150 },
  sneak: { file: 'sneak.ogg', title: '살금살금 — 사무실 잠입', mood: '발끝으로 걷는 짧은 베이스. 사무실·길찾기·사장실', bpm: 104 },
  press: { file: 'press.ogg', title: '긴급 기자회견', mood: '긴장되지만 씩씩하게', bpm: 136 },
  ending: { file: 'ending.ogg', title: '새로운 시작', mood: '따뜻한 마무리. 에필로그·끝 화면', bpm: 84 },
};
export const THEMES = ['theme-a', 'theme-b', 'theme-c']; // 메인 테마 후보(홈·프롤로그)
export const DEFAULT_THEME = 'theme-a';
export const THEME_KEY = 'guinea-bgm-theme'; // sound-board에서 고른 테마(이 브라우저에만 저장)

// 장면별 곡. 'theme' = 고른 메인 테마, null = 음악 없음(효과음만)
export const SCENE_BGM = {
  home: 'theme',
  prologue: 'theme',              // 00 슈퍼스타 기니
  room: 'cozy',                   // 01 기니의 방
  seed: 'munch',                  // 02 한 입의 용기
  'room-night': 'cozy',           // 02 기니의 방(먹이 게임 뒤, 저녁)
  hall: 'cozy',                   // 02 숙소 복도
  bridge: 'sneak',                // 03 조용한 사무실
  maze: 'sneak',                  // 04 사장실로 가는 길
  outro: null,                    // 05 문 너머의 비밀(두둥… 효과음만)
  'office-investigation': 'sneak', // 06 사장실 조사
  'office-evidence': 'sneak',     // 07 증거를 손에 쥐다
  press: 'press',                 // 08 긴급 기자회견
  epilogue: 'ending',             // 09 새로운 시작
  'final-choice': 'ending',       // 09 기니의 마지막 고민(두 갈래 엔딩 선택)
  'human-ending': 'ending',       // 09 돌아온 일상(인간 엔딩)
  'guinea-ending': 'ending',      // 09 새로운 시작(기니 엔딩)
  ending: 'ending',               // 끝 화면
};

export const bgmPath = (file) => `./assets/sound/bgm/${file}`;

// 지금 화면에 맞는 곡 id(없으면 null). sceneId = 'home' | 장면 id | 'ending'
export function bgmFor(sceneId, theme = DEFAULT_THEME) {
  const pick = SCENE_BGM[sceneId];
  if (pick === 'theme') return THEMES.includes(theme) ? theme : DEFAULT_THEME;
  return pick ?? null;
}
