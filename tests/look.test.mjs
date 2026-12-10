// Deck theme and font (TH02) in a headless browser: the document-settings panel applies a built-in
// charte and a body font as main#deck attributes, undo and redo restore them, charts and thumbnails
// follow, the saved file carries the attributes but no shell state, drafts and print keep them.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { ASSETS, asset, setZone, zone } from '../plugin/skills/html-slides/tools/lib.mjs';
import { CHARTES } from '../packages/shared/themes/chartes.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
fs.mkdirSync(path.join(root, 'work'), { recursive: true });
const dir = fs.mkdtempSync(path.join(root, 'work/look-'));
const deck = path.join(dir, 'garden.html');
const original = setZone(fs.readFileSync(path.join(root, 'plugin/skills/html-slides/examples/community-garden.html'), 'utf8'), 'engine', asset('engine.js'));
let browser;
before(async () => { fs.writeFileSync(deck, original); browser = await chromium.launch(); });
after(async () => { await browser?.close(); fs.rmSync(dir, { recursive: true, force: true }); });

async function open(t, file = deck, { edit = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, acceptDownloads: true });
  t.after(() => ctx.close());
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  t.after(() => assert.deepEqual(errors, [], 'no JavaScript error'));
  await page.route(/echarts@[^/]+\/dist\/echarts(\.min)?\.js/, r => r.fulfill({ path: path.join(ASSETS, 'echarts.min.js'),
    contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } }));
  await page.goto(pathToFileURL(file).href);
  await page.waitForFunction(() => window.deckEngine);
  await page.evaluate(() => window.deckEngine.ready);
  if (edit) await page.keyboard.press('e');
  return page;
}
const panel = page => page.getByRole('region', { name: 'Document settings' });
const choose = async (page, group, name) => panel(page).getByRole('radiogroup', { name: group }).getByRole('radio', { name, exact: true }).click();
// What the deck looks like: attributes, tokens where slides and thumbnails read them, fonts, chart colours.
const looks = page => page.evaluate(() => {
  const css = (el, p) => getComputedStyle(el).getPropertyValue(p).trim();
  const deck = document.getElementById('deck'), chart = document.querySelector('#s04 > figure.chart .hs-plot svg');
  const thumb = document.querySelector('.hs-mini > .slide');
  return { theme: deck.dataset.theme ?? null, font: deck.dataset.font ?? null, root: document.documentElement.dataset.theme ?? null,
    acc: css(document.querySelector('#s04'), '--acc'), thumb: thumb ? css(thumb, '--acc') : null,
    body: css(document.querySelector('#s05 > .body'), 'font-family'), title: css(document.querySelector('#s05 > h1'), 'font-family'),
    chart: chart ? chart.innerHTML : '', charte: document.getElementById('charte').textContent };
});
const has = (svg, hex) => svg.toLowerCase().includes(hex.toLowerCase());

