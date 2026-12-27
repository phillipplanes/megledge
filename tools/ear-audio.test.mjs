import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const source = html.slice(html.indexOf('      class DiveAudio {'), html.indexOf('      const audio = new DiveAudio();'));
function fixture() {
  const audio = runInNewContext(source + '\nnew DiveAudio();');
  const frequency = [], gain = [];
  audio.ctx = { currentTime: 1 };
  audio.earOsc = { frequency: { setTargetAtTime: (...args) => frequency.push(args) } };
  audio.earGain = { gain: { setTargetAtTime: (...args) => gain.push(args) } };
  return { audio, frequency, gain };
}
test('ear tone grows in pitch and volume while pressure remains uncleared', () => {
  const { audio, frequency, gain } = fixture();
  audio.setEarPressure(true, 0.2, 0);
  const firstFrequency = frequency.at(-1)[0], firstGain = gain.at(-1)[0];
  audio.setEarPressure(true, 0.2, 12);
  assert.ok(frequency.at(-1)[0] > firstFrequency);
  assert.ok(gain.at(-1)[0] > firstGain);
  const elapsedGain = gain.at(-1)[0];
  audio.setEarPressure(true, 0.9, 12);
  assert.ok(gain.at(-1)[0] > elapsedGain);
});
test('tone is bounded and repeated frames reuse existing nodes without redundant automation', () => {
  const { audio, frequency, gain } = fixture();
  audio.setEarPressure(true, 10, 1000);
  assert.ok(frequency.at(-1)[0] <= 3000);
  assert.ok(gain.at(-1)[0] <= 0.06700001);
  for (let i = 0; i < 1000; i++) audio.setEarPressure(true, 10, 1000);
  assert.equal(frequency.length, 1);
  assert.equal(gain.length, 1);
});
test('clearing or suppressing the warning smoothly silences the oscillator', () => {
  const { audio, gain } = fixture();
  audio.setEarPressure(true, 0.5, 10);
  audio.setEarPressure(false, 0.5, 10);
  assert.equal(gain.at(-1)[0], 0);
  assert.ok(gain.at(-1)[2] <= 0.03);
});
test('unavailable audio does not interrupt equalization or the game', () => {
  const audio = runInNewContext(source + '\nnew DiveAudio();');
  assert.doesNotThrow(() => audio.setEarPressure(true, 1, 10));
});
