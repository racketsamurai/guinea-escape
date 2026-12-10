// 효과음 파일 만들기: node tools/sound/make-sfx.mjs [이름 ...]
// 이름을 안 주면 전부 다시 만듭니다. 결과: assets/sound/<이름>.mp3 (ffmpeg 필요)
// 소리 하나를 고치려면 아래 SFX에서 그 이름의 숫자를 바꾸고 그 이름만 다시 만들면 돼요.
//   예) node tools/sound/make-sfx.mjs ui-button eat-munch
//
// 참고한 것
// - 기니피그 울음: 휘익(wheek, 밥 기대·부름) = 높게 올라가는 휘파람, 쭛쭛(chut, 탐색 중 만족) = 짧고 낮은 '뿍',
//   그르르(purr, 낮으면 만족), 팝콘(popcorning, 기분 좋아 폴짝) → 기니 목소리·점프 소리의 모양
// - sfxr류 효과음 틀(Pickup·Jump·Hit·Blip): 높이 미끄러짐 + 짧은 감쇠로 '옛 게임' 느낌
import { fileURLToPath } from 'node:url';
import { SR, buffer, tone, echo, finish, save, hz } from './synth.mjs';

const OUT = fileURLToPath(new URL('../../assets/sound/', import.meta.url));

// ── 기니 목소리 ──────────────────────────────────────────
// 휘익(wheek): 아래에서 위로 휙 올라갔다가 살짝 내려옴. 사인 + 배음 + 숨소리
function wheek(out, t, { f = 1500, top = 2700, end = top * .88, d = .17, v = .32, peakAt = .7 } = {}) {
  const pk = d * peakAt;
  const fx = (s) => s < pk ? f + (top - f) * Math.sin(Math.PI / 2 * s / pk) : top - (top - end) * ((s - pk) / (d - pk));
  tone(out, { t, d, wave: 'sine', fx, v, a: .012, r: .04, vib: .25, vibRate: 28, harm: [[2, .22], [3, .07]] });
  tone(out, { t, d: d * .8, wave: 'noise', f: SR, v: v * .05, a: .01, r: .03, hp: 3500 });
}
// 쭛(chut): 짧고 둥근 '뿍'
function chut(out, t, { f = 520, v = .35 } = {}) {
  tone(out, { t, d: .05, wave: 'sine', f, f2: f * .62, v, a: .002, r: .02, harm: [[2, .15]] });
  tone(out, { t, d: .012, wave: 'noise', f: 9000, v: v * .25, hp: 1500 });
}
// 갉작: 앞니로 당근을 갉는 아주 짧고 높은 '틱'(잡음 두 겹 + 이빨 울림). 기니피그가 먹을 때는 1초에 10번쯤 빠르게 갉아요
function gnaw(out, t, { bright = 10000, v = .45, tooth = 3000 } = {}) {
  tone(out, { t, d: .02, wave: 'noise', f: bright, v, a: .0008, decay: .0045, hp: 3200, lp: 12000 });
  tone(out, { t: t + .005, d: .014, wave: 'noise', f: bright * .6, v: v * .55, a: .0008, decay: .004, hp: 1800, lp: 7000 });
  tone(out, { t, d: .016, wave: 'sine', f: tooth, f2: tooth * .75, v: v * .16, a: .0008, decay: .004 });
}
// 짧은 음 하나(칩 소리)
const blip = (out, t, note, { d = .06, wave = 'square', duty = .5, v = .25, decay = d / 2.5, lp = 7000, ...rest } = {}) =>
  tone(out, { t, d, wave, f: typeof note === 'string' ? hz(note) : note, duty, v, decay, lp, ...rest });
// 종소리(사인 + 어긋난 배음): 휴대폰·반짝
const bell = (out, t, note, { d = .35, v = .22, decay = .12 } = {}) =>
  tone(out, { t, d, wave: 'sine', f: hz(note), v, decay, a: .002, r: .05, harm: [[2.0, .35], [3.01, .12], [4.2, .06]] });

