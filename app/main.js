import { createFlow } from './flow.js';
import { storySteps } from '../story/script.js';
import { assetManifest, foodArt, mazeArt, pressArt, hallArt, officeArt, guineaMotionArt, endingArt } from '../assets/manifest.js';
import { art, loadArt } from './art.js';
import { LOOKS, lookAt, PHONE_FRAME, STORY_IMAGES } from '../story/looks.js';
import { createSeedGame } from '../games/seed/game.js';
import { createMazeGame } from '../games/maze/game.js';
import { createRoomScene } from '../games/room/game.js';
import { createHallScene } from '../games/hall/game.js';
import { createOfficeInvestigation } from '../games/office-investigation/game.js';
import { createPressGame } from '../games/press/game.js';
import { createGameInput } from './input.js';
import { frameSeconds } from './frame-time.js';
import { SCREEN, CODE_SCALE, FONT } from './game-theme.js';
import { applyTheme } from './apply-theme.js';
import { sound } from './sound.js';
import { screenSounds, withSound } from './sound-hooks.js';
import { bgmFor, THEME_KEY } from '../assets/sound/bgm.js';
import { drawHud } from './gauge.js';
import { stageOf } from './stages.js';
import { BANG, BANG_COLORS, drawGuinea, guineaHit } from './draw.js';
import { endingCrowd, endingPopupDue, endingLines } from './ending-crowd.js';
import { randomName, NAME_MAX, clampName } from './names.js';
import { createHomePet } from './home-pet.js';
import { drawHomePet, homePetButton, syncHomePetButton } from './home-pet-view.js';
import { showLoading, LOADING_TIPS } from './loading.js';
import { createHallStore, cleanComment, better } from './hall-store.js';
import { createHallView, ARCADE, hallPageCount, pxIcon, SKULL_ICON } from './hall-view.js';
import { boardHtml, boardDetailHtml, boardPageCount, BOARD_REFRESH_MS } from './home-board.js';
import { createDodgeHardGame } from '../games/arcade/dodge-hard.js';

const $ = (id) => document.getElementById(id);
const controls = createGameInput();
const homeControls = createGameInput();
const homeReduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
const homePet=createHomePet({reduced:homeReduced});
let flow, pInst, pictures = {}, state, firstPaint = false;
let resumed = false;
let homeMode = 'title';
let playerName = '기니';
// 전시 모드: 35초 동안 입력이 없으면 게임을 멈추고 '이어서 하기 / 처음부터'를 묻습니다.
// 안내창은 누군가 고를 때까지 그대로 둡니다(자동으로 넘어가지 않음).
// 엔딩(과 그 뒤 명예의 전당·미니게임)은 '처음으로'를 누를 때까지 그대로 둡니다(12/14: 20초 뒤 자동으로 홈 가던 것 없앰).
const EXHIBITION = { idleMs: 35000 };
let lastActivityAt = Date.now();
let exhibitionNoticeAt = null;
// 엔딩: 들어온 시각(ms)과 '고마워요' 팝업을 띄웠는지. 기니들이 3초 뛴 뒤 팝업(app/ending-crowd.js)
let endingAt = null, endingPopupShown = false;
const endingPets = new Map(); // 엔딩 기니 번호 → 누른 시각(ms). 누른 기니만 잠깐 움찔
const ENDING_PET_MS = 700;
let endingPictures = {};
// ── 엔딩 뒤: 명예의 전당·미니게임(12/14) ──
// run = 이번 판 기록. startedAt = 홈 '시작하기'를 누른 시각, playMs = 엔딩 화면이 뜰 때까지 걸린 시간(ms),
// food·dodgeMs = 하드 모드 최고 기록, entry = 명예의 전당에 올라갔으면 { id, token }(그 뒤 기록·소감은 여기로 올라감)
// 12/15: '시작하기'부터 쭉 해서 엔딩에 오면 이름·플레이타임으로 자동 등록(pending = 저장하는 중인 Promise). 소감은 나중에 '소감 남기기'
const freshRun = () => ({ startedAt: null, playMs: null, food: null, dodgeMs: null, entry: null, pending: null });
let run = freshRun();
// extra = 엔딩 위에 띄운 화면(null이면 엔딩 팝업)
//  { kind: 'arcade' } 게임 목록 · { kind: 'play', game, active } 하드 모드 하는 중 · { kind: 'arcade-result', game, score, best, newBest }
//  { kind: 'hall', tab, page, entries, loading, error, detail, form } 명예의 전당
let extra = null;
const hallStore = createHallStore();
let hallView = null;
const views = () => (hallView ??= createHallView({ button, safe }));
// 홈·이름 화면 왼쪽 위 명예의 전당 판(app/home-board.js). at = 마지막으로 불러온 시각(0이면 곧 다시 불러옴)
const homeBoard = { entries: null, loading: false, error: null, page: 0, detail: null, at: 0 };
function loadBoard() {
  if (homeBoard.loading) return;
  homeBoard.loading = true; homeBoard.at = Date.now();
  hallStore.list().then((entries) => { homeBoard.entries = entries; homeBoard.error = null; })
    .catch((error) => { console.warn(error); homeBoard.error = '명예의 전당을 불러오지 못했어요.'; })
    .finally(() => { homeBoard.loading = false; homeBoard.page = Math.min(homeBoard.page, boardPageCount(homeBoard) - 1); syncBoard(); });
}
// 판·상세 카드만 다시 그림(이름 입력칸은 그대로)
function syncBoard() {
  if (state?.screen !== 'home') return;
  const board = $('home-board'), detail = $('board-detail');
  if (board) board.outerHTML = boardHtml(homeBoard, safe);
  if (detail) detail.innerHTML = boardDetailHtml(homeBoard, safe, button);
  $('stage').dataset.boardDetail = homeBoard.detail ? '1' : '';
}
function boardAct(action, data = {}) {
  if (action === 'board-page') homeBoard.page = Math.max(0, Math.min(boardPageCount(homeBoard) - 1, homeBoard.page + Number(data.id || 0)));
  else if (action === 'board-person') homeBoard.detail = data.id;
  else if (action === 'board-close') homeBoard.detail = null;
  syncBoard();
  if (action === 'board-person') $('board-detail')?.querySelector('[data-action="board-close"].btn')?.focus?.({ preventScroll: true });
  if (action === 'board-close' && homeMode === 'name') focusNickname();
}
setInterval(() => { if (state?.screen === 'home' && !homeBoard.detail && Date.now() - homeBoard.at >= (homeBoard.at ? BOARD_REFRESH_MS : 0)) loadBoard(); }, 250).unref?.();
function markExhibitionActivity() {
  if (exhibitionNoticeAt === null && state?.screen !== 'ending') lastActivityAt = Date.now();
}
function exhibitionHome() {
  exhibitionNoticeAt = null;
  lastActivityAt = Date.now();
  closeExtra(); run = freshRun(); // 이번 판 기록(플레이타임·하드 모드)은 버림. 등록한 건 명예의 전당에 남아 있음
  Object.assign(homeBoard, { page: 0, detail: null, at: 0 }); // 홈에 오면 명예의 전당 판을 새로 불러옴(방금 깬 사람이 맨 위)
  homeMode = 'title';
  playerName = '기니';
  homePet.release(); clearInput(); // 홈 기니는 메뉴 입력으로 돌려 둠
  leaving = false; homeConfirm = false; delete $('stage').dataset.notice;
  $('fade')?.classList.remove('cover', 'play');
  satietyDropIndex = -1; satietyDrop = null;
  flow?.home(); // 활성 게임 dispose + 진행도/포만도/기록 초기화
}
function exhibitionNotice() {
  if (!flow || state?.screen === 'home' || state?.screen === 'ending' || exhibitionNoticeAt !== null) return;
  exhibitionNoticeAt = Date.now();
  homeConfirm = false; $('stage').dataset.notice = '1'; // '처음으로' 확인 팝업이 떠 있었으면 전시 안내로 바꿈
  // 게임은 끝내지 않고 멈춰 둡니다(p.draw가 update를 건너뜀). '이어서 하기'면 그 자리에서 다시 시작합니다.
  clearInput();
  $('overlay').hidden = false;
  $('home-button').hidden = true;
  // 안내·결과 카드와 같은 모양(나무 리본 + 종이 몸통). 처음부터 = 같은 모양·다른 색
  $('overlay').innerHTML = noticeCard({ id: 'exhibition-title', kicker: '기니의 탈출 작전', title: '아직 하고 있나요?', body: `<div class="notice-row"><img class="notice-guinea" src="${LOOKS.hungry.portrait}" alt="기다리고 있는 기니"><p class="notice-text">기니가 잠깐 멈춰서 기다리고 있어요.<br>이어서 할까요, 처음부터 할까요?</p></div>`, actions: button('exhibition-continue','이어서 하기',false,{mark:false}) + button('exhibition-restart','처음부터',false,{alt:true,mark:false}) });
}
// 알림 카드(전시 안내·'처음으로' 확인): 안내·결과 카드(.brief-card)와 같은 나무 리본 제목 + 종이 몸통 + 버튼. dim = 바깥을 눌렀을 때 동작
function noticeCard({ id, kicker, title, body, actions, dim = '' }) {
  return `<div class="dim-back notice-dim"${dim ? ` data-action="${dim}"` : ''}></div><section class="brief-card notice-card" role="dialog" aria-modal="true" aria-labelledby="${id}"><header class="brief-ribbon"><span class="chapter">${kicker}</span><h1 id="${id}">${title}</h1></header><div class="brief-body">${body}<div class="brief-start">${actions}</div></div></section>`;
}
function exhibitionContinue() {
  exhibitionNoticeAt = null; delete $('stage').dataset.notice;
  lastActivityAt = Date.now();
  clearInput();
  resumed = true; // 멈춰 있던 시간만큼 게임 시간이 한꺼번에 흐르지 않게
  render(state); // 멈추기 전 화면(대사·게임·안내)을 그대로 다시 그림
}
function exhibitionTick() {
  if (!flow || !state) return;
  const now = Date.now();
  if (exhibitionNoticeAt !== null) return; // 안내창이 떠 있으면 누군가 고를 때까지 기다림
  if (state.screen === 'ending') return; // 엔딩 뒤는 '처음으로'를 누를 때까지 그대로
  if (state.screen !== 'home' && now - lastActivityAt >= EXHIBITION.idleMs) exhibitionNotice();
}


