import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const source = html.slice(html.indexOf('      const EarPressure ='), html.indexOf('      // END EAR PRESSURE MODULE'));
const ears = runInNewContext(source + '\nEarPressure;');
function descend(state, target, fpm = 30) {
  const dt = 1 / 60;
  while (state.previousDepth < target - 0.00001) ears.update(state, Math.min(target, state.previousDepth + fpm / 60 * dt), dt);
}
test('one clear is required at each 30-foot descent interval', () => {
  const state = ears.create();
  for (const boundary of [30, 60, 90]) {
    descend(state, boundary - 0.1);
    assert.equal(state.due, false);
    assert.equal(state.pain, 0);
    descend(state, boundary);
    assert.equal(state.due, true);
    assert.equal(ears.equalize(state, boundary), 'cleared');
    assert.equal(state.pain, 0);
  }
});
test('uncleared descent past 30 feet builds pain; one clear resets the interval', () => {
  const state = ears.create();
  descend(state, 40);
  assert.ok(state.pain > 0.7);
  assert.equal(ears.equalize(state, 40), 'cleared');
  descend(state, 69.9);
  assert.equal(state.due, false);
  descend(state, 70);
  assert.equal(state.due, true);
});
test('rapid descent requires slowing or stopping before clearing', () => {
  const state = ears.create();
  descend(state, 30, 100);
  assert.equal(ears.equalize(state, 30), 'fast');
  ears.update(state, 30, 0.05);
  assert.equal(ears.equalize(state, 30), 'cleared');
});
test('ascent and a pause during ascent never require equalization', () => {
  const state = ears.create();
  descend(state, 80);
  assert.equal(state.due, true);
  ears.update(state, 79, 1);
  assert.equal(state.due, false);
  assert.equal(state.pain, 0);
  ears.update(state, 79, 5);
  assert.equal(state.due, false);
  assert.equal(ears.equalize(state, 79), 'not-needed');
  ears.update(state, 40, 60);
  assert.equal(state.due, false);
});
test('warnings stop exactly 20 feet above the local bottom and stay off below it', () => {
  const state = ears.create();
  descend(state, 59);
  ears.update(state, 59, 0.05, 80);
  assert.equal(state.due, true);
  ears.update(state, 60, 2, 80);
  assert.equal(state.nearBottom, true);
  assert.equal(state.due, false);
  assert.equal(state.pain, 0);
  ears.update(state, 75, 30, 80);
  assert.equal(state.due, false);
  assert.equal(ears.equalize(state, 75), 'not-needed');
});
test('a shallow site never asks for clearing in the last 20 feet', () => {
  const state = ears.create();
  for (let depth = 0; depth <= 40; depth += 0.5) {
    ears.update(state, depth, 1, 40);
    assert.equal(state.due, false);
  }
});
test('surfacing and new dives reset pressure', () => {
  const state = ears.create();
  descend(state, 50);
  ears.update(state, 0, 0.05);
  assert.deepEqual(state, ears.create());
});
test('pressure buildup is consistent across frame rates', () => {
  function run(dt) {
    const state = ears.create();
    for (let t = dt; t <= 80 + 1e-8; t += dt) ears.update(state, t * 0.5, dt);
    return state.pain;
  }
  assert.ok(Math.abs(run(1 / 30) - run(1 / 120)) < 0.01);
});
test('equalization UI follows playing state and clears its effect outside a dive', () => {
  const uiSource = html.slice(html.indexOf('      function renderEarPressure()'), html.indexOf("      window.addEventListener('keydown',", html.indexOf('      function renderEarPressure()')));
  const panel = { hidden: true, dataset: {} };
  const overlay = { style: {} };
  const status = { textContent: '' };
  const game = { phase: 'playing', soundOn: true, ears: ears.create() };
  const tones = [];
  const toasts = [];
  const ui = runInNewContext(uiSource + '\n({renderEarPressure, equalizeEars});', {
    game, audio: { setEarPressure(...args) { tones.push(args); } }, earPanel: panel, earOverlay: overlay, earStatus: status, EarPressure: ears,
    player: { pos: { y: -35 } }, showToast: message => toasts.push(message)
  });
  descend(game.ears, 35);
  ui.renderEarPressure();
  assert.equal(panel.hidden, false);
  assert.ok(Number(overlay.style.opacity) > 0);
  assert.match(status.textContent, /EAR PAIN/);
  assert.equal(tones.at(-1)[0], true);
  game.soundOn = false;
  ui.renderEarPressure();
  assert.equal(tones.at(-1)[0], false);
  assert.equal(panel.hidden, false);
  game.soundOn = true;
  for (const phase of ['paused', 'hudsetup', 'debrief', 'briefing', 'splash']) {
    game.phase = phase;
    ui.renderEarPressure();
    assert.equal(panel.hidden, true);
    assert.equal(overlay.style.opacity, '0');
    assert.equal(tones.at(-1)[0], false);
    ui.equalizeEars();
  }
  assert.equal(toasts.length, 0);
  game.phase = 'playing';
  ears.update(game.ears, 35, 0.05);
  ui.equalizeEars();
  assert.equal(toasts[0], 'EARS EQUALIZED');
  assert.equal(tones.at(-1)[0], false);
  assert.equal(game.ears.warningSeconds, 0);
  assert.equal(panel.hidden, true);
  assert.equal(Number(overlay.style.opacity), 0);
});
