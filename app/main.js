import { createFlow } from './flow.js';
import { storySteps } from '../story/script.js';
import { assetManifest, foodArt, mazeArt } from '../assets/manifest.js';
import { art, loadArt } from './art.js';
import { LOOKS, lookAt, PHONE_FRAME, STORY_IMAGES } from '../story/looks.js';
import { createSeedGame } from '../games/seed/game.js';
import { createMazeGame } from '../games/maze/game.js';
import { createRoomScene } from '../games/room/game.js';
import { createGameInput } from './input.js';
import { frameSeconds } from './frame-time.js';
import { SCREEN, CODE_SCALE, FONT } from './game-theme.js';
import { applyTheme } from './apply-theme.js';
import { sound } from './sound.js';
import { screenSounds, withSound } from './sound-hooks.js';

const $ = (id) => document.getElementById(id);
const controls = createGameInput();
let flow, pInst, pictures = {}, state, firstPaint = false;
let resumed = false;
let homeMode = 'title';
let playerName = '기니';
const factories = { room: createRoomScene, seed: createSeedGame, maze: createMazeGame };
const safe = (value = '') => String(value).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// 공통 버튼(app/ui.css .btn). 주 버튼은 Enter·Space로도 눌립니다.
const button = (action, label, sub = false) => `<button type="button" class="btn${sub ? ' sub' : ''}" data-action="${action}"${sub ? '' : ' data-primary'}>${label}<span aria-hidden="true">${sub ? '' : '▶'}</span></button>`;
// 공통 대화창 내용(이동 장면의 대화와 대사 화면이 같은 모양)
const displaySpeaker = (speaker) => (speaker === '기니' || speaker === '나' ? playerName : speaker);
const talkInner = ({ speaker, text, aside, index, total }) => `<span class="name-tag">${safe(displaySpeaker(speaker))}</span>${aside ? `<span class="aside">${safe(aside)}</span>` : ''}<p class="line">${safe(text)}</p><span class="next">${index+1} / ${total} · Space ▼</span>`;

function clearInput() { controls.clear(); }
function showError(error) {
  console.error(error);
  clearInput(); flow?.dispose(); flow = null;
  pInst?.noLoop();
  $('overlay').hidden = false;
  $('game-hud').hidden = true;
  $('touch-controls').hidden = true;
  $('overlay').innerHTML = `<section class="popup panel"><h1>화면을 준비하지 못했어요.</h1><p>${safe(error.message)}</p><p>이미지 경로를 확인하고 새로고침해 주세요.</p></section>`;
}
// 대사 장면 그림(story/looks.js): 확대 대사면 배경·캐릭터·소품을, 조감도 대화면 휴대폰 화면만 띄웁니다.
const unit = (x, y, w, h) => `--x:${x};--y:${y};--w:${w};--h:${h}`;
function phoneScreen(phone) {
  if (phone.kind === 'bank') return `<p class="app-name">기니 뱅크</p><p class="label">잔액</p><p class="money">${safe(phone.balance)}</p><p class="label">최근 정산</p><p class="money small">+${safe(phone.recent)}</p>`;
  if (phone.kind === 'message') return `<p class="app-name">메시지</p><p class="from">${safe(phone.from)}</p><p class="bubble">${safe(phone.text)}</p>`;
  return `<p class="app-name">기니 ★ 공식</p><img class="post" alt="" src="${phone.image}"><p class="likes">♥ 1.2만</p>`;
}
let shownScene = null;
function showScene(look, closeup) {
  const scene = closeup ? look ?? LOOKS.plain : null, phone = look?.phone ?? null;
  if (shownScene && shownScene.scene === scene && shownScene.phone === phone) return;
  shownScene = { scene, phone };
  const box = $('closeup');
  box.hidden = !scene && !phone;
  box.classList.toggle('pixel', !!scene?.pixel);
  $('stage').toggleAttribute('data-phone', !!phone);
  box.innerHTML = [
    scene?.bg && `<img class="cu-bg" alt="" src="${scene.bg}">`,
    ...(scene?.props ?? []).map(([src, x, y, w, h, kind]) => `<img class="cu-prop${kind === 'pixel' ? ' pixel' : ''}" alt="" src="${src}" style="${unit(x, y, w, h)}">`),
    scene?.portrait && `<img class="cu-portrait" alt="" src="${scene.portrait}">`,
    phone && `<div class="phone"><div class="phone-screen ${phone.kind}">${phoneScreen(phone)}</div><img class="phone-frame" alt="" src="${PHONE_FRAME}"></div>`,
  ].filter(Boolean).join('');
}
// 이동 장면의 대화창. mode가 'closeup'이면 확대 일러스트를 깔고 같은 대화창을 띄웁니다.
function showTalk(talk) {
  const box = $('talk'), key = talk ? `${talk.mode}|${talk.speaker}|${talk.text}|${talk.index}` : '';
  if (box.dataset.key === key) return;
  box.dataset.key = key; box.hidden = !talk;
  box.innerHTML = talk ? talkInner(talk) : '';
  showScene(talk?.look ?? null, talk?.mode === 'closeup');
  $('game-hud').hidden = !!talk && talk.mode === 'closeup' || state?.screen !== 'game' || state?.step?.id === 'seed';
}
function report({ label, value, seconds, progress, food, combo, completed, phase, reaction, fullness, talk }) {
  if (talk !== undefined) showTalk(talk);
  $('hud-label').textContent = label; $('hud-value').textContent = value;
  $('hud-time').textContent = seconds ? `${Math.ceil(seconds)}초` : '';
  $('hud-progress').style.width = `${Math.max(0,Math.min(1,progress))*100}%`;
  if(food){
    const message=`${food} · ${combo.map(k=>({left:'←',up:'↑',right:'→',down:'↓'}[k])).join(' ')} · ${completed}/${combo.length} · ${phase} · ${reaction} · ENERGY ${fullness}`;
    if($('food-status').textContent!==message)$('food-status').textContent=message;
    Object.assign($('stage').dataset,{food,combo:combo.join(','),completed:String(completed),phase,reaction,fullness:String(fullness)});
  }
}

