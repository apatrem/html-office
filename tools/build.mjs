// Builds the engine (one script), the theme and the template, and copies them into the plugin.
// Usage: node tools/build.mjs [--release]
//   --release records this engine as the published engine of the package version.
import { build, transform } from 'esbuild';
import { inlineScript } from './inline-script.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { documentation } from './guide.mjs';
import { verifyECharts } from './echarts-integrity.mjs';
import { bundledPackages, packageAt, packageEntries, groupNotices, formatNotices } from '../packages/shared/notices.mjs';
import { CHARTES } from '../packages/shared/themes/chartes.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const P = (...a) => path.join(root, ...a);
const ecBytes = fs.readFileSync(P('node_modules/echarts/dist/echarts.min.js'));
verifyECharts(ecBytes, JSON.parse(fs.readFileSync(P('node_modules/echarts/package.json'),'utf8')).version);
const assets = P('plugin/skills/html-slides/assets');
fs.mkdirSync(P('dist'), { recursive: true });
fs.mkdirSync(assets, { recursive: true });
// The checker accepts published engines (so older decks can be checked and upgraded) and this build only.
const releasedPath = P('src/released-engines.json');
const released = JSON.parse(fs.readFileSync(releasedPath, 'utf8'));
const sha256 = source => createHash('sha256').update(source.trim()).digest('hex');

const version = JSON.parse(fs.readFileSync(P('package.json'), 'utf8')).version;
// The shared shell stylesheet is imported as minified text (packages/shared/shell/shell.css).
const cssText = { name: 'css-text', setup: b => b.onLoad({ filter: /\.css$/ }, async a => ({ loader: 'text',
  contents: (await transform(fs.readFileSync(a.path, 'utf8'), { loader: 'css', minify: true })).code })) };
const res = await build({
  entryPoints: [P('src/engine/main.js')], bundle: true, minify: true, format: 'iife', plugins: [cssText],
  define: { __ENGINE_VERSION__: JSON.stringify(version) },
  target: ['chrome110', 'edge110', 'safari16', 'firefox115'], write: false, legalComments: 'none', metafile: true
});
// Each deck embeds the engine, so the engine carries the notices of everything bundled in it (ADR-011 §9).
// ECharts is not in the engine, but `deck.mjs pack --offline` embeds it next to the engine, unchanged.
const notices = formatNotices(groupNotices([
  { label: `html-slides@${version}/LICENSE`, text: fs.readFileSync(P('LICENSE'), 'utf8') },
  ...packageEntries([...bundledPackages([res.metafile]), packageAt(P('node_modules/echarts'), [P('node_modules/echarts/dist/echarts.min.js')])]),
  // The icons are not in the engine either: `deck.mjs` embeds the ones a deck names, as pictures (assets/icons.json).
  { label: 'lucide (icons)/LICENSE', text: fs.readFileSync(path.join(assets, 'LUCIDE-LICENSE.txt'), 'utf8') }
]), { title: 'Licence notices for the engine, the libraries bundled in it, ECharts, which offline decks embed beside it, and the Lucide icons, which a deck embeds as pictures.' });
// A "*/" would close the comment; a CR would be changed by HTML parsing and break the engine digest.
if (/\*\/|\r/.test(notices)) throw new Error('Notices cannot contain "*/" or a carriage return');
const engine = inlineScript(`/*! html-slides ${version} — MIT — Copyright (c) 2026 Pierre Supau.\n${notices}*/\n${res.outputFiles[0].text}`, 'engine');
if (process.argv.includes('--release')) {
  if (released[version] && released[version] !== sha256(engine))
    throw new Error(`Version ${version} was already released with a different engine: bump the version in package.json`);
  released[version] = sha256(engine);
  fs.writeFileSync(releasedPath, JSON.stringify(released, null, 2) + '\n');
}
const css = await build({ entryPoints: [P('src/theme/base.css')], minify: true, write: false, loader: { '.css': 'css' } });
const theme = css.outputFiles[0].text.trim();
await build({ entryPoints: [P('tools/validation.mjs')], bundle: true, platform: 'node', format: 'esm', target: 'node18',
  outfile: P('plugin/skills/html-slides/tools/validation.mjs'), minify: true, legalComments: 'eof' });
await build({ entryPoints: [P('src/format.js')], bundle: true, platform: 'node', format: 'esm', target: 'node18',
  outfile: P('plugin/skills/html-slides/tools/format.mjs'), minify: true });
// The colours of the built-in themes, for the tool that draws icons in a deck's branding (deck.mjs).
fs.writeFileSync(P('plugin/skills/html-slides/assets/themes.json'), JSON.stringify(CHARTES, null, 1) + '\n');
await build({ entryPoints: [P('packages/shared/charts/echarts.mjs')], bundle: true, platform: 'node', format: 'esm', target: 'node18',
  outfile: P('plugin/skills/html-slides/tools/echarts.mjs'), minify: true });

fs.writeFileSync(P('dist/engine.js'), engine);
fs.writeFileSync(path.join(assets, 'engine.js'), engine);
fs.writeFileSync(path.join(assets, 'theme.css'), theme);
fs.copyFileSync(P('src/theme/default.css'), path.join(assets, 'default.css'));
const guide = documentation(root, version);
fs.writeFileSync(path.join(assets, 'documentation.html'), guide.html + '\n');
fs.writeFileSync(path.join(assets, 'guide.md'), guide.text + '\n');
fs.writeFileSync(path.join(assets, 'template.html'), fs.readFileSync(P('src/template.html'), 'utf8').replaceAll('{{VERSION}}', version).replace('{{DOCUMENTATION}}', guide.html));
const ec = inlineScript(ecBytes.toString('utf8'), 'echarts');
// CDN and test responses use the original bytes; only the script embedded in HTML is escaped.
fs.writeFileSync(path.join(assets, 'echarts.min.js'), ecBytes);
const trusted = { engine: [...new Set([...Object.values(released), sha256(engine)])], echarts: [sha256(ec)] };
fs.writeFileSync(path.join(assets, 'trusted-scripts.json'), JSON.stringify(trusted, null, 2) + '\n');
fs.writeFileSync(path.join(assets, 'VERSION'), version + '\n');
console.log(`engine ${version}: ${(engine.length / 1024).toFixed(1)} KB; theme: ${(theme.length / 1024).toFixed(1)} KB`);
