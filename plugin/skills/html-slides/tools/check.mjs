#!/usr/bin/env node
// html-slides checker: renders the deck and lists the errors to fix.
//   node check.mjs <deck.html> [--shots folder] [--since before.html] [--allow e3,e7] [--json]
//   --shots writes one picture per slide and contact sheets of six slides (sheet-01.png, …).
// Exit code 1 when at least one blocking error remains.
import fs from 'node:fs';
import path from 'node:path';
import { openDeck, args } from './lib.mjs';
import { snapshot, compareSnapshots, structureProblems } from './validation.mjs';
import {CONTENT_CLASSES as CLASSES, THEMES, DECK_FONTS, attributeProblem} from './format.mjs';

const A = args(process.argv.slice(2));
const file = A._[0];
if (!file) { console.error('usage : check.mjs <deck.html> [--shots folder] [--since before.html] [--allow e3,e7] [--json]'); process.exit(2); }

const LAYOUTS = ['default', 'top-left', 'mid-left', 'section', 'quote', 'panel-14', 'panel-13', 'panel-12', 'panel-23', 'three-lines', 'cover', 'end'];

const RUNTIME = ['live', 'hs-sel', 'hs-current', 'hs-editing', 'hs-focus'];
const SHAPES = ['rect', 'round', 'ellipse', 'triangle', 'diamond', 'hexagon', 'parallelogram', 'pentagon', 'chevron', 'arrow-r', 'arrow-l', 'arrow-u', 'arrow-d'];
let opened;
try { opened = await openDeck(file); }
catch (e) {
  if (A.json) console.log(JSON.stringify(e.report || {out:[{level:'error',slide:'-',id:null,msg:e.message}],n:0},null,2));
  else console.error('ERROR:' + e.message);
  process.exit(1);
}
const { browser, page, errors: jsErrors } = opened;
const report = await page.evaluate(({ LAYOUTS, CLASSES, RUNTIME, SHAPES, THEMES, DECK_FONTS }) => {
  const out = [], attributes = [];
  const add = (level, slide, id, msg) => out.push({ level, slide, id, msg });
  // deck appearance: a built-in charte and a body font from the shared lists, or absent
  const deck = document.querySelector('main#deck');
  for (const [name, list] of [['theme', THEMES], ['font', DECK_FONTS]])
    if (deck.hasAttribute('data-' + name) && !list.includes(deck.dataset[name]))
      add('error', '-', null, `Unknown deck ${name} "${deck.dataset[name]}" (data-${name}: ${list.join(', ')}, or remove it for the charte's own)`);
  const slides = [...document.querySelectorAll('main#deck > section.slide')];
  const ids = new Set();
  slides.forEach((s, i) => {
    const sid = s.id || `#${i + 1}`;
    const layout = s.dataset.layout || 'default';
    if (!LAYOUTS.includes(layout)) add('error', sid, null, `Unknown layout "${layout}"`);
    const sr = s.getBoundingClientRect();
    const kids = [...s.children].filter(el => !el.hasAttribute('data-ui') && el.tagName !== 'ASIDE');
    const h1 = s.querySelector(':scope > h1');
    if (!h1 && !['quote'].includes(layout)) add('error', sid, null, 'Missing title (h1)');
    if (h1) {
      const lh = parseFloat(getComputedStyle(h1).lineHeight) || 40;
      const lines = Math.round(h1.getBoundingClientRect().height / lh);
      const max = ['cover', 'end'].includes(layout) ? 3 : 2;
      if (lines > max) add('error', sid, h1.dataset.id, `Title spans ${lines} lines (maximum ${max}): shorten it`);
    }
    if (layout.startsWith('panel-') && !s.hasAttribute('data-detached') && !s.querySelector(':scope > .in-panel'))
      add('warning', sid, null, 'Panel layout missing an in-panel element');
    const hasChart = !!s.querySelector(':scope > figure.chart, :scope > .stack figure.chart');
    const src = s.querySelector(':scope > .source');
    if (hasChart && (!src || !src.textContent.trim())) add('error', sid, null, 'Chart missing source: add <p class="source">');
    kids.forEach(el => {
      const id = el.dataset.id;
      if (id) { if (ids.has(id)) add('error', sid, id, 'Duplicate data-id'); ids.add(id); }
      for (const c of el.classList) if (!CLASSES.includes(c) && !RUNTIME.includes(c)) add('error', sid, id, `Class outside catalogue "${c}"`);
      if (el.matches('.shape') && !SHAPES.includes(el.dataset.shape)) add('error', sid, id, `Unknown shape "${el.dataset.shape || ''}" (data-shape: ${SHAPES.join(', ')})`);
      const st = el.getAttribute('style');
      if (st) {
        const bad = st.split(';').map(x => x.trim()).filter(Boolean).filter(x => !/^--[xywh]\s*:\s*-?\d+(\.\d+)?$/.test(x));
        if (bad.length) add('error', sid, id, `Forbidden style: ${bad.join('; ')} (only --x --y --w --h)`);
      }
      const r = el.getBoundingClientRect();
      const x = r.left - sr.left, y = r.top - sr.top;
      if (r.width && (x < -1 || y < -1 || x + r.width > 1281 || y + r.height > 721)) add('error', sid, id, 'Element outside slide');
      else if (!el.matches('.source, .cartouche, .tracker') && y + r.height > 668 && !['cover', 'end', 'section', 'quote'].includes(layout))
        add('error', sid, id, `Overflows into footer (bottom ${Math.round(y + r.height)} px, limit 668)`);
      if (el.scrollHeight > el.clientHeight + 3 && getComputedStyle(el).overflow !== 'visible' || (s.hasAttribute('data-detached') && el.scrollHeight > el.clientHeight + 3 && !el.matches('figure')))
        add('error', sid, id, 'Text overflows its frame: shorten text or enlarge the frame');
    });
    kids.forEach(el => el.querySelectorAll('*').forEach(d => {
      if (d.closest('figure.chart > svg, figure.chart > [data-ui]') || d.matches('script')) return;
      if (d.hasAttribute('style')) add('error', sid, el.dataset.id, `Forbidden inline text style (<${d.tagName.toLowerCase()} style="…">): use theme classes`);
      if (d.tagName === 'FONT') add('error', sid, el.dataset.id, 'Forbidden <font> tag: use <span class="c-…">');
      if (d.tagName === 'SPAN') for (const c of d.classList) if (!/^(c-(ink|acc|mid|alert|t2|bg)|hl|neg|t2)$/.test(c)) add('error', sid, el.dataset.id, `Text class outside theme "${c}"`);
    }));
    // merged cells: whole spans that stay inside the table and do not overlap; rows of equal width
    kids.forEach(el => [...(el.matches('table') ? [el] : []), ...el.querySelectorAll('table')].forEach(t => {
      // a cell spans rows of its own row group (thead, tbody, tfoot) only
      const rows = [...t.rows], taken = rows.map(() => []), problems = new Set(), end = [];
      for (let r = rows.length - 1; r >= 0; r--) end[r] = rows[r + 1]?.parentNode === rows[r].parentNode ? end[r + 1] : r + 1;
      rows.forEach((tr, r) => {
        let c = 0;
        for (const cell of tr.cells) {
          for (const name of ['colspan', 'rowspan']) {
            const v = cell.getAttribute(name);
            if (v !== null && !/^\s*[1-9]\d*\s*$/.test(v)) problems.add(`Invalid ${name}="${v}": use a whole number from 1`);
          }
          while (taken[r][c]) c++;
          const rs = cell.rowSpan || end[r] - r;
          if (r + rs > end[r]) problems.add(`Merged cell "${cell.textContent.trim().slice(0, 30)}" extends past the last row of its table section (rowspan ${rs})`);
          for (let i = r; i < Math.min(r + rs, end[r]); i++) for (let j = c; j < c + cell.colSpan; j++) {
            if (taken[i][j]) problems.add(`Merged cells overlap in row ${i + 1}, column ${j + 1}`);
            taken[i][j] = true;
          }
          c += cell.colSpan;
        }
      });
      const widths = taken.map(row => row.length);
      // column widths: one colgroup first, one col per column, data-width a whole percentage
      const groups = [...t.children].filter(k => k.localName === 'colgroup'), group = groups[0];
      if (groups.length > 1 || (group && t.firstElementChild !== group)) problems.add('A table holds at most one colgroup, before its rows');
      if (group) {
        if (group.attributes.length) problems.add('Attributes on <colgroup>');
        for (const col of group.children) {
          if (col.localName !== 'col') { problems.add(`<${col.localName}> in <colgroup>`); continue; }
          for (const a of col.attributes)
            if (a.name !== 'data-width') problems.add(`Attribute ${a.name} on <col> (only data-width)`);
            else if (!/^([1-9]\d?|100)$/.test(a.value)) problems.add(`Column data-width is a whole percentage 1–100, not "${a.value}"`);
        }
        const n = Math.max(0, ...widths);
        if (group.children.length !== n) problems.add(`${group.children.length} <col> for a table of ${n} columns`);
      }
      problems.forEach(m => add('error', sid, el.dataset.id, m));
      if (new Set(widths).size > 1) add('warning', sid, el.dataset.id, `Table rows cover different numbers of columns (${widths.join(', ')}): add cells or adjust colspan`);
    }));
    // safety: content must never be able to run code when the file is opened
    [s, ...s.querySelectorAll('*')].forEach(d => {
      if (d.closest('[data-ui]')) return;
      // checked in Node with the shared rules of the inert preflight (format.mjs)
      for (const a of d.attributes) attributes.push({ slide: sid, id: d.dataset.id || null, name: a.name, value: a.value,
        html: d.namespaceURI === 'http://www.w3.org/1999/xhtml' });
      if (d.matches('iframe, object, embed, frame')) add('error', sid, d.dataset.id || null, `Forbidden tag <${d.tagName.toLowerCase()}>`);
      if (d.matches('script') && !(d.getAttribute('type') === 'application/json' && d.parentElement.matches('figure.chart')))
        add('error', sid, d.closest('[data-id]')?.dataset.id || null, 'Scripts in content must contain chart JSON only');
    });
    s.querySelectorAll('img').forEach(img => {
      if (!img.getAttribute('alt')) add('error', sid, img.dataset.id || null, 'Image missing alt text');
      if (img.dataset.asset && !img.getAttribute('src')) add('error', sid, img.dataset.id || null, `Asset "${img.dataset.asset}" missing from assets`);
    });
    // composition of a content slide: notices, never blocking. They name what the eye catches first
    // (an empty part of the page, a filled frame that is mostly empty, edges that almost align, unequal
    // gaps along a row), so that the visual review starts from them.
    if (layout === 'default') {
      const frames = kids.filter(el => !el.matches('.tracker, .sticker, .source, .cartouche, h1')).map(el => {
        const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
        const range = document.createRange(); range.selectNodeContents(el);
        const ink = range.getBoundingClientRect();
        const solid = el.matches('figure, img, table, .shape') || !/^(rgba\(0, 0, 0, 0\)|transparent)$/.test(cs.backgroundColor) || parseFloat(cs.borderTopWidth) > 0;
        return { id: el.dataset.id, el, solid, x: r.left - sr.left, y: r.top - sr.top, w: r.width, h: r.height,
          inkBottom: ink.height ? ink.bottom - sr.top : r.bottom - sr.top };
      }).filter(f => f.w > 0 && f.h > 0);
      const px = v => Math.round(v);
      if (frames.length) {
        const bottom = Math.max(...frames.map(f => f.solid ? f.y + f.h : Math.min(f.y + f.h, f.inkBottom)));
        const right = Math.max(...frames.map(f => f.x + f.w));
        if (bottom < 558) add('notice', sid, null, `The content ends at y ${px(bottom)}: the page is empty below it, down to 668`);
        if (right < 1066) add('notice', sid, null, `The content ends at x ${px(right)}: the page is empty right of it, up to 1216`);
        // a filled frame whose lower quarter is empty; for a row of cards, its fullest card
        const filled = el => { const r = el.getBoundingClientRect(), range = document.createRange(); range.selectNodeContents(el);
          const ink = range.getBoundingClientRect(), used = ink.height ? ink.bottom - r.top : r.height;
          return { h: r.height, used, empty: r.height - used }; };
        for (const f of frames) {
          const blocks = f.el.matches('.cards') ? [...f.el.children].map(filled)
            : f.solid && !f.el.matches('figure, img, table, .shape, .steps, .matrix, .stack') ? [filled(f.el)] : [];
          const full = blocks.sort((a, b) => a.empty / a.h - b.empty / b.h)[0];
          if (full && full.empty > 64 && full.empty > full.h * .25)
            add('notice', sid, f.id, `The frame is ${px(full.h)} px high and its text ends after ${px(full.used)}: enlarge the text, add the evidence (a key figure, an example, a short list), or reduce the frame`);
        }
      }
      if (s.hasAttribute('data-detached')) {
        const near = [];
        for (const [name, at] of [['left', f => f.x], ['top', f => f.y], ['right', f => f.x + f.w], ['bottom', f => f.y + f.h]])
          for (let i = 0; i < frames.length; i++) for (let j = i + 1; j < frames.length; j++) {
            const d = Math.abs(at(frames[i]) - at(frames[j]));
            if (d > 1.5 && d <= 6) near.push(`${name} ${px(at(frames[i]))} and ${px(at(frames[j]))} (${frames[i].id}, ${frames[j].id})`);
          }
        if (near.length) add('notice', sid, null, `Edges almost align: ${near.slice(0, 3).join('; ')}${near.length > 3 ? `; and ${near.length - 3} more` : ''}`);
        const rows = new Map();
        for (const f of frames) { const k = `${px(f.y)} ${px(f.h)}`; rows.set(k, [...(rows.get(k) || []), f]); }
        for (const row of rows.values()) {
          row.sort((a, b) => a.x - b.x);
          // neighbours only: frames that overlap (a chevron chain) or stand far apart are not one series
          const gaps = row.slice(1).map((f, i) => px(f.x - row[i].x - row[i].w)).filter(g => g >= 0 && g <= 96);
          if (gaps.length > 1 && Math.max(...gaps) - Math.min(...gaps) > 2) add('notice', sid, null, `Unequal gaps along the row at y ${px(row[0].y)}: ${gaps.join(', ')} px`);
        }
      }
    }
  });
  window.deckEngine.validateCharts().forEach(c => c.errors.forEach(m => add('error', c.slide, c.id, `chart ${c.type}: ${m}`)));
  return { out, attributes, n: slides.length };
}, { LAYOUTS, CLASSES, RUNTIME, SHAPES, THEMES, DECK_FONTS });
for (const a of report.attributes) {
  const problem = attributeProblem(a.name, a.value, a.html);
  if (problem) report.out.push({ level: 'error', slide: a.slide, id: a.id, msg: problem });
}
delete report.attributes;
report.out.push(...structureProblems(fs.readFileSync(file, 'utf8')));

