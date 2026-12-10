// BGM 만들기: node tools/sound/make-bgm.mjs [곡id ...]  → assets/sound/bgm/<곡id>.ogg (끊김 없이 반복되는 루프)
// 곡 목록·설명·어느 장면에 쓰는지는 assets/sound/bgm.js, 고르는 법은 assets/sound/README.md.
//
// 악보 적는 법(한 칸 = 16분음표)
//   'C5' 음 시작, '-' 앞 음 이어서, '.' 쉼, 'C6~' 아래에서 살짝 끌어올리는 음(기니 '휘익' 느낌)
//   e8('...') 은 한 칸을 8분음표로 적는 줄임(각 칸이 두 배)
//   드럼: k 킥, s 스네어, h 닫힌 하이햇, o 열린 하이햇, t 셰이커
//
// 참고한 것: 아늑한 게임 음악은 너무 빠르지 않게(대략 60~100bpm), 주선율은 사각파 한 줄,
// 받침은 부드러운 아르페지오·패드, 오래 들어도 덜 피곤하게 '덜어내기'. 밝은 테마는 그보다 빠르게 통통 튀게.
import { fileURLToPath } from 'node:url';
import { SR, buffer, tone, hz, midi, soften, save, rms } from './synth.mjs';

const OUT = fileURLToPath(new URL('../../assets/sound/bgm/', import.meta.url));

