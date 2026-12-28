import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const source = html.slice(html.indexOf('        const bobMoving ='), html.indexOf('        const targetFov ='));
test('swimming restores a level view and does not drift at high impairment or during DPV use', () => {
  for (const narcosis of [0, 0.5, 1]) for (const dpvMode of [0, 1, -1]) for (const pitch of [-1.42, -0.3, 0, 1.42]) {
    const player = { pitch, yaw: 2.1, camY: -80, pos: { x: 3, y: -80, z: 10 }, bobAmt: 0 };
    const rotation = { x: 0.5, y: -1, z: 0.8, order: 'XYZ', set(x, y, z, order) { Object.assign(this, { x, y, z, order }); } };
    const camera = { rotation, position: { set() {} } };
    runInNewContext(source, { player, camera, narcosis, dpvMode, isMoving: true, dt: 1 / 60,
      game: { realTimeSec: 90, exertion: 100, holdingLine: false } });
    assert.equal(rotation.z, 0);
    assert.equal(rotation.x, player.pitch);
    assert.equal(rotation.y, player.yaw);
    assert.equal(rotation.order, 'YXZ');
  }
});
