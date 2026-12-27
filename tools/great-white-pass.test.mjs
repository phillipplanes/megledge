import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const source = html.slice(html.indexOf('      const GreatWhitePass ='), html.indexOf('      // END GREAT WHITE PASS'));
const patrol = runInNewContext(source + '\nGreatWhitePass;');
const state = () => ({ ...patrol.create(), wait: 0 });
test('ascent encounters are substantially more likely than descent encounters', () => {
  assert.equal(patrol.shouldStart(state(), 1, 60, 100, 30, 95, true, () => 0.1), true);
  assert.equal(patrol.shouldStart(state(), 1, 60, 100, -30, 60, true, () => 0.1), false);
  assert.equal(patrol.shouldStart(state(), 1, 60, 100, -30, 60, true, () => 0.01), true);
});
test('bottom hunting, safety stops, and divers away from the line do not trigger passes', () => {
  for (const args of [[95, 100, 30, 95, true], [15, 100, 30, 95, true],
    [50, 100, 0, 95, true], [50, 100, 30, 95, false]]) {
    assert.equal(patrol.shouldStart(state(), 1, ...args, () => 0), false);
  }
});
test('passes wait between appearances and cannot overlap', () => {
  const s = patrol.create();
  assert.equal(patrol.shouldStart(s, 1, 50, 100, 30, 95, true, () => 0), false);
  s.active = true; s.wait = 0;
  assert.equal(patrol.shouldStart(s, 1, 50, 100, 30, 95, true, () => 0), false);
  patrol.finish(s, () => 0.5);
  assert.equal(s.active, false);
  assert.equal(s.wait, 97.5);
});
test('flyby crosses near the real line from either side and continues well beyond it', () => {
  for (const side of [-1, 1]) {
    const start = { x: 64, z: -7 }, line = { x: 10, z: -7 };
    const route = patrol.route(start.x, start.z, line.x, line.z, side);
    const dx = route.endX - start.x, dz = route.endZ - start.z;
    const t = ((line.x - start.x) * dx + (line.z - start.z) * dz) / (dx * dx + dz * dz);
    const clearance = Math.hypot(start.x + dx * t - line.x, start.z + dz * t - line.z);
    assert.ok(t > 0 && t < 1);
    assert.ok(clearance > 15 && clearance < 19);
    assert.ok(Math.hypot(route.endX - line.x, route.endZ - line.z) > 60);
  }
});
test('encounter probability is independent of frame rate', () => {
  function noPassProbability(dt) {
    let low = 0, high = 1;
    for (let i = 0; i < 50; i++) {
      const candidate = (low + high) / 2;
      if (patrol.shouldStart(state(), dt, 50, 100, 30, 95, true, () => candidate)) low = candidate;
      else high = candidate;
    }
    return (1 - (low + high) / 2) ** (1 / dt);
  }
  assert.ok(Math.abs(noPassProbability(1 / 30) - noPassProbability(1 / 120)) < 1e-10);
});
test('active flybys move continuously at cruise speed and target half depth', () => {
  const updateSource = html.slice(html.indexOf('      function updateGreatWhite('), html.indexOf('      // Horizontal push vector'));
  const lineRequests = [];
  let faced = 0;
  const update = runInNewContext(updateSource + '\nupdateGreatWhite;', {
    wildlifeMixers: new WeakMap(), GreatWhitePass: patrol, game: { bottomDepth: 100, ascentRateFpm: 30, maxDepth: 95 },
    player: { pos: { x: 10, z: -7 } },
    getAnchorLinePointAtY(y) { lineRequests.push(y); return { x: 10, y, z: -7 }; },
    getRenderedFloorY: () => -100, easedY: (ud, y) => y,
    resolveWildlifeCollision() {}, diverRepel: () => null,
    faceAlongMotion() { faced++; }, SwimCore: { orbitCruise() {} }
  });
  const shark = { position: { x: -44, y: -50, z: -7 },
    userData: { encounter: { ...state(), active: true, endX: 70, endZ: 20 } } };
  const before = { ...shark.position };
  update(shark, 0.05, 60);
  assert.ok(Math.abs(Math.hypot(shark.position.x - before.x, shark.position.z - before.z) - 4.2 * 0.05) < 1e-8);
  assert.equal(shark.position.y, -50);
  assert.deepEqual(lineRequests, [-50]);
  assert.equal(faced, 1);
  // Finishing the flyby rebases the holding orbit without moving the shark.
  shark.position.x = 70; shark.position.z = 20;
  update(shark, 0.05, 60);
  assert.equal(shark.userData.encounter.active, false);
  const ud = shark.userData;
  assert.ok(Math.abs(ud.centerX + Math.cos(ud.angle) * ud.radius - shark.position.x) < 1e-8);
  assert.ok(Math.abs(ud.centerZ + Math.sin(ud.angle) * ud.radius - shark.position.z) < 1e-8);
});