test('the settings bar opens document settings; a theme and a font apply, undo and redo restore them', async t => {
  const p = await open(t);
  const before = await looks(p);
  assert.equal(before.theme, null);
  assert.equal(before.acc, CHARTES.blue.acc);
  await p.locator('.hs-float').getByRole('button', { name: 'Theme & font' }).click();
  await assert.doesNotReject(panel(p).waitFor());
  assert.equal(await p.evaluate(() => document.activeElement.textContent), 'Document settings', 'the panel takes focus on its heading');
  assert.equal(await panel(p).getByRole('radio', { name: /Document charte/ }).getAttribute('aria-checked'), 'true');

  await choose(p, 'Theme', 'Red');
  let now = await looks(p);
  assert.equal(now.theme, 'red');
  assert.equal(now.root, 'red', 'the theme is mirrored on the root element');
  assert.equal(now.acc, CHARTES.red.acc, 'slides take the red charte');
  assert.equal(now.thumb, CHARTES.red.acc, 'thumbnails follow');
  assert.ok(has(now.chart, CHARTES.red.acc) && !has(now.chart, CHARTES.blue.acc), 'charts are redrawn in the theme colours');
  assert.equal(now.charte, before.charte, 'style#charte is never rewritten');

  await choose(p, 'Document font', 'Georgia');
  now = await looks(p);
  assert.equal(now.font, 'georgia');
  assert.match(now.body, /^Georgia/, 'the body takes the font');
  assert.equal(now.title, before.title, 'titles keep the charte font');
  assert.match(now.chart, /Georgia/, 'chart text takes the body font');

  await p.keyboard.press('Control+z');
  now = await looks(p);
  assert.equal(now.font, null, 'undo removes the font');
  assert.equal(now.theme, 'red');
  assert.equal(now.body, before.body);
  assert.equal(await panel(p).getByRole('radio', { name: /Charte font/ }).getAttribute('aria-checked'), 'true', 'the open panel follows undo');
  await p.keyboard.press('Control+z');
  now = await looks(p);
  assert.equal(now.theme, null, 'undo restores the document charte');
  assert.equal(now.root, null);
  assert.equal(now.acc, CHARTES.blue.acc);
  assert.ok(has(now.chart, CHARTES.blue.acc) && !has(now.chart, CHARTES.red.acc), 'charts go back to the document colours');
  await p.keyboard.press('Control+Shift+z');
  assert.equal((await looks(p)).theme, 'red', 'redo applies the theme again');
  assert.equal(await panel(p).getByRole('radio', { name: /Red/ }).getAttribute('aria-checked'), 'true');

  await choose(p, 'Theme', 'Document charte');
  assert.equal((await looks(p)).theme, null, '"Document charte" removes the attribute');
  assert.doesNotMatch(await p.evaluate(() => window.deckEngine.serialize()), /<main[^>]*data-theme/);
  await p.keyboard.press('Escape');
  assert.equal(await panel(p).count(), 0, 'Escape closes the panel');
  assert.equal(await p.evaluate(() => document.activeElement.textContent.trim()), 'Theme & font', 'focus returns to its button');
});

test('File › Document settings… opens the panel; leaving edit mode closes it and hides the button', async t => {
  const p = await open(t);
  await p.getByRole('menubar').getByRole('menuitem', { name: 'File', exact: true }).click();
  await p.locator('.sh-pop [role=menuitem]').filter({ hasText: 'Document settings…' }).click();
  await panel(p).waitFor();
  await panel(p).getByRole('button', { name: 'Footer…' }).click();
  assert.equal(await p.locator('.hs-panel h2').textContent(), 'Footer', 'the panel opens the footer settings');
  await p.locator('.hs-panel input').first().fill('Garden footer');
  await p.locator('.hs-panel button', { hasText: 'Apply' }).click();
  assert.match(await panel(p).locator('.hs-footer-line').textContent(), /Garden footer/);
  await p.keyboard.press('e');
  assert.equal(await panel(p).count(), 0);
  assert.equal(await p.locator('.hs-float').getByRole('button', { name: 'Theme & font' }).isVisible(), false);
});