// Positions preserved relative to a previous version.
if (A.since) {
  const allow = new Set(String(A.allow || '').split(',').filter(Boolean));
  report.out.push(...compareSnapshots(snapshot(fs.readFileSync(A.since,'utf8')),snapshot(fs.readFileSync(file,'utf8')),allow));
  const geometry = async p => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('main#deck > section.slide')].flatMap(s => {
    const sr=s.getBoundingClientRect();
    return [...s.children].filter(n=>n.dataset.id).map(n=>{
      const r=n.getBoundingClientRect();return [n.dataset.id,{slide:s.id,rect:[r.left-sr.left,r.top-sr.top,r.width,r.height]}];
    });
  })));
  let old;
  try {
    old=await openDeck(A.since);
    const before=await geometry(old.page), after=await geometry(page);
    for (const [id,a] of Object.entries(before)) {
      const b=after[id];
      if (b && !allow.has(id) && !allow.has(a.slide) && a.rect.some((v,i)=>Math.abs(v-b.rect[i])>1.5))
        report.out.push({level:'error',slide:a.slide,id,msg:`Geometry changed without permission; if intended: --allow ${id}`});
    }
  } catch(e) {
    report.out.push({level:'error',slide:'-',id:null,msg:'Invalid --since reference: '+e.message});
  } finally { await old?.browser.close(); }
}
jsErrors.forEach(e => report.out.push({ level: 'error', slide: '-', id: null, msg: 'JavaScript error: ' + e }));

