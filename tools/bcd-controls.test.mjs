import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script, createContext } from 'node:vm';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const start = html.indexOf('      const BcdControls =');
const end = html.indexOf('      /* BCD_CONTROLS_END */', start);
assert.ok(start > 0 && end > start);
const source = html.slice(start, end);
const controls = new Script(source + '\nBcdControls;').runInContext(createContext({}));

test('independent pointer sources do not release each other', () => {
  const state = controls.createHoldState();
  state.press('KeyQ', 'pointer:1'); state.press('KeyQ', 'pointer:2');
  state.release('pointer:1'); assert.equal(state.isHeld('KeyQ'), true);
  state.release('pointer:2'); assert.equal(state.isHeld('KeyQ'), false);
});
test('inflation and deflation sources can be released independently', () => {
  const state = controls.createHoldState();
  state.press('KeyQ', 'pointer:1'); state.press('KeyZ', 'pointer:2');
  state.release('pointer:1');
  assert.equal(state.isHeld('KeyQ'), false); assert.equal(state.isHeld('KeyZ'), true);
  state.clear(); assert.equal(state.isHeld('KeyZ'), false);
});
test('the fill percentage uses actual bladder capacity', () => {
  assert.equal(controls.gauge(0, 0).percent, 0);
  assert.equal(controls.gauge(0.825, 0).percent, 50);
  assert.equal(controls.gauge(1.65, 0).percent, 100);
  assert.equal(controls.gauge(-10, 0).percent, 0);
  assert.equal(controls.gauge(10, 0).percent, 100);
});
test('neutral marker matches the current fill at zero net buoyancy', () => {
  for (const volume of [0, 0.45, 0.825, 1.65]) {
    const gauge = controls.gauge(volume, 0);
    assert.ok(Math.abs(gauge.neutralPercent - volume / 1.65 * 100) < 1e-9);
    assert.equal(gauge.neutral, true);
  }
});
test('positive buoyancy puts the neutral target below current fill', () => {
  const gauge = controls.gauge(0.825, 13);
  assert.ok(Math.abs(gauge.neutralPercent - 0.325 / 1.65 * 100) < 1e-9);
  assert.equal(gauge.neutral, false);
});
test('negative buoyancy puts the target above current fill', () => {
  const gauge = controls.gauge(0.45, -10);
  assert.ok(gauge.neutralPercent > gauge.percent);
  assert.equal(gauge.neutral, false);
});
test('an unreachable neutral target is flagged and kept inside the gauge', () => {
  const high = controls.gauge(0, -100);
  assert.equal(high.neutralReachable, false); assert.equal(high.neutralPercent, 100);
  const low = controls.gauge(1, 100);
  assert.equal(low.neutralReachable, false); assert.equal(low.neutralPercent, 0);
});

function fixture() {
  class Target {
    constructor(code) {
      this.dataset = { bcdHold: code }; this.listeners = new Map(); this.classes = new Set();
      this.classList = { add: name => this.classes.add(name), remove: name => this.classes.delete(name), toggle: (name, on) => on ? this.classes.add(name) : this.classes.delete(name) };
    }
    addEventListener(name, callback) { const list = this.listeners.get(name) || []; list.push(callback); this.listeners.set(name, list); }
    setPointerCapture(id) { this.capture = id; }
    emit(type, data = {}) { const e = { button: 0, pointerId: 1, preventDefault() {}, stopPropagation() {}, ...data }; for (const fn of this.listeners.get(type) || []) fn(e); }
  }
  const inflate = new Target('KeyQ'), deflate = new Target('KeyZ');
  const win = new Target(); const doc = new Target(); doc.hidden = false;
  doc.querySelectorAll = () => [inflate, deflate];
  const player = { keys: {} }; const game = { phase: 'playing' };
  const a = html.indexOf('      function releaseBcdControls()');
  const b = html.indexOf("      document.querySelectorAll('[data-hold]')", a);
  const context = createContext({ document: doc, window: win, player, game });
  const state = new Script(source + '\n' + html.slice(a, b) + '\nbcdHoldState;').runInContext(context);
  return { inflate, deflate, win, doc, player, game, state };
}
test('pointer capture, pointer up, cancellation, and lost capture release the actual control', () => {
  for (const release of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    const f = fixture();
    f.inflate.emit('pointerdown', { pointerId: 7 });
    assert.equal(f.inflate.capture, 7); assert.equal(f.state.isHeld('KeyQ'), true);
    f.inflate.emit(release, { pointerId: 7 });
    assert.equal(f.state.isHeld('KeyQ'), false);
    assert.equal(f.inflate.classes.has('is-held'), false);
  }
});
test('paused controls and non-primary mouse buttons cannot start inflation', () => {
  const f = fixture(); f.game.phase = 'paused';
  f.inflate.emit('pointerdown'); assert.equal(f.state.isHeld('KeyQ'), false);
  f.game.phase = 'playing'; f.inflate.emit('pointerdown', { button: 2 });
  assert.equal(f.state.isHeld('KeyQ'), false);
});
test('window blur and hidden page clear held pointer and keyboard input', () => {
  for (const event of ['blur', 'visibilitychange']) {
    const f = fixture(); f.inflate.emit('pointerdown'); f.player.keys.KeyZ = true;
    if (event === 'blur') f.win.emit('blur'); else { f.doc.hidden = true; f.doc.emit('visibilitychange'); }
    assert.equal(f.state.isHeld('KeyQ'), false); assert.equal(f.player.keys.KeyZ, false);
  }
});
test('Space and Enter hold activation stops on release or button blur', () => {
  for (const code of ['Space', 'Enter']) {
    const f = fixture(); f.deflate.emit('keydown', { code });
    assert.equal(f.state.isHeld('KeyZ'), true);
    f.deflate.emit('keyup', { code }); assert.equal(f.state.isHeld('KeyZ'), false);
    f.deflate.emit('keydown', { code }); f.deflate.emit('blur');
    assert.equal(f.state.isHeld('KeyZ'), false);
  }
});
test('releasing a pointer does not clear a separately held Q keyboard key', () => {
  const f = fixture(); f.player.keys.KeyQ = true;
  f.inflate.emit('pointerdown'); f.inflate.emit('pointerup');
  assert.equal(f.player.keys.KeyQ, true);
  assert.equal(f.inflate.classes.has('is-held'), true);
});

test('phone and tablet HUD widths reserve space for both thumb-control columns at every scale', () => {
  for (const viewport of [568, 667, 736, 844, 1024, 1180, 1366]) {
    for (const scale of [0.84, 1, 1.16]) {
      const layout = controls.layout(viewport, scale, true);
      const renderedWidth = layout.width * scale;
      const left = (viewport - renderedWidth) / 2;
      const right = left + renderedWidth;
      const sideColumn = viewport <= 860 ? 112 : 144;
      assert.ok(left >= sideColumn + 11.9, `${viewport}px at scale ${scale}: left overlap`);
      assert.ok(right <= viewport - sideColumn - 11.9, `${viewport}px at scale ${scale}: right overlap`);
      assert.ok(layout.width > 0 && layout.width <= 640);
    }
  }
});
test('desktop HUD keeps its compact width without reserving mobile controls', () => {
  assert.equal(controls.layout(1440, 1, false).width, 640);
  const small = controls.layout(568, 1.16, false);
  assert.ok(small.width * 1.16 <= 568 - 28);
});
