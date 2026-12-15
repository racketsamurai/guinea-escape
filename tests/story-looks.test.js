import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { LOOKS, STORY_IMAGES } from '../story/looks.js';
import { storySteps } from '../story/script.js';

const onDisk = (src) => existsSync(new URL(src, new URL('../', import.meta.url))); // src = './assets/story/….png'

test('every story picture file exists', () => {
  for (const src of STORY_IMAGES) assert.ok(onDisk(src), `${src} 없음`);
});

test('every look used in the script is defined', () => {
  const used = [];
  const collect = (lines) => { for (const line of lines ?? []) if (line?.look) used.push(line.look); };
  const collectGroup = (group) => collect(Array.isArray(group) ? group : group?.lines);
  for (const step of storySteps) {
    collect(step.lines);
    collectGroup(step.opening);
    for (const group of Object.values(step.spots ?? {})) collectGroup(group);
  }
  for (const name of used) assert.ok(LOOKS[name], `look '${name}' 없음`);
});

test('the first room (before the food game) only uses daytime backgrounds', () => {
  const room = storySteps.find((s) => s.id === 'room');
  const groups = [room.opening, ...Object.values(room.spots)];
  for (const group of groups) for (const line of (Array.isArray(group) ? group : group.lines)) {
    const bg = line.look && LOOKS[line.look].bg;
    if (bg) assert.doesNotMatch(bg, /night|sunset/, `${line.text}: 낮 배경이어야 함`);
  }
});

test('PR #68 pictures sit in the scenes they were drawn for', () => {
  const step = (id) => storySteps.find((s) => s.id === id);
  assert.match(LOOKS.paws.bg, /bg-guinea-room-floor-pov\.png$/);
  const night = step('room-night').opening;
  assert.equal(night.closeup, true);
  assert.match(LOOKS[night.lines[0].look].bg, /bg-guinea-room-sunset\.png$/);
  const evidence = step('office-evidence').lines;
  const last = evidence.at(-1);
  assert.equal(last.text, '좋아, 이제 내가 나서서 말해야겠다, 기니!'); // 기사 제목은 그림에 있어 대사로 반복하지 않음
  assert.match(LOOKS[last.look].bg, /bg-guinea-press-announcement\.png$/);
  assert.match(LOOKS[step('guinea-ending').lines[0].look].bg, /bg-guinea-study-office\.png$/);
  const shown = (id) => step(id).lines.map((line) => line.look);
  for (const look of ['humanDaily', 'humanGoofy', 'humanFanmeeting', 'fanmeeting', 'polaroid']) assert.ok(shown('human-ending').includes(look), look);
  assert.ok(!step('human-ending').lines.some((line) => /대학교/.test(line.text ?? '')), 'the university is founded only in the guinea ending');
  assert.equal(shown('guinea-ending').indexOf('president'), shown('guinea-ending').indexOf('speech') + 1);
});