if (A.shots) {
  const dir = A.shots === true ? file.replace(/\.html$/, '') + '.shots' : A.shots;
  fs.mkdirSync(dir, { recursive: true });
  const els = await page.$$('main#deck > section.slide');
  const two = n => String(n).padStart(2, '0'), shots = [];
  for (let i = 0; i < els.length; i++) shots.push(await els[i].screenshot({ path: path.join(dir, `slide-${two(i + 1)}.png`) }));
  // Contact sheets, six slides each: the deck read as a whole, before a single slide is opened.
  fs.readdirSync(dir).filter(f => /^sheet-\d+\.png$/.test(f)).forEach(f => fs.rmSync(path.join(dir, f)));
  const sheet = await browser.newPage({ viewport: { width: 1560, height: 900 } });
  for (let i = 0; i < shots.length; i += 6) {
    const cells = shots.slice(i, i + 6).map((b, j) => `<figure><img src="data:image/png;base64,${b.toString('base64')}"><figcaption>${i + j + 1}</figcaption></figure>`).join('');
    await sheet.setContent(`<style>body{margin:0;padding:8px;width:max-content;display:grid;grid-template-columns:repeat(2,768px);gap:8px;background:#777}
      figure{margin:0;position:relative}img{display:block;width:768px;height:432px}
      figcaption{position:absolute;left:0;top:0;background:#000;color:#fff;font:700 14px Arial,sans-serif;padding:2px 7px}</style>${cells}`);
    await sheet.locator('body').screenshot({ path: path.join(dir, `sheet-${two(i / 6 + 1)}.png`) });
  }
  console.log(`Screenshots: ${dir} (${els.length} slides; contact sheets sheet-01.png to sheet-${two(Math.ceil(els.length / 6))}.png, six slides each)`);
}
await browser.close();

const errs = report.out.filter(x => x.level === 'error');
if (A.json) console.log(JSON.stringify(report, null, 2));
else {
  for (const x of report.out) console.log(`${x.level.toUpperCase().padEnd(13)} ${x.slide}${x.id ? ' ' + x.id : ''} : ${x.msg}`);
  console.log(`\n${report.n} slides · ${errs.length} error(s) · ${report.out.length - errs.length} other notice(s)`);
}
process.exit(errs.length ? 1 : 0);