// ── 악보 도우미 ──────────────────────────────────────────
const toks = (s) => s.trim().split(/\s+/);
const e8 = (s) => toks(s).flatMap((x) => (x === '.' ? ['.', '.'] : ['-' === x ? '-' : x, '-']));
const e4 = (s) => toks(s).flatMap((x) => (x === '.' ? ['.', '.', '.', '.'] : [x, '-', '-', '-']));
const name = (m) => ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][m % 12] + (Math.floor(m / 12) - 1);
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], sus: [0, 5, 7], '7sus': [0, 5, 7, 10], dim: [0, 3, 6] };
function chord(c) { // 'F#m7' → 근음 MIDI(3옥타브)와 구성음 간격
  const m = /^([A-G](?:#|b)?)(.*)$/.exec(c);
  return { root: midi(`${m[1]}3`), iv: QUAL[m[2]] };
}
// 아르페지오: 마디마다 화음 구성음을 order 순서로(0=근음, 1=3음 ...), rate칸마다 한 음
function arp(chords, { oct = 4, order = [0, 1, 2, 1], rate = 1, steps = 16 } = {}) {
  return chords.flatMap((c) => {
    const { root, iv } = chord(c), base = root + (oct - 3) * 12, out = [];
    for (let s = 0, i = 0; s < steps; s += rate, i++) {
      const idx = order[i % order.length], tone = base + iv[idx % iv.length] + 12 * Math.floor(idx / iv.length);
      out.push(name(tone), ...Array(rate - 1).fill('-'));
    }
    return out;
  });
}
// 베이스: 마디마다 8분음표 모양. R 근음, O 옥타브 위, 5 5음, 3 3음, 7 7음, - 이어서, . 쉼
function bass(chords, shape, { oct = 2, steps = 16 } = {}) {
  const per = toks(shape), unit = steps / per.length;
  return chords.flatMap((c) => {
    const { root, iv } = chord(c), r = root + (oct - 3) * 12;
    return per.flatMap((x) => {
      const t = { R: r, O: r + 12, 5: r + iv[2], 3: r + iv[1], 7: r + (iv[3] ?? 12), L: r - 12 + iv[2] }[x];
      const head = t !== undefined ? name(t) : x;
      return [head, ...Array(unit - 1).fill(x === '.' ? '.' : '-')];
    });
  });
}
const rep = (pattern, bars) => Array.from({ length: bars }, () => toks(pattern)).flat();

// ── 악기 ─────────────────────────────────────────────────
const lead = ({ duty = .5, v = .2, vib = .18, lp = 5500, wave = 'square' } = {}) => (out, t, d, f, scoop) => tone(out, {
  t, d, wave, duty, f: scoop ? f * .84 : f, f2: f, st: scoop ? .045 : d, v, a: .006, r: .04,
  decay: d > .35 ? .9 : 0, vib, vibRate: 5.5, vibDelay: .16, lp,
});
const pluck = ({ v = .1, decay = .12, duty = .25, wave = 'square', lp = 4000, harm } = {}) => (out, t, d, f) =>
  tone(out, { t, d: Math.max(d, decay * 3), wave, duty, f, v, a: .002, r: .03, decay, lp, harm });
const bassInst = ({ v = .32, gate = .85, wave = 'nes' } = {}) => (out, t, d, f) =>
  tone(out, { t, d: d * gate, wave, f, v, a: .004, r: .02 });
const musicBox = ({ v = .2 } = {}) => (out, t, d, f) =>
  tone(out, { t, d: Math.max(d, 1.1), wave: 'sine', f, v, a: .002, r: .1, decay: .45, harm: [[2, .18], [4.02, .06]] });
const soft = ({ v = .18 } = {}) => (out, t, d, f, scoop) => tone(out, {
  t, d, wave: 'tri', f: scoop ? f * .89 : f, f2: f, st: scoop ? .06 : d, v, a: .03, r: .12, vib: .15, vibRate: 5, vibDelay: .25, harm: [[1, .35]],
});
const DRUM = {
  k: (o, t, v) => tone(o, { t, d: .14, wave: 'sine', f: 170, f2: 45, v: .55 * v, a: .001, decay: .07 }),
  s: (o, t, v) => { tone(o, { t, d: .13, wave: 'noise', f: SR, v: .22 * v, a: .001, decay: .045, hp: 900, lp: 7000 }); tone(o, { t, d: .05, wave: 'tri', f: 230, f2: 170, v: .2 * v, decay: .02 }); },
  h: (o, t, v) => tone(o, { t, d: .03, wave: 'noise', f: SR, v: .09 * v, a: .001, decay: .01, hp: 7000 }),
  o: (o, t, v) => tone(o, { t, d: .14, wave: 'noise', f: SR, v: .07 * v, a: .001, decay: .05, hp: 6500 }),
  t: (o, t, v) => tone(o, { t, d: .06, wave: 'noise', f: SR, v: .05 * v, a: .015, decay: .025, hp: 5000 }),
};
const drums = (v = 1) => ({ drum: true, v });

// ── 곡 ───────────────────────────────────────────────────
const SONGS = {};

// 1) 기니 테마 A — 통통 행진: 밝고 통통 튀는 기본 테마(홈·프롤로그)
{
  const ch = ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G7', 'F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C'];
  const mel = e8(`
    C5 . E5 G5 C6~ - . .      A5 G5 E5 - C5 - . .       F5 . A5 C6 F6~ - E6 D6    D6 - B5 - G5 . . .
    C5 . E5 G5 C6~ - D6 E6    E6 - C6 - A5 . G5 A5      F5 A5 C6 F6 E6 D6 C6 A5   B5 - D6 - G6~ - - .
    A5 - A5 C6 . A5 G5 F5     G5 - B5 D6 . B5 A5 G5     E5 G5 B5 E6 D6 B5 G5 E5   A5 - - C6 E6~ - - .
    F6 E6 D6 C6 A5 - C6 -     B5 C6 D6 - G5 - B5 -      C6 . G5 . E5 . G5 .       C6~ - - - . . G5 B5`);
  SONGS['theme-a'] = { bpm: 128, tracks: [
    [lead({ duty: .5, v: .17 }), mel],
    [pluck({ v: .06, duty: .125 }), arp(ch, { oct: 4, order: [0, 1, 2, 3, 2, 1], rate: 2 })],
    [bassInst(), bass(ch, 'R . O . 5 . O .')],
    [drums(.8), rep('k . h . s . h . k . h k s . h .', 15).concat(toks('k . h . s . h . k . s . s s s s'))],
  ] };
}

// 2) 기니 테마 B — 오르골 왈츠: 오르골처럼 동글동글, 3박자(홈·엔딩 후보)
{
  const ch = ['F', 'C', 'Dm', 'Bb', 'F', 'Gm', 'C7', 'F', 'Bb', 'C', 'Am', 'Dm', 'Gm', 'C7', 'F', 'F'];
  const mel = e8(`
    A5 - C6 - F6 -   E6 - D6 - C6 -   D6 - F6 - A5 -   Bb5 - - - D6 C6
    A5 - C6 - F6 -   G6 - F6 - E6 D6  C6 - Bb5 - G5 -  F5 - - - . .
    D6 - F6 - D6 -   E6 - G6 - E6 -   C6 - E6 - A6 -   F6 - - - E6 D6
    D6 - Bb5 - G5 -  C6 - E6 - G6 -   F6 - E6 - D6 C6  A5 - - - C6 .`);
  SONGS['theme-b'] = { bpm: 132, steps: 12, tracks: [
    [musicBox({ v: .22 }), mel],
    [pluck({ v: .05, wave: 'tri', decay: .2, lp: 0 }), ch.flatMap((c) => { const { root, iv } = chord(c), n = (i) => name(root + 12 + iv[i]); return ['.', '.', '.', '.', n(1), '-', n(2), '-', '.', '.', n(1), '-']; })],
    [bassInst({ v: .28, gate: .6, wave: 'tri' }), bass(ch, 'R . . . 5 .', { steps: 12 })],
  ] };
}

// 3) 기니 테마 C — 팝콘 셔플: 기분 좋아 폴짝 뛰는(팝콘) 옥타브 점프, 살짝 스윙(홈·엔딩 후보)
{
  const ch = ['G', 'C', 'Am', 'D', 'G', 'C', 'D', 'G', 'Em', 'C', 'G', 'D', 'C', 'D', 'G', 'D7'];
  const mel = e8(`
    G5 . G6 . D6 B5 . G5     E5 . E6 . C6 G5 . E5     A5 . C6 . E6 . D6 C6     B5 - A5 - F#5 . D5 .
    G5 . G6 . D6 B5 . G5     C6 . E6 . G6 . E6 C6     D6 C6 B5 A5 F#5 . A5 .   G5 - - . D6~ . G6 .
    B5 - . B5 E6 - D6 B5     C6 - . C6 G6 - E6 C6     D6 . B5 . G5 . B5 D6     A5 - - . F#5 . A5 .
    E6 . D6 . C6 . B5 C6     D6 . E6 . F#6 . A6 .     G6 - D6 - B5 - G5 -      A5 . B5 . C6 . D6 .`);
  SONGS['theme-c'] = { bpm: 112, swing: .3, tracks: [
    [lead({ duty: .25, v: .17 }), mel],
    [pluck({ v: .07, duty: .5, decay: .08 }), ch.flatMap((c) => { const { root, iv } = chord(c), n = (i) => name(root + 12 + iv[i]); return e8(`. ${n(1)} . ${n(2)} . ${n(1)} . ${n(2)}`); })],
    [bassInst({ gate: .7 }), bass(ch, 'R . 5 . O . 5 .')],
    [drums(.75), rep('k . h . s . h . k . h . s . h h', 15).concat(toks('k . h . s . s . s . s s o . . .'))],
  ] };
}

// 4) 기니의 방 — 아침 햇살: 느긋한 아르페지오(기니 방·복도)
{
  const ch = ['Dmaj7', 'Gmaj7', 'Dmaj7', 'Gmaj7', 'Bm7', 'Em7', 'A7sus', 'A7', 'Dmaj7', 'Gmaj7', 'Dmaj7', 'Gmaj7', 'Em7', 'A', 'Bm7', 'A7'];
  const mel = e8(`
    F#5 - - - A5 - E5 -      D5 - - - . . B4 D5       F#5 - - - A5 - C#6 -     B5 - - - - - . .
    D6 - C#6 - B5 - A5 -     G5 - - - F#5 - E5 -      E5 - - - D5 - E5 -       C#5 - - - . . A4 C#5
    F#5 - - - A5 - E5 -      D5 - - - . . B4 D5       F#5 - A5 - D6~ - C#6 -   B5 - - - D6 - B5 -
    D6 - - - B5 - G5 -       C#6 - - - A5 - E5 -      D6 - - - F#5 - A5 -      G5 - - - E5 - C#5 -`);
  SONGS.cozy = { bpm: 92, tracks: [
    [soft({ v: .2 }), mel],
    [pluck({ v: .07, wave: 'sine', decay: .22, lp: 0, harm: [[2, .25]] }), arp(ch, { oct: 4, order: [0, 2, 3, 1, 4, 2, 3, 1] })],
    [bassInst({ v: .26, gate: .9, wave: 'tri' }), bass(ch, 'R - - - 5 - - -')],
    [drums(.6), rep('. . t . . . t . . . t . . . t t', 16)],
  ] };
}

// 5) 한 입의 용기 — 오물오물 챌린지: 빠르고 신나게(먹이 게임)
{
  const ch = ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'G', 'F', 'G', 'Em', 'Am', 'Dm', 'E7', 'Am', 'E'];
  const mel = e8(`
    A5 . A5 . C6 . E6 .      F6 . E6 . C6 . A5 .      G5 . G5 . C6 . E6 .      D6 - - . B5 . G5 .
    A5 . A5 . C6 . E6 .      F6 . A6 . G6 . F6 .      E6 . D6 . C6 . E6 .      D6 - - - . . . .
    C6 - A5 . C6 . F6 .      D6 - B5 . D6 . G6 .      E6 . G6 . B6 . G6 .      A6 - - . E6 . C6 .
    D6 . F6 . A6 . F6 .      G#6 . E6 . B5 . G#5 .    A5 . C6 . E6 . A6 .      G#6 - - - B6~ . . .`);
  SONGS.munch = { bpm: 150, tracks: [
    [lead({ duty: .25, v: .16, vib: .1 }), mel],
    [pluck({ v: .05, duty: .125, decay: .06 }), arp(ch, { oct: 5, order: [0, 1, 2, 1] })],
    [bassInst({ gate: .6 }), bass(ch, 'R O R O R O R O')],
    [drums(.9), rep('k . h h s . h h k . h k s . h h', 15).concat(toks('k . s . s . s s k . s s s s s s'))],
  ] };
}

// 6) 살금살금 — 사무실 잠입: 발끝으로 걷는 짧은 베이스(조용한 사무실·길찾기·사장실 조사)
{
  const b = e8(`
    D3 . F3 . A3 . F3 .      D3 . F3 . A3 . G#3 .     G3 . Bb3 . D4 . Bb3 .    A3 . C#4 . E4 . C#4 .
    D3 . F3 . A3 . F3 .      D3 . F3 . A3 . G#3 .     Bb2 . D3 . F3 . D3 .     A2 . C#3 . E3 . G3 .
    G2 . Bb2 . D3 . Bb2 .    D3 . F3 . A3 . F3 .      G2 . Bb2 . D3 . Bb2 .    A2 . C#3 . E3 . A3 .
    Bb2 . D3 . F3 . D3 .     G2 . Bb2 . D3 . E3 .     A2 . . . A2 . . .        A2 . C#3 . E3 . G3 .`);
  const mel = e8(`
    . . . . A5 . . .         . . F5 . A5 . D6 .       . . . . Bb5 . . .        A5 - - - G5 . E5 .
    . . . . D6 . . .         . . A5 . D6 . F6 .       E6 . D6 . . . F6 .       E6 - - - C#6 - . .
    . . D6 . . . Bb5 .       A5 . . . F5 . . .        . . G5 . Bb5 . D6 .      C#6 - - - E6 . . .
    F6 . D6 . . . Bb5 .      G5 . . . Bb5 . D6 .      E6 . . . . . C#6 .       A5 - - - . . . .`);
  SONGS.sneak = { bpm: 104, tracks: [
    [lead({ duty: .25, v: .12, vib: .08, lp: 4000 }), mel.map((x, i) => (x === '-' && /\d/.test(mel[i - 1]) && mel[i + 1] !== '-' ? '.' : x))], // 8분음표 하나짜리는 짧게 '톡'
    [bassInst({ v: .34, gate: .45, wave: 'tri' }), b],
    [drums(.6), rep('. . h . . . h . . . h . . . h h', 16)],
  ] };
}

// 7) 긴급 기자회견: 긴장되지만 씩씩하게(기자회견)
{
  const ch = ['Em', 'C', 'D', 'B7', 'Em', 'C', 'Am', 'B7', 'G', 'D', 'Em', 'C', 'Am', 'B7', 'Em', 'B7'];
  const mel = e8(`
    E5 - - - G5 - B5 -       C6 - - - B5 - G5 -       A5 - - - F#5 - D5 -      D#5 - - - F#5 - B5 -
    E6 - - - D6 - B5 -       C6 - - - E6 - G6 -       E6 - - - C6 - A5 -       B5 - - - D#6 - F#6 -
    G6 - - - - - D6 -        F#6 - - - - - A5 -       B5 - - - E6 - G6 -       G6 - - - E6 - C6 -
    A5 - C6 - E6 - A6 -      F#6 - - - D#6 - B5 -     E6 - - - B5 - G5 -       F#5 - - - D#5 - B4 -`);
  SONGS.press = { bpm: 136, tracks: [
    [lead({ duty: .5, v: .15 }), mel],
    [pluck({ v: .05, duty: .125, decay: .05 }), arp(ch, { oct: 4, order: [0, 1, 2, 3, 2, 1, 0, 2] })],
    [bassInst({ gate: .55 }), bass(ch, 'R R O R R R O R')],
    [drums(.95), rep('k . h . s . k k k . h . s . h .', 15).concat(toks('k . s . s . s . s s s s s s s s'))],
  ] };
}

// 8) 새로운 시작: 따뜻하게 마무리(에필로그·끝 화면)
{
  const ch = ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'G', 'Am', 'Em', 'F', 'C', 'Dm', 'G', 'C', 'C'];
  const mel = e8(`
    E5 - - - G5 - - -        D5 - - - B4 - D5 -       C5 - - - E5 - A5 -       A5 - - - G5 - F5 -
    E5 - - - G5 - C6 -       B5 - - - D6 - B5 -       A5 - - - C6 - F6 -       D6 - - - - - - -
    E6 - - - C6 - A5 -       B5 - - - G5 - E5 -       F5 - - - A5 - C6 -       E6 - - - D6 - C6 -
    D6 - - - F6 - A5 -       G5 - - - B5 - D6 -       C6 - - - - - - -         . . . . G5 - - -`);
  SONGS.ending = { bpm: 84, tracks: [
    [soft({ v: .22 }), mel],
    [pluck({ v: .07, wave: 'sine', decay: .3, lp: 0, harm: [[2, .3]] }), arp(ch, { oct: 4, order: [0, 1, 2, 4, 2, 1, 2, 3], rate: 2 })],
    [bassInst({ v: .24, gate: .95, wave: 'tri' }), bass(ch, 'R - - - 5 - - -')],
  ] };
}