let nameSuggestion = randomName(); // 이름 화면에 미리 채워 두는 랜덤 이름(app/names.js)
// 왼쪽 위 공통 게이지(진행도·포만도·(기자회견) 여론·남은 시간). 게임이 report()로 알려 준 값을 캔버스에 그립니다. 먹이 게임(seed)은 자기 게이지를 씁니다.
let homeConfirm = false; // '처음으로 돌아가시겠습니까?' 팝업이 떠 있음(그동안 게임은 멈춤)
let helpOpen = false; // 오른쪽 아래 '도움말'(조작 방법 그림)이 떠 있음(그동안 게임은 멈춤)
let hud = { progress: 0, satiety: null, seconds: 0, maxSeconds: 0, opinion: null };
// 포만도가 줄어드는 단계(satietyOnEnter)에 처음 들어오면 상태표에서 1.2초 동안 천천히 줄어드는 연출
let satietyDrop = null, satietyDropIndex = -1;
let talkCloseup = false; // 이동 장면이 확대 일러스트 대사를 띄우는 중이면 상태표를 숨김
function hudSatiety(dt) {
  if (hud.satiety != null) return { satiety: hud.satiety, satietyGlow: hud.satietyGlow }; // 복도의 채우기 연출
  if (!satietyDrop) return { satiety: state.satiety, satietyGlow: 0 };
  satietyDrop.t += dt;
  const k = Math.min(1, satietyDrop.t / 1.2), ease = 1 - (1 - k) ** 2;
  if (k >= 1) satietyDrop = null;
  return { satiety: satietyDrop ? satietyDrop.from + (satietyDrop.to - satietyDrop.from) * ease : state.satiety, satietyGlow: satietyDrop ? .6 * (1 - k) : 0, satietyTint: '#e87c7c' };
}
let preview = null, previewKey = null; // 안내 팝업 뒤에 그릴 UI 없는 게임 장면(game.drawScene)
let lastFrame = null; // 실패 결과 창 뒤에 그대로 둘 마지막 게임 화면(예: 경비원에게 들킨 순간)
const factories = { room: createRoomScene, seed: createSeedGame, 'room-night': createRoomScene, hall: createHallScene, maze: createMazeGame, 'office-investigation': createOfficeInvestigation, press: createPressGame };
const safe = (value = '') => String(value).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// 공통 버튼(app/ui.css .btn). 주 버튼은 Enter·Space로도 눌립니다.
// alt = 주 버튼과 같은 모양·다른 색(보조 동작), mark: false = ▶ 없이 글자만 가운데, glow = 강조(눌러 둔 것처럼 밝게 + Space 키 표시)
const button = (action, label, sub = false, { alt = false, mark = !sub, glow = false } = {}) => `<button type="button" class="btn${sub ? ' sub' : ''}${alt ? ' alt' : ''}${mark ? '' : ' plain'}${glow ? ' glow' : ''}" data-action="${action}"${sub || alt ? '' : ' data-primary'}>${label}${glow ? '<kbd class="key">Space</kbd>' : ''}${mark ? '<span aria-hidden="true">▶</span>' : ''}</button>`;
// 공통 대화창 내용(이동 장면의 대화와 대사 화면이 같은 모양)
const displaySpeaker = (speaker) => (speaker === '기니' || speaker === '나' ? playerName : speaker);
// 대사 속 기호: [!] = 방에서 쓰는 픽셀 느낌표, [Space] = 키보드 키 모양(크기는 ui.css .ico-bang·.key)
const BANG_ICON = `<svg class="ico-bang" role="img" aria-label="느낌표" viewBox="0 0 ${BANG[0].length} ${BANG.length}" shape-rendering="crispEdges">${BANG.flatMap((row, y) => [...row].map((c, x) => (BANG_COLORS[c] ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${BANG_COLORS[c]}"/>` : ''))).join('')}</svg>`;
const lineText = (text) => safe(text).replaceAll('[!]', BANG_ICON).replace(/\[(Space|Enter|E)\]/g, '<kbd class="key">$1</kbd>');
const talkInner = ({ speaker, text, aside, index, total }) => `<span class="name-tag">${safe(displaySpeaker(speaker))}</span>${aside ? `<span class="aside">${safe(aside)}</span>` : ''}<p class="line">${String(text).split("\n").map(lineText).join("<br>")}</p><span class="next"><span class="${index ? '' : 'off'}">◀</span> ${index+1}/${total} Space ▶</span>`; // ◀ ← 앞 대사 · ▶ → ↓ Space 클릭 다음 대사

function clearInput() { controls.clear();homeControls.clear(); }
function focusNickname() {
  homePet.enterName();clearInput();
  const input=$('player-name');input?.focus?.();input?.select?.();
}
function showError(error) {
  console.error(error);
  stopLoading();
  clearInput(); flow?.dispose(); flow = null;
  pInst?.noLoop();
  $('overlay').hidden = false;
  $('touch-controls').hidden = true;
  $('overlay').innerHTML = `<section class="popup panel"><h1>화면을 준비하지 못했어요.</h1><p>${safe(error.message)}</p><p>이미지 경로를 확인하고 새로고침해 주세요.</p></section>`;
}
// 대사 장면 그림(story/looks.js): 확대 대사면 배경·캐릭터·소품을, 조감도 대화면 휴대폰 화면만 띄웁니다.
const unit = (x, y, w, h) => `--x:${x};--y:${y};--w:${w};--h:${h}`;
function phoneScreen(phone) {
  if (phone.kind === 'bank') return `<p class="app-name">기니 뱅크</p><p class="label">잔액</p><p class="money">${safe(phone.balance)}</p><p class="label">최근 정산</p><p class="money small">+${safe(phone.recent)}</p>`;
  if (phone.kind === 'message') return `<p class="app-name">메시지</p><p class="from">${safe(phone.from)}</p><p class="bubble">${safe(phone.text)}</p>`;
  return `<p class="app-name">기니 ★ 공식</p><img class="post" alt="" src="${phone.image}">${phone.text ? `<p class="caption">${safe(phone.text)}</p>` : ''}<p class="likes">${phone.status ? safe(phone.status) : `♥ ${safe(phone.likes ?? '1.2만')}`}</p>`;
}
// 일러스트 층(#closeup)은 그림을 다 풀어 놓은(decode) 뒤에 한 번에 바꿉니다. 바로 바꾸면 큰 그림이 풀리는 동안
// 2~3프레임 뒤의 방 화면이 비쳐 화면이 떨려 보였습니다. 켜고 끌 때는 .shown(ui: style.css)으로 0.2초 겹쳐 바뀝니다.
let shownScene = null, sceneTicket = 0;
const storyPictures = []; // 미리 받아 둔 대사 그림(setup에서 채움)
function showScene(look, closeup) {
  const scene = closeup ? look ?? LOOKS.plain : null, phone = look?.phone ?? null;
  if (shownScene && shownScene.scene === scene && shownScene.phone === phone) return;
  shownScene = { scene, phone };
  const box = $('closeup'), ticket = ++sceneTicket, on = !!(scene || phone);
  const html = on ? [
    scene?.bg && `<img class="cu-bg" alt="" src="${scene.bg}">`,
    ...(scene?.props ?? []).map(([src, x, y, w, h, kind]) => `<img class="cu-prop${kind === 'pixel' ? ' pixel' : ''}" alt="" src="${src}" style="${unit(x, y, w, h)}">`),
    scene?.portrait && `<img class="cu-portrait" alt="" src="${scene.portrait}">`,
    phone && `<div class="phone"><div class="phone-screen ${phone.kind}">${phoneScreen(phone)}</div><img class="phone-frame" alt="" src="${PHONE_FRAME}"></div>`,
  ].filter(Boolean).join('') : '';
  const reveal = () => {
    box.hidden = false;
    box.classList?.toggle('pixel', !!scene?.pixel);
    $('stage').toggleAttribute?.('data-phone', !!phone);
    box.classList?.toggle('shown', on);
  };
  if (!on) { reveal(); return; } // 끌 때는 그림을 남겨 둔 채 흐려지게
  const holder = document.createElement?.('div');
  if (!holder) { box.innerHTML = html; reveal(); return; }
  holder.innerHTML = html;
  const decoding = [...holder.querySelectorAll('img')].map((img) => img.decode?.().catch(() => {}));
  Promise.all(decoding).then(() => {
    if (ticket !== sceneTicket) return; // 그 사이 다른 장면으로 바뀌었으면 버림
    box.replaceChildren(...holder.childNodes);
    reveal();
  });
}
// 장소(장면)가 바뀔 때의 검은 화면(#fade, style.css). 대사만 넘길 때는 안 함. 단위 초.
// 대사나 결과 화면에서 다음 장면으로 넘어갈 때는 먼저 어두워지고(out) 잠깐 머문 뒤(hold) 새 장면이 밝아집니다(in).
// 게임이 끝나 저절로 넘어갈 때는 바로 검은 화면에서 밝아지기만 합니다. 키 = 들어갈 장면 id(story/script.js).
const FADE = {
  normal: { out: .25, hold: 0, in: .35 },
  room: { out: .8, hold: .4, in: .9 },   // 침대에서 잠든 뒤 → 기니의 방에서 깨어남
};
let fadeKey = null, fadeIn = FADE.normal.in, leaving = false;
// 로딩 화면(app/loading.js): 게임 4개(LOADING_TIPS에 있는 장면)의 안내 카드 직전 · 처음 켤 때. 떠 있는 동안 입력은 받지 않음
let loadingStop = null, loadingIndex = -1, loadedIndex = -1;
function startLoading(tip, { isReady, onDone } = {}) {
  loadingStop?.();
  $('stage').dataset.loading = '1';
  loadingStop = showLoading($('loading'), { tip, isReady, onDone: () => {
    loadingStop = null; delete $('stage').dataset.loading; clearInput(); // 로딩 중 눌린 키는 버림
    revealFromBlack(FADE.normal.in); // 로딩이 검게 사라진 자리에서 다음 화면이 밝아짐
    onDone?.();
  } });
}
function stopLoading() { if (!loadingStop) return; loadingStop(); loadingStop = null; delete $('stage').dataset.loading; }
// 화면을 바로 검게 덮었다가 seconds 동안 밝힘
function revealFromBlack(seconds) {
  const veil = $('fade');
  if (!veil?.classList) return;
  veil.style.setProperty('--fade-in', `${seconds}s`); veil.style.setProperty('--fade-out', '0s');
  veil.classList.remove('play'); veil.classList.add('cover');
  const reveal = () => { veil.classList.remove('cover', 'play'); void veil.offsetWidth; veil.classList.add('play'); };
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => requestAnimationFrame(reveal)); else reveal();
}
function fadeOnSceneChange(key) {
  if (key === fadeKey) return;
  const first = fadeKey === null; fadeKey = key;
  const veil = $('fade');
  if (first || !veil?.classList) return;
  veil.style.setProperty('--fade-in', `${fadeIn}s`); fadeIn = FADE.normal.in;
  if (!veil.classList.contains('cover')) { veil.style.setProperty('--fade-out', '0s'); veil.classList.remove('play'); veil.classList.add('cover'); } // 게임이 끝나 넘어올 때는 바로 검게
  // 새 장면의 첫 화면이 다 그려진 뒤에 밝아지기 시작(첫 화면 준비에 0.1~0.2초 걸리는 장면이 있어 그동안은 검은 화면으로 가림)
  const reveal = () => { veil.classList.remove('cover', 'play'); void veil.offsetWidth; veil.classList.add('play'); };
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => requestAnimationFrame(reveal)); else reveal();
}
// 다음 줄이 없는 대사 화면 또는 성공 결과 화면에서 '다음'을 누르면 장면을 떠납니다.
const leavesStep = () => (state?.screen === 'story' && state.lineIndex + 1 >= (state.step?.lines?.length ?? 0)) || (state?.screen === 'result' && state.result?.success);
function leaveWithFade() {
  const veil = $('fade'), nextId = storySteps[state.index + 1]?.id, fade = FADE[nextId] ?? FADE.normal;
  if (!veil?.classList || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { flow.next(); return; }
  if (leaving) return;
  leaving = true;
  const from = `${state.screen}:${state.index}`;
  // 배경음악도 화면과 같이: 어두워지는 동안 앞 곡을 줄이고, 다시 밝아질 때 새 곡을 키움(같은 곡이면 그대로 이어짐)
  const dark = Math.max(.8, fade.out + fade.hold);
  sound.music(bgmFor(nextId ?? 'ending', themePick()), { out: dark, gap: dark, fadeIn: fade.in + 1 });
  veil.style.setProperty('--fade-out', `${fade.out}s`);
  veil.classList.remove('play'); veil.classList.add('cover');
  setTimeout(() => {
    leaving = false;
    if (`${state?.screen}:${state?.index}` !== from) { veil.classList.remove('cover'); sceneMusic(); return; } // 그 사이 처음으로 등을 눌렀으면 취소
    fadeIn = fade.in; flow.next();
  }, (fade.out + fade.hold) * 1000);
}
// 이동 장면의 대화창. mode가 'closeup'이면 확대 일러스트를 깔고 같은 대화창을 띄웁니다.
function showTalk(talk) {
  const box = $('talk'), key = talk ? `${talk.mode}|${talk.speaker}|${talk.text}|${talk.index}` : '';
  if (box.dataset.key === key) return;
  box.dataset.key = key; box.hidden = !talk;
  box.innerHTML = talk ? talkInner(talk) : '';
  talkCloseup = talk?.mode === 'closeup';
  showScene(talk?.look ?? null, talk?.mode === 'closeup');
}
function report({ seconds, progress, food, combo, completed, phase, reaction, progressValue, satiety, satietyGlow, talk, opinion, opinionGlow, opinionTint, press }) {
  if (talk !== undefined) showTalk(talk);
  hud.progress = Math.max(0, Math.min(1, Number(progress) || 0));
  hud.seconds = seconds > 0 ? seconds : 0; hud.maxSeconds = Math.max(hud.maxSeconds, hud.seconds);
  if (satiety !== undefined) hud.satiety = satiety; // 장면이 포만도를 움직이는 중(복도의 채우기 연출)
  hud.satietyGlow = satietyGlow ?? 0;
  if (opinion !== undefined) Object.assign(hud, { opinion, opinionGlow: opinionGlow ?? 0, opinionTint }); // 기자회견 여론(games/press)
  if (press) for (const [key, value] of Object.entries(press)) { const name = `press${key[0].toUpperCase()}${key.slice(1)}`; if ($('stage').dataset[name] !== value) $('stage').dataset[name] = value; } // 확인용 data-press-*
  if(food){
    const message=`${food} · ${combo.map(k=>({left:'←',up:'↑',right:'→',down:'↓'}[k])).join(' ')} · ${completed}/${combo.length} · ${phase} · ${reaction} · 진행도 ${progressValue} · 포만도 ${satiety}%`;
    if($('food-status').textContent!==message)$('food-status').textContent=message;
    Object.assign($('stage').dataset,{food,combo:combo.join(','),completed:String(completed),phase,reaction,progress:String(progressValue)});
  }
  if (satiety !== undefined) $('stage').dataset.satiety = String(satiety); // 포만도(%) — 흐름 값은 flow.getState().satiety
}

// 메인 테마 후보 중 고른 것(/tools/sound-board.html에서 고르면 이 브라우저에 저장). 없으면 기본 테마
// 지금 장면의 배경음악(assets/sound/bgm.js)
const sceneMusic = () => sound.music(bgmFor(extra?.kind === 'play' ? ARCADE[extra.game].music : state?.screen === 'home' ? 'home' : state?.step?.id ?? 'ending', themePick())); // 하드 모드 중엔 그 게임 음악
const themePick = () => { try { return localStorage.getItem(THEME_KEY) ?? undefined; } catch { return undefined; } };
let endingSelection = 'human';
let prologueTitleTimer = null;
function advancePrologueTitle() {
  if (state?.screen === 'story' && state.step?.id === 'prologue' && state.lineIndex === 0 && !leaving && !homeConfirm) flow?.next();
}
function render(next) {
  if (prologueTitleTimer !== null) { clearTimeout(prologueTitleTimer); prologueTitleTimer = null; }
  if (next.screen === 'home') loadedIndex = -1; // 처음부터 다시 하면 로딩도 다시
  if (loadingIndex >= 0 && (next.index !== loadingIndex || !['brief', 'game'].includes(next.screen))) { stopLoading(); loadingIndex = -1; } // 로딩 중 다른 화면으로 바뀜(처음으로)
  // 이 게임에 새로 들어옴(다시 하기는 제외). 안내 카드가 없는 조감도 장면(사장실 조사)은 게임이 시작되기 직전에(로딩 동안 멈춤)
  const loadNow = (next.screen === 'brief' || (next.screen === 'game' && next.step?.kind === 'explore')) && LOADING_TIPS[next.step?.id] && loadedIndex !== next.index;
  if (loadNow) loadedIndex = next.index;
  for (const cue of screenSounds(state, next)) if (!(loadNow && cue.name === 'ui-popup')) sound.play(cue.name, cue); // 대사 넘김·팝업·결과 소리(안내 카드 소리는 로딩이 끝나고)
  if (loadNow && !loadingStop) { loadingIndex = next.index; startLoading(LOADING_TIPS[next.step.id], { onDone: () => { loadingIndex = -1; sound.play('ui-popup', { delay: .05 }); } }); }
  // 게임 → 실패 결과: 캔버스에 남아 있는 마지막 장면을 찍어 두고 결과 창 뒤에 그대로 보여 줍니다.
  if (next.screen === 'result' && !next.result?.success && state?.screen === 'game' && pInst) lastFrame = pInst.get();
  else if (next.screen !== 'result') lastFrame = null;
  if(state?.screen==='home'&&next.screen!=='home'){homePet.release();homeControls.clear();}
  if (next.screen !== 'ending') { endingAt = null; if (extra) closeExtra(); }
  else if (state?.screen !== 'ending' || endingAt === null) {
    endingAt = Date.now(); endingPopupShown = false; endingPets.clear();
    if (run.startedAt != null && run.playMs == null) { run.playMs = endingAt - run.startedAt; autoRegister(); } // 플레이타임: 시작하기 → 엔딩 화면
  }
  state = next;
  if (homeConfirm) { homeConfirm = false; delete $('stage').dataset.notice; } // 화면이 바뀌면 확인 팝업은 닫힘
  if (!leaving) sceneMusic(); // 화면이 어두워지는 중엔 leaveWithFade가 이미 다음 곡을 정함
  if (exhibitionNoticeAt !== null) return;
  if (state.screen === 'home') lastActivityAt = Date.now();
  const step = state.step;
  $('stage').dataset.screen = state.screen;
  $('stage').dataset.step = step?.id ?? 'ending';
  fadeOnSceneChange(state.screen === 'home' ? 'home' : step?.id ?? 'ending');
  $('home-button').hidden = state.screen === 'home';
  $('food-status').hidden = state.screen !== 'game' || step?.id !== 'seed';
  $('touch-controls').hidden = state.screen !== 'game';
  $('touch-controls').dataset.game = step?.id;
  $('overlay').hidden = state.screen === 'game';
  if (state.screen !== 'game' || step?.kind !== 'explore') showTalk(null);
  if (state.screen === 'story') showScene(lookAt(step.lines, state.lineIndex, step.look), true);
  else if (state.screen !== 'game') showScene(null, false);
  const dim = '<div class="dim-back"></div>';
  syncPreview();
  if (state.screen === 'home') {
    $('stage').dataset.homeMode=homeMode;
    // 홈·이름 판은 안내·결과 카드와 같은 모양(나무 리본 제목 + 종이 몸통, 12/15). 왼쪽 위 = 명예의 전당 판
    $('overlay').innerHTML = homePetButton()+boardHtml(homeBoard, safe)+(homeMode === 'name'
      ? `<section class="home-title brief-card name-panel" aria-labelledby="name-title"><header class="brief-ribbon"><span class="chapter">PLAYER</span><h1 id="name-title" class="name-title">어떻게 불러드릴까요?</h1></header><form id="name-form" class="brief-body"><div class="name-row"><input id="player-name" name="playerName" maxlength="${NAME_MAX}" autocomplete="off" placeholder="이름을 입력하세요" aria-label="플레이어 이름" value="${nameSuggestion}"><button type="button" id="name-dice" class="name-dice" aria-label="랜덤 이름 바꾸기" title="랜덤 이름">랜덤</button></div><div class="brief-start"><button type="submit" class="btn" data-primary>확인<span aria-hidden="true">▶</span></button><span class="press">Enter</span></div></form></section>`
      : `<section class="home-title home-logo" aria-labelledby="home-title-text"><h1 id="home-title-text"><img src="./assets/ui/title-logo.png" alt="기니의 탈출 작전" width="182" height="110"></h1>${button('start','시작하기',false,{ mark:false })}<p class="press-start" aria-hidden="true">Press SPACE to start</p></section>`) // 홈(12/15): 픽셀 로고(2배) + 시작하기 + 깜빡이는 안내
      +`<div id="board-detail">${boardDetailHtml(homeBoard, safe, button)}</div>`;
    $('stage').dataset.boardDetail = homeBoard.detail ? '1' : '';
    syncHomePetButton($('home-pet'),homePet.snapshot());
  } else if (state.screen === 'story') {
    // 대사 화면(확대 일러스트): 대화창을 누르거나 Enter·Space로 다음 줄
    const line = step.lines[state.lineIndex];
    if (step.id === 'prologue' && state.lineIndex === 0) {
      $('overlay').innerHTML = '<div class="prologue-shade"></div><button type="button" class="prologue-title" data-action="next" data-primary aria-label="프롤로그 넘기기"><span class="prologue-kicker">PROLOGUE</span><span class="prologue-headline">모두가 부러워하는<br>슈퍼스타, 기니.</span><span class="prologue-hint">Space · 다음</span></button>';
      prologueTitleTimer = setTimeout(advancePrologueTitle, 3000);
    } else if (line?.silent) {
      $('overlay').innerHTML = '<button type="button" class="ending-silent-scene" data-action="next" data-primary aria-label="다음 장면"><span>Space · 다음</span></button>';
    } else {
    $('overlay').innerHTML = `<button type="button" class="talk-box panel" data-action="next" data-primary>${talkInner({ ...line, index: state.lineIndex, total: step.lines.length })}</button>`;
    }
  } else if (state.screen === 'choice') {
    endingSelection = 'human';
    // 마지막 선택(12/15): 안내·결과 카드와 같은 나무 리본 제목 + 종이 몸통. 기니 얼굴 + 질문 → 두 길(고른 쪽 = 나무색 + 금색 테두리)
    $('overlay').innerHTML = '<section class="final-choice-screen" role="group" aria-label="마지막 선택"><section class="brief-card final-choice-card" aria-labelledby="final-choice-title"><header class="brief-ribbon"><span class="chapter">CHAPTER 09</span><h1 id="final-choice-title">마지막 선택</h1></header><div class="brief-body"><div class="final-choice-row"><img class="final-choice-portrait" src="./assets/story/portrait-guinea-bust-neutral.png" alt="" aria-hidden="true"><p class="final-choice-question">이제 어떤 길을 선택할까?</p></div><div class="final-choice-options"><button type="button" data-action="choose-human" class="final-choice-option selected" aria-pressed="true">다시 사람으로!</button><button type="button" data-action="choose-guinea" class="final-choice-option" aria-pressed="false">이대로 기니로!</button></div><p class="final-choice-help">← → 선택 · Space 결정</p></div></section></section>';
  } else if (state.screen === 'brief') {
    $('overlay').innerHTML = briefCard(step);
  } else if (state.screen === 'game') {
    $('overlay').innerHTML = '';
    hud = { progress: 0, satiety: null, seconds: 0, maxSeconds: 0, opinion: null };
    if (satietyDropIndex !== state.index) { // 이 단계에 처음 들어옴: 포만도가 줄었으면 상태표에서 줄어드는 모습을 보여 줌
      satietyDropIndex = state.index;
      satietyDrop = step?.satietyOnEnter != null && state.satietyFrom > state.satiety ? { from: state.satietyFrom, to: state.satiety, t: 0 } : null;
    }
  } else if (state.screen === 'result') {
    $('overlay').innerHTML = resultCard(step, state.result);
  } else if (state.screen === 'ending') {
    renderExtra(); // 처음 3초는 기니들만(캔버스), 그 뒤 팝업. 명예의 전당·미니게임를 열었으면 그 화면
  }
}
// 엔딩 팝업 버튼(12/15): 처음으로 · 명예의 전당(주 버튼, Space) · 미니게임(해골 아이콘). 세 칸 같은 너비
const endingButtons = () => button('home', '처음으로', false, { alt: true, mark: false }) + button('arcade', `<span class="btn-label">${pxIcon(SKULL_ICON)}미니게임</span>`, false, { alt: true, mark: false }) + button('hall', '명예의 전당', false, { mark: false }); // 처음으로 · 미니게임 · 명예의 전당(12/15)
// 엔딩 팝업(12/15): 안내·결과 카드와 같은 나무 리본 + 종이 몸통. 왼쪽 위에 두어 가운데 정문(샤)을 가리지 않음.
// 기니 엔딩 = 기니들이 플레이어 이름에게 고마워함(줄 나눔 app/ending-crowd.js endingLines), 사람 엔딩 = 다시 돌아온 일상
const endingPopup = () => {
  const body = state?.endingChoice === 'human'
    ? '<p class="ending-thanks"><span class="line">다시 돌아온 일상</span><span class="line sub">기니의 새로운 시작을 응원해 주세요!</span></p>'
    : `<p class="ending-thanks">${endingLines(playerName).map((line) => `<span class="line">${safe(line)}</span>`).join('')}</p>`;
  return `<section class="brief-card ending-popup" role="dialog" aria-labelledby="ending-title"><header class="brief-ribbon"><h1 id="ending-title">THE END</h1></header><div class="brief-body">${body}<div class="ending-actions">${endingButtons()}</div></div></section>`;
};
function showEndingPopup() {
  if (endingPopupShown || extra || state?.screen !== 'ending' || exhibitionNoticeAt !== null) return;
  endingPopupShown = true;
  sound.play('ui-popup');
  $('overlay').innerHTML = endingPopup();
  fitEndingTitle();
}
// 고마워요 글: 한 줄이라도 양옆 여백이 12px보다 좁아지면 글자를 한 단계(21 → 18) 줄입니다(긴 이름).
function fitEndingTitle() {
  const text = document.querySelector('.ending-thanks'); if (!text) return;
  const u = $('stage').getBoundingClientRect().width / 960, room = text.clientWidth - 24 * u;
  if ([...text.querySelectorAll('.line')].some((line) => line.getBoundingClientRect().width > room)) text.classList.add('tight');
}
// 엔딩에 들어오면 이름·플레이타임으로 명예의 전당에 자동 등록(12/15). 실패하면 명예의 전당의 '등록하기'로 다시 할 수 있음
function autoRegister() {
  const r = run;
  if (r.entry || r.pending) return;
  r.pending = hallStore.register({ name: playerName, comment: '', playtimeMs: r.playMs, food: r.food, dodgeMs: r.dodgeMs })
    .then((entry) => { r.entry = entry; if (run === r && extra?.kind === 'hall' && !extra.form) loadHall(); else if (run === r && extra) renderExtra(); })
    .catch((error) => console.warn('명예의 전당 자동 등록 실패', error))
    .finally(() => { r.pending = null; });
}
// ── 명예의 전당·미니게임 화면 ──
function closeExtra() { if (extra?.kind === 'play') extra.active?.dispose(); extra = null; delete $('stage').dataset.extra; }
function renderExtra() {
  const o = $('overlay'), touch = $('touch-controls');
  if (extra?.kind === 'play') { o.hidden = true; o.innerHTML = ''; touch.hidden = false; touch.dataset.game = extra.game === 'food' ? 'seed' : 'press'; $('stage').dataset.extra = `play-${extra.game}`; return; }
  touch.hidden = true; o.hidden = false;
  if (!extra) { delete $('stage').dataset.extra; o.innerHTML = endingPopupShown ? endingPopup() : ''; if (endingPopupShown) fitEndingTitle(); return; }
  $('stage').dataset.extra = extra.kind;
  const v = views();
  if (extra.kind === 'arcade') o.innerHTML = v.arcadeMenu(run);
  else if (extra.kind === 'arcade-result') o.innerHTML = v.arcadeResult({ ...extra, registered: !!run.entry });
  else if (extra.kind === 'hall') o.innerHTML = v.hall({ ...extra, online: hallStore.online }, run);
}
function showExtra(next) { closeExtra(); extra = next; endingPopupShown = true; clearInput(); sceneMusic(); renderExtra(); }
function playArcade(game) {
  if (!pInst || !ARCADE[game]) return;
  const finish = (result) => { if (extra?.kind === 'play' && extra.active === active) finishArcade(game, result.score); };
  const active = game === 'food' ? createSeedGame({ p: pInst, onFinish: finish, report, mode: 'hard' }) : createDodgeHardGame({ p: pInst, onFinish: finish });
  active.start();
  showExtra({ kind: 'play', game, active });
  resumed = true;
}
function finishArcade(game, score) {
  const field = ARCADE[game].field, old = run[field], newBest = old == null || score > old;
  run[field] = better(old, score);
  const view = { kind: 'arcade-result', game, score, best: run[field], newBest };
  showExtra(view);
  if (run.entry && newBest) hallStore.record(run.entry, { food: run.food, dodgeMs: run.dodgeMs }).catch((error) => {
    console.warn(error); view.saveNote = '명예의 전당에 저장하지 못했어요. 인터넷 연결을 확인해 주세요.'; if (extra === view) renderExtra();
  });
}
function openHall(patch = {}) { showExtra({ kind: 'hall', tab: 'people', page: 0, entries: null, loading: true, error: null, detail: null, form: null, ...patch }); loadHall(); }
function loadHall(after) {
  const view = extra; if (view?.kind !== 'hall') return;
  view.loading = true; view.error = null;
  hallStore.list().then((entries) => { view.entries = entries; view.loading = false; after?.(view); if (extra === view) renderExtra(); })
    .catch((error) => { console.warn(error); view.loading = false; view.error = '명예의 전당을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'; if (extra === view) renderExtra(); });
}
function hallAct(action, data = {}) {
  const view = extra;
  if (action === 'hall-tab') Object.assign(view, { tab: data.id, page: 0, detail: null });
  else if (action === 'hall-page') view.page = Math.max(0, Math.min(hallPageCount(view, run.entry?.id) - 1, view.page + Number(data.id || 0)));
  else if (action === 'hall-person') view.detail = data.id;
  else if (action === 'hall-list') view.detail = null;
  else if (action === 'hall-register') { // 자동 등록됐으면 소감만(지금 소감을 채워 둠), 아니면 이름+소감 등록
    const mine = run.entry ? (view.entries ?? []).find((e) => e.id === run.entry.id) : null;
    view.form = { name: playerName, comment: mine?.comment ?? '', mode: run.entry || run.pending ? 'comment' : 'register' };
    renderExtra(); $('hall-comment')?.focus?.(); return;
  }
  else if (action === 'hall-cancel') view.form = null;
  else if (action === 'hall-reload') { loadHall(); }
  renderExtra();
}
async function submitHall() {
  const view = extra;
  if (view?.kind !== 'hall' || !view.form || view.form.busy) return;
  view.form.comment = cleanComment($('hall-comment')?.value ?? '');
  view.form.busy = true; view.form.error = null; renderExtra();
  try {
    if (run.pending) await run.pending; // 자동 등록이 아직 저장 중이면 끝날 때까지
    if (run.entry) await hallStore.comment(run.entry, view.form.comment);
    else run.entry = await hallStore.register({ name: playerName, comment: view.form.comment, playtimeMs: run.playMs, food: run.food, dodgeMs: run.dodgeMs });
    sound.play('game-clear');
    if (extra !== view) return;
    Object.assign(view, { form: null, tab: 'people', detail: null });
    loadHall((v) => { v.page = 0; }); // 내 이름은 사람 목록 맨 위에 고정
    renderExtra();
  } catch (error) {
    console.warn(error);
    view.form.busy = false; view.form.error = '저장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.';
    if (extra === view) renderExtra();
  }
}
function extraBack() {
  if (extra?.kind === 'hall' && (extra.detail || extra.form)) { extra.detail = null; extra.form = null; renderExtra(); return; }
  closeExtra(); sceneMusic(); renderExtra();
}
// 하드 모드 한 판(640×360 좌표로 그리고 1.5배 확대)
function drawArcade(p) {
  const game = extra.active;
  if (!document.hidden && exhibitionNoticeAt === null && !homeConfirm && !helpOpen) { game.update(frameSeconds(p.deltaTime, extra.game === 'food' ? 'seed' : 'arcade', resumed), controls.read()); resumed = false; }
  if (extra?.kind !== 'play' || extra.active !== game) return; // 한 판이 끝나 결과 화면으로 바뀜
  p.noSmooth(); p.push(); p.scale(CODE_SCALE); game.draw(); p.pop();
}
// 엔딩 장면: 배경 + 작은 기니들이 총총총(960×540 그대로). 기니 엔딩 = 서울기니대학교 정문, 사람 엔딩 = 팬미팅 현장
function drawEnding(p) {
  const seconds = endingAt === null ? 0 : (Date.now() - endingAt) / 1000;
  // 대학교는 기니 엔딩에서만 세워지므로 사람 엔딩에는 정문을 쓰지 않습니다.
  backdrop(p, (state?.endingChoice === 'human' ? endingPictures.fanmeeting : endingPictures.university) ?? pictures.home);
  p.noStroke();
  endingCrowd(seconds, { reduced: homeReduced }).forEach((g, i) => {
    const petted = Date.now() - (endingPets.get(i) ?? -Infinity);
    if (petted < ENDING_PET_MS) Object.assign(g, { lift: 0, pose: { mode: 'interact', t: petted / 1000 } }); // 누른 기니: 멈춰서 움찔
    p.fill(9, 14, 24, 70); p.ellipse(g.x, g.y, g.size * .7 - g.lift * 1.2, g.size * .16); // 바닥 그림자(뛰면 작아짐)
    drawGuinea(p, g.x, g.y - g.size / 2 - g.lift, g.direction, g.size, g.pose);
  });
  drawHearts(p, frameSeconds(p.deltaTime, 'hud'));
  if (endingPopupDue(seconds)) showEndingPopup();
}

// 안내 팝업(픽셀 게임의 미션 카드처럼): 리본 제목 → 목표 → 조작 키 → 규칙 칩 → 시작. 내용은 story/script.js의 brief.
const KEY_LABEL = { left: '←', up: '↑', right: '→', down: '↓' };
function briefCard(step) {
  const b = step.brief;
  if (!b) return `<div class="dim-back"></div><section class="popup panel"><span class="note">CHAPTER ${safe(step.chapter)}</span><h1>${safe(step.title)}</h1><div class="box"><strong>${safe(step.instruction)}</strong><p>${safe(step.detail)}</p></div>${button('play','시작하기')}</section>`;
  const keys = (b.keys ?? []).map((k) => `<kbd>${safe(KEY_LABEL[k] ?? k)}</kbd>`).join('');
  const rules = (b.rules ?? []).map(([chip, text, tone]) => `<li><span class="chip${tone ? ` ${tone}` : ''}">${safe(chip)}</span>${safe(text)}</li>`).join('');
  return `<div class="dim-back light"></div><section class="brief-card" aria-labelledby="brief-title">
    <header class="brief-ribbon"><span class="chapter">CHAPTER ${safe(step.chapter)}</span><h1 id="brief-title">${safe(step.title)}</h1></header>
    <div class="brief-body">
      <p class="brief-goal"><span class="bang" aria-hidden="true">!</span>${safe(b.goal)}</p>
      <div class="brief-keys"><span class="label">조작</span>${keys}<span class="keys-note">${safe(b.keysNote ?? '')}</span></div>
      <ul class="brief-rules">${rules}</ul>
      <div class="brief-start">${button('play','시작하기')}<span class="press">Space</span></div>
    </div></section>`;
}
// 결과 표시 ✓ ×. 갈무리 글꼴에 ✓가 없고 글자는 칸 가운데에 딱 맞지 않아서 픽셀 그림으로 그립니다(X = 칠한 칸).
const pixelMark = (rows) => `<svg viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" style="width:calc(var(--u)*${rows[0].length * 2});height:calc(var(--u)*${rows.length * 2})">${rows.flatMap((row, y) => [...row].map((c, x) => (c === 'X' ? `<rect x="${x}" y="${y}" width="1" height="1"/>` : ''))).join('')}</svg>`;
const MARK = {
  win: pixelMark(['......XX', '.....XXX', 'XX..XXX.', 'XXXXXX..', '.XXXX...', '..XX....']),
  lose: pixelMark(['XX....XX', '.XX..XX.', '..XXXX..', '...XX...', '..XXXX..', '.XX..XX.', 'XX....XX']),
};
// 결과 팝업도 안내 카드와 같은 모양: 리본(성공 초록·실패 빨강) → 결과 한 줄 → 기록·팁 칩 → 버튼
function resultCard(step, result) {
  const success = result.success, r = step.brief?.result ?? {};
  const chips = [];
  if (r.score && (success || r.score[2] !== 'win')) chips.push([r.score[0], r.score[1].replace('{n}', result.score), success ? 'good' : '']); // [칩, 설명, 'win'이면 성공일 때만]
  if (!success && r.tip) chips.push(['TIP', r.tip, 'warn']);
  const rules = chips.map(([chip, text, tone]) => `<li><span class="chip${tone ? ` ${tone}` : ''}">${safe(chip)}</span>${safe(text)}</li>`).join('');
  return `<div class="dim-back light"></div><section class="brief-card result-card ${success ? 'win' : 'lose'}" aria-labelledby="result-title">
    <header class="brief-ribbon"><span class="chapter">CHAPTER ${safe(step.chapter)} · ${safe(step.title)}</span><h1 id="result-title">${success ? '잘했어요, 기니!' : '한 번 더 해볼까요?'}</h1></header>
    <div class="brief-body">
      <p class="brief-goal"><span class="bang" aria-hidden="true">${success ? MARK.win : MARK.lose}</span>${safe(result.reason)}</p>
      ${rules ? `<ul class="brief-rules">${rules}</ul>` : ''}
      <div class="brief-start">${success ? button('next','이야기 이어가기', false, { mark: false, glow: true }) + button('retry','다시 해보기', false, { alt: true, mark: false }) : button('retry','다시 도전하기', false, { mark: false })}</div>
    </div></section>`;
}
// 안내 화면이면 그 게임을 하나 만들어 UI 없는 장면만 그립니다(update 없이 시작 상태 그대로).
function syncPreview() {
  const key = (state?.screen === 'brief' || state?.screen === 'result') && typeof factories[state.step?.id] === 'function' ? `${state.step.id}:${state.screen}` : null;
  if (key === previewKey) return;
  preview?.dispose?.(); preview = null; previewKey = key;
  if (!key || !pInst) return;
  try {
    const game = factories[state.step.id]({ p: pInst, onFinish() {}, report() {}, satiety: state.satiety, assets: pictures, width: 640, height: 360, step: state.step, scene: state.screen }); // scene: 'brief' | 'result'(길찾기는 끝난 모습 그대로)
    if (typeof game.drawScene !== 'function') { game.dispose?.(); return; }
    game.start(); preview = game;
  } catch (error) { console.warn('안내 배경 장면을 못 그렸어요', error); preview = null; }
}

