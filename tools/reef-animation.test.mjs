import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const source = html.slice(html.indexOf('      const swimShaderRefs ='), html.indexOf('      // BEGIN NEW WILDLIFE MODELS'));
const patch = runInNewContext(source + '\npatchSwimMaterial;');
function shader(options) {
  const material = { userData: {} };
  patch(material, options);
  const shader = { uniforms: {}, vertexShader: '#include <begin_vertex>' };
  material.onBeforeCompile(shader);
  return { material, shader };
}
function vertex(shader, point, time) {
  // Evaluate the generated displacement expressions at sample mesh vertices.
  const code = shader.vertexShader.split('#include <begin_vertex>')[1].replace(/\bfloat\b/g, 'let');
  const length = shader.uniforms.uSwimLen.value, amplitude = shader.uniforms.uSwimAmp.value;
  return runInNewContext(code + '\ntransformed;', {
    transformed: { ...point }, modelMatrix: [null, null, null, { x: 0, z: 0 }],
    uSwimT: time, uSwimLen: length, uSwimAmp: amplitude,
    sin: Math.sin, cos: Math.cos, abs: Math.abs, sign: Math.sign,
    clamp: (v, low, high) => Math.max(low, Math.min(high, v)),
    smoothstep: (low, high, v) => { const x = Math.max(0, Math.min(1, (v - low) / (high - low))); return x * x * (3 - 2 * x); }
  });
}
test('hovering grouper tail sweeps with time while the forward body stays steady', () => {
  const { shader: s } = shader({ len: 3.2, amp: 3.2 * 0.035, freq: 2.4, tailOnly: true });
  const tail = { x: 0, y: 0, z: -1.6 }, head = { x: 0, y: 0, z: 1.6 };
  const first = vertex(s, tail, 0), later = vertex(s, tail, 0.5);
  assert.ok(Math.abs(later.x - first.x) > 0.08);
  assert.equal(vertex(s, head, 0.5).x, 0);
  assert.ok(s.uniforms.uSwimT);
  assert.doesNotMatch(s.vertexShader, /velocity|pause|speed/);
});
test('hogfish uses pectoral motion with a quiet body and much smaller tail sweep', () => {
  const { shader: s } = shader({ len: 2, amp: 2 * 0.006, freq: 1.4, tailOnly: true, pectoral: true });
  const fin = { x: 0.2, y: -0.1, z: 0.06 }, body = { x: 0, y: 0, z: 0 };
  assert.ok(Math.abs(vertex(s, fin, 0.2).y - vertex(s, fin, 0).y) > 0.01);
  assert.equal(vertex(s, body, 0.4).x, 0);
  assert.equal(vertex(s, body, 0.4).y, 0);
  assert.ok(Math.abs(vertex(s, { x: 0, y: 0, z: -1 }, 0.5).x) < 0.013);
});
test('different fin motion programs cannot share an incompatible compiled shader', () => {
  const grouper = shader({ len: 3.2, amp: 0.1, freq: 2.4, tailOnly: true });
  const hogfish = shader({ len: 2, amp: 0.012, freq: 1.4, tailOnly: true, pectoral: true });
  assert.notEqual(grouper.material.customProgramCacheKey(), hogfish.material.customProgramCacheKey());
});
