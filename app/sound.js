// 효과음(BGM 제외). 어디서든 sound.play('이름')만 부르면 됩니다. 이름 목록: assets/sound/sounds.js
// - 파일이 있으면 그 파일을, 없거나 못 불러오면 아래 SYNTH의 임시 합성음을 냅니다.
// - 브라우저는 사용자가 한 번 누르기 전엔 소리를 막으므로, main.js가 첫 키·클릭 때 unlock()을 부릅니다.
// - Node 테스트처럼 AudioContext가 없으면 아무 소리 없이 넘어갑니다(history에는 남음).
import { SOUND_FILES, soundPath } from '../assets/sound/sounds.js';

const VOLUME = 0.6;          // 전체 효과음 크기(0~1)
const MUTE_KEY = 'guinea-sound-muted';

// 임시 합성음. [시작(초), 파형, 시작 Hz, 끝 Hz, 길이(초), 크기]. 파형 'noise'는 Hz가 거르는 높이(낮을수록 둔탁).
const T = (t, wave, f, f2, d, v) => ({ t, wave, f, f2: f2 ?? f, d, v });
const N = (t, d, v, cut) => ({ t, wave: 'noise', f: cut, f2: cut, d, v });
export const SYNTH = {
  'ui-talk-next': [T(0, 'square', 880, null, .04, .07)],
  'ui-button': [T(0, 'square', 660, null, .04, .08), T(.045, 'square', 990, null, .05, .08)],
  'ui-popup': [T(0, 'triangle', 523, null, .07, .2), T(.07, 'triangle', 784, null, .09, .2)],
  'ui-type': [T(0, 'square', 1250, null, .02, .04)],
  'objective-update': [T(0, 'square', 784, null, .05, .07), T(.06, 'square', 1046, null, .05, .07), T(.12, 'square', 1318, null, .08, .07)],
  'phone-open': [T(0, 'sine', 1046, null, .06, .18), T(.07, 'sine', 1318, null, .08, .18)],
  'phone-swipe': [N(0, .1, .12, 3000), T(0, 'triangle', 500, 1100, .09, .08)],
  'phone-message': [T(0, 'sine', 1318, null, .07, .18), T(.08, 'sine', 1568, null, .07, .18), T(.16, 'sine', 2093, null, .1, .15)],
  'guinea-step': [N(0, .035, .14, 700)],
  'interact': [T(0, 'triangle', 660, null, .05, .2), T(.05, 'triangle', 880, null, .07, .2)],
  'bowl-empty': [T(0, 'triangle', 330, 250, .18, .25)],
  'door-open': [T(0, 'sawtooth', 150, 90, .25, .07), N(0, .2, .06, 500)],
  'food-drop': [T(0, 'triangle', 900, 300, .08, .2)],
  'key-correct': [T(0, 'square', 1046, null, .04, .07)],
  'key-wrong': [T(0, 'sawtooth', 180, 140, .15, .1)],
  'eat-munch': [N(0, .04, .2, 1500), N(.07, .04, .18, 1300), N(.14, .05, .16, 1100)],
  'energy-up': [T(0, 'square', 600, 1200, .12, .06)],
  'poison-hit': [T(0, 'sawtooth', 420, 80, .32, .11), N(0, .12, .08, 900)],
  'food-miss': [T(0, 'triangle', 420, 200, .16, .2)],
  'timer-warning': [T(0, 'square', 1568, null, .05, .06), T(.09, 'square', 1568, null, .05, .06)],
  'guard-step': [N(0, .04, .05, 380)],
  'spotted': [T(0, 'square', 988, null, .09, .1), T(.1, 'square', 740, null, .09, .1), T(.2, 'square', 988, null, .12, .1)],
  'door-reach': [T(0, 'square', 523, null, .06, .08), T(.06, 'square', 659, null, .06, .08), T(.12, 'square', 784, null, .06, .08), T(.18, 'square', 1046, null, .12, .08)],
  'game-clear': [T(0, 'square', 523, null, .08, .08), T(.09, 'square', 659, null, .08, .08), T(.18, 'square', 784, null, .08, .08), T(.27, 'square', 1046, null, .22, .09)],
  'game-fail': [T(0, 'triangle', 392, null, .14, .22), T(.15, 'triangle', 330, null, .14, .22), T(.3, 'triangle', 262, 220, .28, .22)],
  'mystery-sting': [T(0, 'triangle', 196, null, .6, .18), T(0, 'sine', 277, null, .6, .12), T(.15, 'sine', 415, 400, .45, .08)],
};

const storage = () => { try { return globalThis.window?.localStorage ?? null; } catch { return null; } };

