// 효과음과 배경음악. 효과음은 sound.play('이름'), 배경음악은 sound.music('곡id' | null). 목록: assets/sound/sounds.js, assets/sound/bgm.js
// - 파일이 있으면 그 파일을, 없거나 못 불러오면 아래 SYNTH의 임시 합성음을 냅니다.
// - 브라우저는 사용자가 한 번 누르기 전엔 소리를 막으므로, main.js가 첫 키·클릭 때 unlock()을 부릅니다.
// - Node 테스트처럼 AudioContext가 없으면 아무 소리 없이 넘어갑니다(history에는 남음).
import { SOUND_FILES, soundPath } from '../assets/sound/sounds.js';
import { BGM, bgmPath } from '../assets/sound/bgm.js';

const VOLUME = 0.6;          // 전체 효과음 크기(0~1)
const MUSIC_VOLUME = 0.5;    // 배경음악 크기(VOLUME에 한 번 더 곱함 → 실제 약 0.3)
// 곡이 바뀔 때: 앞 곡을 out초 동안 줄이고, gap초 뒤 새 곡을 처음부터 in초 동안 키움(조성·빠르기가 다른 두 곡이 겹치지 않게)
const MUSIC_FADE = { out: 1, gap: .6, in: 1.4 };
// 이 효과음이 나는 동안 배경음악을 잠깐 줄임(초). 성공·실패·두둥 같은 큰 순간이 잘 들리게
const DUCK = { 'game-clear': 1.5, 'game-fail': 1.5, 'mystery-sting': 2, 'satiety-full': 1, spotted: .8 };
const MUTE_KEY = 'guinea-sound-muted';