function render(next) {
  for (const cue of screenSounds(state, next)) sound.play(cue.name, cue); // 대사 넘김·팝업·결과 소리
  state = next;
  const step = state.step;
  $('stage').dataset.screen = state.screen;
  $('stage').dataset.step = step?.id ?? 'ending';
  $('home-button').hidden = state.screen === 'home';
  if ($('dev-jump')) $('dev-jump').value = state.screen === 'home' ? 'home' : step?.id ?? 'ending';
  $('game-hud').hidden = state.screen !== 'game' || step?.id === 'seed';
  $('food-status').hidden = state.screen !== 'game' || step?.id !== 'seed';
  $('touch-controls').hidden = state.screen !== 'game' || step?.id === 'maze';
  $('touch-controls').dataset.game = step?.id;
  $('overlay').hidden = state.screen === 'game';
  if (state.screen !== 'game' || step?.kind !== 'explore') showTalk(null);
  if (state.screen === 'story') showScene(lookAt(step.lines, state.lineIndex, step.look), true);
  else if (state.screen !== 'game') showScene(null, false);
  const dim = '<div class="dim-back"></div>';
  if (state.screen === 'home') {
    $('overlay').innerHTML = homeMode === 'name'
      ? `<section class="home-title panel name-panel"><span class="note">PLAYER</span><h1 class="name-title">어떻게 불러드릴까요?</h1><form id="name-form"><input id="player-name" name="playerName" maxlength="8" autocomplete="off" placeholder="이름을 입력하세요" aria-label="플레이어 이름"><button type="submit" class="btn" data-primary>확인<span aria-hidden="true">▶</span></button></form><p class="name-help">입력한 이름은 이야기 속 주인공의 이름으로 표시됩니다.</p></section>`
      : `<section class="home-title panel home-menu"><div class="home-copy"><h1>기니의<br>탈출 작전</h1></div>${button('start','시작하기')}</section>`;
  } else if (state.screen === 'story') {
    // 대사 화면(확대 일러스트): 대화창을 누르거나 Enter·Space로 다음 줄
    const line = step.lines[state.lineIndex];
    $('overlay').innerHTML = `<button type="button" class="talk-box panel" data-action="next" data-primary>${talkInner({ ...line, index: state.lineIndex, total: step.lines.length })}</button>`;
  } else if (state.screen === 'brief') {
    $('overlay').innerHTML = `${dim}<section class="popup panel"><span class="note">CHAPTER ${safe(step.chapter)}</span><h1>${safe(step.title)}</h1><div class="box"><strong>${safe(step.instruction)}</strong><p>${safe(step.detail)}</p></div>${button('play','시작하기')}</section>`;
  } else if (state.screen === 'game') {
    $('overlay').innerHTML = '';
    report({ label: '할 일', value: step.title, seconds: 0, progress: 0 });
  } else if (state.screen === 'result') {
    const success = state.result.success;
    $('overlay').innerHTML = `${dim}<section class="popup panel"><span class="icon${success ? '' : ' fail'}" aria-hidden="true"></span><span class="note">${safe(step.title)}</span><h1>${success ? '잘했어요, 기니!' : '한 번 더 해볼까요?'}</h1><p>${safe(state.result.reason)}</p><div class="actions">${success ? button('next','이야기 이어가기') : button('retry','다시 도전하기')}${success ? button('retry','다시 해보기', true) : button('home','처음으로', true)}</div></section>`;
  } else if (state.screen === 'ending') {
    $('overlay').innerHTML = `${dim}<section class="popup panel"><span class="note">베타 끝</span><h1>이제, 문을 열 시간.</h1><div class="actions">${button('start','다시 시작하기')}</div></section>`;
  }
}