function backdrop(p, image) {
  if (!image) { p.background('#27344b'); return; }
  const scale = Math.max(SCREEN.width/image.width,SCREEN.height/image.height);
  const width = image.width*scale, height=image.height*scale;
  p.image(image,(SCREEN.width-width)/2,(SCREEN.height-height)/2,width,height);
}

async function boot() {
  applyTheme($('stage')); // 처음 로딩 화면도 같은 색·글꼴
  startLoading(LOADING_TIPS.boot, { isReady: () => !!flow }); // 그림을 다 받을 때까지(최소 4초)
  if (!window.p5) {
    await new Promise((resolve, reject) => {
      if (window.p5) return resolve();
      const script = document.querySelector('script[src*="p5.min.js"]');
      script.addEventListener('load', resolve, {once:true});
      script.addEventListener('error', () => reject(new Error('p5.js를 불러오지 못했어요. npm install 후 다시 실행해 주세요.')), {once:true});
    });
  }
  let petLayer = null; // 홈 기니 전용 캔버스(판 앞)
  new window.p5((p) => {
    pInst = p;
    p.setup = async () => {
      try {
        const canvas = p.createCanvas(SCREEN.width,SCREEN.height); canvas.parent('canvas-root'); // 960×540
        canvas.elt.setAttribute('role','img'); canvas.elt.setAttribute('aria-label','기니의 탈출 작전 게임 장면');
        p.pixelDensity(1); p.noSmooth();
        // 홈 기니는 따로 투명 캔버스에 그려 명예의 전당 판(DOM)보다 앞에 둡니다(12/15). 판 상세 카드가 열리면 그 뒤로(style.css .home-pet-layer)
        try {
          petLayer = p.createGraphics(SCREEN.width, SCREEN.height); petLayer.pixelDensity(1); petLayer.noSmooth();
          petLayer.elt.id = 'home-pet-layer'; petLayer.elt.className = 'home-pet-layer'; petLayer.elt.setAttribute('aria-hidden', 'true'); petLayer.elt.style.display = '';
          $('overlay').after(petLayer.elt);
        } catch { petLayer = null; } // 안 되면 예전처럼 배경 캔버스에
        applyTheme($('stage'));                       // game-theme.js 값 → CSS 변수
        try { await document.fonts?.load?.(`12px ${FONT.family}`); p.textFont(FONT.family); } catch {} // 캔버스 글자도 같은 픽셀 글꼴
        // 현서 그림 불러오기(없는 그림은 각 게임의 임시 그림으로 대신). 대사 일러스트는 미리 받아 둡니다.
        if (typeof Image === 'function') for (const src of STORY_IMAGES) { const image = new Image(); image.src = src; storyPictures.push(image); } // 붙잡아 두면 캐시에 남음
        const [backs, food, maze, press, hall, office, guinea, ending] = await Promise.all([loadArt(p, assetManifest, { required: true }), loadArt(p, foodArt), loadArt(p, mazeArt), loadArt(p, pressArt), loadArt(p, hallArt), loadArt(p, officeArt), loadArt(p, guineaMotionArt), loadArt(p, endingArt)]);
        endingPictures = ending;
        pictures = backs; Object.assign(art.food, food); Object.assign(art.maze, maze); Object.assign(art.press, press); Object.assign(art.hall, hall); Object.assign(art.office, office); Object.assign(art.guinea, guinea);
        flow = createFlow({ steps: storySteps, clearInput, onChange: render,
          createGame(id,onFinish,{ satiety, satietyFrom } = {}) { // 지금 포만도와 바로 전 값(%, app/satiety.js)
            if (!factories[id]) throw new Error(`등록되지 않은 게임: ${id}`);
            return withSound(id, { onFinish, report }, (hooked) => factories[id]({ p, ...hooked, satiety, satietyFrom, assets: pictures, width:640, height:360, step: storySteps.find((s) => s.id === id) }));
          } });
        state = flow.getState();
      } catch (error) { showError(error); }
    };
    p.draw = () => {
      if (!flow) { p.background('#27344b'); return; }
      if (!firstPaint) { p.noSmooth();render(state);firstPaint=true; }
      if (state.screen === 'game') {
        if (!document.hidden && exhibitionNoticeAt === null && !homeConfirm && !helpOpen && !loadingStop) { // 전시 안내·'처음으로' 확인 팝업·도움말·로딩 화면이 떠 있으면 게임을 멈춤
          flow.update(frameSeconds(p.deltaTime,state.step.id,resumed),controls.read());
          resumed=false;
        }
        // 게임은 640×360 좌표로 그리고 여기서 1.5배(960×540)로 확대합니다. 그림 PNG는 960 기준 크기로 받아 1:1로 보입니다.
        if (state.screen === 'game') {
          p.noSmooth(); p.push(); p.scale(CODE_SCALE); flow.draw();
          const sat = hudSatiety(frameSeconds(p.deltaTime, 'hud'));
          if (!talkCloseup) drawHud(p, { ...hud, ...stageOf(storySteps, state.step?.id), ...sat }); // 왼쪽 위 상태표(모든 스테이지 공통)
          p.pop();
          drawHearts(p, frameSeconds(p.deltaTime, 'hud'));
        }
      } else {
        // 대사 화면은 #closeup 일러스트가 덮으므로 캔버스는 안내·결과·홈 배경만 그립니다.
        if (state.screen === 'result' && lastFrame) { p.noSmooth(); p.image(lastFrame, 0, 0, SCREEN.width, SCREEN.height); return; } // 실패: 멈춘 마지막 장면
        if (preview) { p.noSmooth(); p.push(); p.scale(CODE_SCALE); preview.drawScene(); p.pop(); return; } // 안내: 실제 게임 장면(UI 없음)
        p.noSmooth();
        if (state.screen === 'ending') { if (extra?.kind === 'play') drawArcade(p); else drawEnding(p); return; }
        if(state.screen==='home') {
          if(!document.hidden) {
            const input=homeControls.read(),before=homePet.snapshot();
            if(before.owner==='guinea'&&before.phase==='walking'&&input.commands.includes('act'))sound.play('interact');
            homePet.update(frameSeconds(p.deltaTime,'home',resumed),input);resumed=false;
          }
          const pet=homePet.snapshot();
          backdrop(p,pictures.homeEmpty??pictures.home);
          if(petLayer){petLayer.clear();drawHomePet(petLayer,pet,{reduced:homeReduced});}else drawHomePet(p,pet,{reduced:homeReduced});
          syncHomePetButton($('home-pet'),pet);
          Object.assign($('stage').dataset,{petPhase:pet.phase,petOwner:pet.owner,petX:String(Math.round(pet.x)),petY:String(Math.round(pet.y)),petMode:pet.pose.mode});
        } else backdrop(p,pictures.home);
      }
    };
  });
}

