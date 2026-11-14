import { createFlow } from './flow.js';
import { storySteps } from '../story/script.js';
import { assetManifest } from '../assets/manifest.js';
import { createSeedGame } from '../games/seed/game.js';
import { createMazeGame } from '../games/maze/game.js';

const $ = (id) => document.getElementById(id);
const held = new Set();
const pointerHeld = new Map();
let flow, pInst, pictures = {}, state, firstPaint = false;
const factories = { seed: createSeedGame, maze: createMazeGame };
const safe = (value = '') => String(value).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button = (action, label, quiet = false) => `<button type="button" class="${quiet ? 'secondary' : 'primary'}" data-action="${action}">${label}<span aria-hidden="true">${quiet ? '' : '→'}</span></button>`;

function clearInput() { held.clear(); pointerHeld.clear(); }
function showError(error) {
  console.error(error);
  clearInput(); flow?.dispose(); flow = null;
  pInst?.noLoop();
  $('overlay').hidden = false;
  $('game-hud').hidden = true;
  $('touch-controls').hidden = true;
  $('overlay').innerHTML = `<section class="loading"><h1>화면을 준비하지 못했어요.</h1><p>${safe(error.message)}</p><p>이미지 경로를 확인하고 새로고침해 주세요.</p></section>`;
}
function input() {
  const keys = new Set([...held, ...pointerHeld.values()]);
  return { x: Number(keys.has('ArrowRight') || keys.has('KeyD')) - Number(keys.has('ArrowLeft') || keys.has('KeyA')),
    y: Number(keys.has('ArrowDown') || keys.has('KeyS')) - Number(keys.has('ArrowUp') || keys.has('KeyW')) };
}
function report({ label, value, seconds, progress }) {
  $('hud-label').textContent = label; $('hud-value').textContent = value;
  $('hud-time').textContent = `${Math.ceil(seconds)}초`;
  $('hud-progress').style.width = `${Math.max(0,Math.min(1,progress))*100}%`;
}

function render(next) {
  state = next;
  $('stage').dataset.screen = state.screen;
  $('stage').dataset.step = state.step?.id ?? 'ending';
  $('chapters').innerHTML = storySteps.map((step, index) => `<span class="chapter ${state.screen !== 'home' && index === state.index ? 'current' : ''} ${state.screen === 'ending' || index < state.index ? 'done' : ''}" ${index === state.index && state.screen !== 'home' ? 'aria-current="step"' : ''}><i>${step.chapter}</i>${safe(step.title)}</span>`).join('');
  $('game-hud').hidden = state.screen !== 'game';
  $('touch-controls').hidden = state.screen !== 'game';
  $('touch-controls').dataset.game = state.step?.id;
  $('overlay').hidden = state.screen === 'game';
  $('scene-position').textContent = state.screen === 'home' ? '준비' : state.screen === 'ending' ? '끝' : `${Math.min(state.index+1,5)} / 5`;
  if (state.screen === 'home') {
    $('overlay').innerHTML = `<section class="home-panel"><span class="chapter-note">작은 기니의 커다란 결심</span><h1>기니의<br>탈출 작전</h1><p>텅 빈 통장, 수상한 소속사.<br>이제 내 이야기는 내가 정할 거야.</p>${button('start','이야기 시작하기')}</section>`;
    $('scene-help').textContent = '대사와 두 게임이 이어지는 짧은 미리보기예요.';
  } else if (state.screen === 'story') {
    const line = state.step.lines[state.lineIndex];
    $('overlay').innerHTML = `<section class="dialogue"><span class="speaker">${safe(line.speaker)}</span><p class="aside">${safe(line.aside)}</p><p class="dialogue-text">${safe(line.text)}</p><div class="dialogue-bottom"><span>${state.lineIndex+1} / ${state.step.lines.length}</span>${button('next', state.lineIndex+1 === state.step.lines.length ? '계속하기' : '다음 대사')}</div></section>`;
    $('scene-help').textContent = 'Enter 또는 버튼으로 다음 대사를 볼 수 있어요.';
  } else if (state.screen === 'brief') {
    $('overlay').innerHTML = `<section class="brief-panel"><span class="chapter-note">${state.step.chapter}번째 장면</span><h1>${safe(state.step.title)}</h1><p class="lead">${safe(state.step.subtitle)}</p><div class="instructions"><strong>${safe(state.step.instruction)}</strong><p>${safe(state.step.detail)}</p></div>${button('play','준비됐어요')}</section>`;
    $('scene-help').textContent = '조작 방법을 확인한 뒤 시작해요.';
  } else if (state.screen === 'game') {
    $('overlay').innerHTML = '';
    $('scene-help').textContent = state.step.instruction;
    report({ label: state.step.id === 'seed' ? '모은 씨앗' : '목적지', value: state.step.id === 'seed' ? '0 / 3' : '사장실', seconds: state.step.id === 'seed' ? 12 : 25, progress: 0 });
  } else if (state.screen === 'result') {
    const success = state.result.success;
    $('overlay').innerHTML = `<section class="result-panel"><span class="result-symbol" aria-hidden="true">${success ? '✦' : '↻'}</span><span class="chapter-note">${safe(state.step.title)}</span><h1>${success ? '잘했어요, 기니!' : '한 번 더 해볼까요?'}</h1><p>${safe(state.result.reason)}</p><div class="result-actions">${success ? button('next','이야기 이어가기') : button('retry','다시 도전하기')}${success ? button('retry','다시 해보기', true) : button('home','처음으로', true)}</div></section>`;
    $('scene-help').textContent = success ? '게임의 결과를 받고 다음 이야기로 돌아왔어요.' : '다시 시작하면 시간과 점수가 초기화돼요.';
  } else if (state.screen === 'ending') {
    $('overlay').innerHTML = `<section class="ending-panel"><span class="chapter-note">기니의 첫 번째 탈출 기록</span><h1>이제, 문을 열 시간.</h1><p>에너지를 채우고 사장실에 도착했어요.<br>기니의 다음 이야기도 기대해 주세요.</p><div class="result-actions">${button('start','처음부터 다시 보기')}${button('home','처음 화면',true)}</div></section>`;
    $('scene-help').textContent = '스토리 → 게임 → 스토리의 공통 흐름을 끝까지 확인했어요.';
  }
}

