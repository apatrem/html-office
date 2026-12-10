#!/usr/bin/env node
// html-slides authoring tools.
//   new      <deck.html> --title "…" [--footer "…"] [--charte f.css] [--content content.html]
//   extract  <deck.html> [--out folder] → content.html (without base64/SVG) and asset files
//   inject   <deck.html> <content.html> → replace content, preserve unchanged SVG caches
//   pack     <deck.html> [--pdf f.pdf] [--offline] [--charte f.css] [--out f.html]
//            → preserve engine/theme, recalculate SVGs, optionally export PDF
//   upgrade  <deck.html> [--theme] [--charte f.css] [--out f.html] → explicit migration with backup
//   pdf      <deck.html> [f.pdf]
//   add-image <deck.html> <image> [--id a1] [--width 1600] [--raw] → add an embedded image
//   icons    → list the icon names; new and inject turn <img data-icon="name [colour]"> into an embedded icon
import fs from 'node:fs';
import path from 'node:path';
import { asset, zone, setZone, upgrade, withOffline, openDeck, args, importAny, VERSION, preflight } from './lib.mjs';
import { iconImages } from './validation.mjs';

const A = args(process.argv.slice(2));
const [cmd, file, second] = A._;
const die = m => { console.error('Error: ' + m); process.exit(1); };
const read = f => fs.readFileSync(f, 'utf8');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