// '처음으로' 확인 팝업. 주 버튼(Enter·Space)은 실수로 진행을 날리지 않게 '계속하기', Esc·바깥 누르기도 계속하기.
function openHomeConfirm() {
  homeConfirm = true; clearInput();
  $('stage').dataset.notice = '1';
  $('home-button').hidden = true;
  $('overlay').hidden = false;
  $('overlay').innerHTML = noticeCard({ id: 'home-confirm-title', kicker: '처음으로', title: '처음으로 돌아가시겠습니까?', body: '<p class="brief-goal"><span class="bang" aria-hidden="true">!</span>지금까지 진행한 내용은 사라져요.</p>', actions: button('home-cancel', '계속하기', false, { mark: false }) + button('home-confirm', '처음으로', false, { alt: true, mark: false }), dim: 'home-cancel' });
}
function closeHomeConfirm() {
  homeConfirm = false; delete $('stage').dataset.notice; clearInput();
  resumed = true; // 멈춰 있던 시간만큼 게임 시간이 한꺼번에 흐르지 않게
  if (state?.screen === 'game') { $('overlay').innerHTML = ''; $('overlay').hidden = true; $('home-button').hidden = false; } // 게임 중이면 팝업만 걷음(상태표 값 유지)
  else render(state); // 대사·안내·결과 화면은 그대로 다시 그림
}
function act(action, data = {}) {
  if (!flow) return;
  if (loadingStop) return; // 로딩 화면이 떠 있는 동안은 입력 안 받음
  if (action === 'exhibition-restart') { exhibitionHome(); return; }
  if (action === 'exhibition-continue') { exhibitionContinue(); return; }
  if (exhibitionNoticeAt !== null) return;
  if (action === 'home-cancel') { if (homeConfirm) closeHomeConfirm(); return; }
  if (action === 'home-confirm') { exhibitionHome(); return; }
  if (homeConfirm) return;
  markExhibitionActivity();
  if (action === 'start' && state?.screen === 'home') {
    run = freshRun(); run.startedAt = Date.now(); // 플레이타임은 '시작하기'를 누른 순간부터
    homeMode = 'name';
    nameSuggestion = randomName(nameSuggestion); // 들어올 때마다 새 랜덤 이름
    render(state);
    focusNickname(); // 새 입력칸이 생긴 즉시 방향키·Space를 이름에 넘깁니다.
    return;
  }
  if (action === 'home') { exhibitionHome(); return; }
  if (action.startsWith('board-') && state?.screen === 'home') { boardAct(action, data); return; } // 홈 왼쪽 위 명예의 전당 판
  if (state?.screen === 'ending') { // 엔딩 뒤 화면들
    if (action === 'hall') { openHall(); return; }
    if (action === 'arcade') { showExtra({ kind: 'arcade' }); return; }
    if (action === 'arcade-food' || action === 'arcade-dodge') { playArcade(action.slice(7)); return; }
    if (action === 'extra-back') { extraBack(); return; }
    if (action.startsWith('hall-') && extra?.kind === 'hall') { hallAct(action, data); return; }
  }
  if (state?.screen === 'choice') {
    if (action === 'choose-human' || action === 'choose-guinea') { endingSelection = action === 'choose-human' ? 'human' : 'guinea'; flow.chooseEnding(endingSelection); return; }
    if (action === 'choice-move') {
      endingSelection = endingSelection === 'human' ? 'guinea' : 'human';
      $('overlay').querySelectorAll('.final-choice-option').forEach((el) => (el.classList.toggle('selected', el.dataset.action === 'choose-' + endingSelection), el.setAttribute('aria-pressed', String(el.dataset.action === 'choose-' + endingSelection))));
      return;
    }
  }
  if (leaving) return; // 화면이 어두워지는 중에는 다른 입력을 받지 않음
  if (action === 'next' && leavesStep()) { leaveWithFade(); return; }
  if (typeof flow[action] === 'function') flow[action]();
}
document.addEventListener('pointerdown', markExhibitionActivity, true);
document.addEventListener('keydown', markExhibitionActivity, true);
document.addEventListener('pointermove', (event) => { if (event.buttons) markExhibitionActivity(); }, true);
setInterval(exhibitionTick, 250).unref?.(); // unref: Node 테스트에서는 이 타이머 때문에 프로그램이 안 끝나지 않게(브라우저에는 영향 없음)
// 마우스와 키보드가 동일한 선택 상태를 공유합니다.
$('overlay').addEventListener('pointerover', (event) => {
  if (state?.screen !== 'choice') return;
  const option = event.target.closest?.('.final-choice-option');
  if (!option || !option.dataset.action) return;
  const choice = option.dataset.action === 'choose-human' ? 'human' : 'guinea';
  if (endingSelection === choice) return;
  endingSelection = choice;
  $('overlay').querySelectorAll('.final-choice-option').forEach((el) => {
    const active = el.dataset.action === 'choose-' + choice;
    el.classList.toggle('selected', active);
    el.setAttribute('aria-pressed', String(active));
  });
});
$('overlay').addEventListener('click', (event) => {
  const target=event.target.closest('[data-action]'); if(!target) return;
  if (target.dataset.action === 'play') sound.play('ui-start'); // 안내 카드 '시작하기' = 출발 소리
  else if (!(target.dataset.action === 'next' && state?.screen === 'story')) sound.play('ui-button'); // 대사 넘김은 render가 소리 냄
  act(target.dataset.action, target.dataset);
});
// 대사 화면: 대화창 밖(그림 위)을 눌러도 다음 대사로
$('stage').addEventListener('click', (event) => {
  if (state?.screen !== 'story' || leaving || homeConfirm || helpOpen || event.target.closest?.('button,select,input,label,a,form,.popup,[data-action]')) return;
  $('overlay').querySelector('[data-primary]')?.click();
});
$('overlay').addEventListener('click',(event)=>{
  if(state?.screen!=='home'||!event.target.closest('#home-pet'))return;
  clearInput();homePet.click();sound.play('guinea-wheek'); // 기니를 누르면 '휘익 휘익'
  event.target.closest('#home-pet').focus?.({preventScroll:true});
});
document.addEventListener('focusin',(event)=>{
  if(state?.screen==='home'&&event.target.id==='player-name'){homePet.enterName();clearInput();}
});
$('overlay').addEventListener('click', (event) => { // 이름 화면 '랜덤' 버튼: 다른 랜덤 이름으로 바꿈
  if (!event.target.closest('#name-dice')) return;
  sound.play('ui-button');
  const input = $('player-name'); if (!input) return;
  nameSuggestion = randomName(input.value.trim());
  input.value = nameSuggestion;
  input.focus(); input.select();
});
$('overlay').addEventListener('input', (event) => { if (event.target.id === 'player-name') sound.play('ui-type'); });
$('overlay').addEventListener('submit', (event) => {
  if (event.target.id === 'hall-form') { event.preventDefault(); sound.play('ui-button'); submitHall(); return; } // 명예의 전당 등록
  if (event.target.id !== 'name-form') return;
  event.preventDefault();
  sound.play('ui-button');
  const value = clampName($('player-name')?.value).trim();
  playerName = value || '기니';
  homeMode = 'title';
  flow.start();
});
// '처음으로': 실수로 눌러 진행을 날리지 않게 '처음으로 돌아가시겠습니까?' 팝업을 띄움(엔딩에서는 바로)
$('home-button').addEventListener('click', (event) => {
  sound.play('ui-button'); event.currentTarget.blur();
  if (!flow || exhibitionNoticeAt !== null) return;
  if (state?.screen === 'ending') { act('home'); return; }
  if (!homeConfirm) { sound.play('ui-popup'); openHomeConfirm(); }
});
// 효과음: 첫 키·클릭 때 오디오 켜기(브라우저 자동재생 제한), M 키나 오른쪽 아래 버튼으로 음소거
window.guineaSound = sound; // 확인용: 콘솔에서 guineaSound.history
window.guineaArcade = { get active() { return extra?.kind === 'play' ? extra.active : null; }, get run() { return { ...run }; } }; // 확인용: 하드 모드 진행·이번 판 기록
document.addEventListener('pointerdown', () => sound.unlock(), true);
$('sound-toggle')?.addEventListener('click', (event) => { sound.unlock(); sound.toggleMute(); event.currentTarget.blur(); });
// 도움말: 처음 조작 안내 화면(기니의 방) 그림을 가운데에 띄움. Space·Enter·Esc·아무 데나 누르면 닫힘
function openHelp() {
  helpOpen = true; clearInput();
  $('help-layer').hidden = false; $('help-toggle').setAttribute('aria-expanded', 'true');
}
function closeHelp() {
  helpOpen = false; clearInput();
  resumed = true; // 멈춰 있던 시간만큼 게임 시간이 한꺼번에 흐르지 않게
  $('help-layer').hidden = true; $('help-toggle').setAttribute('aria-expanded', 'false');
}
$('help-toggle')?.addEventListener('click', (event) => { event.currentTarget.blur(); sound.play('ui-popup'); if (helpOpen) closeHelp(); else openHelp(); });
$('help-layer')?.addEventListener('click', (event) => { event.stopPropagation(); sound.play('ui-button'); closeHelp(); }); // 대사 화면의 '눌러서 다음'으로 번지지 않게
sound.onChange((muted) => {
  const toggle = $('sound-toggle'); if (!toggle) return;
  toggle.textContent = muted ? '소리 끔' : '소리 켬';
  toggle.dataset.muted = String(muted);
  toggle.setAttribute?.('aria-pressed', String(muted));
});
// 기니 쓰다듬기: 돌아다니는 장면(방·복도·사장실 조사)과 엔딩에서 기니를 누르면 움찔 + 기니 소리.
// 시간 싸움인 미니게임(먹이·길찾기·기자회견)에서는 받지 않습니다. 홈 기니는 home-pet이 따로 처리합니다.
// 누른 곳 → 화면 좌표(960×540). 버튼·대화창·팝업 위면 null
function stagePoint(event) {
  if (!flow || exhibitionNoticeAt !== null || homeConfirm || helpOpen || leaving || extra) return null; // 명예의 전당·하드 모드 중엔 엔딩 기니 쓰다듬기 없음
  if (event.target.closest?.('button,select,input,label,a,form,#talk,.popup,.brief-card,.home-logo')) return null; // 버튼·대화창·팝업·카드를 누른 건 제외
  const box = $('stage').getBoundingClientRect(); if (!box.width) return null;
  return { x: (event.clientX - box.left) / box.width * SCREEN.width, y: (event.clientY - box.top) / box.height * SCREEN.height };
}
// 엔딩 기니 중 그 자리에 있는 기니 번호(앞줄부터), 없으면 -1
function endingGuineaAt(sx, sy) {
  if (state?.screen !== 'ending' || endingAt === null) return -1;
  const crowd = endingCrowd((Date.now() - endingAt) / 1000, { reduced: homeReduced });
  for (let i = crowd.length - 1; i >= 0; i--) { const g = crowd[i]; if (guineaHit(g.x, g.y - g.size / 2 - g.lift, sx, sy, g.size)) return i; }
  return -1;
}
const guineaUnder = (pt) => !!pt && (state?.screen === 'game' ? flow.guineaAt(pt.x / CODE_SCALE, pt.y / CODE_SCALE) : endingGuineaAt(pt.x, pt.y) >= 0);
$('stage').addEventListener('pointerdown', (event) => {
  const pt = stagePoint(event); if (!pt) return;
  let hit = false;
  if (state?.screen === 'game') {
    if (flow.pointer(pt.x / CODE_SCALE, pt.y / CODE_SCALE)) return; // 사장실 숫자판 등 마우스로 누르는 UI(소리는 게임이 냄)
    hit = flow.pet(pt.x / CODE_SCALE, pt.y / CODE_SCALE);
  }
  else { const i = endingGuineaAt(pt.x, pt.y); if (i >= 0) { endingPets.set(i, Date.now()); hit = true; } }
  if (hit) { sound.play('guinea-wheek'); rub = { x: pt.x, y: pt.y, dist: 0 }; }
});
// 쓰다듬기: 기니 위에서는 손바닥 커서, 마우스를 기니 위에서 흔들기만 해도 하트가 퐁퐁(12/12 2차: 누르지 않아도 됨).
// 움찔·소리는 기니를 누를 때 한 번
let rub = null;
const hearts = []; // { x, y, t, dx } 화면 좌표(960×540)
const RUB_STEP = 22; // 기니 위에서 움직인 거리(px)마다 하트 하나
$('stage').addEventListener('pointermove', (event) => {
  const pt = stagePoint(event), over = guineaUnder(pt);
  if (($('stage').dataset.petHover === '1') !== over) $('stage').dataset.petHover = over ? '1' : '';
  if (!over) { rub = null; return; }
  if (!rub) rub = { x: pt.x, y: pt.y, dist: 0 };
  rub.dist += Math.hypot(pt.x - rub.x, pt.y - rub.y); rub.x = pt.x; rub.y = pt.y;
  while (rub.dist >= RUB_STEP) { rub.dist -= RUB_STEP; if (hearts.length < 24) hearts.push({ x: pt.x, y: pt.y - 10, t: 0, dx: (Math.random() - .5) * 30 }); }
});
$('stage').addEventListener('pointerup', () => { rub = null; });
$('stage').addEventListener('pointerleave', () => { rub = null; $('stage').dataset.petHover = ''; });
// 픽셀 하트(7×6칸, 한 칸 3px). 위로 떠오르며 0.9초 동안 사라짐
const HEART = ['.KK.KK.', 'KRRKRRK', 'KRWRRRK', '.KRRRK.', '..KRK..', '...K...'];
function drawHearts(p, dt) {
  for (let i = hearts.length - 1; i >= 0; i--) {
    const h = hearts[i]; h.t += dt;
    if (h.t >= .9) { hearts.splice(i, 1); continue; }
    const a = 255 * (1 - h.t / .9), x = Math.round(h.x + h.dx * h.t - 10), y = Math.round(h.y - 46 * h.t - 9);
    p.noStroke();
    HEART.forEach((row, j) => [...row].forEach((c, k) => {
      if (c === '.') return;
      p.fill(...(c === 'K' ? [74, 22, 34] : c === 'W' ? [255, 230, 236] : [232, 84, 110]), a); p.rect(x + k * 3, y + j * 3, 3, 3);
    }));
  }
}
$('talk').addEventListener('click', (event) => { event.currentTarget.blur(); controls.press('act'); }); // 대화창을 눌러도 다음 줄

