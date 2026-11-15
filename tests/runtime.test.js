import test from 'node:test';
import assert from 'node:assert/strict';

async function fixture(imageError = false) {
  const elements = new Map();
  const listeners = new Map();
  let instance, setup, removals = 0;
  const element = (id) => {
    if (!elements.has(id)) elements.set(id, { hidden: false, dataset: {}, style: {},
      innerHTML: '', addEventListener() {} });
    return elements.get(id);
  };
  globalThis.document = { getElementById: element, querySelectorAll: () => [], addEventListener() {} };
  globalThis.window = {
    addEventListener(name, handler) { listeners.set(name, handler); },
    p5: class {
      constructor(configure) {
        instance = this;
        configure(this);
        setup = this.setup();
      }
      createCanvas() { return { parent() {}, elt: { setAttribute() {} } }; }
      pixelDensity() {}
      noSmooth() {}
      noLoop() {}
      remove() { removals++; }
      async loadImage() {
        if (imageError) throw new Error('missing test image');
        return { width: 640, height: 360 };
      }
    },
  };
  await import(`../app/main.js?test=${imageError}`);
  return { element, listeners, instance, setup, removals: () => removals };
}

test('a rejected image load finishes setup and shows a visible error instead of loading forever', async () => {
  const originalError = console.error;
  console.error = () => {};
  try {
    const { setup, element } = await fixture(true);
    await assert.doesNotReject(setup);
    assert.match(element('overlay').innerHTML, /화면을 준비하지 못했어요/);
    assert.match(element('overlay').innerHTML, /missing test image/);
    assert.equal(element('overlay').hidden, false);
    assert.equal(element('game-hud').hidden, true);
  } finally {
    console.error = originalError;
    delete globalThis.window; delete globalThis.document;
  }
});

test('cached navigation keeps the canvas alive; permanent navigation removes it', async () => {
  try {
    const { setup, listeners, removals } = await fixture();
    await setup;
    listeners.get('pagehide')({ persisted: true });
    assert.equal(removals(), 0);
    listeners.get('pagehide')({ persisted: false });
    assert.equal(removals(), 1);
  } finally {
    delete globalThis.window; delete globalThis.document;
  }
});
