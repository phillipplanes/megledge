import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../assets/model-loader.js', import.meta.url), 'utf8');
const ids = ['shark', 'bait', 'yellowtail', 'barracuda', 'stingray', 'grouper', 'hogfish', 'great-white', 'lobster'];
const bytes = id => readFileSync(new URL('../assets/models/' + id + '.glb', import.meta.url));
const arrayBuffer = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
function harness(protocol, fail = false) {
  const calls = { fetch: 0, script: 0, parse: 0, removed: 0 };
  const window = { location: { protocol } };
  const document = {
    createElement: () => ({ remove() { calls.removed++; } }),
    head: { appendChild(script) {
      calls.script++;
      queueMicrotask(() => {
        if (fail) return script.onerror();
        vm.runInContext(readFileSync(new URL('../' + script.src, import.meta.url), 'utf8'), context);
        script.onload();
      });
    } }
  };
  const context = vm.createContext({ window, document, Map, Promise, DataView, Uint8Array,
    atob: value => Buffer.from(value, 'base64').toString('binary'),
    fetch: async url => {
      calls.fetch++;
      return { ok: !fail, status: fail ? 404 : 200,
        arrayBuffer: async () => arrayBuffer(bytes(url.split('/').pop().replace('.glb', ''))) };
    }
  });
  vm.runInContext(source, context);
  const THREE = { GLTFLoader: class { parse(buffer, path, resolve) {
    calls.parse++; resolve({ buffer });
  } } };
  return { calls, window, load: (id, onLoad, onError) => window.MegModelAssets.load(THREE, id, onLoad, onError) };
}

for (const id of ids) {
  test(id + ' binary exactly matches its local fallback and is a self-contained GLB', () => {
    const binary = bytes(id);
    const fallback = readFileSync(new URL('../assets/models/' + id + '.js', import.meta.url), 'utf8');
    assert.deepEqual(binary, Buffer.from(fallback.match(/="([^"]+)"/)[1], 'base64'));
    assert.equal(binary.readUInt32LE(0), 0x46546c67);
    assert.equal(binary.readUInt32LE(4), 2);
    assert.equal(binary.readUInt32LE(8), binary.length);
    const json = JSON.parse(binary.subarray(20, 20 + binary.readUInt32LE(12)).toString());
    for (const resource of [...(json.buffers || []), ...(json.images || [])]) assert.equal(resource.uri, undefined);
  });
}
test('hosted models fetch and parse once across concurrent requests', async () => {
  const h = harness('https:');
  const results = await Promise.all([h.load('shark'), h.load('shark')]);
  assert.equal(results[0], results[1]);
  assert.deepEqual(h.calls, { fetch: 1, script: 0, parse: 1, removed: 0 });
  assert.deepEqual(Buffer.from(results[0].buffer), bytes('shark'));
});
test('file previews use matching scripts, release base64 globals, and never fetch', async () => {
  const h = harness('file:');
  for (const id of ids) assert.deepEqual(Buffer.from((await h.load(id)).buffer), bytes(id));
  assert.deepEqual(h.calls, { fetch: 0, script: ids.length, parse: ids.length, removed: ids.length });
  assert.deepEqual(Object.keys(h.window).sort(), ['MegModelAssets', 'location']);
});
for (const protocol of ['https:', 'file:']) {
  test(protocol + ' reports failures without unhandled rejection and allows retry', async () => {
    const h = harness(protocol, true);
    let errors = 0;
    for (let i = 0; i < 2; i++) assert.equal(await h.load('stingray', null, () => errors++), null);
    assert.equal(errors, 2);
    assert.equal(h.calls.parse, 0);
    assert.equal(h.calls.fetch + h.calls.script, 2);
  });
}
