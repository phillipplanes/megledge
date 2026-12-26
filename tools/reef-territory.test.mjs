import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const source = html.slice(html.indexOf('      const ReefTerritory ='), html.indexOf('      // END REEF TERRITORY'));
const territory = runInNewContext(source + '\nReefTerritory;');
function random() { let n = 12345; return () => ((n = (n * 1664525 + 1013904223) >>> 0) / 2 ** 32); }
const rocks = [
  { x: 25, z: 10, radius: 5, height: 6, isWreck: true },
  { x: 25, z: -18, radius: 5, height: 6, isWreck: true },
  { x: -20, z: 20, radius: 4, height: 3 },
  { x: -25, z: -15, radius: 4, height: 3 },
  { x: 0, z: 0, radius: 1, height: 1, isCoral: true }
];
test('residents have separate homes beside actual structure, with grouper preferring the wreck', () => {
  const homes = territory.homes(rocks, 0, 0, random());
  assert.equal(homes.length, 4);
  for (let i = 0; i < homes.length; i++) {
    const home = homes[i];
    for (const other of homes.slice(i + 1)) assert.ok(Math.hypot(home.x - other.x, home.z - other.z) >= 14);
    const candidates = rocks.filter(r => home.species === 'grouper' ? r.isWreck : !r.isCoral);
    assert.ok(candidates.some(r => Math.hypot(home.x - r.x, home.z - r.z) <= r.radius + 5.01));
  }
});
test('grouper stays in a small territory, moves very slowly, and pauses frequently', () => {
  const rng = random(), state = territory.create('grouper', 10, 20, rng), position = { x: 10, z: 20 };
  let paused = 0, moved = 0;
  for (let i = 0; i < 2400; i++) {
    const before = { ...position };
    territory.step(state, position, 0.1, () => true, rng);
    const step = Math.hypot(position.x - before.x, position.z - before.z);
    assert.ok(step <= 0.02200001);
    assert.ok(Math.hypot(position.x - 10, position.z - 20) <= 3.000001);
    if (step < 1e-8) paused++; else moved++;
  }
  assert.ok(moved > 100);
  assert.ok(paused > moved);
});
test('hogfish forages alone in a wider territory and moves more than a grouper', () => {
  const hog = territory.create('hogfish', 0, 0, random());
  const grouper = territory.create('grouper', 25, 20, random());
  assert.ok(hog.range > grouper.range);
  assert.ok(hog.speed > grouper.speed * 2);
  assert.equal(hog.homeX, 0);
  assert.equal(grouper.homeX, 25);
  assert.equal(hog.centerX, undefined);
  assert.equal(hog.angle, undefined);
});
test('blocked targets do not move residents into structure', () => {
  const state = territory.create('grouper', 0, 0, () => 0), position = { x: 0, z: 0 };
  territory.step(state, position, 0.1, () => false, () => 0.5);
  assert.equal(state.targetX, 0);
  assert.equal(state.targetZ, 0);
  assert.deepEqual(position, { x: 0, z: 0 });
  assert.ok(state.pause >= 8);
});
test('grouper chooses rocky habitat on sites without a wreck', () => {
  const rocky = rocks.filter(r => !r.isWreck);
  const homes = territory.homes(rocky, 0, 0, random()).filter(h => h.species === 'grouper');
  assert.ok(homes.every(h => rocky.some(r => !r.isCoral && Math.hypot(h.x - r.x, h.z - r.z) <= r.radius + 2.41)));
});