// ---------- icons ----------
// The content names an icon, <img data-icon="shield-check bg">; the deck stores a picture of it,
// drawn in one colour of its branding, like any other image. An icon therefore keeps the colour it
// was embedded with: name it again and inject to redraw it after a change of branding.
const ICON_COLOURS = ['acc', 'bg', 'ink', 'mid', 'lig', 'alert', 't2'];
const PLAIN_COLOUR = /^(#[0-9a-f]{3,8}|[a-z]+|(rgb|hsl)a?\([\d\s.,%/]+\))$/i;
const ICON_NOTICE = 'Lucide Icons and Contributors';
// Splits CSS at the given separators, reading comments, strings, parentheses and braces as CSS
// does: a ";" inside a string or a url(), or a "}" inside a string, separates nothing.
function cssSplit(css, separator) {
  const parts = []; let from = 0, round = 0, curly = 0;
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (c === '\\') i++;
    else if (c === '"' || c === "'") { for (i++; i < css.length && css[i] !== c; i++) if (css[i] === '\\') i++; }
    else if (c === '/' && css[i + 1] === '*') { const end = css.indexOf('*/', i + 2); i = end < 0 ? css.length : end + 1; }
    else if (c === '(') round++;
    else if (c === ')') round = Math.max(0, round - 1);
    else if (c === '{') curly++;
    else if (c === '}') { curly = Math.max(0, curly - 1); if (separator === '}' && !curly && !round) { parts.push(css.slice(from, i + 1)); from = i + 1; } }
    else if (c === separator && !round && !curly) { parts.push(css.slice(from, i)); from = i + 1; }
  }
  if (css.slice(from).trim()) parts.push(css.slice(from));
  return parts;
}
const noComments = css => { let out = ''; for (let i = 0; i < css.length; i++) {
  const c = css[i];
  if (c === '"' || c === "'") { const start = i; for (i++; i < css.length && css[i] !== c; i++) if (css[i] === '\\') i++; out += css.slice(start, i + 1); }
  else if (c === '/' && css[i + 1] === '*') { const end = css.indexOf('*/', i + 2); i = end < 0 ? css.length : end + 1; out += ' '; }
  else out += c;
} return out; };
// The colours a deck shows at its root: the custom properties that default.css and the deck's
// charte declare on :root or html, by the cascade (!important, then :root over html, then the
// later one), overlaid by the built-in theme named on main#deck, as the engine overlays it
// (:root[data-theme]). A token declared for a part of the deck (a dark slide) or for print is not
// the deck's colour. A token that a rule the tool cannot weigh may give to the root (another
// selector on :root or html, a conditional rule) is `unread`: an icon in that colour stops the tool.
function brandColours(html, theme) {
  const best = {}, unread = {}; let order = 0;
  const declarations = body => cssSplit(body, ';').map(d => d.match(/^\s*--([\w-]+)\s*:([\s\S]*)$/)).filter(Boolean)
    .map(([, name, raw]) => ({ name, value: raw.replace(/!\s*important\s*$/i, '').trim(), important: /!\s*important\s*$/i.test(raw) }));
  // may this selector match the root element? Its last compound names :root or html, or is too general to tell.
  const rootLike = s => { const last = cssSplit(s.replace(/[>+~]/g, ' '), ' ').filter(p => p.trim()).pop() || '';
    return /(^|[^\w-])(:root|html)(?![\w-])/i.test(last) || /^(\*|:where\(|:is\(|:not\()/i.test(last.trim()); };
  const above = (a, b) => { for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return true; };
  const read = (css, condition) => {
    for (const rule of cssSplit(noComments(css), '}')) {
      const open = rule.indexOf('{'); if (open < 0) continue;
      const prelude = rule.slice(0, open).trim(), body = rule.slice(open + 1, rule.lastIndexOf('}'));
      if (prelude.startsWith('@')) { if (!/^@media\s+print$/i.test(prelude)) read(body, condition || prelude); continue; }
      const selectors = cssSplit(prelude, ',').map(s => s.trim());
      const weight = Math.max(...selectors.map(s => /^:root$/i.test(s) ? 2 : /^html$/i.test(s) ? 1 : 0));
      for (const d of declarations(body)) {
        if (condition || !weight) { if (selectors.some(rootLike)) unread[d.name] = condition ? `${condition} { ${prelude} }` : prelude; continue; }
        const rank = [d.important ? 1 : 0, weight, ++order];
        if (!best[d.name] || above(rank, best[d.name].rank)) best[d.name] = { value: d.value, rank };
      }
    }
  };
  read(asset('default.css')); read(zone(html, 'charte') || '');
  const themes = JSON.parse(asset('themes.json'));
  if (theme && Object.hasOwn(themes, theme)) for (const [name, value] of Object.entries(themes[theme])) if (!best[name]?.rank[0]) best[name] = { value, rank: [0, 3, ++order] };
  return { tokens: Object.fromEntries(Object.entries(best).map(([name, b]) => [name, b.value])), unread };
}
const attrText = v => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
// Returns the deck with every <img data-icon> replaced by the picture it names. `added` tells
// whether the deck gained an icon, for the licence notice that inject asks of the engine.
function withIcons(html, report = {}) {
  if (!/\bdata-icon\b/i.test(html)) return html;
  const { images, deck, engine } = iconImages(html);
  if (!images.length) return html;
  const set = JSON.parse(asset('icons.json')), { tokens: colours, unread } = brandColours(html, deck['data-theme']);
  const assets = JSON.parse(zone(html, 'assets') || '{}');
  const picture = (name, stroke) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${set[name]}</svg>`;
  // An asset under an icon's id is redrawn when it is that icon in another colour; anything else is
  // the user's own picture, and the icon takes the next free id instead.
  const isIcon = (a, name) => { if (a?.type !== 'image/svg+xml' || typeof a.data !== 'string') return false;
    const svg = Buffer.from(a.data, 'base64').toString(), stroke = (svg.match(/^<svg [^>]*? stroke="([^"<>]*)"/) || [])[1];
    return stroke !== undefined && svg === picture(name, stroke); };
  let out = html;
  for (const { start, end, attrs } of images.sort((a, b) => b.start - a.start)) {
    const get = k => attrs.find(a => a.name === k)?.value;
    const value = get('data-icon');
    const [name, colour = 'acc', ...rest] = value.trim().split(/\s+/);
    if (!Object.hasOwn(set, name)) {
      const close = Object.keys(set).filter(k => k.split('-').some(w => name.split('-').includes(w)));
      die(`Unknown icon "${name}"${close.length ? ' (close names: ' + close.slice(0, 8).join(', ') + ')' : ''}. List: deck.mjs icons`);
    }
    if (rest.length || !ICON_COLOURS.includes(colour)) die(`Icon "${value}": the colour is one of ${ICON_COLOURS.join(', ')}`);
    if (Object.hasOwn(unread, colour)) die(`Icon "${value}": the branding sets --${colour} in a rule the tool does not weigh (${unread[colour]}). Declare the colour on :root alone`);
    const stroke = colours[colour];
    if (!stroke || !PLAIN_COLOUR.test(stroke)) die(`Icon "${value}": the branding gives no plain colour for --${colour} (a hex, rgb(), hsl() or named colour on :root; var() and color-mix() are not read)`);
    let id = `icon-${name}-${colour}`;
    for (let n = 2; Object.hasOwn(assets, id) && !isIcon(assets[id], name); n++) id = `icon-${name}-${colour}-${n}`;
    assets[id] = { type: 'image/svg+xml', data: Buffer.from(picture(name, stroke)).toString('base64') };
    const kept = attrs.filter(a => !['data-icon', 'data-asset', 'src'].includes(a.name) && !(a.name === 'alt' && !a.value.trim()))
      .map(a => a.name === 'class' ? { name: 'class', value: a.value.split(/\s+/).includes('icon') ? a.value : (a.value.trim() + ' icon').trim() } : a);
    if (!kept.some(a => a.name === 'class')) kept.push({ name: 'class', value: 'icon' });
    if (!kept.some(a => a.name === 'alt')) kept.push({ name: 'alt', value: `${name.replace(/-/g, ' ')} icon` });
    kept.push({ name: 'data-asset', value: id });
    out = out.slice(0, start) + '<img' + kept.map(a => ` ${a.name}="${attrText(a.value)}"`).join('') + '>' + out.slice(end);
  }
  report.added = true; report.engine = engine;
  return setZone(out, 'assets', JSON.stringify(assets).replace(/</g, '\\u003c'));
}

const cmds = {
  icons() { console.log(Object.keys(JSON.parse(asset('icons.json'))).join(' ')); },

  new() {
    if (!file) die('Missing deck path');
    if (fs.existsSync(file) && !A.force) die(`${file} already exists (add --force to overwrite)`);
    const title = A.title || path.basename(file, '.html');
    const content = A.content ? read(A.content) : '<section class="slide" id="s01" data-layout="cover">\n  <p class="kicker">Short title</p>\n  <h1>Document message title</h1>\n</section>';
    let html = asset('template.html');
    const rep = { TITLE: esc(title), FOOTER: esc(A.footer || ''), CHARTE: A.charte ? read(A.charte) : asset('default.css'),
      THEME: asset('theme.css'), ENGINE: asset('engine.js'), CONTENT: content.trim() };
    html = withIcons(html.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in rep ? rep[k] : m)));
    preflight(html);
    fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
    fs.writeFileSync(file, html);
    console.log(`Created: ${file} (engine ${VERSION})`);
  },

  extract() {
    if (!file) die('Missing deck path');
    const html = read(file);
    preflight(html);
    const out = A.out || file.replace(/\.html$/, '') + '.extract';
    fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
    let main = zone(html, 'main');
    if (main === null) die('Zone <main id="deck"> not found');
    main = main.replace(/\s*<svg\b[^>]*\bclass="render"[\s\S]*?<\/svg>/g, '');
    const assets = JSON.parse(zone(html, 'assets') || '{}');
    const written = [];
    for (const [id, a] of Object.entries(assets)) {
      if (!a.data) continue;
      const ext = (a.type || 'image/png').split('/')[1].replace('jpeg', 'jpg').replace('svg+xml', 'svg');
      const f = path.join(out, 'assets', `${id}.${ext}`);
      fs.writeFileSync(f, Buffer.from(a.data, 'base64'));
      written.push(f);
    }
    const head = `<!-- Content zone of ${path.basename(file)} (engine ${zone(html, 'engine') ? 'present' : 'absent'}).\n` +
      `     Cached chart SVGs and base64 images removed; images in ${path.join(out, 'assets')}.\n` +
      `     After editing: node deck.mjs inject ${file} ${path.join(out, 'content.html')} -->\n`;
    fs.writeFileSync(path.join(out, 'content.html'), head + main.trim() + '\n');
    console.log(`Content: ${path.join(out, 'content.html')}`);
    written.forEach(f => console.log(`Image : ${f}`));
  },

  inject() {
    if (!file || !second) die('usage : inject <deck.html> <content.html>');
    const html = read(file);
    let content = read(second).replace(/^<!--[\s\S]*?-->\s*/, '');
    // Keep a chart's cached SVG when its identifier and data are unchanged.
    const old = zone(html, 'main') || '';
    const caches = {};
    for (const m of old.matchAll(/<figure\b[^>]*data-id="([^"]+)"[^>]*>([\s\S]*?)<\/figure>/g)) {
      const json = (m[2].match(/<script type="application\/json">([\s\S]*?)<\/script>/) || [])[1];
      const svg = (m[2].match(/<svg\b[^>]*\bclass="render"[\s\S]*?<\/svg>/) || [])[0];
      if (json && svg) caches[m[1]] = { json: json.trim(), svg };
    }
    let kept = 0;
    content = content.replace(/(<figure\b[^>]*data-id="([^"]+)"[^>]*>)([\s\S]*?)(<\/figure>)/g, (all, open, id, inner, close) => {
      const json = (inner.match(/<script type="application\/json">([\s\S]*?)<\/script>/) || [])[1];
      const c = caches[id];
      if (c && json && json.trim() === c.json && !/<svg\b[^>]*\bclass="render"/.test(inner)) { kept++; return open + inner.replace(/\s*$/, '') + '\n    ' + c.svg + '\n  ' + close; }
      return all;
    });
    const icons = {};
    const next = withIcons(setZone(html, 'main', '\n' + content.trim() + '\n'), icons);
    // The engine carries the licence notices of what a deck embeds: an engine from before the icons does not carry theirs.
    if (icons.added && !icons.engine.includes(ICON_NOTICE)) die(`This deck's engine is older than the icons and does not carry their licence notice. Run first: deck.mjs upgrade ${file}`);
    preflight(next);
    fs.writeFileSync(file, next);
    console.log(`Content injected into ${file} (${kept} SVG caches preserved). Run pack to recalculate the others.`);
  },

  async pack() {
    if (!file) die('Missing deck path');
    const out = A.out || file;
    let html = read(file);
    if (A.charte) html = setZone(html, 'charte', '\n' + read(A.charte) + '\n');
    html = withOffline(html, A.offline ? true : undefined);
    preflight(html);
    fs.mkdirSync(path.dirname(path.resolve(out)), {recursive:true});
    const staging = fs.mkdtempSync(path.join(path.dirname(path.resolve(out)), '.pack-'));
    let opened;
    let pdfStage;
    try {
      const temp = path.join(staging,'deck.html');fs.writeFileSync(temp,html);
      opened = await openDeck(temp);
      const {page,errors} = opened;
      const ok = await page.evaluate(() => window.deckEngine.ready);
      if (await page.locator('figure.chart').count() && !ok) throw new Error('ECharts unavailable: SVG caches were not recalculated');
      const invalid = await page.evaluate(() => window.deckEngine.validateCharts().flatMap(c => c.errors));
      if (errors.length || invalid.length) throw new Error([...errors,...invalid].join('\n'));
      const serialized = await page.evaluate(() => window.deckEngine.serialize());
      preflight(serialized);
      fs.writeFileSync(temp,serialized);
      if (A.pdf) {
        fs.mkdirSync(path.dirname(path.resolve(A.pdf)),{recursive:true});
        pdfStage=fs.mkdtempSync(path.join(path.dirname(path.resolve(A.pdf)),'.pdf-'));
        await pdf(page,path.join(pdfStage,'deck.pdf'));
      }
      fs.renameSync(temp,out);
      if (pdfStage) fs.renameSync(path.join(pdfStage,'deck.pdf'),A.pdf);
    } finally {
      await opened?.browser.close();
      fs.rmSync(staging,{recursive:true,force:true});
      if (pdfStage) fs.rmSync(pdfStage,{recursive:true,force:true});
    }
    const kb = (fs.statSync(out).size / 1024).toFixed(0);
    console.log(`Packed: ${out} (${kb} KB${A.offline ? ', ECharts embedded' : ''})${A.pdf ? ' ; PDF : ' + A.pdf : ''}`);
  },

  upgrade() {
    if (!file) die('Missing deck path');
    const html=read(file);preflight(html);
    const next=upgrade(html,{charte:A.charte,theme:!!A.theme});preflight(next);
    const out=A.out || file;
    fs.mkdirSync(path.dirname(path.resolve(out)),{recursive:true});
    if (path.resolve(out) === path.resolve(file)) {
      const backup=fs.existsSync(file+'.bak') ? file+'.bak-'+Date.now() : file+'.bak';
      fs.writeFileSync(backup,html,{flag:'wx'});
      console.log('Backup: '+backup);
    }
    const dir=fs.mkdtempSync(path.join(path.dirname(path.resolve(out)),'.upgrade-'));
    try { const tmp=path.join(dir,'deck.html');fs.writeFileSync(tmp,next);fs.renameSync(tmp,out); }
    finally { fs.rmSync(dir,{recursive:true,force:true}); }
    console.log(`Engine updated: ${out} (${VERSION}${A.theme ? ', theme updated' : ', theme preserved'})`);
  },

  async pdf() {
    if (!file) die('Missing deck path');
    const target = second || file.replace(/\.html$/, '.pdf');
    const { browser, page } = await openDeck(file);
    try { await pdf(page, target); }
    finally { await browser.close(); }
    console.log(`PDF : ${target}`);
  },

  async 'add-image'() {
    if (!file || !second) die('usage : add-image <deck.html> <image> [--id a1]');
    const html = read(file);
    const assets = JSON.parse(zone(html, 'assets') || '{}');
    const ext = path.extname(second).slice(1).toLowerCase();
    const type = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', gif: 'image/gif' }[ext];
    if (!type) die('Unsupported image format: ' + ext);
    let id = A.id;
    if (!id) { let n = 1; while (assets['a' + n]) n++; id = 'a' + n; }
    let buf = fs.readFileSync(second), t = type;
    // Recompress when sharp is available: at most 1,600 px wide, WebP quality 82.
    if (type !== 'image/svg+xml' && !A.raw) {
      try {
        const mod = await importAny('sharp');
        if (!mod) throw new Error('sharp absent');
        const sharp = mod.default || mod;
        buf = await sharp(buf).resize({ width: Number(A.width) || 1600, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
        t = 'image/webp';
      } catch (e) { /* sharp missing: keep the image as is */ }
    }
    assets[id] = { type: t, data: buf.toString('base64') };
    const next=setZone(html, 'assets', JSON.stringify(assets).replace(/</g,'\\u003c'));preflight(next);
    fs.writeFileSync(file, next);
    console.log(`Image added: ${id} — use as: <img data-asset="${id}" alt="description">`);
  }
};

async function pdf(page, target) {
  await page.emulateMedia({ media: 'print' });
  await page.pdf({ path: target, width: '1280px', height: '720px', printBackground: true, preferCSSPageSize: true });
}

if (!cmds[cmd]) {
  console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 11).join('\n').replace(/^\/\/ ?/gm, ''));
  process.exit(cmd ? 1 : 0);
}
try { await cmds[cmd](); }
catch(e) { console.error('Error: '+e.message); process.exitCode=1; }
