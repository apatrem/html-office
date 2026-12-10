// Rebuilds the icon set of the Slides skill (plugin/skills/html-slides/assets/icons.json) from the
// Lucide icons of a local copy of react-icons. Development only: nothing here ships or runs in CI,
// and react-icons is not a dependency of this repository.
// Usage: node tools/icons.mjs <path to node_modules/react-icons> [--check]
//   --check lists the names of tools/icons.txt that the copy does not have, and writes nothing.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [from, flag] = process.argv.slice(2);
if (!from) { console.error('usage: node tools/icons.mjs <path to node_modules/react-icons> [--check]'); process.exit(1); }
const source = fs.readFileSync(path.join(from, 'lu/index.js'), 'utf8');
const all = new Map();
for (const m of source.matchAll(/module\.exports\.Lu(\w+) = function \w+ \(props\) \{\s*return GenIcon\((\{.*\})\)\(props\);/g))
  all.set(m[1].toLowerCase(), JSON.parse(m[2]));

const kebab = s => s.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
// Only drawing elements and their geometry: an icon never carries a script, a link or a style.
const TAGS = new Set(['path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse']);
const ATTRS = new Set(['d', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'width', 'height', 'points', 'fill']);
function draw(node, name) {
  if (!TAGS.has(node.tag) || node.child.length) throw new Error(`${name}: unexpected element <${node.tag}>`);
  const attrs = Object.entries(node.attr).map(([k, v]) => {
    const key = kebab(k);
    if (!ATTRS.has(key) || key === 'fill' && v !== 'none' && v !== 'currentColor') throw new Error(`${name}: unexpected attribute ${key}="${v}"`);
    return ` ${key}="${esc(v)}"`;
  }).join('');
  return `<${node.tag}${attrs}/>`;
}

// tools/icons.txt: one name per line, optionally "name = lucide-name" when the set's name differs.
const wanted = fs.readFileSync(path.join(root, 'tools/icons.txt'), 'utf8').split('\n')
  .map(l => l.replace(/#.*/, '').trim()).filter(Boolean).map(l => l.split('=').map(s => s.trim()));
const out = {}, missing = [];
for (const [name, alias] of wanted) {
  const icon = all.get((alias || name).replace(/-/g, ''));
  if (!icon) { missing.push(name); continue; }
  const a = icon.attr;
  if (a.viewBox !== '0 0 24 24' || a.fill !== 'none' || a.strokeWidth !== '2') throw new Error(`${name}: unexpected drawing frame`);
  out[name] = icon.child.map(n => draw(n, name)).join('');
}
if (missing.length) { console.error('Not in this copy: ' + missing.join(', ')); process.exitCode = 1; }
if (flag !== '--check' && !missing.length) {
  const sorted = Object.fromEntries(Object.keys(out).sort().map(k => [k, out[k]]));
  const target = path.join(root, 'plugin/skills/html-slides/assets/icons.json');
  fs.writeFileSync(target, JSON.stringify(sorted, null, 0).replace(/","/g, '",\n"') + '\n');
  console.log(`${Object.keys(sorted).length} icons, ${(fs.statSync(target).size / 1024).toFixed(1)} KB: ${target}`);
}