test('undoing a theme keeps the slides and the current slide', async t => {
  const p = await open(t);
  await p.locator('#s04').scrollIntoViewIfNeeded();
  await p.locator('#s04 > h1').click();
  await p.keyboard.press('Escape');
  await p.evaluate(() => { window.__s04 = document.getElementById('s04'); });
  await p.locator('.hs-float').getByRole('button', { name: 'Theme & font' }).click();
  await choose(p, 'Theme', 'Red');
  await p.evaluate(() => window.deckEngine.serialize()); // saving refreshes the chart previews in the page
  await p.keyboard.press('Control+z');
  await p.keyboard.press('Control+Shift+z');
  await p.keyboard.press('Control+z');
  assert.equal(await p.evaluate(() => window.__s04 === document.getElementById('s04')), true, 'the slide elements are kept');
  assert.equal(await p.locator('.hs-float .sh-finfo').textContent(), 'Slide 4 of 9');
  assert.equal(await p.locator('.hs-thumb.on .hs-num').textContent(), '4');
  await p.keyboard.press('Escape');
  await p.getByRole('toolbar', { name: 'Slide and selection' }).getByRole('button', { name: 'Duplicate slide', exact: true }).click();
  assert.equal(await p.evaluate(() => document.getElementById('s04').nextElementSibling.querySelector('h1').textContent === document.querySelector('#s04 > h1').textContent), true,
    'slide commands still act on the current slide');
  await p.keyboard.press('Control+z');
  assert.match(await p.locator('.hs-float .sh-finfo').textContent(), /^Slide \d of 9$/, 'undoing the duplicate (the current slide) makes a remaining slide current');
  // a structural deck change (the footer hidden on slide 4) replaces the slides on undo
  await p.locator('#s04 > h1').click();
  await p.keyboard.press('Escape');
  await p.getByRole('toolbar', { name: 'Slide and selection' }).getByRole('button', { name: 'Footer', exact: true }).click();
  await p.locator('.hs-panel input[type=checkbox]').check();
  await p.locator('.hs-panel button', { hasText: 'Apply' }).click();
  await p.keyboard.press('Control+z');
  assert.equal(await p.evaluate(() => window.__s04 !== document.getElementById('s04') && !document.getElementById('s04').hasAttribute('data-nofoot')), true);
  assert.equal(await p.locator('.hs-float .sh-finfo').textContent(), 'Slide 4 of 9', 'undoing a structural change finds the current slide again');
  assert.equal(await p.locator('.hs-thumb.on .hs-num').textContent(), '4');
});

test('toolbar Undo after a theme change first commits the text being typed', async t => {
  const p = await open(t);
  await p.locator('.hs-float').getByRole('button', { name: 'Theme & font' }).click();
  await choose(p, 'Theme', 'Green');
  await p.keyboard.press('Escape');
  await p.locator('#s02').scrollIntoViewIfNeeded();
  await p.locator('#s02 > .body').dblclick();
  await p.keyboard.type('XYZ');
  await p.getByRole('toolbar', { name: 'Slide and selection' }).getByRole('button', { name: 'Undo', exact: true }).click();
  const now = await looks(p);
  assert.equal(now.theme, 'green', 'the theme is kept');
  assert.equal(await p.locator('#s02 > .body').textContent().then(x => x.includes('XYZ')), false, 'the typing is undone');
  await p.getByRole('toolbar', { name: 'Slide and selection' }).getByRole('button', { name: 'Undo', exact: true }).click();
  assert.equal((await looks(p)).theme, null, 'the next undo removes the theme');
});

test('a charte title font stays on titles whatever the body font', async t => {
  const file = path.join(dir, 'title-font.html');
  fs.writeFileSync(file, setZone(original, 'charte', zone(original, 'charte').replace('--font:Arial, Helvetica, sans-serif;', '--font:Arial, Helvetica, sans-serif;--title-font:Georgia, serif;')));
  const p = await open(t, file);
  assert.match((await looks(p)).title, /^Georgia/, 'titles use --title-font');
  await p.locator('.hs-float').getByRole('button', { name: 'Theme & font' }).click();
  await choose(p, 'Document font', 'Verdana');
  let now = await looks(p);
  assert.match(now.body, /^Verdana/);
  assert.match(now.title, /^Georgia/, 'a body font leaves titles alone');
  await choose(p, 'Document font', 'Charte font');
  now = await looks(p);
  assert.match(now.body, /^Arial/);
  assert.match(now.title, /^Georgia/);
});

