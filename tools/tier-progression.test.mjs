import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, Script } from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const start = html.indexOf('      const TierProgression =');
const end = html.indexOf('      /* TIER_PROGRESSION_END */', start);
assert.ok(start > 0 && end > start);
const rules = new Script(html.slice(start, end) + '\nTierProgression;').runInContext(createContext({}));
const career = () => ({ certs: [], tiers: ['beginner'], tierDives: { beginner: 0, intermediate: 0, advanced: 0 } });

test('beginner remains available without certificates or a purchase', () => {
  assert.equal(rules.canUse(career(), 'beginner'), true);
});
test('both paid tiers require Nitrox even if already purchased', () => {
  const c = career(); c.tiers.push('intermediate', 'advanced'); c.tierDives.intermediate = 2;
  for (const id of ['intermediate', 'advanced']) {
    assert.equal(rules.canUse(c, id), false);
    assert.ok(rules.missing(c, id).includes('Nitrox Diver certification'));
  }
  c.certs.push('nitrox');
  assert.equal(rules.canUse(c, 'intermediate'), true);
  assert.equal(rules.canUse(c, 'advanced'), true);
});
test('Nitrox alone does not grant a tier purchase', () => {
  const c = career(); c.certs.push('nitrox');
  assert.equal(rules.missing(c, 'intermediate').length, 0);
  assert.equal(rules.canUse(c, 'intermediate'), false);
  c.tiers.push('intermediate');
  assert.equal(rules.canUse(c, 'intermediate'), true);
});
test('Advanced requires actual Intermediate experience, not just its purchase', () => {
  const c = career(); c.certs.push('nitrox'); c.tiers.push('intermediate', 'advanced');
  assert.equal(rules.canUse(c, 'advanced'), false);
  assert.ok(rules.missing(c, 'advanced').includes('1 completed Intermediate dive'));
  rules.recordDive(c, 'intermediate', true);
  assert.equal(rules.canUse(c, 'advanced'), true);
});
test('beginner or advanced dives cannot substitute for Intermediate completion', () => {
  const c = career(); c.certs.push('nitrox'); c.tiers.push('intermediate', 'advanced');
  rules.recordDive(c, 'beginner', true); rules.recordDive(c, 'advanced', true);
  assert.equal(c.tierDives.intermediate, 0);
  assert.equal(rules.canUse(c, 'advanced'), false);
});
test('unsuccessful Intermediate dives earn no progression credit', () => {
  const c = career();
  assert.equal(rules.recordDive(c, 'intermediate', false), false);
  assert.equal(c.tierDives.intermediate, 0);
});
test('saved Intermediate completion survives a save/reload', () => {
  const c = career(); c.certs.push('nitrox'); c.tiers.push('intermediate', 'advanced');
  rules.recordDive(c, 'intermediate', true);
  const loaded = JSON.parse(JSON.stringify(c));
  loaded.tierDives = rules.counts(loaded.tierDives);
  assert.equal(rules.canUse(loaded, 'advanced'), true);
  assert.equal(loaded.tierDives.intermediate, 1);
});
test('old saves retain purchases but do not invent Intermediate experience', () => {
  const c = { certs: ['nitrox'], tiers: ['beginner', 'intermediate', 'advanced'], dives: 99 };
  c.tierDives = rules.counts(c.tierDives);
  assert.equal(rules.canUse(c, 'intermediate'), true);
  assert.equal(rules.canUse(c, 'advanced'), false);
  rules.recordDive(c, 'intermediate', true);
  assert.equal(rules.canUse(c, 'advanced'), true);
  assert.deepEqual(c.tiers, ['beginner', 'intermediate', 'advanced']);
});
test('invalid counts cannot satisfy the experience requirement', () => {
  for (const value of [NaN, Infinity, -1, 0.5, '1', true, null]) {
    const c = career(); c.certs.push('nitrox'); c.tiers.push('intermediate', 'advanced');
    c.tierDives.intermediate = value;
    assert.equal(rules.canUse(c, 'advanced'), false);
  }
});
test('unknown tiers cannot be selected or recorded', () => {
  const c = career(); c.tiers.push('unknown');
  assert.equal(rules.canUse(c, 'unknown'), false);
  assert.equal(rules.recordDive(c, 'unknown', true), false);
});
