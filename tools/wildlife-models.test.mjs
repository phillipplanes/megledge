import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const spec = { grouper: 4.0, hogfish: 2, 'great-white': 20, lobster: 2.1 };
for (const [id, length] of Object.entries(spec)) {
  test(id + ' runtime mesh is small, scaled, and derived from its original', () => {
    const bytes = readFileSync(new URL('../assets/models/' + id + '.glb', import.meta.url));
    const jsonLength = bytes.readUInt32LE(12);
    const doc = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
    assert.equal(doc.asset.extras.forward, '+Z');
    assert.equal(doc.asset.extras.staticRestPose, id !== 'great-white');
    assert.ok(bytes.length < 900_000);
    if (id === 'great-white') {
      assert.equal(doc.skins[0].joints.length, 7);
      assert.equal(doc.animations.length, 1);
    } else {
      assert.equal(doc.skins, undefined);
      assert.equal(doc.animations, undefined);
      assert.equal(doc.nodes.length, 1);
    }
    const original = readFileSync(new URL('../' + doc.asset.extras.source, import.meta.url));
    const source = JSON.parse(original.subarray(20, 20 + original.readUInt32LE(12)).toString());
    const primitive = doc.meshes[0].primitives[0];
    const position = doc.accessors[primitive.attributes.POSITION];
    const sourcePosition = source.accessors[source.meshes[0].primitives[0].attributes.POSITION];
    assert.equal(position.count, sourcePosition.count);
    if (id !== 'great-white') assert.equal(primitive.attributes.JOINTS_0, undefined);
    assert.ok(Math.abs(position.max[2] - position.min[2] - length) < 1e-5);
    if (id === 'lobster') assert.equal(position.min[1], 0);
    else assert.ok(Math.abs(position.max[1] + position.min[1]) < 1e-6);
    // Check the source-to-runtime forward transform against actual position data.
    const view = source.bufferViews[sourcePosition.bufferView];
    const offset = 28 + original.readUInt32LE(12) + (view.byteOffset || 0) + (sourcePosition.byteOffset || 0);
    const [x, y, z] = [0, 4, 8].map(n => original.readFloatLE(offset + n));
    const runtimeView = doc.bufferViews[position.bufferView];
    const runtimeOffset = 28 + jsonLength + (runtimeView.byteOffset || 0);
    const originalLength = (id === 'lobster' || id === 'great-white') ? sourcePosition.max[2] - sourcePosition.min[2] : sourcePosition.max[0] - sourcePosition.min[0];
    const scale = length / originalLength;
    const forward = (id === 'lobster' || id === 'great-white') ? z - (sourcePosition.min[2] + sourcePosition.max[2]) / 2
      : -x + (sourcePosition.min[0] + sourcePosition.max[0]) / 2;
    assert.ok(Math.abs(bytes.readFloatLE(runtimeOffset + 8) - forward * scale) < 1e-5);
  });
}

class Node {
  constructor() { this.children = []; this.userData = {}; this.parent = null; }
  add(child) { this.children.push(child); child.parent = this; }
  remove(child) { this.children = this.children.filter(c => c !== child); child.parent = null; }
  traverse(fn) { fn(this); this.children.forEach(c => c.traverse(fn)); }
  clone() { const n = new Node(); Object.assign(n, this); n.children = this.children.map(c => c.clone()); return n; }
}
function harness() {
  const callbacks = new Map();
  const source = html.slice(html.indexOf('      const wildlifeTemplates ='), html.indexOf('      // END NEW WILDLIFE MODELS'));
  const context = { THREE: {}, window: { MegModelAssets: { load(three, id, success) {
    callbacks.set(id, success); return Promise.resolve();
  } } }, console, patchSwimMaterial() {} };
  const app = runInNewContext(source + '\n({registerWildlife, loadNewWildlife, wildlifeSlots, disposeWildlifePart});', context);
  return { ...app, callbacks };
}
function model() {
  const root = new Node(), mesh = new Node();
  mesh.isMesh = true;
  mesh.geometry = { userData: {}, disposed: false, dispose() { this.disposed = true; } };
  mesh.material = { userData: {}, disposed: false, dispose() { this.disposed = true; } };
  root.add(mesh);
  return { root, mesh };
}
test('late-loaded lobster keeps collection metadata and replaces only its visual', () => {
  const app = harness();
  const lobster = new Node();
  const metadata = { carapaceInches: 3.2, berried: false, lobsterCollected: true, onWreck: true };
  Object.assign(lobster.userData, metadata);
  const fallback = model(); lobster.add(fallback.root);
  app.registerWildlife(lobster, 'lobster');
  app.loadNewWildlife();
  const replacement = model();
  app.callbacks.get('lobster')({ scene: replacement.root });
  for (const [key, value] of Object.entries(metadata)) assert.equal(lobster.userData[key], value);
  assert.equal(lobster.children.length, 1);
  assert.equal(fallback.mesh.geometry.disposed, true);
  assert.equal(lobster.userData.legs, null);
  assert.equal(replacement.mesh.geometry.userData.sharedWildlife, true);
});
test('site changes discard old visual slots and shared resources survive disposal', () => {
  const app = harness();
  const oldFish = new Node();
  app.registerWildlife(oldFish, 'grouper');
  app.wildlifeSlots.clear();
  const fish = new Node();
  app.registerWildlife(fish, 'grouper');
  app.loadNewWildlife();
  const replacement = model();
  app.callbacks.get('grouper')({ scene: replacement.root });
  assert.equal(oldFish.children.length, 0);
  assert.equal(fish.children.length, 1);
  app.disposeWildlifePart(fish);
  assert.equal(replacement.mesh.geometry.disposed, false);
  assert.equal(replacement.mesh.material.disposed, false);
});