test('a calm diver is tolerated by hogfish but prompts cover-seeking by gag grouper', () => {
  const rng = random();
  const hog = territory.create('hogfish', 8, 0, rng);
  const gag = territory.create('grouper', 8, 0, rng, { x: 0, z: 0, radius: 5 });
  hog.pause = gag.pause = 10;
  const hogPos = { x: 8, y: 1, z: 0 }, gagPos = { ...hogPos };
  const diver = { x: 16, y: 1, z: 0, closing: 0 };
  territory.step(hog, hogPos, 0.1, () => true, rng, diver);
  territory.step(gag, gagPos, 0.1, () => true, rng, diver);
  assert.equal(hog.mode, 'feed');
  assert.equal(hogPos.x, 8);
  assert.equal(gag.mode, 'retreat');
  assert.ok(Math.hypot(gagPos.x - 8, gagPos.z) > 0);
});
test('grouper puts solid cover between itself and an approaching diver', () => {
  const rng = random(), cover = { x: 0, z: 0, radius: 5 };
  const gag = territory.create('grouper', 7.4, 0, rng, cover);
  const position = { x: 7.4, y: 1, z: 0 };
  const free = (x, z) => Math.hypot(x, z) >= 6.2;
  const diver = { x: 12, y: 1, z: 0, closing: 0 };
  for (let i = 0; i < 600; i++) {
    territory.step(gag, position, 0.1, free, rng, diver);
    territory.observe(gag, position, 0.1);
    assert.ok(Math.hypot(position.x, position.z) >= 6.2);
  }
  assert.ok(position.x < -5);
  assert.ok(Math.hypot(position.x, position.z) <= 10.5);
});
test('hogfish occasionally inspects a calm diver and keeps a stand-off distance', () => {
  const hog = territory.create('hogfish', 0, 0, () => 0.5), position = { x: 0, y: 1, z: 0 };
  hog.curiosityWait = 0;
  territory.step(hog, position, 0.1, () => true, () => 0, { x: 8, y: 1, z: 0, closing: 0 });
  assert.equal(hog.mode, 'inspect');
  assert.equal(hog.targetX, 3.5);
  assert.equal(hog.curiosityWait, 35);
});
test('hogfish moves aside for a very close or rapidly approaching diver', () => {
  for (const diver of [{ x: 2, y: 1, z: 0, closing: 0 }, { x: 6, y: 1, z: 0, closing: 2 }]) {
    const hog = territory.create('hogfish', 0, 0, random()), position = { x: 0, y: 1, z: 0 };
    territory.step(hog, position, 0.1, () => true, random(), diver);
    assert.equal(hog.mode, 'avoid');
    assert.ok(position.x < 0);
    assert.ok(Math.hypot(position.x, position.z) <= 0.150001);
  }
});
test('reaction subsides after a diver leaves and independent foraging resumes', () => {
  const rng = random(), hog = territory.create('hogfish', 0, 0, rng), position = { x: 0, y: 1, z: 0 };
  territory.step(hog, position, 0.1, () => true, rng, { x: 2, y: 1, z: 0, closing: 0 });
  for (let i = 0; i < 100; i++) territory.step(hog, position, 0.1, () => true, rng);
  assert.equal(hog.alert, 0);
  assert.notEqual(hog.mode, 'avoid');
});
test('targets cannot cross through a rock even if the endpoint is clear', () => {
  const gag = territory.create('grouper', -5, 0, random()), position = { x: -5, z: 0 };
  const free = (x, z) => Math.hypot(x, z) >= 2;
  assert.equal(territory.target(gag, position, 5, 0, free), false);
  assert.equal(gag.targetX, -5);
});
test('stationary watchdog observes actual motion, requests recovery before three minutes', () => {
  const rng = random(), gag = territory.create('grouper', 0, 0, rng), position = { x: 0, y: 1, z: 0 };
  let recoveryAt = null;
  for (let i = 0; i < 1700; i++) {
    territory.step(gag, position, 0.1, () => false, rng);
    territory.observe(gag, position, 0.1);
    if (gag.lift > 0) { recoveryAt = i * 0.1; break; }
  }
  assert.ok(recoveryAt >= 149 && recoveryAt < 160);
  assert.equal(gag.mode, 'relocate');
  // Simulate a visible escape lift, then observe the actual changed location.
  position.y += 0.6;
  territory.observe(gag, position, 0.1);
  assert.equal(gag.stillTime, 0);
});
test('failed random wandering still finds a reachable relocation waypoint', () => {
  const gag = territory.create('grouper', 0, 0, () => 0), position = { x: 0, y: 1, z: 0 };
  gag.stillTime = 151;
  territory.step(gag, position, 0.1, (x, z) => x <= 0.01, () => 0);
  assert.equal(gag.mode, 'relocate');
  assert.ok(Math.hypot(position.x, position.z) > 0);
  assert.ok(gag.targetX < 0);
});
test('the live update makes a blocked grouper change position before 180 real seconds', () => {
  const updateSource = html.slice(html.indexOf('      function updateReefResident('), html.indexOf('      // BEGIN GREAT WHITE PASS'));
  const game = { realTimeSec: 0 };
  const update = runInNewContext(updateSource + '\nupdateReefResident;', {
    ReefTerritory: territory, game, player: { pos: { x: 1000, y: 1, z: 1000 } },
    rockColliders: [{ x: 0, z: 0, y: 0, height: 100, radius: 100 }], overheadColliders: [],
    getRenderedFloorY: () => 0, easedY: (ud, y) => y,
    resolveWildlifeCollision() {}, faceAlongMotion() {}, smoothFaceTowards() {}
  });
  const fish = { position: { x: 0, y: 1.1, z: 0 }, children: [],
    userData: territory.create('grouper', 0, 0, () => 0) };
  let anchor = { ...fish.position }, still = 0, longest = 0, maxY = fish.position.y;
  for (let i = 0; i < 2200; i++) {
    game.realTimeSec += 0.1;
    update(fish, 0.1);
    maxY = Math.max(maxY, fish.position.y);
    if (Math.hypot(fish.position.x - anchor.x, fish.position.y - anchor.y, fish.position.z - anchor.z) >= 0.5) {
      longest = Math.max(longest, still); still = 0; anchor = { ...fish.position };
    } else still += 0.1;
  }
  assert.ok(Math.max(longest, still) < 180);
  assert.ok(maxY > 1.6);
});
test('grouper territories leave the anchor arrival area clear and vary between dives', () => {
  const habitat = [
    { x: 1, z: 0, radius: 3, height: 3 },
    { x: 45, z: 20, radius: 5, height: 5 },
    { x: -45, z: -20, radius: 4, height: 4 },
    { x: 50, z: -25, radius: 4, height: 4 }
  ];
  const choices = new Set();
  for (const roll of [0, 0.2, 0.5, 0.8, 0.999]) {
    const homes = territory.homes(habitat, 0, 0, () => roll).filter(h => h.species === 'grouper');
    assert.ok(homes.every(h => Math.hypot(h.x, h.z) >= 33));
    assert.ok(homes.every(h => h.cover && Math.hypot(h.cover.x, h.cover.z) > 30));
    choices.add(homes.map(h => h.x.toFixed(1) + ',' + h.z.toFixed(1)).join(';'));
  }
  assert.ok(choices.size > 1);
});