export function createSound({ files = SOUND_FILES, synth = SYNTH, AudioCtx } = {}) {
  let ctx = null, master = null, noise = null, loading = null;
  let muted = storage()?.getItem?.(MUTE_KEY) === '1';
  const buffers = {}, missing = new Set(), lastAt = {}, listeners = new Set();
  const history = []; // 최근 호출 50개(확인용: 콘솔에서 guineaSound.history)
  const now = () => globalThis.performance?.now?.() ?? Date.now();
  const verbose = () => !!globalThis.location; // 브라우저에서만 console.debug(콘솔 '상세' 단계에서 보임)

  function load() {
    if (loading || typeof fetch !== 'function') return loading;
    const failed = [];
    loading = Promise.all(Object.entries(files).map(async ([name, file]) => {
      if (!file) { missing.add(name); return; } // 목록에 파일이 아직 없음 → 임시 소리
      try {
        const response = await fetch(soundPath(file));
        if (!response.ok) throw new Error(String(response.status));
        buffers[name] = await ctx.decodeAudioData(await response.arrayBuffer());
      } catch { missing.add(name); failed.push(file); }
    })).then(() => {
      if (failed.length) console.warn(`효과음 파일을 못 불러왔어요(임시 소리 사용): ${failed.join(', ')}`);
      if (missing.size) console.info(`효과음 ${missing.size}개는 파일이 없어 임시 소리를 냅니다.`);
    });
    return loading;
  }

  // 첫 키·클릭 때 부릅니다. 오디오를 켜고 파일을 불러옵니다. 여러 번 불러도 됩니다.
  function unlock() {
    const Ctor = AudioCtx ?? globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Ctor) return false;
    try {
      if (!ctx) {
        ctx = new Ctor();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : VOLUME;
        master.connect(ctx.destination);
        load();
      }
      if (ctx.state === 'suspended') ctx.resume?.()?.catch?.(() => {});
      return true;
    } catch (error) {
      console.warn('오디오를 켜지 못했어요(소리 없이 진행):', error); ctx = null; return false;
    }
  }

  function noiseBuffer() {
    if (noise) return noise;
    noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .5), ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return noise;
  }

  function playSynth(parts, start, volume) {
    for (const { t, wave, f, f2, d, v } of parts) {
      const at = start + t, gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.linearRampToValueAtTime(v * volume, at + .005);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + d);
      gain.connect(master);
      let source;
      if (wave === 'noise') {
        source = ctx.createBufferSource(); source.buffer = noiseBuffer();
        const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = f;
        source.connect(filter); filter.connect(gain);
      } else {
        source = ctx.createOscillator(); source.type = wave;
        source.frequency.setValueAtTime(f, at);
        if (f2 !== f) source.frequency.exponentialRampToValueAtTime(f2, at + d);
        source.connect(gain);
      }
      source.start(at); source.stop(at + d + .02);
    }
  }

  function playBuffer(buffer, start, volume) {
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = buffer; gain.gain.value = volume;
    source.connect(gain); gain.connect(master); source.start(start);
  }

  // name: 효과음 이름. delay: 몇 초 뒤에, volume: 이 소리만 크기 조절(0~1).
  function play(name, { delay = 0, volume = 1 } = {}) {
    if (!(name in synth) && !(name in files)) { console.warn(`모르는 효과음 이름: ${name}`); return false; }
    const at = now();
    if (at - (lastAt[name] ?? -Infinity) < 40) return false; // 같은 소리가 한 프레임에 겹치지 않게
    lastAt[name] = at;
    history.push(name); if (history.length > 50) history.shift();
    if (verbose()) console.debug(`[sound] ${name}${muted ? ' (음소거)' : ctx ? '' : ' (오디오 꺼짐)'}`);
    if (muted || !ctx) return false;
    try {
      if (ctx.state === 'suspended') ctx.resume?.()?.catch?.(() => {});
      const start = ctx.currentTime + Math.max(0, delay);
      if (buffers[name]) playBuffer(buffers[name], start, volume);
      else if (synth[name]) playSynth(synth[name], start, volume);
      return true;
    } catch (error) { console.warn(`효과음 재생 실패: ${name}`, error); return false; }
  }

  function setMuted(value) {
    muted = !!value;
    try { storage()?.setItem?.(MUTE_KEY, muted ? '1' : '0'); } catch {}
    if (master) master.gain.value = muted ? 0 : VOLUME;
    listeners.forEach((listener) => listener(muted));
    return muted;
  }

  return {
    unlock, play, setMuted,
    toggleMute: () => setMuted(!muted),
    get muted() { return muted; },
    get ready() { return !!ctx; },
    onChange(listener) { listeners.add(listener); listener(muted); return () => listeners.delete(listener); },
    history, missing,
  };
}

export const sound = createSound();