// Blocks are set apart by their fill, not by an accent rule (owner's decision of 9 December 2026): cards, callouts and
// boxes have rounded corners and no coloured edge, and a charte squares them with --radius:0.
const blocks = page => page.evaluate(() => {
  const slide = document.querySelector('#deck > .slide:not([data-layout="cover"])'), end = document.querySelector('#deck > .slide[data-layout="end"]:not([data-detached])');
  const acc = (() => { const d = document.createElement('i'); d.style.color = 'var(--acc)'; slide.append(d); const v = getComputedStyle(d).color; d.remove(); return v; })();
  // Every leaf the html names with data-t: its four corner radii and its four edges ("width colour").
  const read = html => {
    slide.insertAdjacentHTML('beforeend', html);
    const el = slide.lastElementChild;
    const out = [...(el.matches('[data-t]') ? [el] : []), ...el.querySelectorAll('[data-t]')].map(leaf => {
      const c = getComputedStyle(leaf);
      return { radii: ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map(k => c[`border${k}Radius`]),
        edges: ['Top', 'Right', 'Bottom', 'Left'].map(k => `${c[`border${k}Width`]} ${c[`border${k}Color`]}`), h3: leaf.querySelector('h3') && getComputedStyle(leaf.querySelector('h3')).fontSize };
    });
    el.remove();
    return out;
  };
  const title = end.querySelector('h1'), box = end.getBoundingClientRect();
  return { acc, end: { rule: getComputedStyle(title, '::before').content, top: Math.round((title.getBoundingClientRect().top - box.top) / (box.width / 1280)) },
    filled: read('<div class="cards cols-2"><div class="card" data-t><h3>T</h3>A</div><div class="card n" data-t>B</div></div>')
      .concat(read('<div class="callout" data-t>A</div>'), read('<div class="box bg-tint" data-t><h3>T</h3>A</div>'), read('<div class="box bg-acc" data-t>A</div>'),
        read('<div class="matrix"><div class="q" data-t>A</div><div class="q on" data-t>B</div><div class="q" data-t>C</div><div class="q" data-t>D</div></div>'), ...['tint', 'lig', 'mid', 'acc', 'alert', 'dark'].map(k => read(`<p class="body bg-${k}" data-t>A</p>`)).flat()),
    outlined: read('<div class="box" data-t>A</div>'), large: read('<div class="card fs-l" data-t><h3>T</h3>A</div>').concat(read('<div class="box fs-l" data-t><h3>T</h3>A</div>')) };
});
test('cards, callouts, boxes, matrix cells and filled text have rounded corners and no accent rule; --radius:0 squares them', async t => {
  // The example deck keeps the theme it was built with: give it the current one, as `deck.mjs new` does.
  const current = setZone(original, 'theme', '\n' + asset('theme.css') + '\n');
  const file = path.join(dir, 'blocks.html');
  fs.writeFileSync(file, current);
  const round = await blocks(await open(t, file, { edit: false }));
  assert.equal(round.filled.length, 15);
  for (const b of [...round.filled, ...round.outlined]) assert.deepEqual(b.radii, ['10px', '10px', '10px', '10px']);
  // A filled block may carry a border of its own fill all round (.box), never a rule along one edge.
  for (const b of round.filled) assert.ok(b.edges.every(e => e.startsWith('0px')) || b.edges.every(e => e === b.edges[0]), `no rule along one edge: ${b.edges}`);
  for (const b of round.filled.slice(0, 3)) assert.ok(b.edges.every(e => e.startsWith('0px')), `cards and callouts have no border: ${b.edges}`);
  assert.ok(round.outlined[0].edges.every(e => e.startsWith('1px') && !e.endsWith(round.acc)), 'an outlined box keeps its neutral border');
  assert.deepEqual([round.filled[0].h3, round.filled[3].h3, ...round.large.map(b => b.h3)], ['17.5px', '17px', '21.5px', '21px'], 'a block heading stays above the text of its block, also when the block takes fs-l');
  assert.deepEqual(round.end, { rule: 'none', top: 288 }, 'no rule above the closing title, which ends at y 340 whatever its number of lines');
  fs.writeFileSync(file, setZone(current, 'charte', zone(current, 'charte') + '\n:root{--radius:0}\n'));
  const square = await blocks(await open(t, file, { edit: false }));
  for (const b of [...square.filled, ...square.outlined]) assert.deepEqual(b.radii, ['0px', '0px', '0px', '0px']);
});

