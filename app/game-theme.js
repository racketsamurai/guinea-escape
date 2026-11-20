// 모든 화면(홈·대사·이동·팝업·미니게임)의 공통 규칙 값입니다. 규칙 문서: docs/design/화면_디자인_규칙.md
// 숫자는 모두 640×360 기준 "게임 픽셀"입니다. 값을 바꾸면 tools/screen-guide.html 시안도 같이 바뀝니다.
export const SCREEN = { width:640, height:360 }; // 16:9, 노트북 화면을 가득 채움
export const SAFE = 16;                            // 가장자리 안전 여백(중요한 그림·글자는 이 안쪽)
export const SPACE = { xs:4, sm:8, md:16, lg:24, xl:32 };
export const TILE = 16;                            // 이동 화면 바닥 칸

// 글자: 픽셀 글꼴 Galmuri11 하나로 통일. 크기는 아래 5단계만 씁니다(10 미만 금지).
export const FONT = { family:'Galmuri11', fallback:'"Malgun Gothic", sans-serif' };
export const TYPE = { small:10, body:12, talk:14, title:20, display:32 };
export const TEXT = { small:TYPE.small, body:TYPE.body }; // 기존 게임 코드 호환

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
  // 상태(게이지 높음·중간·낮음)
  ok:'#9acb73', warn:'#eda454', danger:'#d9534f',
  text:'#bac1c9',
};

// 공통 UI 자리. 모든 화면이 같은 자리를 씁니다.
export const UI = {
  topBand: 48,                                         // 위쪽 48px = 상단 표시 자리
  hud: { x:16, y:8, w:544, h:32 },                     // 할 일·ENERGY·남은 시간
  system: { x:568, y:8, w:56, h:32 },                  // 처음으로
  talk: { x:16, y:264, w:608, h:80, pad:12, name:{ x:28, y:252, h:20 } }, // 대화창(이동·대사 화면 공통)
  popup: { w:320, pad:16 },                            // 안내·결과 팝업(가운데)
  button: { h:24, padX:12, shadow:2 },
  border: 2,                                           // UI 테두리 두께
};

// 디자인 담당이 만들 그림의 자리·크기
export const ART = {
  background: { w:640, h:360 },                        // 홈·이동·미니게임 배경(픽셀, 1배)
  sprite: 32,                                          // 이동 화면 캐릭터(기니·직원) 한 칸
  portrait: { x:24, y:40, w:240, h:240 },              // 대사 화면 일러스트 캐릭터 자리
  illustScale: 3,                                      // 일러스트는 3배(1920×1080 기준)로 그림
  homeTitle: { x:384, y:168, w:224, h:160 },           // 홈 제목·시작 버튼 자리
};
