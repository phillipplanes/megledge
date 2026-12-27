import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
class Node {
  constructor() { this.children = []; this.parentNode = null; }
  appendChild(child) {
    if (child.parentNode) child.parentNode.children = child.parentNode.children.filter(x => x !== child);
    child.parentNode = this; this.children.push(child);
  }
}
test('DPV and Blow are moved, not cloned, and restored on desktop', () => {
  const dock = new Node(), original = new Node(), dpv = new Node(), blow = new Node();
  dpv.held = true; dpv.listener = () => 'still attached';
  original.appendChild(dpv); original.appendChild(blow);
  const source = html.slice(html.indexOf('      function dockTouchPropulsion()'), html.indexOf('      const HUD_ELEMENT_DEFS ='));
  const ctx = { IS_TOUCH_DEVICE: true, document: {
    getElementById: id => id === 'touch-propulsion-dock' ? dock : original,
    querySelector: selector => selector.includes('ShiftLeft') ? dpv : blow
  } };
  const move = runInNewContext(source + '\ndockTouchPropulsion;', ctx);
  move(); move();
  assert.deepEqual(dock.children, [dpv, blow]);
  assert.equal(original.children.length, 0);
  assert.equal(dpv.held, true);
  assert.equal(dpv.listener(), 'still attached');
  ctx.IS_TOUCH_DEVICE = false; move();
  assert.deepEqual(original.children, [dpv, blow]);
  assert.equal(dock.children.length, 0);
});
test('context action disappears when unavailable and returns for grab, release, or collect', () => {
  const source = html.slice(html.indexOf('      function updateTouchActionButton()'), html.indexOf('      // Dedicated pointer holds'));
  const game = {}, button = {};
  const update = runInNewContext(source + '\nupdateTouchActionButton;', { game, tbtnAction: button, IS_TOUCH_DEVICE: true });
  update(); assert.equal(button.hidden, true);
  for (const [flag, label] of [['aimingAtLine', 'GRAB'], ['holdingLine', 'RELEASE'], ['targetedTooth', 'COLLECT']]) {
    game[flag] = true; update();
    assert.equal(button.hidden, false); assert.ok(button.textContent.includes(label));
    game[flag] = false;
  }
  update(); assert.equal(button.hidden, true);
});