// Blocks read at 16 px, a row of cards keeps the page's 24 px gap and fills its frame, and an icon stands alone or on a
// badge (ADR-018). The deck is built by the tool, so it carries the current theme.
test('blocks read at 16 px, a row of cards fills its frame with 24 px gaps, and an icon stands alone or on a badge', async t => {
  const content = path.join(dir, 'defaults-content.html'), file = path.join(dir, 'defaults.html');
  fs.writeFileSync(content, `<section class="slide" id="s01" data-layout="default" data-detached>
    <h1 style="--x:64;--y:84;--w:1080;--h:80">Short title</h1>
    <div class="cards cols-2" style="--x:64;--y:192;--w:1152;--h:300"><div class="card"><img data-icon="target bg" class="bg-acc"><h3>A</h3>Text<p class="kpi sm">4<small>label</small></p></div><div class="card">B</div></div>
    <div class="box bg-acc" style="--x:64;--y:416;--w:564;--h:120"><p class="kpi sm">7<small>label</small></p><p>After</p></div>
    <div class="callout" style="--x:652;--y:416;--w:564;--h:120">C</div>
    <img data-icon="target" style="--x:64;--y:560;--w:72;--h:72">
    <img data-icon="target bg" class="bg-dark" style="--x:160;--y:560;--w:72;--h:72">
  </section>
  <section class="slide dark" id="s02" data-layout="cover"><p class="kicker">Kicker</p><h1>Title</h1><p class="lead">Lead</p><p class="note">Note</p></section>
  <section class="slide" id="s03" data-layout="default"><h1>Short title</h1><div class="stack w-6"><p class="body">A</p><p class="body">B</p></div><img data-icon="target bg" class="bg-acc w-6"></section>
  <section class="slide dark" id="s04" data-layout="default"><h1>Short title</h1><div class="cards cols-2"><div class="card">A</div><div class="card bg-acc">B</div></div><div class="box w-6"><p class="kpi sm">4<small>label</small></p><p class="lead">Lead</p></div><p class="body bg-tint w-6">Tinted</p><div class="box w-6"><div class="bg-dark"><span class="t2" id="nested">Label</span></div></div><div class="box dark w-6"><p class="kpi sm">4<small id="legacy">label</small></p></div></section>
  <section class="slide dark" id="s05" data-layout="section"><p class="num">01</p><h1>Section</h1></section>`);
  const { spawnSync } = await import('node:child_process');
  const made = spawnSync(process.execPath, [path.join(root, 'plugin/skills/html-slides/tools/deck.mjs'), 'new', file, '--content', content], { encoding: 'utf8' });
  assert.equal(made.status, 0, made.stderr);
  const read = page => page.evaluate(() => {
    const css = (sel, p) => getComputedStyle(document.querySelector(sel))[p], box = sel => [parseFloat(css(sel, 'width')), parseFloat(css(sel, 'height'))];
    const token = name => { const d = document.createElement('i'); d.style.color = `var(--${name})`; document.querySelector('#s02').append(d); const v = getComputedStyle(d).color; d.remove(); return v; };
        return { text: ['.card', '.box', '.callout'].map(s => css('#s01 ' + s, 'fontSize')), gap: css('#s01 .cards', 'columnGap'), cardHeights: [...document.querySelectorAll('#s01 .card')].map(c => parseFloat(getComputedStyle(c).height)),
      stackGap: css('#s03 .stack', 'rowGap'), inCard: [box('#s01 .card img'), css('#s01 .card img', 'paddingTop'), css('#s01 .card img', 'borderTopLeftRadius'), css('#s01 .card img', 'objectFit')],
      alone: [box('#s01 > img:not([class*=bg-])'), css('#s01 > img:not([class*=bg-])', 'paddingTop')], badge: [box('#s01 > img.bg-dark'), css('#s01 > img.bg-dark', 'paddingTop'), css('#s01 > img.bg-dark', 'borderTopLeftRadius')],
      flow: [box('#s03 > img'), css('#s03 > img', 'paddingTop')], loaded: [...document.querySelectorAll('img.icon')].every(i => i.complete && i.naturalWidth > 0),
      kpiMargins: [css('#s01 .card .kpi', 'marginTop'), css('#s01 .box .kpi', 'marginTop'), css('#s01 .box .kpi + p', 'marginTop')],
      onFill: css('#s01 .box .kpi small', 'color') === css('#s01 .box', 'color'), lead: ['.lead', '.kicker', '.note'].every(s => css('#s02 ' + s, 'color') === token('lig')),
      darkCard: [css('#s04 .card', 'backgroundColor') !== token('tint'), css('#s04 .card', 'color') === css('#s04', 'color'), css('#s04 .card.bg-acc', 'backgroundColor') === token('acc')],
      lightOnDark: [css('#s04 .box small', 'color') === token('t2'), css('#s04 .box .lead', 'color') === token('t2'), css('#s04 .box', 'color') === token('ink'), css('#s04 .body.bg-tint', 'color') === token('ink'),
        css('#nested', 'color') === css('#s04 .box > .bg-dark', 'color'), css('#legacy', 'color') !== token('t2')],
      darkSection: [css('#s05', 'backgroundColor') === token('ink'), css('#s05 h1', 'color') === css('#s05', 'color'), css('#s05 .num', 'color') === token('lig')] };
  });
  const now = await read(await open(t, file, { edit: false }));
  assert.deepEqual(now.text, ['16px', '16px', '16px']);
  assert.equal(now.gap, '24px'); assert.equal(now.stackGap, '24px');
  assert.deepEqual(now.cardHeights, [300, 300], 'the cards fill the frame of their row');
  assert.deepEqual(now.inCard, [[48, 48], '11px', '50%', 'contain']);
  assert.deepEqual(now.alone, [[72, 72], '0px']);
  assert.deepEqual(now.badge, [[72, 72], '15.84px', '50%'], 'a badge on a detached slide pads the icon by its size');
  assert.deepEqual(now.flow, [[48, 48], '11px'], 'outside a detached slide an icon is 48 px');
  assert.ok(now.loaded, 'every icon is drawn');
  assert.deepEqual(now.kpiMargins, ['14px', '0px', '14px'], 'a key figure keeps its distance from the text around it');
  assert.ok(now.onFill, 'the label of a key figure takes the text colour of an accent fill');
  assert.ok(now.lead, 'the lead, the kicker and the note of a dark slide are legible');
  assert.deepEqual(now.darkCard, [true, true, true], 'on a dark slide a card is a panel of the dark ground under the light text, and a filled card keeps its fill');
  assert.deepEqual(now.lightOnDark, [true, true, true, true, true, true], 'a white box or a tinted block on a dark slide keeps dark text and grey labels; a dark fill inside it, and a legacy dark box, keep their light labels (review of the icons pull request)');
  assert.deepEqual(now.darkSection, [true, true, true], 'a dark section divider has a dark ground under its light title');
  const html = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(file, setZone(html, 'charte', zone(html, 'charte') + '\n:root{--radius:0}\n'));
  const square = await read(await open(t, file, { edit: false }));
  assert.deepEqual([square.inCard[2], square.badge[2]], ['0px', '0px'], 'a square branding squares the badges');
});

