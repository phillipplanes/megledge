import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const bytes = readFileSync(new URL('../assets/models/great-white.glb', import.meta.url));
const jsonLength = bytes.readUInt32LE(12);
const doc = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
const bin = bytes.subarray(28 + jsonLength);
function accessor(index) {
  const a = doc.accessors[index], v = doc.bufferViews[a.bufferView];
  const dimensions = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const size = (a.componentType === 5126 || a.componentType === 5125) ? 4 : a.componentType === 5123 ? 2 : 1;
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: dimensions }, (_, k) => {
    const offset = (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || dimensions * size) + k * size;
    return a.componentType === 5126 ? bin.readFloatLE(offset) : a.componentType === 5125 ? bin.readUInt32LE(offset) : a.componentType === 5123 ? bin.readUInt16LE(offset) : bin.readUInt8(offset);
  }));
}
const primitive = doc.meshes[0].primitives[0];
const positions = accessor(primitive.attributes.POSITION);
const joints = accessor(primitive.attributes.JOINTS_0), weights = accessor(primitive.attributes.WEIGHTS_0);
const inverse = accessor(doc.skins[0].inverseBindMatrices);
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => { const c = Math.floor(i / 4), r = i % 4; return [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + r] * b[c * 4 + k], 0); });
}
function matrix(node, rotation) {
  const [x, y, z, w] = rotation || node.rotation || [0, 0, 0, 1];
  const [tx, ty, tz] = node.translation || [0, 0, 0];
  return [1 - 2 * (y*y + z*z), 2 * (x*y + z*w), 2 * (x*z - y*w), 0,
    2 * (x*y - z*w), 1 - 2 * (x*x + z*z), 2 * (y*z + x*w), 0,
    2 * (x*z + y*w), 2 * (y*z - x*w), 1 - 2 * (x*x + y*y), 0, tx, ty, tz, 1];
}
function pose(frame = null) {
  const rotations = new Map(), world = new Map();
  if (frame !== null) for (const channel of doc.animations[0].channels) {
    rotations.set(channel.target.node, accessor(doc.animations[0].samplers[channel.sampler].output)[frame]);
  }
  function visit(index, parent) {
    const m = multiply(parent, matrix(doc.nodes[index], rotations.get(index)));
    world.set(index, m);
    for (const child of doc.nodes[index].children || []) visit(child, m);
  }
  for (const root of doc.scenes[doc.scene].nodes) visit(root, identity);
  const skin = doc.skins[0].joints.map((node, index) => multiply(world.get(node), inverse[index]));
  return positions.map((p, index) => [0, 1, 2].map(row => weights[index].reduce((sum, weight, i) => {
    const m = skin[joints[index][i]];
    return sum + weight * (m[row] * p[0] + m[4 + row] * p[1] + m[8 + row] * p[2] + m[12 + row]);
  }, 0)));
}
test('replacement is the new upload, remains 20 feet, and uses a real skin and clip', () => {
  assert.match(doc.asset.extras.source, /20261227_texture_remesh_tri\.glb$/);
  assert.equal(doc.asset.extras.forward, '+Z');
  assert.equal(doc.skins[0].joints.length, 7);
  assert.equal(doc.animations[0].channels.length, 7);
  assert.equal(positions.length, 575);
  assert.equal(accessor(primitive.indices).length / 3, 500);
  assert.ok(bytes.length < 600_000);
  assert.ok(Math.abs(Math.max(...positions.map(p => p[2])) - Math.min(...positions.map(p => p[2])) - 20) < 1e-5);
});
test('weights are normalized and the inverse bind matrices reproduce the source rest mesh', () => {
  for (let i = 0; i < weights.length; i++) {
    assert.ok(Math.abs(weights[i].reduce((a, b) => a + b, 0) - 1) < 1e-6);
    assert.ok(joints[i].every(j => j >= 0 && j < 7));
  }
  const rest = pose();
  rest.forEach((p, i) => assert.ok(Math.hypot(...p.map((value, k) => value - positions[i][k])) < 1e-4));
});
test('swimming has a quiet head and a progressively stronger lateral tail stroke', () => {
  const samples = [0, 6, 12, 18, 24, 30, 36, 42].map(pose);
  let headMax = 0, tailMax = 0;
  for (let i = 0; i < positions.length; i++) {
    const swing = Math.max(...samples.map(p => p[i][0])) - Math.min(...samples.map(p => p[i][0]));
    if (positions[i][2] > 7) headMax = Math.max(headMax, swing);
    if (positions[i][2] < -8) tailMax = Math.max(tailMax, swing);
  }
  assert.ok(headMax < 0.15);
  assert.ok(tailMax > 0.5 && tailMax < 3);
  assert.ok(tailMax > headMax * 8);
});
test('swim loop closes without a pose jump and bone rotations stay normalized', () => {
  const first = pose(0), last = pose(48);
  first.forEach((p, i) => assert.ok(Math.hypot(...p.map((value, k) => value - last[i][k])) < 1e-5));
  for (const sampler of doc.animations[0].samplers) {
    const time = accessor(sampler.input).map(v => v[0]);
    assert.equal(time[0], 0);
    assert.ok(Math.abs(time.at(-1) - 2.4) < 1e-6);
    for (let i = 1; i < time.length; i++) assert.ok(time[i] > time[i - 1]);
    for (const q of accessor(sampler.output)) assert.ok(Math.abs(Math.hypot(...q) - 1) < 1e-6);
  }
});

