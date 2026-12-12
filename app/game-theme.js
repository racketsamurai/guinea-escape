// 모든 화면(홈·대사·이동·팝업·미니게임)의 공통 규칙 값입니다. 규칙 문서: docs/design/화면_디자인_규칙.md
// 숫자는 모두 960×540 기준 픽셀입니다. 값을 바꾸면 tools/screen-guide.html 시안이 같이 바뀝니다.
// ※ 색(COLORS)·글꼴(FONT)·글자 크기(TYPE)·UI 모양(UI)은 디자인 담당이 바꿀 수 있습니다.
export const SCREEN = { width:960, height:540 }; // 16:9. 1920×1080 노트북에서 정확히 2배
export const CODE_SCALE = 1.5;                     // 게임 코드는 640×360 좌표로 그리고 공통 틀이 1.5배 확대합니다
export const SAFE = 24;                            // 가장자리 안전 여백(중요한 그림·글자는 이 안쪽)
export const SPACE = { xs:4, sm:8, md:12, lg:16, xl:24, xxl:48 }; // 간격은 4의 배수
export const TILE = 24;                            // 이동 화면 바닥 칸

// 글자: 픽셀 글꼴 Galmuri11 하나로 통일. 크기는 아래 5단계만 씁니다(15 미만 금지).
export const FONT = { family:'Galmuri11', fallback:'"Malgun Gothic", sans-serif' };
export const TYPE = { small:15, body:18, talk:21, title:30, display:48 };
export const TEXT = { small:10, body:12 }; // 게임 코드(640 좌표)용. 1.5배 확대되면 15·18

export const COLORS = {
  // 바탕
  void:'#080a0d',       // 화면 바깥·게임 바탕
  night:'#142237',      // 어두운 UI 판(상단 표시·시스템 버튼)
  nightLine:'#5b6475',  // 어두운 판 테두리
  outline:'#17161b',    // 그림 외곽선·UI 그림자
  // 종이 UI(대화창·팝업·홈 패널)
  paper:'#fff0d2', paperShade:'#f1ddbb', frame:'#b88454',
  ink:'#46302a', inkSoft:'#8b6a4e', light:'#f5e6c8',
  // 버튼·강조
  wood:'#6c3e35', woodDark:'#492a26', gold:'#e8bc6c',
  alt:'#3d5a78', altDark:'#263a50',  // 보조 버튼(예: 다시 해보기) — 나무 버튼과 같은 모양, 다른 색
  // 상태(게이지 높음·중간·낮음)
  ok:'#9acb73', warn:'#eda454', danger:'#d9534f',
  text:'#bac1c9',
};

// 공통 UI 자리와 모양. 모든 화면이 같은 자리를 씁니다.
export const UI = {
  topBand: 72,                                          // 위쪽 72px = 상단 표시 자리
  hud: { x:24, y:9, w:300, h:60, row:27, gap:6 },      // 왼쪽 위 상태표 한 줄: 스테이지·포만도·시간(+기자회견 여론). app/gauge.js
  system: { x:870, y:12, w:66, h:34 },                  // 처음으로(12/12 2차: 84×48 → 66×34, 오른쪽 끝은 그대로)
  talk: { x:24, y:396, w:912, h:120, pad:20, name:{ x:42, y:378, h:30 } }, // 대화창(이동·대사 화면 공통)
  popup: { w:480, pad:24 },                             // 안내·결과 팝업(가운데)
  button: { h:36, padX:18, shadow:3 },
  border: 3,                                            // UI 테두리·그림자 두께
};

// 디자인 담당이 만들 그림의 자리·크기
export const ART = {
  background: { w:960, h:540 },                         // 홈·이동·미니게임 배경(픽셀, 1배)
  sprite: 48,                                           // 이동 화면 캐릭터(기니·직원)
  portrait: { x:48, y:120, w:300, h:300 },               // 대사 화면 일러스트 캐릭터 자리
  illustScale: 2,                                       // 일러스트는 2배(1920×1080 기준)로 그림
  homeTitle: { x:576, y:252, w:336, h:240 },            // 홈 제목·시작 버튼 자리
};