test('focus returns to the settings-bar button, also from the File menu and when leaving edit mode', async t => {
  const p = await open(t);
  const focused = () => p.evaluate(() => document.activeElement.getAttribute('aria-label') || document.activeElement.textContent.trim());
  await p.getByRole('menubar').getByRole('menuitem', { name: 'File', exact: true }).click();
  await p.locator('.sh-pop [role=menuitem]').filter({ hasText: 'Document settings…' }).click();
  await panel(p).waitFor();
  await p.keyboard.press('Escape');
  assert.equal(await focused(), 'Theme & font');
  await p.keyboard.press('Enter');
  await panel(p).getByRole('radio', { name: /Blue/ }).focus();
  await p.keyboard.press('e');
  assert.equal(await panel(p).count(), 0);
  assert.equal(await focused(), 'Edit', 'leaving edit mode from the panel hands focus to Edit');
});

test('a saved deck carries data-theme and data-font on main#deck but no shell state; reopening applies them', async t => {
  const p = await open(t);
  await p.locator('.hs-float').getByRole('button', { name: 'Theme & font' }).click();
  await choose(p, 'Theme', 'Green');
  await choose(p, 'Document font', 'Verdana');
  const file = path.join(dir, 'saved.html');
  await p.evaluate(() => { delete window.showSaveFilePicker; });
  const download = p.waitForEvent('download');
  await p.keyboard.press('Control+s');
  await (await download).saveAs(file);
  const html = fs.readFileSync(file, 'utf8');
  assert.match(html, /<main id="deck" data-footer="[^"]*" data-theme="green" data-font="verdana">/);
  assert.match(html, /<html lang="en">/, 'the root mirror is not saved');
  assert.equal(zone(html, 'charte'), zone(original, 'charte'), 'style#charte is unchanged');
  const body = html.slice(html.indexOf('<body'), html.indexOf('<script id="engine"'));
  assert.doesNotMatch(body, /sh-drawer|hs-drawer|sh-panel|aria-pressed|sh-drawer-open/, 'no panel markup or state');
  const cache = html.match(/<figure\b[^>]*data-type="waterfall"[\s\S]*?<svg\b[^>]*class="render"[\s\S]*?<\/svg>/)[0];
  assert.ok(has(cache, CHARTES.green.acc), 'the saved chart preview has the theme colours');

  const q = await open(t, file, { edit: false });
  const now = await looks(q);
  assert.deepEqual([now.theme, now.font, now.root, now.acc], ['green', 'verdana', 'green', CHARTES.green.acc]);
  assert.match(now.body, /^Verdana/);
  assert.equal(await q.locator('.sh-drawer:not([hidden])').count(), 0, 'reopening shows no panel');
  // print: the chrome is hidden, the slides keep the theme
  await q.emulateMedia({ media: 'print' });
  const print = await q.evaluate(() => ({ acc: getComputedStyle(document.querySelector('#s04')).getPropertyValue('--acc').trim(),
    chrome: [...document.querySelectorAll('.sh-root, .sh-drawer')].filter(el => getComputedStyle(el).display !== 'none').length }));
  assert.deepEqual(print, { acc: CHARTES.green.acc, chrome: 0 });
});

test('a draft keeps the theme and font', async t => {
  const p = await open(t);
  await p.locator('.hs-float').getByRole('button', { name: 'Theme & font' }).click();
  await choose(p, 'Theme', 'Black');
  await choose(p, 'Document font', 'Times New Roman');
  await p.reload();
  await p.waitForFunction(() => window.deckEngine);
  assert.equal((await looks(p)).theme, null, 'the file itself is unchanged');
  await p.locator('.hs-banner button', { hasText: 'Restore' }).click();
  const now = await looks(p);
  assert.deepEqual([now.theme, now.font, now.root, now.acc], ['black', 'times', 'black', CHARTES.black.acc]);
  await p.evaluate(() => localStorage.clear());
});