class Node {
  constructor() { this.children = []; this.userData = {}; }
  add(child) { this.children.push(child); }
  remove(child) { this.children = this.children.filter(x => x !== child); }
  traverse(fn) { fn(this); this.children.forEach(child => child.traverse(fn)); }
  clone() { throw new Error('Skinned wildlife must use SkeletonUtils'); }
}
test('runtime uses independent skeleton clones/mixers and releases them without disposing shared assets', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const source = html.slice(html.indexOf('      const wildlifeTemplates ='), html.indexOf('      // END NEW WILDLIFE MODELS'));
  const callbacks = new Map();
  let clones = 0;
  const geometry = { userData: {}, dispose() { throw new Error('Shared geometry disposed'); } };
  const material = { userData: {}, dispose() { throw new Error('Shared material disposed'); } };
  function visual() { const root = new Node(), mesh = new Node(); Object.assign(mesh, {
    isMesh: true, isSkinnedMesh: true, geometry, material, skeleton: { disposed: false, dispose() { this.disposed = true; } }
  }); root.add(mesh); return root; }
  class Mixer {
    constructor(root) { this.root = root; this.timeScale = 1; this.updates = []; }
    clipAction(clip) { this.clip = clip; return { play: () => { this.playing = true; } }; }
    update(dt) { this.updates.push(dt); }
    getRoot() { return this.root; }
    stopAllAction() { this.playing = false; }
    uncacheRoot(root) { this.uncached = root; }
  }
  const app = runInNewContext(source + '\n({registerWildlife, loadNewWildlife, wildlifeMixers, disposeWildlifePart});', {
    console, patchSwimMaterial() { throw new Error('Cannot combine shader flex and skeletal motion'); },
    THREE: { SkeletonUtils: { clone: () => { clones++; return visual(); } }, AnimationMixer: Mixer },
    window: { MegModelAssets: { load(three, id, callback) { callbacks.set(id, callback); return Promise.resolve(); } } }
  });
  const first = new Node(), second = new Node();
  app.registerWildlife(first, 'great-white'); app.registerWildlife(second, 'great-white');
  app.loadNewWildlife();
  callbacks.get('great-white')({ scene: visual(), animations: [{ duration: 2.4 }] });
  const a = app.wildlifeMixers.get(first), b = app.wildlifeMixers.get(second);
  assert.equal(clones, 2);
  assert.notEqual(a, b);
  assert.notEqual(a.getRoot(), b.getRoot());
  assert.notEqual(a.getRoot().children[0].skeleton, b.getRoot().children[0].skeleton);
  first.userData = { encounter: {} }; // Spawn configuration must not overwrite the mixer.
  assert.equal(app.wildlifeMixers.get(first), a);
  app.disposeWildlifePart(first);
  assert.equal(a.playing, false);
  assert.equal(a.uncached, a.root);
  assert.equal(a.root.children[0].skeleton.disposed, true);
  assert.equal(b.root.children[0].skeleton.disposed, false);
});