// 임시 합성음. T(시작초, 파형, 시작Hz, 끝Hz, 길이초, 크기). N = 잡음(cut = 거르는 높이, type lowpass·bandpass, cut2 = 끝 높이).
const T = (t, wave, f, f2, d, v) => ({ t, wave, f, f2: f2 ?? f, d, v });
const N = (t, d, v, cut, type = 'lowpass', cut2 = cut) => ({ t, wave: 'noise', f: cut, f2: cut2, d, v, type });
// 사각: 높은 잡음 '삭' + 아주 짧은 낮은 '톡'(이빨이 채소를 끊는 느낌)
const crunch = (t, cut, v) => [N(t, .03, v, cut, 'bandpass'), N(t, .014, v * .5, 700)];
export const SYNTH = {
  'ui-talk-next': [T(0, 'square', 880, null, .04, .07)],
  'ui-button': [T(0, 'square', 660, null, .04, .08), T(.045, 'square', 990, null, .05, .08)],
  'ui-start': [T(0, 'square', 523, null, .05, .08), T(.05, 'square', 784, null, .05, .08), T(.1, 'square', 1046, 1175, .12, .09)],
  'ui-popup': [T(0, 'triangle', 523, null, .07, .2), T(.07, 'triangle', 784, null, .09, .2)],
  'ui-type': [T(0, 'square', 1250, null, .02, .04)],
  'progress-up': [T(0, 'triangle', 988, null, .06, .16), T(.06, 'triangle', 1319, null, .12, .16)],
  'phone-open': [T(0, 'sine', 1046, null, .06, .18), T(.07, 'sine', 1318, null, .08, .18)],
  'phone-swipe': [N(0, .1, .12, 3000), T(0, 'triangle', 500, 1100, .09, .08)],
  'phone-message': [T(0, 'sine', 1318, null, .07, .18), T(.08, 'sine', 1568, null, .07, .18), T(.16, 'sine', 2093, null, .1, .15)],
  'guinea-step': [N(0, .035, .14, 700)],
  'target-near': [T(0, 'sine', 1568, null, .06, .09), T(.05, 'sine', 2093, null, .08, .07)],
  'interact': [T(0, 'triangle', 660, null, .05, .2), T(.05, 'triangle', 880, null, .07, .2)],
  'bowl-empty': [T(0, 'triangle', 330, 250, .18, .25)],
  'door-open': [T(0, 'sawtooth', 150, 90, .25, .07), N(0, .2, .06, 500)],
  'food-drop': [T(0, 'triangle', 900, 300, .08, .2)],
  'key-correct': [T(0, 'square', 1046, null, .04, .07)],
  'key-wrong': [T(0, 'sawtooth', 180, 140, .15, .1)],
  'eat-munch': [...crunch(0, 3400, .5), ...crunch(.055, 4300, .42), ...crunch(.105, 3000, .48), ...crunch(.16, 3900, .4), ...crunch(.21, 3200, .36), ...crunch(.27, 4100, .28)],
  'key-clack': [N(0, .012, .5, 5000), T(.01, 'square', 330, 220, .04, .12)],
  'guinea-chirp': [T(0, 'sine', 2300, 3100, .08, .2), T(.12, 'sine', 2500, 3400, .09, .2)],
  'poison-hit': [T(0, 'sawtooth', 420, 80, .32, .11), N(0, .12, .08, 900)],
  'food-miss': [T(0, 'triangle', 420, 200, .16, .2)],
  'timer-warning': [T(0, 'square', 1568, null, .05, .06), T(.09, 'square', 1568, null, .05, .06)],
  'satiety-whoosh': [N(0, .16, .16, 700, 'bandpass', 3200)],
  'satiety-fill': [T(0, 'sine', 660, 990, .07, .16)],
  'satiety-full': [T(0, 'sine', 1046, null, .1, .16), T(.1, 'sine', 1318, null, .1, .16), T(.2, 'sine', 1568, null, .3, .16), T(.2, 'sine', 2093, null, .3, .06)],
  'guard-step': [N(0, .04, .05, 380)],
  'spotted': [T(0, 'square', 988, null, .09, .1), T(.1, 'square', 740, null, .09, .1), T(.2, 'square', 988, null, .12, .1)],
  'door-reach': [T(0, 'sawtooth', 180, 120, .18, .06), T(.12, 'sine', 1318, null, .2, .14)],
  'camera-flash': [N(0, .03, .18, 5000, 'bandpass'), N(.05, .05, .12, 2500, 'bandpass')],
  'choice-move': [T(0, 'square', 784, null, .03, .06)],
  'opinion-up': [T(0, 'sine', 880, 1320, .08, .15)],
  'opinion-down': [T(0, 'sawtooth', 330, 160, .25, .1), T(.08, 'triangle', 220, 140, .25, .14)],
  'press-siren': [T(0, 'square', 880, 660, .25, .06), T(.25, 'square', 880, 660, .25, .06), T(.5, 'square', 880, 660, .25, .06)],
  'letter-launch': [N(0, .05, .06, 1800, 'bandpass', 3600)],
  'letter-hit': [T(0, 'square', 220, 110, .12, .1), N(0, .08, .1, 1200)],
  'guinea-jump': [T(0, 'square', 392, 784, .1, .07)],
  'press-shout': [T(0, 'sawtooth', 523, 587, .12, .07), T(.13, 'sawtooth', 587, 659, .12, .07), T(.26, 'sawtooth', 659, 784, .25, .08)],
  // 게임 성공: 음식 하나(eat-munch + progress-up)와 다르게 크고 긴 '빠바바밤!'
  'game-clear': [T(0, 'square', 523, null, .08, .08), T(.09, 'square', 659, null, .08, .08), T(.18, 'square', 784, null, .08, .08), T(.27, 'square', 1046, null, .1, .09),
    T(.4, 'triangle', 784, null, .45, .16), T(.4, 'triangle', 1046, null, .45, .14), T(.4, 'triangle', 1318, null, .45, .12)],
  'game-fail': [T(0, 'triangle', 392, null, .14, .22), T(.15, 'triangle', 330, null, .14, .22), T(.3, 'triangle', 262, 220, .28, .22)],
  'mystery-sting': [T(0, 'triangle', 196, null, .6, .18), T(0, 'sine', 277, null, .6, .12), T(.15, 'sine', 415, 400, .45, .08)],
  'guinea-wheek': [T(0, 'sine', 1400, 2500, .15, .14), T(.19, 'sine', 1600, 2900, .2, .14)],
};

const storage = () => { try { return globalThis.window?.localStorage ?? null; } catch { return null; } };

