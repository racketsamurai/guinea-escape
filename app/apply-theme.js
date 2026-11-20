import { SCREEN, TILE, FONT, TYPE, COLORS, UI, ART } from './game-theme.js';

// game-theme.js 값을 CSS 변수로 옮깁니다. 게임 화면(index.html)과 시안(tools/screen-guide.html)이 같이 씁니다.
// 변수 이름: --paper 같은 색 이름, --t-body 같은 글자 크기, --hud-x 같은 UI 자리(모두 960×540 기준 숫자).
export function applyTheme(target) {
  const set = (name, value) => target?.style?.setProperty?.(name, String(value));
  set('--screen-w', SCREEN.width); set('--screen-h', SCREEN.height); set('--tile', TILE);
  set('--font', `${FONT.family}, ${FONT.fallback}`);
  for (const [k, v] of Object.entries(COLORS)) set(`--${k}`, v);
  for (const [k, v] of Object.entries(TYPE)) set(`--t-${k}`, v);
  set('--bd', UI.border); set('--top-band', UI.topBand);
  set('--btn-h', UI.button.h); set('--btn-x', UI.button.padX); set('--btn-s', UI.button.shadow);
  set('--pop-w', UI.popup.w); set('--pop-pad', UI.popup.pad);
  const box = (prefix, b) => { set(`--${prefix}-x`, b.x); set(`--${prefix}-y`, b.y); set(`--${prefix}-w`, b.w); set(`--${prefix}-h`, b.h); };
  box('hud', UI.hud); box('sys', UI.system); box('talk', UI.talk); box('title', ART.homeTitle); box('portrait', ART.portrait);
  set('--talk-pad', UI.talk.pad); set('--name-x', UI.talk.name.x); set('--name-y', UI.talk.name.y); set('--name-h', UI.talk.name.h);
}
