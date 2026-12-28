import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const source = html.slice(html.indexOf('      // BEGIN VEGETATION FLOW'), html.indexOf('      // END VEGETATION FLOW'));
const flow = runInNewContext(`${source}\nVegetationFlow;`);
const sample = (dir, knots = 1, swell = 0, time = 0, depth = 60) => flow.sample({}, dir, knots, swell, 8, time, depth);

test('vegetation bends downstream for cardinal and diagonal currents', () => {
  for (const dir of [{x:1,z:0}, {x:-1,z:0}, {x:0,z:1}, {x:0,z:-1}, {x:.7,z:-.7}]) {
    const result = sample(dir);
    assert.ok(result.x * dir.x + result.z * dir.z > 0);
    assert.ok(Math.abs(result.x * dir.z - result.z * dir.x) < 1e-12);
  }
});

test('calm water is still, stronger current bends further, and extreme flow stays bounded', () => {
  const dir = {x:1,z:0};
  assert.equal(sample(dir, 0).x, 0);
  assert.ok(sample(dir, 2).x > sample(dir, .3).x);
  assert.ok(sample(dir, 100, 100).x < 1.12);
});

test('surge reverses in weak current, stays coherent, and fades with depth', () => {
  const dir = {x:1,z:0};
  assert.ok(sample(dir, 0, 6, 2, 20).x > 0);
  assert.ok(sample(dir, 0, 6, 6, 20).x < 0);
  assert.ok(sample(dir, 0, 6, 2, 10).x > sample(dir, 0, 6, 2, 100).x);
  assert.ok(sample(dir, 3, 6, 6, 20).x > 0);
});

test('instanced grass shader converts world bend correctly for every blade yaw and scale', () => {
  const xExpression = html.match(/transformed\.x \+= (dot\(grassWorldBend[^;]+);/)[1];
  const zExpression = html.match(/transformed\.z \+= (dot\(grassWorldBend[^;]+);/)[1];
  const dot = (a,b) => a.reduce((sum,v,i) => sum + v*b[i],0);
  for (const yaw of [0, .7, 1.57, 3.14, 4.2]) for (const scale of [.7, 1.5]) {
    const x = [Math.cos(yaw)*scale, 0, -Math.sin(yaw)*scale];
    const z = [Math.sin(yaw), 0, Math.cos(yaw)];
    const context = { dot, grassWorldBend: [.4,0,-.7], instanceMatrix: [{xyz:x}, {}, {xyz:z}] };
    const localX = runInNewContext(xExpression, context);
    const localZ = runInNewContext(zExpression, context);
    assert.ok(Math.abs(x[0]*localX + z[0]*localZ - .4) < 1e-12);
    assert.ok(Math.abs(x[2]*localX + z[2]*localZ + .7) < 1e-12);
  }
  assert.match(html, /grassWorldBend \*= grassHeight \* position\.y/);
});

test('both vegetation types use site flow, independent of diver shelter, with rooted tufts', () => {
  const update = html.slice(html.indexOf('        seagrassWind.forEach(wind => {'), html.indexOf('        sharks.forEach((sh) => {'));
  assert.equal((update.match(/VegetationFlow\.sample/g) || []).length, 2);
  assert.doesNotMatch(update, /effectiveCurrentKnots/);
  assert.match(update, /k\.quaternion\.multiply\(k\.userData\.restRotation\)/);
  assert.doesNotMatch(update, /k\.position\.[xyz]\s*=/);
});
