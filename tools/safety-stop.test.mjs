import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const source = html.slice(html.indexOf('      // BEGIN SAFETY STOP REARM'), html.indexOf('      // END SAFETY STOP REARM'));
const SafetyStop = runInNewContext(`${source}\nSafetyStop;`);
const completed = () => ({ safetyStopArmed: true, safetyStopDone: true, safetyStopActive: false, safetyStopRemaining: 0 });

test('normal boat return and minor depth changes preserve a completed stop', () => {
  const state = completed();
  for (const depth of [15, 21.5, 25, 30, 10, 0]) {
    assert.equal(SafetyStop.rearm(state, depth), false);
    assert.equal(state.safetyStopDone, true);
    assert.equal(state.safetyStopRemaining, 0);
  }
});

test('descending beyond 30 ft resets completion, timer, summary eligibility, and only notifies once', () => {
  const state = completed();
  assert.equal(SafetyStop.rearm(state, 31), true);
  assert.equal(state.safetyStopDone, false);
  assert.equal(state.safetyStopActive, false);
  assert.equal(state.safetyStopRemaining, 180);
  assert.equal(!state.safetyStopArmed || state.safetyStopDone, false);
  assert.equal(SafetyStop.rearm(state, 60), false);
});

test('deep return also clears partial credit, but shallow excursions only pause it', () => {
  const state = { ...completed(), safetyStopDone: false, safetyStopActive: true, safetyStopRemaining: 90 };
  SafetyStop.rearm(state, 24);
  assert.equal(state.safetyStopRemaining, 90);
  SafetyStop.rearm(state, 31);
  assert.equal(state.safetyStopRemaining, 180);
  assert.equal(state.safetyStopActive, false);
});

test('a shallow dive does not gain a stop requirement, and reaching 50 ft arms it', () => {
  const state = { ...completed(), safetyStopArmed: false, safetyStopDone: false, safetyStopRemaining: 180 };
  SafetyStop.rearm(state, 35);
  assert.equal(state.safetyStopArmed, false);
  SafetyStop.rearm(state, 50);
  assert.equal(state.safetyStopArmed, true);
});

test('a rearmed stop can be completed again and rearmed on a subsequent descent', () => {
  const game = completed();
  SafetyStop.rearm(game, 40);
  const countdown = html.slice(html.indexOf('        if (game.safetyStopArmed && !game.safetyStopDone) {'), html.indexOf('        const bobMoving ='));
  let completions = 0;
  const context = { game, depth: 15, dt: 1, audio: { playSafetyStopComplete() { completions++; } }, showToast() {} };
  for (let i = 0; i < 26; i++) runInNewContext(countdown, context);
  assert.equal(game.safetyStopDone, true);
  assert.equal(completions, 1);
  assert.equal(SafetyStop.rearm(game, 40), true);
  assert.equal(game.safetyStopRemaining, 180);
});