export function createSound({ files = SOUND_FILES, synth = SYNTH, music: tracks = BGM, AudioCtx } = {}) {
  let ctx = null, master = null, noise = null, loading = null;
  let musicBus = null, current = null, wanted = null; // 배경음악: 지금 나는 곡 { name, source, gain }, 틀어야 할 곡 id
  const musicBuffers = {};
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
        musicBus = ctx.createGain();
        musicBus.gain.value = MUSIC_VOLUME;
        musicBus.connect(master);
        load();
        if (wanted) music(wanted); // 켜기 전에 정해 둔 곡이 있으면 지금 시작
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

  function playSynth(parts, start, volume, pitch) {
    for (const { t, wave, f: f1, f2: f3, d, v, type } of parts) {
      const f = f1 * pitch, f2 = f3 * pitch;
      const at = start + t, gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.linearRampToValueAtTime(v * volume, at + .005);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + d);
      gain.connect(master);
      let source;
      if (wave === 'noise') {
        source = ctx.createBufferSource(); source.buffer = noiseBuffer();
        const filter = ctx.createBiquadFilter(); filter.type = type ?? 'lowpass'; filter.frequency.setValueAtTime(f, at);
        if (f2 !== f) filter.frequency.exponentialRampToValueAtTime(f2, at + d);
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

  function playBuffer(buffer, start, volume, pitch) {
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = buffer; gain.gain.value = volume; source.playbackRate.value = pitch;
    source.connect(gain); gain.connect(master); source.start(start);
  }

  // name: 효과음 이름. delay: 몇 초 뒤에, volume: 이 소리만 크기(0~1), pitch: 높낮이 배율(1 = 그대로).
  function play(name, { delay = 0, volume = 1, pitch = 1 } = {}) {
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
      if (DUCK[name] && musicBus) duck(start, DUCK[name]);
      if (buffers[name]) playBuffer(buffers[name], start, volume, pitch);
      else if (synth[name]) playSynth(synth[name], start, volume, pitch);
      return true;
    } catch (error) { console.warn(`효과음 재생 실패: ${name}`, error); return false; }
  }

  function duck(at, seconds) {
    const g = musicBus.gain;
    g.cancelScheduledValues(at);
    g.setTargetAtTime(MUSIC_VOLUME * .3, at, .05);
    g.setTargetAtTime(MUSIC_VOLUME, at + seconds, .4);
  }

  function loadMusic(name) {
    musicBuffers[name] ??= fetch(bgmPath(tracks[name].file))
      .then((response) => { if (!response.ok) throw new Error(String(response.status)); return response.arrayBuffer(); })
      .then((data) => ctx.decodeAudioData(data))
      .catch(() => { console.warn(`배경음악을 못 불러왔어요: ${tracks[name].file}`); return null; });
    return musicBuffers[name];
  }

  // 배경음악 바꾸기. 같은 곡이면 그대로 이어서, 다른 곡이면 앞 곡을 줄인 뒤 새 곡을 키움. null = 끄기.
  // out·gap·fadeIn(초)으로 화면 전환 길이에 맞출 수 있어요(app/main.js leaveWithFade).
  // 오디오가 켜지기 전(첫 입력 전)에 불러도 기억해 뒀다가 켜질 때 시작합니다.
  function music(name = null, { out = MUSIC_FADE.out, gap = MUSIC_FADE.gap, fadeIn = MUSIC_FADE.in } = {}) {
    if (name && !tracks[name]) console.warn(`모르는 배경음악 이름: ${name}`);
    wanted = name && tracks[name] ? name : null;
    if (!ctx || (current?.name ?? null) === wanted) return wanted;
    let startAt = ctx.currentTime;
    if (current) {
      const { gain, source } = current, t = ctx.currentTime;
      gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(gain.gain.value, t);
      gain.gain.linearRampToValueAtTime(0, t + out);
      source.stop(t + out + .05);
      current = null; startAt = t + gap;
    }
    if (!wanted) return null;
    const want = wanted;
    loadMusic(want).then((buffer) => {
      if (!buffer || wanted !== want || current) return; // 불러오는 사이 다른 곡으로 바뀜
      const source = ctx.createBufferSource(), gain = ctx.createGain(), t = Math.max(startAt, ctx.currentTime);
      source.buffer = buffer; source.loop = true;
      gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(1, t + fadeIn);
      source.connect(gain); gain.connect(musicBus); source.start(t);
      current = { name: want, source, gain };
    });
    return wanted;
  }

  function setMuted(value) {
    muted = !!value;
    try { storage()?.setItem?.(MUTE_KEY, muted ? '1' : '0'); } catch {}
    if (master) master.gain.value = muted ? 0 : VOLUME;
    listeners.forEach((listener) => listener(muted));
    return muted;
  }

  return {
    unlock, play, music, setMuted,
    get musicName() { return wanted; },
    toggleMute: () => setMuted(!muted),
    get muted() { return muted; },
    get ready() { return !!ctx; },
    onChange(listener) { listeners.add(listener); listener(muted); return () => listeners.delete(listener); },
    history, missing,
  };
}

export const sound = createSound();
