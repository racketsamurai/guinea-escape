import test from 'node:test';
import assert from 'node:assert/strict';
import { LOADING_TIPS, LOADING_SECONDS, loadingProgress, loadingScreen, showLoading } from '../app/loading.js';
import { storySteps } from '../story/script.js';

test('loading tips cover the boot screen and the four games', () => {
  const ids = new Set(storySteps.map((s) => s.id));
  assert.deepEqual(Object.keys(LOADING_TIPS).sort(), ['boot', 'maze', 'office-investigation', 'press', 'seed']);
  for (const id of Object.keys(LOADING_TIPS)) if (id !== 'boot') assert.ok(ids.has(id), id);
  assert.equal(LOADING_SECONDS, 4);
});

test('loading progress starts at 0, never goes back, and ends at 100%', () => {
  let last = -1;
  for (let i = 0; i <= 100; i++) { const p = loadingProgress(i / 100); assert.ok(p >= last); last = p; }
  assert.equal(loadingProgress(0), 0);
  assert.equal(loadingProgress(1), 1);
  assert.equal(loadingProgress(2), 1);
});

test('loading screen shows the tip safely and the front guinea, without hearts', () => {
  const html = loadingScreen({ tip: '<b>팁</b>', base: '../' });
  assert.match(html, /&lt;b&gt;팁&lt;\/b&gt;/);
  assert.match(html, /\.\.\/assets\/guinea-moving\/sheets\/guinea-idle-down\.png/);
  assert.doesNotMatch(html, /heart/);
});

test('without a page the loading finishes right away', () => {
  let done = 0;
  showLoading(null, { onDone: () => done++ });
  assert.equal(done, 1);
});
