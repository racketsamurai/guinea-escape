import { createFlow } from './flow.js';
import { storySteps } from '../story/script.js';
import { assetManifest } from '../assets/manifest.js';
import { createSeedGame } from '../games/seed/game.js';
import { createMazeGame } from '../games/maze/game.js';
import { createRoomScene } from '../games/room/game.js';
import { createGameInput } from './input.js';
import { frameSeconds } from './frame-time.js';
import { SCREEN, CODE_SCALE, FONT } from './game-theme.js';
import { applyTheme } from './apply-theme.js';

const $ = (id) => document.getElementById(id);
const controls = createGameInput();
let flow, pInst, pictures = {}, state, firstPaint = false;
let resumed = false;
const factories = { room: createRoomScene, seed: createSeedGame, maze: createMazeGame };
const safe = (value = '') => String(value).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// 공통 버튼(app/ui.css .btn). 주 버튼은 Enter·Space로도 눌립니다.
const button = (action, label, sub = false) => `<button type="button" class="btn${sub ? ' sub' : ''}" data-action="${action}"${sub ? '' : ' data-primary'}>${label}<span aria-hidden="true">${sub ? '' : '▶'}</span></button>`;
// 공통 대화창 내용(이동 장면의 대화와 대사 화면이 같은 모양)
const talkInner = ({ speaker, text, aside, index, total }) => `<span class="name-tag">${safe(speaker)}</span>${aside ? `<span class="aside">${safe(aside)}</span>` : ''}<p class="line">${safe(text)}</p><span class="next">${index+1} / ${total} · Space ▼</span>`;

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
function showCloseup(on) { $('closeup').hidden = !on; }
// 이동 장면의 대화창. mode가 'closeup'이면 확대 일러스트를 깔고 같은 대화창을 띄웁니다.
function showTalk(talk) {
  const box = $('talk'), key = talk ? `${talk.mode}|${talk.speaker}|${talk.text}|${talk.index}` : '';
  if (box.dataset.key === key) return;
  box.dataset.key = key; box.hidden = !talk;
  box.innerHTML = talk ? talkInner(talk) : '';
  showCloseup(talk?.mode === 'closeup');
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
  state = next;
  const step = state.step;
  $('stage').dataset.screen = state.screen;
  $('stage').dataset.step = step?.id ?? 'ending';
  $('home-button').hidden = state.screen === 'home';
  $('game-hud').hidden = state.screen !== 'game' || step?.id === 'seed';
  $('food-status').hidden = state.screen !== 'game' || step?.id !== 'seed';
  $('touch-controls').hidden = state.screen !== 'game' || step?.id === 'maze';
  $('touch-controls').dataset.game = step?.id;
  $('overlay').hidden = state.screen === 'game';
  if (state.screen !== 'game' || step?.kind !== 'explore') showTalk(null);
  showCloseup(state.screen === 'story');
  const dim = '<div class="dim-back"></div>';
  if (state.screen === 'home') {
    $('overlay').innerHTML = `<section class="home-title panel"><h1>기니의<br>탈출 작전</h1>${button('start','시작하기')}</section>`;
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
        $('closeup').src = assetManifest.dialogueScene; // 확대 대사 일러스트(임시 시안)
        try { await document.fonts?.load?.(`12px ${FONT.family}`); p.textFont(FONT.family); } catch {} // 캔버스 글자도 같은 픽셀 글꼴
        const loaded = await Promise.all(Object.entries(assetManifest).map(async ([id,path]) => [id,await p.loadImage(path)]));
        pictures = Object.fromEntries(loaded);
        flow = createFlow({ steps: storySteps, clearInput, onChange: render,
          createGame(id,onFinish) {
            if (!factories[id]) throw new Error(`등록되지 않은 게임: ${id}`);
            return factories[id]({ p, onFinish, report, assets: pictures, width:640, height:360, step: storySteps.find((s) => s.id === id) });
          } });
        state = flow.getState();
        const direct=new URLSearchParams(window.location?.search??'').get('game');
        if(direct&&Object.hasOwn(factories,direct))flow.jump(direct); // ?game=room, ?game=seed, ?game=maze 로 바로 보기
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
        const image = state.step?.id === 'maze' && state.screen === 'brief' ? pictures.office : pictures.home;
        p.noSmooth(); backdrop(p,image);
      }
    };
  });
}

function act(action) { if (flow && typeof flow[action] === 'function') flow[action](); }
$('overlay').addEventListener('click', (event) => { const target=event.target.closest('[data-action]'); if(target) act(target.dataset.action); });
$('home-button').addEventListener('click', () => act('home'));
$('talk').addEventListener('click', (event) => { event.currentTarget.blur(); controls.press('act'); }); // 대화창을 눌러도 다음 줄

document.addEventListener('keydown',(event) => {
  if (event.target.matches?.('input,textarea,select,[contenteditable="true"]')) return;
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
