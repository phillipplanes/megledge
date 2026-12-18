// Extract the game's inline <script> bodies (minus the base64 model payloads)
// into game.generated.js so ESLint can lint the whole program as one file.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const modelB64 = /MEG_(SHARK|BAIT|YELLOW|CUDA|STINGRAY)_G64/;
let parts = [], m, re = /<script>([\s\S]*?)<\/script>/g;
while ((m = re.exec(html))) parts.push(m[1]);
parts = parts.filter(s => !modelB64.test(s.slice(0, 200)) || s.length < 5000);
writeFileSync(join(root, 'game.generated.js'), parts.join('\n;\n'));
console.log('extracted ' + parts.length + ' script block(s)');