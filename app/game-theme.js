// 게임 화면 공통 규칙(docs/design/게임화면_디자인_규칙.md)을 코드로 옮긴 값입니다.
// 모든 미니게임은 이 값을 기준으로 배치합니다. 값을 바꾸면 규칙 문서도 함께 고칩니다.
export const SCREEN = { width:640, height:360 }; // 16:9, 게임 픽셀 1칸 = 1px
export const SAFE = 16;                            // 가장자리 안전 여백
export const SPACE = { xs:4, sm:8, md:16, lg:24, xl:32 };
export const TEXT = { small:10, body:12 };         // 캔버스 글자 크기(10 미만 금지)
export const COLORS = {
  void:'#080a0d',      // 게임 바탕
  outline:'#17161b',   // 외곽선·그림자
  text:'#bac1c9',
  ok:'#9acb73', warn:'#eda454', danger:'#d9534f', // 게이지 높음·중간·낮음
  gold:'#e8bc6c',      // 현재 입력 차례
  paper:'#fff0d2', ink:'#46302a',
};