// ── 효과음 목록: len 초, peak 최대 크기(0~1), make(out) ─────────
export const SFX = {
  // 공통 UI
  'ui-talk-next': { len: .07, peak: .45, make(o) { blip(o, 0, 'E6', { d: .045, duty: .25, decay: .015 }); } },
  'ui-button': { len: .14, peak: .6, make(o) { blip(o, 0, 'G5', { d: .05, duty: .25 }); blip(o, .045, 'D6', { d: .08, duty: .25 }); } },
  'ui-start': { len: .5, peak: .75, make(o) {
    ['C6', 'E6', 'G6'].forEach((n, i) => blip(o, i * .055, n, { d: .06, duty: .25 }));
    wheek(o, .17, { f: 1300, top: 2400, d: .2, v: .3 }); // 출발! '휘익'
  } },
  'ui-popup': { len: .22, peak: .6, make(o) {
    tone(o, { d: .07, wave: 'sine', f: 520, f2: 880, v: .4, decay: .05, harm: [[2, .2]] });
    tone(o, { t: .065, d: .12, wave: 'sine', f: 880, f2: 1320, st: .04, v: .4, decay: .05, harm: [[2, .2]] });
  } },
  'ui-type': { len: .04, peak: .35, make(o) { blip(o, 0, 1700, { d: .022, duty: .25, decay: .007 }); tone(o, { d: .01, wave: 'noise', f: 12000, v: .15, hp: 3000 }); } },
  'progress-up': { len: .3, peak: .6, make(o) { blip(o, 0, 'B5', { d: .06, decay: .05 }); blip(o, .06, 'E6', { d: .22, decay: .09 }); echo(o, .07, .2, .2); } },
  // 휴대폰
  'phone-open': { len: .45, peak: .6, make(o) { bell(o, 0, 'E6'); bell(o, .08, 'B6', { d: .32 }); } },
  'phone-swipe': { len: .16, peak: .45, make(o) {
    tone(o, { d: .13, wave: 'noise', fx: (s) => 2500 + s * 70000, v: .35, a: .02, r: .06, hp: 2500, lp: 9000 });
  } },
  'phone-message': { len: .6, peak: .6, make(o) { bell(o, 0, 'E6', { d: .2 }); bell(o, .09, 'G6', { d: .2 }); bell(o, .18, 'C7', { d: .4, decay: .15 }); } },
  // 이동
  'guinea-step': { len: .05, peak: .3, make(o) {
    tone(o, { d: .03, wave: 'noise', f: 6000, v: .5, a: .001, decay: .008, lp: 1500 });
    tone(o, { d: .03, wave: 'sine', f: 230, f2: 150, v: .4, a: .001, decay: .01 });
  } },
  'target-near': { len: .4, peak: .4, make(o) { bell(o, 0, 'C7', { d: .18, decay: .06 }); bell(o, .06, 'G7', { d: .3, decay: .09, v: .16 }); } },
  'interact': { len: .14, peak: .55, make(o) { chut(o, 0, { f: 620 }); blip(o, .045, 'A5', { d: .07, wave: 'tri', decay: .03, v: .35 }); } },
  'bowl-empty': { len: 1.1, peak: .65, make(o) {
    // 텅~(빈 쇠그릇) + 시무룩한 '끼잉'
    for (const [m, v] of [[1, .3], [2.32, .18], [4.25, .1], [6.63, .05]]) tone(o, { d: .9, wave: 'sine', f: 560 * m, v, a: .001, decay: .22 / Math.sqrt(m), r: .1 });
    tone(o, { d: .015, wave: 'noise', f: 15000, v: .2, hp: 2000 });
    wheek(o, .42, { f: 1900, top: 2100, end: 1250, d: .32, v: .16, peakAt: .2 });
  } },
  'door-open': { len: .5, peak: .5, make(o) {
    // 찰칵(손잡이) + 툭 + 스윽(문이 밀리는 바람). 낮게 떨리는 '끼이익'은 '띠용' 같아서 뺐어요
    tone(o, { d: .025, wave: 'noise', f: 12000, v: .5, decay: .005, hp: 2000 });
    tone(o, { t: .03, d: .02, wave: 'noise', f: 7000, v: .35, decay: .005, hp: 1500, lp: 6000 });
    tone(o, { t: .03, d: .06, wave: 'sine', f: 190, f2: 150, v: .22, decay: .018 });
    tone(o, { t: .07, d: .4, wave: 'noise', fx: (s) => 2500 + s * 12000, v: .16, a: .1, r: .22, hp: 600, lp: 3800 });
  } },
  // 먹이 게임
  'food-drop': { len: .22, peak: .55, make(o) {
    tone(o, { d: .09, wave: 'sine', f: 950, f2: 330, v: .45, decay: .05, harm: [[2, .15]] });
    tone(o, { t: .1, d: .07, wave: 'sine', f: 700, f2: 330, v: .2, decay: .03 });
  } },
  'key-correct': { len: .06, peak: .4, make(o) { blip(o, 0, 'C7', { d: .04, duty: .25, decay: .012 }); } },
  'key-wrong': { len: .18, peak: .5, make(o) {
    tone(o, { d: .15, wave: 'square', f: 155, f2: 120, v: .3, decay: .08, lp: 1800 });
    tone(o, { d: .15, wave: 'square', f: 163, f2: 126, v: .25, decay: .08, lp: 1800 });
  } },
  'eat-munch': { len: .5, peak: .6, make(o) {
    // 갉작갉작갉작: 빠른 '틱틱틱틱' 세 묶음(묶음 사이 아주 짧게 쉼), 끝으로 갈수록 작게
    const bites = [0, .036, .07, .104, .17, .204, .238, .272, .34, .374, .408];
    bites.forEach((t, i) => gnaw(o, t, { bright: 9000 + (i * 2731 % 5) * 900, v: .5 - i * .022, tooth: 2700 + (i * 1913 % 7) * 120 }));
  } },
  'poison-hit': { len: .62, peak: .7, make(o) {
    tone(o, { d: .32, wave: 'square', f: 420, f2: 85, v: .3, decay: .15, vib: 1.5, vibRate: 14, lp: 2000 }); // 우웩
    tone(o, { d: .1, wave: 'noise', f: 3000, v: .25, decay: .04, lp: 2500 });
    wheek(o, .3, { f: 2600, top: 3000, end: 2200, d: .18, v: .2, peakAt: .3 }); // 깜짝 '끽!'
  } },
  'food-miss': { len: .26, peak: .5, make(o) { tone(o, { d: .24, wave: 'tri', f: 560, f2: 210, v: .5, decay: .12, vib: .4, vibRate: 10 }); } },
  'timer-warning': { len: .17, peak: .45, make(o) { blip(o, 0, 'G6', { d: .05, decay: .03 }); blip(o, .09, 'G6', { d: .06, decay: .03 }); } },
  // 복도 포만도
  'satiety-whoosh': { len: .2, peak: .45, make(o) {
    tone(o, { d: .18, wave: 'noise', fx: (s) => 1500 + s * 50000, v: .5, a: .03, r: .08, hp: 1200, lp: 7000 });
  } },
  'satiety-fill': { len: .12, peak: .5, make(o) {
    tone(o, { d: .08, wave: 'sine', f: 660, f2: 990, v: .5, decay: .04, harm: [[2, .25]] });
    tone(o, { d: .01, wave: 'noise', f: 8000, v: .1, hp: 2500 });
  } },
  'satiety-full': { len: 1.0, peak: .75, make(o) {
    ['C6', 'E6', 'G6'].forEach((n, i) => blip(o, i * .07, n, { d: .08, duty: .25, decay: .05 }));
    blip(o, .21, 'C7', { d: .35, duty: .25, decay: .18 });
    blip(o, .21, 'G6', { d: .35, wave: 'tri', decay: .2, v: .25 });
    wheek(o, .42, { f: 1500, top: 2700, d: .16 }); wheek(o, .62, { f: 1700, top: 3000, d: .2 }); // 휘익 휘익!
  } },
  // 길찾기
  'guard-step': { len: .1, peak: .4, make(o) {
    tone(o, { d: .08, wave: 'sine', f: 95, f2: 55, v: .6, a: .002, decay: .03 });
    tone(o, { d: .05, wave: 'noise', f: 3000, v: .25, decay: .015, lp: 600 });
  } },
  'spotted': { len: .7, peak: .8, make(o) {
    for (const n of ['C6', 'G6']) blip(o, 0, n, { d: .16, decay: .1, v: .25 }); // 띵!
    tone(o, { d: .06, wave: 'noise', f: 9000, v: .3, decay: .02, hp: 1500 });
    for (const n of ['G5', 'D6']) blip(o, .17, n, { d: .2, decay: .12, v: .18 });
    wheek(o, .22, { f: 2800, top: 3400, end: 2600, d: .22, v: .24, peakAt: .25 }); // 깜짝 놀란 '끼익!'
  } },
  'door-reach': { len: .8, peak: .6, make(o) {
    ['G5', 'B5', 'D6', 'G6'].forEach((n, i) => blip(o, i * .06, n, { d: .25, wave: 'tri', decay: .12, v: .35 }));
    bell(o, .24, 'B7', { d: .45, v: .08 }); echo(o, .11, .3, .3);
  } },
  // 기자회견
  'camera-flash': { len: .35, peak: .6, make(o) {
    tone(o, { d: .02, wave: 'noise', f: SR, v: .6, decay: .006, hp: 2000 }); // 찰
    tone(o, { t: .045, d: .04, wave: 'noise', f: SR, v: .45, decay: .012, hp: 1200, lp: 7000 }); // 칵
    tone(o, { t: .06, d: .26, wave: 'sine', f: 2600, f2: 4200, v: .05, decay: .12 }); // 플래시 충전 '삐이'
  } },
  'choice-move': { len: .05, peak: .35, make(o) { blip(o, 0, 'B5', { d: .03, duty: .25, decay: .01 }); } },
  'opinion-up': { len: .2, peak: .5, make(o) {
    tone(o, { d: .09, wave: 'sine', f: 880, f2: 1320, v: .45, decay: .05, harm: [[2, .2]] });
    bell(o, .05, 'E7', { d: .14, v: .08, decay: .05 });
  } },
  'opinion-down': { len: .35, peak: .55, make(o) {
    tone(o, { d: .3, wave: 'saw', f: 330, f2: 150, v: .3, decay: .14, lp: 1500 });
    tone(o, { t: .06, d: .26, wave: 'tri', f: 240, f2: 130, v: .3, decay: .12 });
  } },
  'press-siren': { len: .8, peak: .55, make(o) {
    tone(o, { d: .78, wave: 'square', duty: .4, fx: (s) => (s % .26 < .13 ? 880 : 660), v: .25, a: .01, r: .06, lp: 3000 });
  } },
  'letter-launch': { len: .08, peak: .4, make(o) { tone(o, { d: .07, wave: 'noise', fx: (s) => 3000 + s * 60000, v: .4, a: .01, r: .03, hp: 2500 }); } },
  'letter-hit': { len: .3, peak: .65, make(o) {
    tone(o, { d: .08, wave: 'noise', f: 5000, v: .45, decay: .025, lp: 1800 }); // 퍽
    tone(o, { d: .12, wave: 'square', f: 210, f2: 85, v: .25, decay: .05, lp: 2000 });
    wheek(o, .09, { f: 2300, top: 2700, end: 2100, d: .12, v: .16, peakAt: .3 }); // 끽
  } },
  'guinea-jump': { len: .14, peak: .5, make(o) { tone(o, { d: .11, wave: 'square', duty: .25, f: 420, f2: 980, v: .3, decay: .07, lp: 6000 }); } }, // 팝콘 점프 '뿅'
  'press-shout': { len: .8, peak: .75, make(o) {
    // "진짜 아닙니다!!!" = 휘익 세 번, 점점 높고 길게
    wheek(o, 0, { f: 1300, top: 2000, d: .13, v: .3 });
    wheek(o, .16, { f: 1500, top: 2300, d: .13, v: .3 });
    wheek(o, .33, { f: 1600, top: 2900, d: .36, v: .34, peakAt: .5 });
    tone(o, { d: .7, wave: 'saw', fx: (s) => (s < .16 ? 262 : s < .33 ? 294 : 330), v: .08, lp: 1200, vib: .3, vibRate: 7 });
  } },
  // 결과·연출
  'game-clear': { len: 1.5, peak: .85, make(o) {
    // 빠바바밤~ (위 멜로디 + 아래 받침 + 기니 '휘익!')
    const s = .09;
    [['C6', 0], ['E6', 1], ['G6', 2], ['C7', 3]].forEach(([n, i]) => blip(o, i * s, n, { d: s * .95, duty: .5, decay: s, v: .22 }));
    blip(o, 4.4 * s, 'G6', { d: .14, duty: .5, decay: .1, v: .2 });
    blip(o, 5.6 * s, 'C7', { d: .6, duty: .5, decay: .35, v: .22, vib: .25, vibRate: 6, vibDelay: .15 });
    for (const [n, t] of [['C4', 0], ['G4', 2 * s], ['C5', 4.4 * s], ['E5', 5.6 * s]]) blip(o, t, n, { d: .2, wave: 'nes', decay: .25, v: .3, lp: 0 });
    wheek(o, 1.05, { f: 1600, top: 2900, d: .22, v: .25 });
  } },
  'game-fail': { len: 1.4, peak: .7, make(o) {
    // 빠밤밤~(내려가며) + 시무룩 '끼잉'
    [['G4', 0], ['F#4', .16], ['F4', .32]].forEach(([n, t]) => blip(o, t, n, { d: .15, wave: 'tri', decay: .2, v: .4, lp: 0 }));
    blip(o, .5, 'E4', { d: .55, wave: 'tri', decay: .5, v: .4, vib: .5, vibRate: 5, vibDelay: .15, lp: 0 });
    wheek(o, .95, { f: 1800, top: 1900, end: 1100, d: .35, v: .14, peakAt: .15 });
  } },
  'mystery-sting': { len: 2.2, peak: .7, make(o) {
    // 두둥… 낮은 소리 + 어긋난 높은 종(엿보는 느낌)
    tone(o, { d: .5, wave: 'nes', f: hz('C2'), v: .5, decay: .35, lp: 0 });
    tone(o, { t: .32, d: 1.2, wave: 'nes', f: hz('C2'), v: .5, decay: .6, lp: 0 });
    tone(o, { t: .32, d: 1.4, wave: 'tri', f: hz('F#3'), v: .2, a: .3, r: .4, vib: .2, vibRate: 4 });
    bell(o, .6, 'F#6', { d: 1.2, v: .1, decay: .5 }); bell(o, .9, 'C7', { d: 1.0, v: .07, decay: .4 });
    echo(o, .23, .4, .4);
  } },
  // 기자회견 타자: 기계식 키보드 한 번 '딸깍'(스위치 클릭 + 키캡 바닥 + 낮은 울림)
  'key-clack': { len: .09, peak: .5, make(o) {
    tone(o, { d: .008, wave: 'noise', f: SR, v: .7, a: .0005, decay: .0018, hp: 4000 });
    tone(o, { t: .011, d: .05, wave: 'noise', f: 5000, v: .5, a: .0008, decay: .009, hp: 300, lp: 2600 });
    tone(o, { t: .011, d: .05, wave: 'sine', f: 420, f2: 260, v: .3, a: .0008, decay: .012 });
  } },
  // 기니 말풍선(기자에게 답할 때·타자 성공): 짧고 귀여운 '삐약삐약'
  'guinea-chirp': { len: .3, peak: .6, make(o) {
    wheek(o, 0, { f: 2300, top: 3100, end: 2800, d: .075, v: .3, peakAt: .55 });
    wheek(o, .12, { f: 2500, top: 3400, end: 3000, d: .09, v: .3, peakAt: .5 });
  } },
  // 새 소리: 홈 화면 기니를 눌렀을 때 '휘익 휘익'
  'guinea-wheek': { len: .5, peak: .7, make(o) { wheek(o, 0, { f: 1400, top: 2500, d: .15 }); wheek(o, .19, { f: 1600, top: 2900, d: .22 }); } },
};

const only = process.argv.slice(2);
for (const [name, recipe] of Object.entries(SFX)) {
  if (only.length && !only.includes(name)) continue;
  const out = buffer(recipe.len);
  recipe.make(out);
  const samples = finish(out, recipe.peak);
  save(`${OUT}${name}.mp3`, samples);
  console.log(`${name.padEnd(16)} ${(samples.length / SR).toFixed(2)}초`);
}
