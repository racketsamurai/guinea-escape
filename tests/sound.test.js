import test from 'node:test';
import assert from 'node:assert/strict';
import { createSound, SYNTH } from '../app/sound.js';
import { SOUND_FILES, SOUND_NAMES } from '../assets/sound/sounds.js';
import { screenSounds, withSound } from '../app/sound-hooks.js';
import { storySteps } from '../story/script.js';

test('every listed sound has a stand-in synth sound and files follow the name rule', () => {
  for (const name of SOUND_NAMES) {
    const file = SOUND_FILES[name];
    if (file !== null) assert.match(file, new RegExp(`^${name}\\.(mp3|ogg)$`), `${name} → 파일 이름은 ${name}.mp3 또는 .ogg`);
    assert.ok(SYNTH[name]?.length, `${name} needs a synth stand-in`);
  }
  assert.deepEqual(Object.keys(SYNTH).sort(), [...SOUND_NAMES].sort());
});

test('without AudioContext (Node) play and unlock stay silent and never throw', () => {
  const sound = createSound();
  assert.equal(sound.unlock(), false);
  assert.equal(sound.play('ui-button'), false);
  assert.deepEqual(sound.history, ['ui-button']);
  assert.equal(sound.toggleMute(), true);
  assert.equal(sound.toggleMute(), false);
});

test('story sounds: talk next, SNS swipe, popup and result', () => {
  const step = (id) => storySteps.findIndex((s) => s.id === id);
  const at = (id, screen, lineIndex = 0, result = null) => ({ screen, index: step(id), lineIndex, result, step: storySteps[step(id)] });
  const names = (a, b) => screenSounds(a, b).map((cue) => cue.name);
  assert.deepEqual(names(at('prologue', 'story', 0), at('prologue', 'story', 1)), ['phone-swipe']);
  assert.deepEqual(names({ screen: 'home', index: 0, lineIndex: 0 }, at('prologue', 'story', 0)), ['phone-open']);
  assert.deepEqual(names(at('bridge', 'story', 0), at('bridge', 'story', 1)), ['ui-talk-next']);
  assert.deepEqual(names(at('bridge', 'story', 1), at('maze', 'brief')), ['ui-talk-next', 'ui-popup']);
  assert.deepEqual(names(at('maze', 'game'), at('maze', 'result', 0, { success: false })), ['game-fail']);
  assert.deepEqual(names(at('seed', 'game'), at('seed', 'result', 0, { success: true })), ['game-clear']);
  assert.ok(names(at('maze', 'result', 0, { success: true }), at('outro', 'story', 0)).includes('mystery-sting'));
  const same = at('bridge', 'story', 1);
  assert.deepEqual(names(same, same), []);
});

test('game wrapper adds steps, talk clicks, timer warning and maze finish sounds', () => {
  const played = [], play = (name) => played.push(name);
  let finished;
  const game = withSound('maze', { onFinish: (r) => { finished = r; }, report: () => {} }, (hooked) => ({
    start() {}, draw() {}, dispose() {}, update() {},
    hooked,
  }), play);
  game.update(.016, { x: 1, y: 0 });
  game.update(.016, { x: 1, y: 0 });
  assert.equal(played.filter((n) => n === 'guinea-step').length, 1);
  game.hooked.report({ seconds: 10.4 }); game.hooked.report({ seconds: 9.9 });
  game.hooked.report({ seconds: 5.5 }); game.hooked.report({ seconds: 4.9 });
  assert.equal(played.filter((n) => n === 'timer-warning').length, 2);
  game.hooked.onFinish({ success: false, reason: '경비원에게 들켰어요!' });
  assert.equal(played.at(-1), 'spotted');
  assert.equal(finished.success, false);
  game.hooked.onFinish({ success: true });
  assert.equal(played.at(-1), 'door-reach');

  const room = withSound('room', { onFinish() {}, report() {} }, (hooked) => ({ start() {}, draw() {}, dispose() {}, update() {}, hooked }), play);
  played.length = 0;
  const line = (text, index) => ({ speaker: '기니', text, index, total: 2 });
  room.hooked.report({ progress: 0, talk: line('a', 0) });
  room.update(.016, { x: 1, y: 0 }); // 대화 중엔 발소리 없음
  room.hooked.report({ progress: 0, talk: line('b', 1) });
  room.hooked.report({ progress: 1 / 3, talk: null }); // 물건 하나 확인 → 진행도 칸 오름
  room.hooked.report({ progress: .34, talk: null });   // 조금씩 오르는 건 소리 없음
  assert.deepEqual(played, ['ui-talk-next', 'ui-talk-next', 'progress-up']);
});

test('hall: no footsteps while the satiety fill or door opening is playing', () => {
  const played = [], play = (name) => played.push(name);
  const hall = withSound('hall', { onFinish() {}, report() {} }, (hooked) => ({ start() {}, draw() {}, dispose() {}, update() {}, hooked }), play);
  hall.hooked.report({ progress: 0, satiety: 30, still: true, talk: null });
  hall.update(.016, { x: 1, y: 0 });
  assert.deepEqual(played, []);
  hall.hooked.report({ progress: 0, satiety: 100, still: false, talk: null });
  hall.update(.016, { x: 1, y: 0 });
  assert.deepEqual(played, ['guinea-step']);
});

test('eating one food and clearing the game use different sounds', () => {
  const notes = (name) => JSON.stringify(SYNTH[name]);
  assert.notEqual(notes('eat-munch'), notes('game-clear'));
  assert.ok(SYNTH['eat-munch'].filter((part) => part.type === 'bandpass').length >= 5, 'eat-munch = 여러 번 겹친 사각 소리');
  assert.ok(SYNTH['eat-munch'].every((part) => part.wave === 'noise'));
  assert.ok(SYNTH['game-clear'].every((part) => part.wave !== 'noise'));
});