function backdrop(p, image) {
  if (!image) { p.background('#27344b'); return; }
  const scale = Math.max(640/image.width,360/image.height);
  const width = image.width*scale, height=image.height*scale;
  p.image(image,(640-width)/2,(360-height)/2,width,height);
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
        const canvas = p.createCanvas(640,360); canvas.parent('canvas-root');
        canvas.elt.setAttribute('role','img'); canvas.elt.setAttribute('aria-label','기니의 탈출 작전 게임 장면');
        p.pixelDensity(1); p.noSmooth();
        const loaded = await Promise.all(Object.entries(assetManifest).map(async ([id,path]) => [id,await p.loadImage(path)]));
        pictures = Object.fromEntries(loaded);
        flow = createFlow({ steps: storySteps, clearInput, onChange: render,
          createGame(id,onFinish) {
            if (!factories[id]) throw new Error(`등록되지 않은 게임: ${id}`);
            return factories[id]({ p, onFinish, report, assets: pictures, width:640, height:360 });
          } });
        state = flow.getState();
      } catch (error) { showError(error); }
    };
    p.draw = () => {
      if (!flow) { p.background('#27344b'); return; }
      if (!firstPaint) { p.noSmooth(); backdrop(p,pictures.home); render(state); firstPaint = true; return; }
      if (state.screen === 'game') {
        if (!document.hidden) flow.update(Math.min(p.deltaTime/1000,0.05), input());
        if (state.screen === 'game') { p.noSmooth(); flow.draw(); }
      } else {
        const image = state.screen === 'story' ? pictures.dialogueScene : state.step?.id === 'maze' && state.screen === 'brief' ? pictures.office : pictures.home;
        if (state.screen === 'story') p.smooth(); else p.noSmooth();
        backdrop(p,image);
      }
    };
  });
}

function act(action) { if (flow && typeof flow[action] === 'function') flow[action](); }
$('overlay').addEventListener('click', (event) => { const target=event.target.closest('[data-action]'); if(target) act(target.dataset.action); });
$('home-button').addEventListener('click', () => act('home'));
$('jump-controls').innerHTML = storySteps.map((step) => `<button type="button" data-jump="${step.id}">${step.id==='intro'?'도입':step.id==='seed'?'해바라기씨':step.id==='bridge'?'연결 대사':step.id==='maze'?'길찾기':'마무리'}</button>`).join('');
$('jump-controls').addEventListener('click', (event) => { const target=event.target.closest('[data-jump]'); if(target) flow?.jump(target.dataset.jump); });

document.addEventListener('keydown',(event) => {
  if (event.target.matches('input,textarea,select,[contenteditable="true"]')) return;
  if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD'].includes(event.code)) {
    if (state?.screen === 'game') { event.preventDefault(); held.add(event.code); }
  }
  if (event.code==='Enter' && !event.repeat && !event.target.closest('button,a')) {
    const primary=$('overlay').querySelector('.primary');
    if(primary) { event.preventDefault(); primary.click(); }
  }
});
document.addEventListener('keyup',(event) => held.delete(event.code));
window.addEventListener('blur',clearInput);
document.addEventListener('visibilitychange',clearInput);
const directionKeys={left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown'};
for (const control of document.querySelectorAll('[data-direction]')) {
  control.addEventListener('pointerdown',(event) => { event.preventDefault(); control.setPointerCapture(event.pointerId); pointerHeld.set(event.pointerId,directionKeys[control.dataset.direction]); });
  for(const name of ['pointerup','pointercancel','lostpointercapture']) control.addEventListener(name,(event) => pointerHeld.delete(event.pointerId));
}
window.addEventListener('pagehide', (event) => {
  clearInput();
  if (!event.persisted) { flow?.dispose(); pInst?.remove(); }
});
boot().catch(showError);