function backdrop(p, image) {
  if (!image) { p.background('#27344b'); return; }
  const scale = Math.max(SCREEN.width/image.width,SCREEN.height/image.height);
  const width = image.width*scale, height=image.height*scale;
  p.image(image,(SCREEN.width-width)/2,(SCREEN.height-height)/2,width,height);
}

async function boot() {
  if (!window.p5) {
    await new Promise((resolve, reject) => {
      if (window.p5) return resolve();
      const script = document.querySelector('script[src*="p5.min.js"]');
      script.addEventListener('load', resolve, {once:true});
      script.addEventListener('error', () => reject(new Error('p5.js를 불러오지 못했어요. npm install 후 다시 실행해 주세요.')), {once:true});
    });
  }
  new window.p5((p) => {
    pInst = p;
    p.setup = async () => {
      try {
        const canvas = p.createCanvas(SCREEN.width,SCREEN.height); canvas.parent('canvas-root'); // 960×540
        canvas.elt.setAttribute('role','img'); canvas.elt.setAttribute('aria-label','기니의 탈출 작전 게임 장면');
        p.pixelDensity(1); p.noSmooth();
        applyTheme($('stage'));                       // game-theme.js 값 → CSS 변수
        try { await document.fonts?.load?.(`12px ${FONT.family}`); p.textFont(FONT.family); } catch {} // 캔버스 글자도 같은 픽셀 글꼴
        // 현서 그림 불러오기(없는 그림은 각 게임의 임시 그림으로 대신). 대사 일러스트는 미리 받아 둡니다.
        if (typeof Image === 'function') for (const src of STORY_IMAGES) { const image = new Image(); image.src = src; }
        const [backs, food, maze] = await Promise.all([loadArt(p, assetManifest, { required: true }), loadArt(p, foodArt), loadArt(p, mazeArt)]);
        pictures = backs; Object.assign(art.food, food); Object.assign(art.maze, maze);
        flow = createFlow({ steps: storySteps, clearInput, onChange: render,
          createGame(id,onFinish) {
            if (!factories[id]) throw new Error(`등록되지 않은 게임: ${id}`);
            return withSound(id, { onFinish, report }, (hooked) => factories[id]({ p, ...hooked, assets: pictures, width:640, height:360, step: storySteps.find((s) => s.id === id) }));
          } });
        state = flow.getState();
        const direct=new URLSearchParams(window.location?.search??'').get('game');
        setupDevJump();
        if(direct&&(direct==='ending'||storySteps.some((s)=>s.id===direct)))flow.jump(direct); // ?game=prologue·room·seed·bridge·maze·outro·ending 로 바로 보기
      } catch (error) { showError(error); }
    };
    p.draw = () => {
      if (!flow) { p.background('#27344b'); return; }
      if (!firstPaint) { p.noSmooth(); backdrop(p,pictures.home); render(state); firstPaint = true; return; }
      if (state.screen === 'game') {
        if (!document.hidden) {
          flow.update(frameSeconds(p.deltaTime,state.step.id,resumed),controls.read({wasdOnly:state.step.id==='maze'}));
          resumed=false;
        }
        // 게임은 640×360 좌표로 그리고 여기서 1.5배(960×540)로 확대합니다. 그림 PNG는 960 기준 크기로 받아 1:1로 보입니다.
        if (state.screen === 'game') { p.noSmooth(); p.push(); p.scale(CODE_SCALE); flow.draw(); p.pop(); }
      } else {
        // 대사 화면은 #closeup 일러스트가 덮으므로 캔버스는 안내·결과·홈 배경만 그립니다.
        const image = state.step?.id === 'maze' && (state.screen === 'brief' || state.screen === 'result') ? pictures.office : pictures.home;
        p.noSmooth(); backdrop(p,image);
      }
    };
  });
}

