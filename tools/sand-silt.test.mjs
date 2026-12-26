import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const source = html.slice(html.indexOf('      const SiltEmission ='), html.indexOf('      // END SAND SILT'));
function harness() {
  const made = { geometry: 0, material: 0, mesh: 0, worldAdds: 0, respawns: 0 };
  class Vector { constructor() { this.set(0, 0, 0); } set(x, y, z) { Object.assign(this, { x, y, z }); return this; } }
  class Color { copy() { return this; } offsetHSL() { return this; } multiplyScalar() { return this; } }
  const app = runInNewContext(source + '\n({ SiltEmission, initializeSandSilt, spawnSandSiltPlume, releaseSandSilt, active: () => siltParticles, free: () => siltFree });', {
    siltParticles: [], siltFree: [], siltBudget: null,
    THREE: {
      SphereGeometry: class { constructor() { made.geometry++; } },
      MeshBasicMaterial: class { constructor() { made.material++; this.color = new Color(); } },
      Mesh: class { constructor(geometry, material) {
        made.mesh++; this.geometry = geometry; this.material = material; this.position = new Vector();
        this.scale = { value: 1, setScalar(v) { this.value = v; } };
      } }, Vector3: Vector
    },
    worldGroup: { add() { made.worldAdds++; } }, floorColorAt: () => new Color(),
    spawnDiveLobsters() { made.respawns++; throw new Error('Sand blowing must not respawn wildlife'); }
  });
  return { ...app, made };
}
test('world creation seeds lobsters and prepares silt outside the blowing function', () => {
  const build = html.slice(html.indexOf('      function buildUnderwaterWorld()'), html.indexOf('      function spawnBubbles('));
  assert.match(build, /spawnDiveLobsters\(anchorPos\);/);
  assert.match(build, /initializeSandSilt\(\);/);
});
test('sustained blowing never respawns animals or grows particle resources', () => {
  const app = harness();
  app.initializeSandSilt();
  const made = { ...app.made };
  let emitted = 0;
  for (let frame = 0; frame < 3600; frame++) {
    const before = app.active().length;
    app.spawnSandSiltPlume({ x: 1, y: -79, z: 2 }, frame / 60, 1 / 60);
    emitted += app.active().length - before;
    assert.ok(app.active().length <= 96);
    for (let i = app.active().length - 1; i >= 0; i--) {
      const particle = app.active()[i];
      particle.userData.life -= 1 / 60;
      if (particle.userData.life <= 0) { app.releaseSandSilt(particle); app.active().splice(i, 1); }
    }
    assert.equal(app.active().length + app.free().length, 96);
  }
  assert.ok(emitted > 500);
  assert.deepEqual(app.made, made);
  assert.equal(app.made.respawns, 0);
  assert.equal(app.made.geometry, 1);
});
test('pooled motes hide when expired and reset when emitted again', () => {
  const app = harness(); app.initializeSandSilt();
  app.spawnSandSiltPlume({ x: 0, y: -70, z: 0 }, 10, 0.1);
  const particle = app.active().pop();
  particle.scale.setScalar(5);
  app.releaseSandSilt(particle);
  assert.equal(particle.visible, false);
  app.spawnSandSiltPlume({ x: 0, y: -70, z: 0 }, 0, 0.1);
  assert.equal(particle.visible, true);
  assert.equal(particle.scale.value, 1);
  assert.ok(particle.userData.life > 0);
});
test('emission stays at approximately 12 puffs per second across frame rates', () => {
  const { SiltEmission: budget } = harness();
  for (const hz of [30, 60, 120]) {
    const state = budget.create(); let count = 0;
    for (let i = 0; i < hz * 10; i++) if (budget.take(state, 1 / hz)) count++;
    assert.ok(count >= 120 && count <= 121);
  }
});
