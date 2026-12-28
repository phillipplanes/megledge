// Regression guard for Meg Ledge. Run with: node tools/verify.mjs
// Checks hard-won invariants so a bad edit cannot silently ship.
import { readFileSync, existsSync } from 'node:fs';
import { Script } from 'node:vm';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const failures = [];
const ok = (name, cond) => { if (!cond) failures.push(name); console.log((cond ? 'PASS' : 'FAIL') + '  ' + name); };

// 1. Syntax: every inline <script> must compile (skip the giant base64 model payloads).
const modelB64 = /MEG_(SHARK|BAIT|YELLOW|CUDA|STINGRAY)_G64/;
let scripts = [], m, re = /<script>([\s\S]*?)<\/script>/g;
while ((m = re.exec(html))) scripts.push(m[1]);
scripts = scripts.filter(s => !modelB64.test(s.slice(0, 200)) || s.length < 5000);
let syntaxOk = true;
for (const s of scripts) {
  try { new Script(s); } catch (e) { syntaxOk = false; console.log('  syntax error: ' + e.message); }
}
ok('all inline scripts compile', syntaxOk);

// 2. Verified model orientations. These yaw constants were verified against
//    the GLB geometry; flipping one silently turns a species backwards.
ok('YELLOW_MODEL_YAW === 0 (nose verified at +z)', /const YELLOW_MODEL_YAW = 0;/.test(html));
ok('SHARK_MODEL_YAW === 0', /const SHARK_MODEL_YAW = 0;/.test(html));
ok('CUDA_MODEL_YAW === 0', /const CUDA_MODEL_YAW = 0;/.test(html));
ok('BAIT_MODEL_YAW === 0', /const BAIT_MODEL_YAW = 0;/.test(html));
ok('STINGRAY_MODEL_YAW === 0', /const STINGRAY_MODEL_YAW = 0;/.test(html));

// 3. Upright swimming: SwimCore.bank must hold roll at 0 (v174). Any Euler
//    rotation.z write on a quaternion-driven creature reintroduces the
//    sideways-shark bug (v173).
ok('SwimCore.bank is a no-op returning 0', /function bank\(obj, angVel, maxRoll, dt, k = 3\.0\) \{\s*\/\/[\s\S]*?return 0;/.test(html));
ok('bank body has no rotation.z write', !/function bank[\s\S]{0,600}?rotation\.z/.test(html));
ok('ray update has no rotation.z roll write', !/er\.rotation\.z \+=/.test(html));

// 4. Facing: pitch clamp in faceAlongMotion (v172) and smooth diver repel (v172).
ok('faceAlongMotion clamps vertical look share', /const myc = THREE\.MathUtils\.clamp\(my, -mxz \* 0\.85, mxz \* 0\.85\);/.test(html));
ok('diverRepel eases over time (no teleport)', /const ease = Math\.min\(1, _repelDt \* 2\.0\);/.test(html));

// 5. SwimCore module is frozen; orbitCruise is the only orbit path.
ok('SwimCore module is Object.freeze-d', /return Object\.freeze\(\{ kickGlide, bank, orbitCruise \}\);/.test(html));

// 6. All animal assets share the binary loader, with file:// compatibility.
ok('index.html loads shared model loader', /<script src="assets\/model-loader\.js"><\/script>/.test(html));
ok('models are external, not inline base64', !/<script>window\.MEG_/.test(html));
for (const id of ['shark', 'bait', 'yellowtail', 'barracuda', 'stingray', 'grouper', 'hogfish', 'great-white', 'lobster']) {
  ok(id + ' binary and local fallback present', ['glb', 'js'].every(ext => existsSync(join(root, 'assets/models', id + '.' + ext))));
}
try { new Script(readFileSync(join(root, 'assets/model-loader.js'), 'utf8')); ok('model loader compiles', true); }
catch (error) { ok('model loader compiles: ' + error.message, false); }

ok('lobster tail-first propulsion uses local -Z', /lobsterBackward\.set\(0, 0, -1\)\.applyQuaternion\(lob\.quaternion\)/.test(html));

ok('rigged great white is excluded from shader body flex', /id !== 'lobster' && id !== 'great-white'/.test(html));
const diverView = html.split('// BEGIN DIVER VIEW ORIENTATION')[1]?.split('// END DIVER VIEW ORIENTATION')[0] || '';
ok('swimming camera follows input with zero roll', /camera\.rotation\.set\(player\.pitch, player\.yaw, 0, 'YXZ'\)/.test(diverView));

// 7. Build tag stamped with a commit sha (never left 'pending').
ok('buildTag is stamped (not pending)', /buildTag: 'v\d+ · (?!commit pending)[0-9a-f]{7}'/.test(html));

// 8. Grade ladder (v179): the pony gradeSub line must come AFTER the full
//    A/B/C/D else-if chain, not in the middle of it. When it sat mid-chain,
//    the C branch became an else of the pony check and every pony-free dive
//    scoring 60+ was stamped down to a C.
ok('grade ladder is one contiguous chain', /grade = 'B'; gradeSub = 'MINOR ERRORS'; gradeColor = 'oled-cyan'; \}\s*else if \(score >= 60\) \{ grade = 'C';/.test(html));

// 9. Deco calculator (v177/v178): DCS roll at the surface, fastAscent defined.
ok('DCS roll fires at the surface', /depth < 5\) \{\s*\n\s*game\.dcsRolled = true;/.test(html));
ok('fastAscent declared before use', /const fastAscent = game\.ascentRateFpm > 40 && depth > 12; \/\/ HUD alarm also reads this/.test(html));

console.log(failures.length ? '\n' + failures.length + ' CHECK(S) FAILED' : '\nALL CHECKS PASSED');
process.exit(failures.length ? 1 : 0);