// 테스트용 장면 이동 메뉴: 홈·각 장면·베타 끝으로 바로 갑니다(?game=장면id 로도 가능).
function setupDevJump() {
  const select = $('dev-jump');
  const options = [['home', '홈'], ...storySteps.map((s) => [s.id, `${s.chapter} ${s.title}`]), ['ending', '베타 끝']];
  select.innerHTML = options.map(([id, label]) => `<option value="${id}">${safe(label)}</option>`).join('');
  select.addEventListener('change', () => {
    if (select.value === 'home') act('home'); else flow?.jump(select.value);
    select.blur(); // 이동 후 키 입력이 게임으로 가도록
  });
}
function act(action) {
  if (!flow) return;
  if (action === 'start' && state?.screen === 'home') {
    homeMode = 'name';
    render(state);
    requestAnimationFrame(() => $('player-name')?.focus());
    return;
  }
  if (action === 'home') {
    homeMode = 'title';
    playerName = '기니';
    flow.home();
    return;
  }
  if (typeof flow[action] === 'function') flow[action]();
}
$('overlay').addEventListener('click', (event) => {
  const target=event.target.closest('[data-action]'); if(!target) return;
  if (!(target.dataset.action === 'next' && state?.screen === 'story')) sound.play('ui-button'); // 대사 넘김은 render가 소리 냄
  act(target.dataset.action);
});
$('overlay').addEventListener('input', (event) => { if (event.target.id === 'player-name') sound.play('ui-type'); });
$('overlay').addEventListener('submit', (event) => {
  if (event.target.id !== 'name-form') return;
  event.preventDefault();
  sound.play('ui-button');
  const value = $('player-name')?.value?.trim();
  playerName = value || '기니';
  homeMode = 'title';
  flow.start();
});
$('home-button').addEventListener('click', () => { sound.play('ui-button'); act('home'); });
// 효과음: 첫 키·클릭 때 오디오 켜기(브라우저 자동재생 제한), M 키나 오른쪽 아래 버튼으로 음소거
window.guineaSound = sound; // 확인용: 콘솔에서 guineaSound.history
document.addEventListener('pointerdown', () => sound.unlock(), true);
$('sound-toggle')?.addEventListener('click', (event) => { sound.unlock(); sound.toggleMute(); event.currentTarget.blur(); });
sound.onChange((muted) => {
  const toggle = $('sound-toggle'); if (!toggle) return;
  toggle.textContent = muted ? '소리 끔' : '소리 켬';
  toggle.dataset.muted = String(muted);
  toggle.setAttribute?.('aria-pressed', String(muted));
});
$('talk').addEventListener('click', (event) => { event.currentTarget.blur(); controls.press('act'); }); // 대화창을 눌러도 다음 줄

document.addEventListener('keydown',(event) => {
  sound.unlock();
  if (event.target.matches?.('input,textarea,select,[contenteditable="true"]')) return;
  if (event.code === 'KeyM' && !event.repeat) { sound.toggleMute(); return; }
  if (state?.screen === 'game') {
    if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD','Space','Enter','KeyE'].includes(event.code)) { event.preventDefault(); controls.keyDown(event.code,event.repeat); }
    return;
  }
  // 게임 밖(홈·대사·안내·결과): Enter·Space = 주 버튼(대사 넘기기 포함). 버튼에 포커스가 있으면 브라우저 기본 동작에 맡깁니다.
  if ((event.code==='Enter' || event.code==='Space') && !event.repeat && !event.target.closest?.('button,a')) {
    const primary=$('overlay').querySelector('[data-primary]');
    if(primary) { event.preventDefault(); primary.click(); }
  }
});
document.addEventListener('keyup',(event) => controls.keyUp(event.code));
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