// ── 렌더(끝 꼬리는 앞쪽에 겹쳐서 이음새 없이 반복) ───────────
function render(song) {
  const steps = song.steps ?? 16, sd = 60 / song.bpm / 4, total = Math.max(...song.tracks.map(([, s]) => s.length));
  const loop = total * sd, out = buffer(loop + 2.5);
  for (const [inst, seq] of song.tracks) {
    if (seq.length !== total) throw new Error(`트랙 길이가 달라요(${seq.length} ≠ ${total})`);
    for (let i = 0; i < seq.length; i++) {
      const x = seq[i];
      if (x === '.' || x === '-') continue;
      let len = 1; while (seq[i + len] === '-') len++;
      const swing = song.swing && i % 4 === 2 ? song.swing * sd : 0;
      const t = i * sd + swing;
      if (inst.drum) { for (const c of x) DRUM[c]?.(out, t, inst.v); continue; }
      const scoop = x.endsWith('~');
      inst(out, t, len * sd - swing * (len === 1 ? 1 : 0), hz(scoop ? x.slice(0, -1) : x), scoop);
    }
  }
  const n = Math.round(loop * SR), res = out.slice(0, n);
  for (let i = n; i < out.length; i++) res[i - n] += out[i]; // 꼬리 겹치기
  return { samples: res, seconds: loop, bars: total / steps };
}

const only = process.argv.slice(2);
for (const [id, song] of Object.entries(SONGS)) {
  if (only.length && !only.includes(id)) continue;
  const { samples, seconds, bars } = render(song);
  const target = .16, gain = target / (rms(samples) || 1); // 곡끼리 들리는 크기 맞추기(평균 크기 기준)
  for (let i = 0; i < samples.length; i++) samples[i] *= gain;
  save(`${OUT}${id}.ogg`, soften(samples));
  console.log(`${id.padEnd(9)} ${song.bpm}bpm ${bars}마디 ${seconds.toFixed(1)}초`);
}
