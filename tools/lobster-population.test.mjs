import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const module = html.slice(html.indexOf('      const LobsterPopulation ='), html.indexOf('      // END LOBSTER POPULATION'));
const population = runInNewContext(module + '\nLobsterPopulation;');
const rocks = [
  { x: 30, z: 10, radius: 4, height: 3 },
  { x: -30, z: 15, radius: 5, height: 5 },
  { x: 35, z: -25, radius: 5, height: 5, isWreck: true },
  { x: -35, z: -25, radius: 3, height: 2 }
];
const overheads = [{ x: 30, z: 10, halfW: 5, halfD: 4 }];
test('every population roll produces exactly 3, 4, or 5 lobsters on reef and wreck sites', () => {
  for (const [roll, expected] of [[0, 3], [0.5, 4], [0.999, 5]]) {
    for (const colliders of [[], rocks, [...rocks, { x: 0, z: 0, radius: 45, height: 10 }]]) {
      const plan = population.plan(colliders, overheads, 0, 0, () => roll);
      assert.equal(plan.length, expected);
      for (let i = 0; i < plan.length; i++) {
        const p = plan[i];
        assert.ok(Math.hypot(p.x, p.z) >= 18);
        assert.ok(colliders.every(r => Math.hypot(p.x - r.x, p.z - r.z) >= r.radius + 1));
        assert.ok(overheads.every(r => Math.hypot(p.x - r.x, p.z - r.z) >= Math.hypot(r.halfW, r.halfD) + 1.2));
        assert.ok(plan.slice(i + 1).every(q => Math.hypot(p.x - q.x, p.z - q.z) >= 8));
      }
    }
  }
});
test('seabed placement clears the highest point under the lobster footprint', () => {
  const y = population.floorY(10, 20, (x, z) => x > 10.5 ? -75 : -76);
  assert.equal(y, -74.92);
});
test('repopulation removes old lobsters and stale visual slots before adding the new population', () => {
  const old = [{ id: 'old-1' }, { id: 'old-2' }], removed = [], disposed = [], added = [];
  const slots = new Map([['lobster', new Set(old)], ['grouper', new Set()]]);
  const source = html.slice(html.indexOf('      function spawnDiveLobsters('), html.indexOf('      // BEGIN REEF TERRITORY'));
  const app = runInNewContext(source + '\n({spawnDiveLobsters, count: () => lobsters.length});', {
    lobsters: old, wildlifeSlots: slots, LobsterPopulation: population,
    rockColliders: rocks, overheadColliders: overheads,
    getRenderedFloorY: () => -80,
    worldGroup: { remove: x => removed.push(x), add: x => added.push(x) },
    disposeWildlifePart: x => disposed.push(x),
    createSpinyLobster: () => ({ position: { set(x, y, z) { Object.assign(this, { x, y, z }); } }, rotation: {}, userData: {} })
  });
  app.spawnDiveLobsters({ x: 0, z: 0 });
  assert.equal(removed.length, 2);
  assert.equal(disposed.length, 2);
  assert.equal(slots.has('lobster'), false);
  assert.equal(slots.has('grouper'), true);
  assert.ok(app.count() >= 3 && app.count() <= 5);
  assert.equal(added.length, app.count());
  assert.ok(added.every(lob => lob.position.y === -79.92));
});
