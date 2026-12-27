import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const source = html.slice(html.indexOf('      const TouchNavigation ='), html.indexOf('      // END TOUCH NAVIGATION'));
const nav = runInNewContext(source + '\nTouchNavigation;');
test('heading wraps north correctly and shows compass directions', () => {
  for (const [degrees, label] of [[0, '000° N'], [90, '090° E'], [225, '225° SW'], [359.8, '000° N'], [-90, '270° W']]) {
    assert.equal(nav.readout(degrees, 0, 10).heading, label);
  }
});
test('relative arrow handles north wraparound and left/right turns', () => {
  assert.equal(nav.readout(359, 1, 10).turn, 2);
  assert.equal(nav.readout(359, 1, 10).cue, 'AHEAD');
  assert.equal(nav.readout(90, 0, 10).turn, -90);
  assert.equal(nav.readout(90, 0, 10).cue, 'TURN LEFT');
  assert.equal(nav.readout(0, 90, 10).cue, 'TURN RIGHT');
  assert.ok(Math.abs(nav.readout(0, 180, 10).turn) === 180);
});
test('line guidance switches to ladder guidance and identifies arrival', () => {
  assert.equal(nav.readout(0, 30, 16.6).target, 'LINE · 17 ft');
  assert.equal(nav.readout(0, 30, 16.6, true).target, 'LADDER · 17 ft');
  assert.equal(nav.readout(0, 90, 1.5).cue, 'AT LINE');
  assert.equal(nav.readout(0, 90, 1.5, true).cue, 'AT LADDER');
});
test('mobile live compass updates without touching the hidden desktop tick ribbon', () => {
  const source = html.slice(html.indexOf('      function updatePerdixCompass('), html.indexOf('      const raycaster ='));
  const node = () => ({ textContent: '', style: {} });
  const hudEls = { heading: node(), anchorDist: node(), touchHeading: node(), touchArrow: node(), touchTarget: node(), touchCue: node() };
  const update = runInNewContext(source + '\nupdatePerdixCompass;', {
    IS_TOUCH_DEVICE: true, TouchNavigation: nav, hudEls,
    player: { yaw: 0, pos: { x: 0, z: 0 } }, degToCompass: () => 'N'
  });
  update({ x: 10, z: 0 }, false);
  assert.equal(hudEls.touchHeading.textContent, '000° N');
  assert.equal(hudEls.touchTarget.textContent, 'LINE · 10 ft');
  assert.equal(hudEls.touchArrow.style.transform, 'rotate(90deg)');
  update({ x: 0, z: -20 }, true);
  assert.equal(hudEls.touchTarget.textContent, 'LADDER · 20 ft');
  assert.equal(hudEls.touchCue.textContent, 'AHEAD');
});