document.addEventListener('keydown',(event) => {
  sound.unlock();
  if (event.target.matches?.('input,textarea,select,[contenteditable="true"]')) return;
  if (helpOpen) { // 도움말: Space·Enter·Esc = 닫기, M = 소리, 나머지 키는 게임에 안 보냄
    if (event.code === 'KeyM' && !event.repeat) sound.toggleMute();
    else if (['Space', 'Enter', 'Escape'].includes(event.code)) { event.preventDefault(); if (!event.repeat) { sound.play('ui-button'); closeHelp(); } }
    else if (event.code !== 'Tab') event.preventDefault();
    return;
  }
  if (loadingStop) { if (event.code === 'KeyM' && !event.repeat) sound.toggleMute(); else event.preventDefault(); return; } // 로딩 중: 소리 켜기/끄기만
  if (state?.screen === 'home' && homeBoard.detail) { // 홈 명예의 전당 상세 카드: Esc·Enter·Space = 닫기
    if (['Escape', 'Enter', 'Space'].includes(event.code) && !event.repeat) { event.preventDefault(); act('board-close'); }
    else if (event.code !== 'Tab') event.preventDefault();
    return;
  }
  if(state?.screen==='home'&&homePet.acceptsKey(event.code)) {
    event.preventDefault();homeControls.keyDown(event.code,event.repeat);return;
  }
  if (event.code === 'KeyM' && !event.repeat) { sound.toggleMute(); return; }
  if (exhibitionNoticeAt !== null) { // 전시 안내: Enter·Space = 이어서 하기, 나머지 키는 게임에 안 보냄
    if ((event.code==='Enter' || event.code==='Space') && !event.repeat && !event.target.closest?.('button,a')) { event.preventDefault(); $('overlay').querySelector('[data-primary]')?.click(); }
    return;
  }
  if (homeConfirm) { // '처음으로' 확인 팝업: Enter·Space = 계속하기(주 버튼), Esc = 계속하기, 나머지 키는 게임에 안 보냄
    if ((event.code === 'Enter' || event.code === 'Space') && !event.repeat && !event.target.closest?.('button,a')) { event.preventDefault(); $('overlay').querySelector('[data-primary]')?.click(); }
    else if (event.code === 'Escape') { event.preventDefault(); act('home-cancel'); }
    else if (event.code !== 'Tab') event.preventDefault();
    return;
  }
  if (state?.screen === 'choice') {
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.code)) {
      event.preventDefault(); if (!event.repeat) act('choice-move'); return;
    }
    if (['Space','Enter'].includes(event.code)) {
      event.preventDefault(); if (!event.repeat) act('choose-' + endingSelection); return;
    }
    return;
  }
  if (state?.screen === 'ending' && extra && extra.kind !== 'play') { // 명예의 전당·게임 목록: Esc = 뒤로, ← → = 쪽 넘기기
    if (event.code === 'Escape') { event.preventDefault(); act('extra-back'); return; }
    if (extra.kind === 'hall' && !extra.form && !extra.detail && !event.repeat && (event.code === 'ArrowLeft' || event.code === 'ArrowRight')) { event.preventDefault(); act('hall-page', { id: event.code === 'ArrowLeft' ? '-1' : '1' }); return; }
  }
  if (state?.screen === 'game' || extra?.kind === 'play') {
    if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD','Space','Enter','Backspace','KeyE','KeyP'].includes(event.code)
      || /^(?:Digit|Numpad)\d$/u.test(event.code)) { event.preventDefault(); controls.keyDown(event.code,event.repeat); }
    return;
  }
  // 대사 화면: → ↓ 도 다음 대사, ← 는 앞 대사(안내에는 Space만 적지만 방향키·클릭도 됩니다)
  if (state?.screen === 'story' && !event.repeat && ['ArrowRight', 'ArrowDown', 'ArrowLeft'].includes(event.code)) {
    event.preventDefault();
    if (event.code === 'ArrowLeft') act('prev'); else $('overlay').querySelector('[data-primary]')?.click();
    return;
  }
  // 게임 밖(홈·대사·안내·결과): Enter·Space = 주 버튼(대사 넘기기 포함). 버튼에 포커스가 있으면 브라우저 기본 동작에 맡깁니다.
  if ((event.code==='Enter' || event.code==='Space') && !event.repeat && !event.target.closest?.('button,a')) {
    const primary=$('overlay').querySelector('[data-primary]');
    if(primary) { event.preventDefault(); primary.click(); }
  }
});
document.addEventListener('keyup',(event) => {controls.keyUp(event.code);homeControls.keyUp(event.code);});
window.addEventListener('blur',clearInput);
document.addEventListener('visibilitychange',()=>{clearInput();resumed=true;});
for (const control of document.querySelectorAll('[data-direction]')) {
  control.addEventListener('pointerdown',(event) => { event.preventDefault(); control.setPointerCapture(event.pointerId); controls.pointerDown(event.pointerId,control.dataset.direction); });
  for(const name of ['pointerup','pointercancel','lostpointercapture']) control.addEventListener(name,(event) => controls.pointerUp(event.pointerId));
}
window.addEventListener('pagehide', (event) => {
  clearInput();
  if (!event.persisted) { flow?.dispose(); pInst?.remove(); }
});
boot().catch(showError);
