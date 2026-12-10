// 아주 작은 칩튠 합성기. 효과음(make-sfx.mjs)과 BGM(make-bgm.mjs)이 같이 씁니다.
// 외부 소리 파일 없이 숫자로만 소리를 만들어서 저작권 걱정이 없고, 값만 바꿔 다시 뽑을 수 있어요.
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';

export const SR = 44100;
const TAU = Math.PI * 2;
const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// 'C5', 'F#4', 'Bb3' → MIDI 번호
export function midi(name) {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
  if (!m) throw new Error(`음 이름을 못 읽어요: ${name}`);
  return 12 * (Number(m[3]) + 1) + NAMES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
export const hz = (note) => 440 * 2 ** (((typeof note === 'number' ? note : midi(note)) - 69) / 12);
export const buffer = (seconds) => new Float32Array(Math.ceil(seconds * SR));

function wave(kind, phase, duty) {
  switch (kind) {
    case 'square': return phase < duty ? 1 : -1;
    case 'tri': return 4 * Math.abs(phase - .5) - 1;
    case 'nes': return Math.round((4 * Math.abs(phase - .5) - 1) * 7.5) / 7.5; // 16단계 계단 삼각파(옛 게임기 베이스)
    case 'saw': return 2 * phase - 1;
    default: return Math.sin(TAU * phase);
  }
}

// 소리 하나를 out에 더합니다.
// t 시작(초) d 길이 wave(square·tri·nes·saw·sine·noise) f 시작Hz f2 끝Hz st 미끄러지는 시간(없으면 d 전체)
// v 크기 a 어택 r 릴리스 decay 지수 감쇠(초) vib 비브라토(반음) vibRate vibDelay duty(사각파 폭)
// lp/hp 한 극 필터 Hz, harm [[배수, 크기], ...] 사인 배음 더하기, lin: true면 직선으로 미끄러짐, fx(초)→Hz 높이 곡선
export function tone(out, o) {
  const { t = 0, d, f, f2 = f, st = d, duty = .5, v = .3, a = .003, r = .015, decay = 0,
    vib = 0, vibRate = 6, vibDelay = 0, lp = 0, hp = 0, harm = null, lin = false } = o;
  const kind = o.wave ?? 'square';
  const start = Math.round(t * SR), n = Math.round(d * SR);
  const lpA = lp ? 1 - Math.exp(-TAU * lp / SR) : 0, hpA = hp ? Math.exp(-TAU * hp / SR) : 0;
  const harmPhase = harm ? harm.map(() => 0) : null;
  let phase = 0, lpY = 0, hpY = 0, hpX = 0, held = 0, count = 1;
  const rel = Math.min(r, d / 2);
  for (let i = 0; i < n && start + i < out.length; i++) {
    const time = i / SR, k = Math.min(1, time / st);
    let freq = o.fx ? o.fx(time) : lin ? f + (f2 - f) * k : f * (f2 / f) ** k; // fx(초) = 높이 곡선을 직접 줄 때
    if (vib && time > vibDelay) freq *= 2 ** (vib / 12 * Math.sin(TAU * vibRate * (time - vibDelay)));
    let s;
    if (kind === 'noise') { // f = 값을 바꾸는 빠르기(높을수록 '쉬', 낮을수록 '구르르')
      count += freq / SR;
      if (count >= 1) { count -= Math.floor(count); held = Math.random() * 2 - 1; }
      s = held;
    } else {
      phase += freq / SR; phase -= Math.floor(phase);
      s = wave(kind, phase, duty);
    }
    if (harm) for (let h = 0; h < harm.length; h++) {
      harmPhase[h] += freq * harm[h][0] / SR; harmPhase[h] -= Math.floor(harmPhase[h]);
      s += harm[h][1] * Math.sin(TAU * harmPhase[h]);
    }
    if (lp) { lpY += lpA * (s - lpY); s = lpY; }
    if (hp) { const y = hpA * (hpY + s - hpX); hpX = s; hpY = y; s = y; }
    let env = Math.min(1, time / a);
    if (decay) env *= Math.exp(-time / decay);
    if (time > d - rel) env *= Math.max(0, (d - time) / rel);
    out[start + i] += s * env * v;
  }
}

// 메아리(작은 방 울림). delay 초, fb 되먹임, mix 섞는 양
export function echo(out, delay = .09, fb = .3, mix = .35) {
  const dn = Math.round(delay * SR), wet = new Float32Array(out.length);
  for (let i = 0; i < out.length; i++) wet[i] = out[i] + (i >= dn ? wet[i - dn] * fb : 0);
  for (let i = dn; i < out.length; i++) out[i] += wet[i - dn] * mix;
  return out;
}

const peakOf = (out) => out.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
export const rms = (out) => Math.sqrt(out.reduce((s, x) => s + x * x, 0) / Math.max(1, out.length));

// 크기 맞추기 + 뒤쪽 무음 자르기
export function finish(out, peak = .9, { trim = true, fade = trim } = {}) {
  const p = peakOf(out) || 1;
  let end = out.length;
  if (trim) { while (end > 1 && Math.abs(out[end - 1]) < 1e-4 * p) end--; end = Math.min(out.length, end + Math.round(.01 * SR)); }
  const res = out.slice(0, end);
  for (let i = 0; i < res.length; i++) res[i] *= peak / p;
  const tail = fade ? Math.min(res.length, Math.round(.004 * SR)) : 0; // 끝에서 '틱' 안 나게(반복 BGM은 끄기)
  for (let i = 0; i < tail; i++) res[res.length - 1 - i] *= i / tail;
  return res;
}

// 부드러운 리미터(BGM): 큰 소리만 둥글게 눌러서 ceiling을 넘지 않게(작은 소리는 거의 그대로)
export function soften(out, ceiling = .95) {
  for (let i = 0; i < out.length; i++) out[i] = ceiling * Math.tanh(out[i] / ceiling);
  return out;
}

function wav(samples) {
  const data = Buffer.alloc(44 + samples.length * 2);
  data.write('RIFF', 0); data.writeUInt32LE(36 + samples.length * 2, 4); data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22);
  data.writeUInt32LE(SR, 24); data.writeUInt32LE(SR * 2, 28); data.writeUInt16LE(2, 32); data.writeUInt16LE(16, 34);
  data.write('data', 36); data.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), 44 + i * 2);
  return data;
}

// .wav는 그대로, .mp3·.ogg는 ffmpeg로 바꿔 저장(ffmpeg가 PATH에 있어야 함)
export function save(path, samples) {
  mkdirSync(dirname(path), { recursive: true });
  if (path.endsWith('.wav')) { writeFileSync(path, wav(samples)); return; }
  const temp = join(tmpdir(), `guinea-sound-${process.pid}-${Math.random().toString(36).slice(2)}.wav`);
  writeFileSync(temp, wav(samples));
  const codec = path.endsWith('.ogg') ? ['-c:a', 'libvorbis', '-q:a', '4'] : ['-c:a', 'libmp3lame', '-q:a', '3'];
  try { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', temp, ...codec, path]); }
  finally { rmSync(temp, { force: true }); }
}
