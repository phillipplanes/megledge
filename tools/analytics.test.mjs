import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const source = readFileSync(new URL('../assets/analytics.js', import.meta.url), 'utf8');
function load(id, protocol = 'https:', hostname = 'megledge.example') {
  const scripts = [];
  const window = { location: { protocol, hostname } };
  runInNewContext(source, {
    window, document: { querySelector: () => ({ content: id }),
      createElement: () => ({}), head: { appendChild: script => scripts.push(script) } }
  });
  return { window, scripts, commands: () => (window.dataLayer || []).map(args => Array.from(args)) };
}
test('missing or invalid measurement IDs make no Google requests', () => {
  for (const id of ['', 'GTM-NG7BBX26', 'UA-12345', 'wrong']) {
    const app = load(id);
    assert.equal(app.scripts.length, 0);
    assert.equal(app.window.MegAnalytics, undefined);
  }
});
test('local previews never initialize tracking', () => {
  for (const [protocol, host] of [['file:', ''], ['http:', 'localhost'], ['http:', '127.0.0.1'], ['http:', '[::1]']]) {
    assert.equal(load('G-WG8BJC7X68', protocol, host).scripts.length, 0);
  }
});
test('hosted tracking configures the GA4 destination once and sends approved events', () => {
  const app = load('G-WG8BJC7X68');
  assert.equal(app.scripts.length, 1);
  assert.equal(app.scripts[0].async, true);
  assert.equal(app.scripts[0].src, 'https://www.googletagmanager.com/gtag/js?id=G-WG8BJC7X68');
  assert.equal(app.commands()[0][0], 'js');
  const configs = app.commands().filter(args => args[0] === 'config');
  assert.equal(configs.length, 1);
  assert.equal(configs[0][1], 'G-WG8BJC7X68');
  assert.equal(configs[0][2].allow_google_signals, false);
  assert.equal(typeof app.window.gtag, 'function');
  for (const name of ['dive_planner_open', 'dive_start', 'dive_end', 'dive_shop_open']) app.window.MegAnalytics.track(name);
  app.window.MegAnalytics.track('unapproved');
  const events = app.commands().filter(args => args[0] === 'event');
  assert.equal(events.length, 4);
  assert.equal(events[0][1], 'dive_planner_open');
});

test('gameplay parameters are carried on data-layer events', () => {
  const app = load('G-WG8BJC7X68');
  app.window.MegAnalytics.track('dive_end', { tier: 'intermediate', duration_seconds: 300 });
  const event = app.commands().at(-1);
  assert.equal(event[1], 'dive_end');
  assert.equal(event[2].tier, 'intermediate');
  assert.equal(event[2].duration_seconds, 300);
});
