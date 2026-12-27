import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const poseSource = html.slice(html.indexOf('      const LobsterEscape ='), html.indexOf('      // END LOBSTER ESCAPE'));
const escape = runInNewContext(poseSource + '\nLobsterEscape;');
test('escape prepares, pulses the tail with tucked legs, then unfolds and settles', () => {
  assert.equal(escape.pose(0).speed, 0);
  assert.equal(escape.pose(0.05).speed, 0);
  const kick = escape.pose(0.2);
  assert.ok(kick.curl < -0.8);
  assert.equal(kick.tuck, 1);
  assert.ok(kick.speed > 4);
  const settling = escape.pose(1.1);
  assert.ok(settling.tuck > 0 && settling.tuck < 1);
  assert.equal(settling.curl, 0);
  for (const value of Object.values(escape.pose(escape.duration))) assert.equal(value, 0);
});
class Vector {
  constructor(x = 0, y = 0, z = 0) { this.set(x, y, z); }
  set(x, y, z) { Object.assign(this, { x, y, z }); return this; }
  applyQuaternion(q) { const x = this.x, z = this.z; this.x = x * Math.cos(q.yaw) + z * Math.sin(q.yaw); this.z = -x * Math.sin(q.yaw) + z * Math.cos(q.yaw); return this; }
  normalize() { const n = Math.hypot(this.x, this.y, this.z) || 1; this.x /= n; this.y /= n; this.z /= n; return this; }
  distanceTo(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); }
  addScaledVector(v, s) { this.x += v.x * s; this.y += v.y * s; this.z += v.z * s; return this; }
}
test('lobsters escape backwards from divers at different headings without resetting collection data', () => {
  for (const [x, z] of [[3, 0], [0, 3], [-2, -2]]) {
    const game = { realTimeSec: 0 };
    const source = html.slice(html.indexOf('      const LobsterEscape ='), html.indexOf('      // BEGIN LOBSTER POPULATION'));
    const update = runInNewContext(source + '\nupdateLobster;', {
      THREE: { Vector3: Vector }, game, player: { pos: new Vector(x, 0.08, z) },
      LobsterPopulation: { floorY: () => 0.08 }, getRenderedFloorY: () => 0,
      resolveWildlifeCollision() {},
      smoothFaceTowards(lob, tx, ty, tz) { lob.quaternion.yaw = Math.atan2(tx - lob.position.x, tz - lob.position.z); }
    });
    const lob = { position: new Vector(0, 0.08, 0), quaternion: { yaw: 1 },
      userData: { carapaceInches: 3.1, lobsterCollected: false, berried: false,
        lobsterMotion: { curl: { value: 0 }, tuck: { value: 0 } } } };
    let tucked = false;
    for (let i = 0; i < 100; i++) {
      const px = lob.position.x, pz = lob.position.z;
      update(lob, 0, 1 / 60); game.realTimeSec += 1 / 60;
      const dot = (lob.position.x - px) * Math.sin(lob.quaternion.yaw) +
        (lob.position.z - pz) * Math.cos(lob.quaternion.yaw);
      assert.ok(dot <= 1e-8, 'movement must oppose the head direction');
      tucked ||= lob.userData.lobsterMotion.tuck.value > 0.9;
    }
    assert.ok(tucked);
    assert.ok(Math.hypot(lob.position.x, lob.position.z) > 1.5);
    assert.ok(lob.position.x * x + lob.position.z * z < 0);
    assert.equal(lob.userData.escapeElapsed, null);
    assert.equal(lob.userData.lobsterMotion.tuck.value, 0);
    assert.equal(lob.userData.lobsterMotion.curl.value, 0);
    assert.equal(lob.position.y, 0.08);
    assert.equal(lob.userData.carapaceInches, 3.1);
  }
});
test('runtime appendage masks preserve tail and leg weights from the uploaded rig', () => {
  const bytes = readFileSync(new URL('../assets/models/lobster.glb', import.meta.url));
  const len = bytes.readUInt32LE(12), doc = JSON.parse(bytes.subarray(20, 20 + len).toString());
  const primitive = doc.meshes[0].primitives[0];
  const accessor = doc.accessors[primitive.attributes._LOBSTER_PART];
  assert.equal(accessor.type, 'VEC2');
  assert.equal(accessor.count, doc.accessors[primitive.attributes.POSITION].count);
  const offset = 28 + len + doc.bufferViews[accessor.bufferView].byteOffset;
  let tails = 0, legs = 0, body = 0;
  for (let i = 0; i < accessor.count; i++) {
    const tail = bytes.readFloatLE(offset + i * 8), leg = bytes.readFloatLE(offset + i * 8 + 4);
    assert.ok(tail >= 0 && leg >= 0 && tail + leg <= 1.00001);
    if (tail > 0.5) tails++;
    if (leg > 0.5) legs++;
    if (tail + leg < 0.1) body++;
  }
  assert.ok(tails > 50 && legs > 50 && body > 50);
});
test('imported lobsters keep shared geometry but own independent pose uniforms and materials', () => {
  const source = html.slice(html.indexOf('      function prepareLobsterMotion('), html.indexOf('      function disposeWildlifePart('));
  const prepare = runInNewContext(source + '\nprepareLobsterMotion;');
  const attribute = {}, attributes = { _lobster_part: attribute };
  const geometry = { userData: { sharedWildlife: true }, getAttribute: key => attributes[key], setAttribute: (key, value) => { attributes[key] = value; } };
  const material = { clone: () => ({ userData: { sharedWildlife: true } }) };
  const first = { userData: {} }, second = { userData: {} };
  const meshes = [];
  for (const root of [first, second]) {
    const mesh = { isMesh: true, geometry, material };
    prepare(root, { traverse: fn => fn(mesh) }); meshes.push(mesh);
  }
  assert.equal(attributes.lobsterPart, attribute);
  assert.notEqual(meshes[0].material, meshes[1].material);
  assert.equal(meshes[0].material.userData.sharedWildlife, false);
  const shader = { uniforms: {}, vertexShader: '#include <beginnormal_vertex>\n#include <begin_vertex>' };
  meshes[0].material.onBeforeCompile(shader);
  first.userData.lobsterMotion.curl.value = -1;
  assert.equal(shader.uniforms.uLobsterCurl.value, -1);
  assert.equal(second.userData.lobsterMotion.curl.value, 0);
  assert.match(shader.vertexShader, /attribute vec2 lobsterPart/);
  assert.match(shader.vertexShader, /transformed\.x \*= 1\.0 - lobsterTuck/);
});
