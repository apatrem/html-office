import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {setZone, zone, upgrade, asset, preflight} from '../plugin/skills/html-slides/tools/lib.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
fs.mkdirSync(path.join(root,'work'),{recursive:true});
const dir=fs.mkdtempSync(path.join(root,'work/tools-'));
const tool=name=>path.join(root,'plugin/skills/html-slides/tools',name+'.mjs');
const run=(name,...args)=>spawnSync(process.execPath,[tool(name),...args],{encoding:'utf8'});
let base;
before(()=>{
 const content=path.join(dir,'content.html');
 fs.writeFileSync(content,'<section class="slide" id="s01" data-layout="default"><h1 data-id="e1">Short title</h1><div class="body" data-id="e2">Text.</div></section>');
 const file=path.join(dir,'plain.html');
 assert.equal(run('deck','new',file,'--content',content).status,0);
 base=fs.readFileSync(file,'utf8');
});
after(()=>fs.rmSync(dir,{recursive:true,force:true}));
test('pack without charts exports PDF and preserves theme and engine',()=>{
 const file=path.join(dir,'no-chart.html'),pdf=path.join(dir,'no-chart.pdf');
 const html=setZone(base,'theme',zone(base,'theme')+'\n/* custom theme */');fs.writeFileSync(file,html);
 const r=run('deck','pack',file,'--pdf',pdf);
 assert.equal(r.status,0,r.stderr);assert.ok(fs.statSync(pdf).size>1000);
 assert.equal(zone(fs.readFileSync(file,'utf8'),'theme').trim(),zone(html,'theme').trim());
 assert.equal(zone(fs.readFileSync(file,'utf8'),'engine').trim(),zone(html,'engine').trim());
});
test('checker rejects self-removing scripts and code outside slides before render',()=>{
 for(const [i,html] of [base.replace('</section>','<script>document.currentScript.remove()</script></section>'),base.replace('</main>','</main><img src="x" onerror="this.remove()">'),setZone(base,'engine',asset('engine.js')+'\nwindow.injected=true;')].entries()){
  const f=path.join(dir,`unsafe-${i}.html`);fs.writeFileSync(f,html);
  const r=run('check',f,'--json');assert.equal(r.status,1,r.stdout+r.stderr);
 }
});
test('since detects deletion and layout geometry changes with unchanged explicit positions',()=>{
 const a=path.join(dir,'geometry-before.html'),b=path.join(dir,'geometry-after.html');
 fs.writeFileSync(a,base);
 fs.writeFileSync(b,base.replace('<div class="body" data-id="e2">Text.</div>',''));
 assert.equal(run('check',b,'--since',a).status,1);
 fs.writeFileSync(b,base.replace('class="body" data-id="e2"','class="body fs-xl" data-id="e2"'));
 const r=run('check',b,'--since',a,'--json');
 assert.equal(r.status,1);assert.match(r.stdout,/Geometry/);
 assert.equal(run('check',b,'--since',a,'--allow','e2').status,0);
});
test('since blocks position removal and order changes; explicit slide authorization allows them',()=>{
 const a=path.join(dir,'before.html'),b=path.join(dir,'after.html');
 fs.writeFileSync(a,base.replace('data-layout="default"','data-layout="default" data-detached').replace('data-id="e1"','data-id="e1" style="--x:64;--y:44;--w:1000;--h:40"').replace('data-id="e2"','data-id="e2" style="--x:64;--y:180;--w:1000;--h:40"'));
 fs.writeFileSync(b,base);
 assert.equal(run('check',b,'--since',a).status,1);
 assert.equal(run('check',b,'--since',a,'--allow','s01').status,0);
 fs.writeFileSync(a,base);
 fs.writeFileSync(b,base.replace('<h1 data-id="e1">Short title</h1><div class="body" data-id="e2">Text.</div>','<div class="body" data-id="e2">Text.</div><h1 data-id="e1">Short title</h1>'));
 assert.equal(run('check',b,'--since',a).status,1);
});
test('checker accepts merged table cells and rejects spans that leave or overlap the table',()=>{
 const table=rows=>base.replace('<div class="body" data-id="e2">Text.</div>',`<table class="t" data-id="e3">${rows}</table>`);
 const check=(name,rows)=>{const f=path.join(dir,`table-${name}.html`);fs.writeFileSync(f,table(rows));const r=run('check',f,'--json');return {status:r.status,out:JSON.parse(r.stdout).out};};
 const good=check('merged','<tr><th rowspan="2">Plot</th><th class="ta-c" colspan="2">Hours</th></tr><tr><th class="n">Spring</th><th class="n">Summer</th></tr><tr><td>Beds</td><td class="n">1</td><td class="n">2</td></tr>');
 assert.equal(good.status,0,JSON.stringify(good.out));assert.deepEqual(good.out.filter(x=>x.level!=='notice'),[]);
 for(const [name,rows,msg] of [
  ['past','<tr><td rowspan="3">a</td><td>b</td></tr><tr><td>c</td></tr>',/extends past the last row/],
  ['section','<thead><tr><th rowspan="2">a</th><th>b</th></tr></thead><tbody><tr><td>c</td><td>d</td></tr></tbody>',/past the last row of its table section/],
  ['zero','<tr><td rowspan="0">a</td><td>b</td></tr><tr><td>c</td></tr>',/Invalid rowspan="0"/],
  ['overlap','<tr><td>a</td><td rowspan="2">b</td><td>c</td></tr><tr><td colspan="2">d</td><td>e</td></tr>',/overlap/]]){
  const r=check(name,rows);assert.equal(r.status,1,name);assert.ok(r.out.some(x=>x.level==='error'&&msg.test(x.msg)),name+': '+JSON.stringify(r.out));
 }
 const ragged=check('ragged','<tr><td>a</td><td>b</td></tr><tr><td>c</td></tr>');
 assert.equal(ragged.status,0);assert.match(ragged.out.find(x=>x.level==='warning').msg,/different numbers of columns \(2, 1\)/);
});
test('validator and checker accept a built-in theme and font on main#deck and reject unknown values',()=>{
 const look=(theme,font)=>base.replace('<main id="deck" data-footer="">',`<main id="deck" data-footer="" data-theme="${theme}" data-font="${font}">`);
 assert.match(look('green','verdana'),/data-theme="green" data-font="verdana"/);
 assert.doesNotThrow(()=>preflight(look('green','verdana')));
 const f=path.join(dir,'look.html');
 for(const [theme,font] of [['blue','arial'],['red','georgia'],['green','verdana'],['black','times']]){
  fs.writeFileSync(f,look(theme,font));
  const r=run('check',f,'--json');assert.equal(r.status,0,r.stdout+r.stderr);
 }
 fs.writeFileSync(f,look('purple','comic'));
 const r=run('check',f,'--json');
 assert.equal(r.status,1);
 const msgs=JSON.parse(r.stdout).out.map(x=>x.msg).join('\n');
 assert.match(msgs,/Unknown deck theme "purple"/);assert.match(msgs,/Unknown deck font "comic"/);
});
test('upgrade is explicit and preserves theme unless requested',()=>{
 const html=setZone(base,'theme','/* customer theme */');
 assert.equal(zone(upgrade(html),'theme'),'/* customer theme */');
 const f=path.join(dir,'upgrade.html');fs.writeFileSync(f,html);
 const r=run('deck','upgrade',f);
 assert.equal(r.status,0,r.stderr);
 assert.equal(zone(fs.readFileSync(f,'utf8'),'theme'),'/* customer theme */');
 assert.equal(fs.readFileSync(f+'.bak','utf8'),html);
});
test('failed pack leaves the original HTML and PDF intact',()=>{
 const f=path.join(dir,'bad-chart.html'),pdf=path.join(dir,'previous.pdf');
 const html=base.replace('</section>','<figure class="chart" data-type="column"><script type="application/json">null</script></figure><p class="source">Test</p></section>');
 fs.writeFileSync(f,html);fs.writeFileSync(pdf,'previous pdf');
 assert.equal(run('deck','pack',f,'--pdf',pdf).status,1);
 assert.equal(fs.readFileSync(f,'utf8'),html);assert.equal(fs.readFileSync(pdf,'utf8'),'previous pdf');
});
test('inert check rejects attributes and styles that load external resources',()=>{
 const slide='<section class="slide" id="s01" data-layout="default">';
 const cases={
  srcset:'<img alt="x" srcset="https://example.invalid/a.png 1x">',
  background:'<table class="t"><tr><td background="https://example.invalid/b.png">x</td></tr></table>',
  ping:'<p class="body"><a href="#" ping="https://example.invalid/p">x</a></p>',
  poster:'<video poster="https://example.invalid/v.png"></video>',
  styleUrl:'<p class="body" style="background:url(https://example.invalid/c.png)">x</p>',
  imageSet:'<p class="body" style="background:image-set(\'https://example.invalid/d.png\' 1x)">x</p>',
  svgUrl:'<p class="body"><svg><rect fill="url(https://example.invalid/e.svg#g)"/></svg></p>',
  svgHref:'<p class="body"><svg><image href="https://example.invalid/f.png"/></svg></p>'
 };
 for(const [name,frag] of Object.entries(cases)) assert.throws(()=>preflight(base.replace(slide,slide+frag)),/External resources|Forbidden attribute/,name);
 assert.throws(()=>preflight(setZone(base,'charte',zone(base,'charte')+'\n@import url(https://example.invalid/g.css);')),/@import/);
 assert.throws(()=>preflight(setZone(base,'theme',zone(base,'theme')+'\n.x{background:url(https://example.invalid/h.png)}')),/External resources/);
 preflight(base.replace(slide,slide+'<p class="body"><svg><rect clip-path="url(#c0)"/></svg><a href="https://example.org/">link</a></p>'));
});
test('checker trusts only published engines and the current build',()=>{
 const released=JSON.parse(fs.readFileSync(path.join(root,'src/released-engines.json'),'utf8'));
 const trusted=JSON.parse(asset('trusted-scripts.json'));
 const current=createHash('sha256').update(asset('engine.js').trim()).digest('hex');
 assert.deepEqual(new Set(trusted.engine),new Set([...Object.values(released),current]));
 assert.equal(trusted.echarts.length,1);
});

// One version wherever it is written by hand. A published engine is recorded after publication
// (npm run record-release), so the version being prepared, or just published, may be absent from
// src/released-engines.json. Every other published version must be there, or a later checker
// refuses the decks made with it:
// - every release tag (vX.Y.Z, when the checkout has tags) other than this version is recorded;
// - this version is recorded or follows a recorded one (next patch, minor or major): without
//   tags, two unrecorded versions in a row are still caught.
// Review of the CI changes: the first rule catches 0.7.3 published and never recorded when 0.8.0 is
// prepared; the second accepts a hotfix on an older line (0.7.3 with 0.7.2 and 0.10.0 recorded).
const releaseRecord=(version,recorded,tags=[])=>{
 const parse=v=>/^\d+\.\d+\.\d+$/.test(v)?v.split('.').map(Number):null;
 if(!parse(version))return `"${version}" is not a major.minor.patch version`;
 const has=v=>recorded.includes(v)||recorded.includes(v.replace(/\d+$/,'x'));
 const forgotten=tags.map(t=>t.replace(/^v/,'')).filter(v=>parse(v)&&v!==version&&!has(v));
 if(forgotten.length)return `${forgotten.join(', ')} was published (it has a release tag) and is not recorded: check out its tag and run "npm run record-release" (docs/DEVELOPMENT.md)`;
 if(has(version))return '';
 const versions=recorded.map(parse).filter(Boolean);
 if(!versions.length)return 'no released engine is recorded';
 const follows=versions.some(([a,b,c])=>[[a,b,c+1],[a,b+1,0],[a+1,0,0]].some(next=>next.join('.')===version));
 return follows?'':`${version} is not recorded and does not follow a recorded version: the release before it was never recorded; run "npm run record-release" for it first (docs/DEVELOPMENT.md)`;
};
test('the package, the plugin, the lock file and the distribution URLs carry one version, and the previous release is recorded',()=>{
 const json=file=>JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));
 const {version}=json('package.json'),lock=json('package-lock.json'),distribution=json('src/distribution.json');
 assert.equal(json('plugin/.claude-plugin/plugin.json').version,version,'plugin/.claude-plugin/plugin.json');
 assert.equal(lock.version,version,'package-lock.json');
 assert.equal(lock.packages[''].version,version,'package-lock.json, root package');
 assert.ok(distribution.documentationUrl.includes(`/blob/v${version}/`),`src/distribution.json documentationUrl: ${distribution.documentationUrl}`);
 assert.ok(distribution.skillDownloadUrl.includes(`/releases/download/v${version}/`),`src/distribution.json skillDownloadUrl: ${distribution.skillDownloadUrl}`);
 // Release tags are known in a full checkout and in CI, whose test job fetches them; without them
 // (an archive, a shallow clone) only the second rule applies. CI must have them (review of the CI
 // changes: without tags, 0.7.3 published and never recorded would pass when 0.8.0 is prepared).
 const git=spawnSync('git',['tag','--list','v*'],{cwd:root,encoding:'utf8'}),tags=git.status===0?git.stdout.split('\n').filter(Boolean):[];
 if(process.env.CI)assert.ok(tags.includes(`v0.7.2`),`CI has the release tags (fetch-tags in the test job of .github/workflows/test.yml): ${tags}`);
 assert.equal(releaseRecord(version,Object.keys(json('src/released-engines.json')),tags),'');
 // the rule itself: a recorded version; a release being prepared (patch, minor, major, hotfix on an older line)
 const recorded=['0.4.x','0.7.1','0.7.2','0.10.0'];
 for(const v of ['0.7.2','0.10.0','0.10.1','0.11.0','1.0.0','0.7.3','0.8.0','0.4.9'])assert.equal(releaseRecord(v,recorded),'',v);
 // two unrecorded versions in a row
 for(const v of ['0.10.2','0.12.0','0.9.0','2.0.0','0.11.1','0.7.4'])assert.match(releaseRecord(v,recorded),/is not recorded and does not follow a recorded version/,v);
 assert.match(releaseRecord('0.8',recorded),/not a major\.minor\.patch version/);
 assert.match(releaseRecord('0.5.0',['0.4.x']),/no released engine is recorded/);
 // with release tags: 0.7.3 published and never recorded is caught when 0.8.0 is prepared, and from then on
 assert.match(releaseRecord('0.8.0',['0.7.1','0.7.2'],['v0.7.1','v0.7.2','v0.7.3']),/^0\.7\.3 was published \(it has a release tag\) and is not recorded/);
 assert.match(releaseRecord('0.8.0',['0.7.1','0.7.2','0.8.0'],['v0.7.2','v0.7.3','v0.8.0']),/^0\.7\.3 was published/);
 // between publication and its record, the tag of this version exists and nothing is missing
 assert.equal(releaseRecord('0.7.3',['0.7.1','0.7.2'],['v0.7.1','v0.7.2','v0.7.3']),'');
 assert.match(releaseRecord('0.7.3',['0.7.2','0.7.3'],['v0.7.2','v0.7.3','not-a-version','v0.4.2']),/^0\.4\.2 was published/);
 assert.equal(releaseRecord('0.7.3',['0.4.x','0.7.2','0.7.3'],['v0.7.2','v0.7.3','not-a-version','v0.4.2']),'');
});

test('CSS checks decode escapes and inspect every image candidate',()=>{
 const external=[
  String.raw`.x{background:u\72l("https://example.invalid/escaped.png")}`,
  String.raw`@im\70ort "https://example.invalid/import.css";`,
  String.raw`.x{background:im\61ge-set("data:image/png;base64,AAAA" 1x,"https://example.invalid/second.png" 2x)}`,
  `.x{background:image-set("data:image/png;base64,AAAA" 1x,"https://example.invalid/second.png" 2x)}`,
  `.x{background:-webkit-image-set("data:image/png;base64,AAAA" 1x,"https://example.invalid/second.png" 2x)}`,
  String.raw`.x{background:url("https\3a //example.invalid/escaped-url.png")}`,
  `.x{background:src("https://example.invalid/source.png")}`
 ];
 for(const css of external)assert.throws(()=>preflight(setZone(base,'theme',zone(base,'theme')+'\n'+css)),/External resources|@import/,css);
 for(const css of ['.x{--candidate:"https://example.invalid/x";background:image-set(var(--candidate) 1x)}', '.x{background:src(attr(data-url))}'])
  assert.throws(()=>preflight(setZone(base,'theme',zone(base,'theme')+'\n'+css)),/Dynamic resource URLs/);
 const inline=String.raw`<p class="body" style='background:u\72l("https://example.invalid/inline.png")'>x</p>`;
 assert.throws(()=>preflight(base.replace('</section>',inline+'</section>')),/External resources/);
 const svg=String.raw`<p class="body"><svg><rect fill='u\72l("https://example.invalid/fill.svg#x")'/></svg></p>`;
 assert.throws(()=>preflight(base.replace('</section>',svg+'</section>')),/External resources/);
 // Preserve same-document SVG references and embedded fonts/images, including CSS whitespace and escapes.
 const safe=String.raw`.x{clip-path:u\72l( "#c0" );background:image-set("data:image/png;base64,AAAA" 1x,url("data:image/png;base64,AAAA") 2x)}
 @font-face{font-family:"Example";src:url(data:font/woff2;base64,AAAA)}
 .caption::before{content:"url(https://example.invalid/is-text) @import"}`;
 preflight(setZone(base,'theme',zone(base,'theme')+'\n'+safe));
});
test('inline scripts escape closing tags and refuse a raw comment opener',async()=>{
  const {inlineScript}=await import('../tools/inline-script.mjs');
  assert.equal(inlineScript('a="</script>";b="<!--"','x'),'a="<\\/script>";b="\\x3c!--"');
  assert.throws(()=>inlineScript('a=`<!--${b}-->`','engine'),/engine: a raw "<!--"/);
});

// Release 0.7.2 ships the html-slides skill only (review of PR #115): the archive check refuses
// another skill and a missing manifest or SKILL.md (exact names, not patterns), and the skills
// kept out of the archive promise no release number.
test('the plugin archive check accepts the Slides skill only', () => {
  const work = fs.mkdtempSync(path.join(dir, 'archive-')), src = path.join(work, 'plugin');
  const put = (rel, text = 'x') => { fs.mkdirSync(path.dirname(path.join(src, rel)), { recursive: true }); fs.writeFileSync(path.join(src, rel), text); };
  const check = (...entries) => {
    const zip = path.join(work, `p${Math.random().toString(36).slice(2)}.plugin`);
    assert.equal(spawnSync('zip', ['-qr', zip, ...entries], { cwd: src }).status, 0, 'zip');
    return spawnSync('bash', [path.join(root, 'tools/check-plugin-archive.sh'), zip], { encoding: 'utf8' });
  };
  put('.claude-plugin/plugin.json', '{}'); put('README.md'); put('skills/html-slides/SKILL.md'); put('skills/html-data/SKILL.md');
  put('.claude-plugin/pluginXjson'); put('skills/html-slides/SKILLxmd');
  assert.equal(check('.claude-plugin/plugin.json', 'README.md', 'skills/html-slides').status, 0);
  const other = check('.claude-plugin/plugin.json', 'skills');
  assert.notEqual(other.status, 0); assert.match(other.stderr, /skills\/html-data\//);
  for (const entries of [['.claude-plugin/pluginXjson', 'skills/html-slides/SKILL.md'], ['.claude-plugin/plugin.json', 'skills/html-slides/SKILLxmd']]) {
    const r = check(...entries);
    assert.notEqual(r.status, 0, entries.join(' ')); assert.match(r.stderr, /Missing:/);
  }
  const release = fs.readFileSync(path.join(root, 'tools/release.sh'), 'utf8');
  assert.ok(release.indexOf('tools/check-plugin-archive.sh dist/html-slides.plugin') > release.indexOf('zip -qr ../dist/html-slides.plugin'));
  for (const file of ['html-data/tools/workbook.mjs', 'html-text/tools/document.mjs']) {
    const text = fs.readFileSync(path.join(root, 'plugin/skills', file), 'utf8');
    assert.match(text, /archive html-slides\.plugin, in a later release/, file);
    assert.doesNotMatch(text, /from the first release after/, file);
  }
});

// ---- review of 22 November 2026 (Slides defects) ----
// A slide whose markup has no image on the first parse but an active one once serialised and
// parsed again (mutation XSS) must not pass the inert check: an undo, a restored structure or a
// save and reopen would make it active.
test('the inert check refuses raw-text, template and MathML elements and markup that changes when parsed again',async()=>{
 const {inspectHTML}=await import('../plugin/skills/html-slides/tools/validation.mjs');
 const trusted=JSON.parse(asset('trusted-scripts.json'));
 const slide='<section class="slide" id="s01" data-layout="default">';
 const mxss='<math><mtext><table><mglyph><xmp><img src=x onerror=alert(1)></xmp></mglyph></table></mtext></math>';
 const msgs=html=>inspectHTML(html,trusted).out.map(x=>x.msg);
 const found=msgs(base.replace(slide,slide+mxss));
 assert.ok(found.includes('Forbidden tag <xmp>'),found.join('\n'));
 assert.ok(found.some(m=>/changes when the file is parsed again/.test(m)),found.join('\n'));
 for(const tag of ['xmp','noembed','noframes','noscript','template','math'])
  assert.ok(msgs(base.replace(slide,slide+`<${tag}>x</${tag}>`)).includes(`Forbidden tag <${tag}>`),tag);
 assert.ok(msgs(base.replace(slide,slide+'<plaintext>x')).includes('Forbidden tag <plaintext>'));
 assert.ok(msgs(base.replace(slide,slide+'<template shadowrootmode="open"><img src=x onerror=alert(1)></template>')).includes('Forbidden tag <template>'));
 // The embedded guide is the one template allowed, in head.
 assert.deepEqual(msgs(base),[]);
 const r=spawnSync(process.execPath,[tool('check'),(()=>{const f=path.join(dir,'mxss.html');fs.writeFileSync(f,base.replace(slide,slide+mxss));return f;})(),'--json'],{encoding:'utf8'});
 assert.equal(r.status,1,r.stdout+r.stderr);
});
test('the checker reports slide ids, detached coordinates and block elements inside p from the raw HTML',()=>{
 const check=(name,html)=>{const f=path.join(dir,`raw-${name}.html`);fs.writeFileSync(f,html);const r=run('check',f,'--json');return {status:r.status,msgs:JSON.parse(r.stdout).out.filter(x=>x.level==='error').map(x=>x.msg)};};
 const two=base.replace('</section>','</section><section class="slide" id="s02" data-layout="default"><h1 data-id="e5">Second</h1></section>');
 let r=check('missing-id',two.replace(' id="s02"',''));
 assert.equal(r.status,1);assert.ok(r.msgs.some(m=>/Slide 2 has no id/.test(m)),r.msgs.join('\n'));
 r=check('duplicate-id',two.replace('id="s02"','id="s01"'));
 assert.equal(r.status,1);assert.ok(r.msgs.some(m=>/Duplicate slide id "s01"/.test(m)),r.msgs.join('\n'));
 const detached=base.replace('data-layout="default"','data-layout="default" data-detached').replace('data-id="e1"','data-id="e1" style="--x:64;--y:44;--w:1000;--h:40"');
 r=check('detached',detached.replace('data-id="e2"','data-id="e2" style="--x:64;--y:180;--w:1000"'));
 assert.equal(r.status,1);assert.ok(r.msgs.some(m=>/needs --x, --y, --w and --h/.test(m)),r.msgs.join('\n'));
 assert.equal(check('detached-ok',detached.replace('data-id="e2"','data-id="e2" style="--x:64;--y:180;--w:1000;--h:40"')).status,0);
 r=check('block-in-p',base.replace('<div class="body" data-id="e2">Text.</div>','<p class="lead" data-id="e2">Text.<div>More</div></p>'));
 assert.equal(r.status,1);assert.ok(r.msgs.some(m=>/Block element <div> inside <p>/.test(m)),r.msgs.join('\n'));
 // A paragraph closed by the next paragraph, or by a block, without </p> is ordinary HTML (review).
 assert.equal(check('p-div',base.replace('<div class="body" data-id="e2">Text.</div>','<div class="body" data-id="e2"><p>Intro<div>Body</div></div>')).status,0);
 assert.equal(check('p-p',base.replace('<div class="body" data-id="e2">Text.</div>','<p class="lead" data-id="e2">Text.<p class="body" data-id="e3">More</p>')).status,0);
});
test('a snapshot error carries no --allow hint that does nothing',()=>{
 const a=path.join(dir,'dup-before.html'),b=path.join(dir,'dup-after.html');
 fs.writeFileSync(a,base.replace('data-id="e2"','data-id="e1"'));fs.writeFileSync(b,base);
 const r=run('check',b,'--since',a,'--json');
 const msgs=JSON.parse(r.stdout).out.map(x=>x.msg);
 assert.ok(msgs.some(m=>/Missing or duplicate data-id/.test(m)),msgs.join('\n'));
 assert.ok(!msgs.some(m=>/--allow -/.test(m)),msgs.join('\n'));
});
test('deck.mjs pdf closes the browser when the PDF cannot be written',()=>{
 const f=path.join(dir,'pdf-fail.html');fs.writeFileSync(f,base);
 const target=path.join(dir,'folder.pdf');fs.mkdirSync(target,{recursive:true});
 const r=spawnSync(process.execPath,[tool('deck'),'pdf',f,target],{encoding:'utf8',timeout:20000});
 assert.equal(r.error?.code,undefined,'deck.mjs pdf did not exit: the browser was left open');
 assert.equal(r.status,1,r.stdout+r.stderr);
});

// ---------- icons (ADR-018): the content names an icon, the deck stores its picture ----------
const iconSet=()=>JSON.parse(asset('icons.json'));
const iconOf=(html,id)=>Buffer.from(JSON.parse(zone(html,'assets'))[id].data,'base64').toString();
test('new and inject embed the icons the content names, in a colour of the branding',async()=>{
 const themes=JSON.parse(asset('themes.json'));
 const content=path.join(dir,'icons-content.html'),file=path.join(dir,'icons.html');
 const slide=inner=>`<section class="slide" id="s01" data-layout="default"><h1>Short title</h1>${inner}</section>`;
 fs.writeFileSync(content,slide('<div class="cards cols-2"><div class="card"><img data-icon="shield-check bg" class="bg-acc" alt=""><h3>A</h3>B</div>'+
  '<div class="card"><img data-icon="users" alt="The team"><h3>A</h3>B</div></div><img class="w-2 icon" data-icon="target ink">'));
 let r=run('deck','new',file,'--content',content);assert.equal(r.status,0,r.stderr);
 let html=fs.readFileSync(file,'utf8'),main=zone(html,'main');
 assert.ok(!/data-icon/.test(main),'the deck keeps no data-icon');
 assert.ok(main.includes('<img class="bg-acc icon" alt="shield check icon" data-asset="icon-shield-check-bg">'),'an empty alt text is replaced: '+main);
 assert.ok(main.includes('<img alt="The team" class="icon" data-asset="icon-users-acc">'),'a given alt text is kept: '+main);
 assert.ok(main.includes('<img class="w-2 icon" alt="target icon" data-asset="icon-target-ink">'),'the icon class is not added twice: '+main);
 const svg=iconOf(html,'icon-shield-check-bg');
 assert.equal(svg,`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${iconSet()['shield-check']}</svg>`);
 assert.match(iconOf(html,'icon-users-acc'),/stroke="#14517A"/,'the accent of the default branding');
 assert.match(iconOf(html,'icon-target-ink'),/stroke="#0B1C2C"/);
 r=run('check',file,'--json');assert.equal(r.status,0,r.stdout+r.stderr);
 // a branding file, then a built-in theme on the deck, give their own colours
 const charte=path.join(dir,'icons-charte.css');fs.writeFileSync(charte,asset('default.css').replace('--acc:#14517A','--acc: #AA0000'));
 r=run('deck','new',file,'--content',content,'--charte',charte,'--force');assert.equal(r.status,0,r.stderr);
 html=fs.readFileSync(file,'utf8');
 assert.match(iconOf(html,'icon-users-acc'),/stroke="#AA0000"/);
 fs.writeFileSync(file,html.replace('<main id="deck"','<main id="deck" data-theme="green"'));
 fs.writeFileSync(content,slide('<img data-icon="leaf mid">'));
 r=run('deck','inject',file,content);assert.equal(r.status,0,r.stderr);
 html=fs.readFileSync(file,'utf8');
 assert.ok(iconOf(html,'icon-leaf-mid').includes(`stroke="${themes.green.mid}"`),'a built-in theme overlays the branding');
 assert.ok(zone(html,'main').includes('data-asset="icon-leaf-mid"'));
});
// Cases of the cross-lineage review of the pull request that added the icons.
test('an icon never replaces a picture of the user, and is read as a browser reads its tag',()=>{
 const content=path.join(dir,'icons-review.html'),file=path.join(dir,'icons-review-deck.html');
 const slide=inner=>`<section class="slide" id="s01" data-layout="default"><h1>Short title</h1>${inner}</section>`;
 fs.writeFileSync(content,slide('<p class="body">Text</p>'));
 let r=run('deck','new',file,'--content',content,'--force');assert.equal(r.status,0,r.stderr);
 // the deck already holds a picture of the user under the id an icon would take
 const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
 let html=fs.readFileSync(file,'utf8');
 // … and an SVG of the user that wraps an icon's own paths with a shape of theirs (re-verification of the review)
 const own=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#14517A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="1" width="22" height="22"/>${iconSet().leaf}</svg>`).toString('base64');
 fs.writeFileSync(file,html.replace(/(<script\b[^>]*\bid="assets"[^>]*>)[\s\S]*?(<\/script>)/,(_,a,b)=>a+JSON.stringify({'icon-users-acc':{type:'image/png',data:png},'icon-leaf-acc':{type:'image/svg+xml',data:own}})+b));
 const mine='<img data-asset="icon-users-acc" alt="My picture" class="w-2"><img data-asset="icon-leaf-acc" alt="My drawing" class="w-2">';
 fs.writeFileSync(content,slide(mine+'<img data-icon="users" class="w-2"><img data-icon="leaf" class="w-2">'));
 r=run('deck','inject',file,content);assert.equal(r.status,0,r.stderr);
 html=fs.readFileSync(file,'utf8');let assets=JSON.parse(zone(html,'assets'));
 assert.deepEqual(assets['icon-users-acc'],{type:'image/png',data:png},'the picture of the user is untouched');
 assert.equal(assets['icon-users-acc-2'].type,'image/svg+xml','the icon takes the next free id');
 assert.equal(assets['icon-leaf-acc'].data,own);assert.ok(assets['icon-leaf-acc-2']);
 assert.ok(zone(html,'main').includes(mine)&&zone(html,'main').includes('data-asset="icon-users-acc-2"'));
 r=run('deck','inject',file,content);assert.equal(r.status,0,r.stderr);
 assets=JSON.parse(zone(fs.readFileSync(file,'utf8'),'assets'));
 assert.deepEqual(Object.keys(assets).sort(),['icon-leaf-acc','icon-leaf-acc-2','icon-users-acc','icon-users-acc-2'],'a second injection redraws each icon under the id it has');
 assert.equal(assets['icon-leaf-acc'].data,own,'a drawing of the user that contains an icon is not that icon');
 // quoting, case, a ">" inside a value, a tag inside a comment, attributes given twice
 fs.writeFileSync(content,slide(`<img data-icon="users bg" alt="A > B" class="bg-acc w-2"><IMG DATA-ICON='target' CLASS='w-2' alt='It&#39;s "here"'>`+
  '<!-- <img data-icon="no-such-icon"> --><img data-icon="leaf" class="w-2" class="w-4" src="https://example.org/x.png" data-asset="other">'));
 r=run('deck','inject',file,content);assert.equal(r.status,0,r.stderr);
 const main=zone(fs.readFileSync(file,'utf8'),'main');
 assert.ok(main.includes('<img alt="A > B" class="bg-acc w-2 icon" data-asset="icon-users-bg">'),'the badge class and the alt text survive a ">" in a value: '+main);
 assert.ok(main.includes('<img class="w-2 icon" alt="It\'s &quot;here&quot;" data-asset="icon-target-acc">'),'single quotes and upper case are read: '+main);
 assert.ok(main.includes('<!-- <img data-icon="no-such-icon"> -->'),'a comment is left alone');
 assert.ok(main.includes('<img class="w-2 icon" alt="leaf icon" data-asset="icon-leaf-acc-2">'),'the first of two attributes counts, the icon has no other source, and the drawing of the user keeps its id: '+main);
 assert.ok(!/data-icon=/i.test(main.replace(/<!--[\s\S]*?-->/g,'')));
 r=run('check',file,'--json');assert.equal(r.status,0,r.stdout+r.stderr);
});
test('an icon takes the colour the deck shows at its root, and an engine older than the icons is refused',()=>{
 const themes=JSON.parse(asset('themes.json'));
 const content=path.join(dir,'icons-root.html'),file=path.join(dir,'icons-root-deck.html'),charte=path.join(dir,'icons-root.css');
 const slide=inner=>`<section class="slide" id="s01" data-layout="default"><h1>Short title</h1>${inner}</section>`;
 fs.writeFileSync(charte,asset('default.css')+'\n/* :root{--ink:#111111} */\nhtml, :root{--acc:#AA0000 !important;--lig:#00AA00}\n:root{--acc:#0000AA}\n.slide.dark{--acc:#00FFFF;--mid:#00FFFF;--lig:#00FFFF}\n');
 fs.writeFileSync(content,slide('<img data-icon="users" class="w-2"><img data-icon="leaf mid" class="w-2"><img data-icon="target lig" class="w-2"><img data-icon="shield ink" class="w-2">'));
 let r=run('deck','new',file,'--content',content,'--charte',charte,'--force');assert.equal(r.status,0,r.stderr);
 let html=fs.readFileSync(file,'utf8');
 assert.match(iconOf(html,'icon-users-acc'),/stroke="#AA0000"/,'!important wins over a later declaration, and is not part of the colour');
 assert.match(iconOf(html,'icon-target-lig'),/stroke="#00AA00"/,'a token of a dark slide is not the colour of the deck');
 assert.match(iconOf(html,'icon-shield-ink'),/stroke="#0B1C2C"/,'a declaration inside a comment is not read');
 fs.writeFileSync(file,html.replace('<main id="deck"',"<main data-theme='green' id=\"deck\""));
 r=run('deck','inject',file,content);assert.equal(r.status,0,r.stderr);
 html=fs.readFileSync(file,'utf8');
 assert.ok(iconOf(html,'icon-leaf-mid').includes(`stroke="${themes.green.mid}"`),'the theme is read whatever the quoting of data-theme');
 assert.match(iconOf(html,'icon-users-acc'),/stroke="#AA0000"/,'an !important token of the charte stays above the built-in theme, as in the browser');
 // the cascade at the root, as a browser resolves it (re-verification of the review)
 const one=slide('<img data-icon="users" class="w-2">');
 const strokeWith=extra=>{fs.writeFileSync(charte,asset('default.css')+'\n'+extra+'\n');fs.writeFileSync(content,one);
  const r=run('deck','new',file,'--content',content,'--charte',charte,'--force');
  return r.status===0?(iconOf(fs.readFileSync(file,'utf8'),'icon-users-acc').match(/stroke="([^"]*)"/)||[])[1]:r.stderr;};
 assert.equal(strokeWith(':root{--acc:#123456}@media print{:root{--acc:#ABCDEF}}'),'#123456','a print rule is not the colour of the screen');
 assert.equal(strokeWith(':root{--acc:#123456;--memo:"a;--acc:#ABCDEF;z"}'),'#123456','text inside a string is not a declaration');
 assert.equal(strokeWith(':root{--memo:"}";--acc:#123456}'),'#123456','a brace inside a string closes nothing');
 assert.equal(strokeWith(':root{--acc:#123456}html{--acc:#ABCDEF}'),'#123456',':root outranks html, whatever the order');
 assert.equal(strokeWith('html{--acc:#ABCDEF !important}:root{--acc:#123456}'),'#ABCDEF','!important outranks the selector');
 assert.equal(strokeWith(':root .slide.dark, .slide.dark{--acc:#ABCDEF}'),'#14517A','a rule for a part of the deck is not read');
 assert.match(strokeWith(':root:not(x){--acc:#123456}'),/sets --acc in a rule the tool does not weigh \(:root:not\(x\)\)\. Declare the colour on :root alone/);
 assert.match(strokeWith('@supports (color:red){:root{--acc:#ABCDEF}}'),/does not weigh \(@supports \(color:red\) \{ :root \}\)/);
 assert.match(strokeWith('html.print{--acc:#ABCDEF}'),/does not weigh \(html\.print\)/);
 // an engine from before the icons does not carry their licence notice: a fixture made here, so
 // that the test does not depend on the example decks, which are rebuilt at each release
 const old=path.join(dir,'icons-old-deck.html');
 fs.writeFileSync(content,slide('<p class="body">Text</p>'));
 r=run('deck','new',old,'--content',content,'--force');assert.equal(r.status,0,r.stderr);
 const current=fs.readFileSync(old,'utf8');
 assert.ok(zone(current,'engine').includes('Lucide Icons and Contributors'));
 const before=current.replace(zone(current,'engine'),zone(current,'engine').replaceAll('Lucide Icons and Contributors','L. I. and Contributors'));
 assert.ok(!zone(before,'engine').includes('Lucide Icons and Contributors'));
 fs.writeFileSync(old,before);
 fs.writeFileSync(content,slide('<!-- <script id="engine">Lucide Icons and Contributors</script> --><img data-icon="users" class="w-2">'));
 r=run('deck','inject',old,content);assert.equal(r.status,1,r.stdout);assert.match(r.stderr,/does not carry their licence notice\. Run first: deck\.mjs upgrade/);
 assert.equal(fs.readFileSync(old,'utf8'),before,'the deck is left as it was, and a comment that quotes the notice does not stand for the engine');
 // the notice is read in the engine script itself, however its id is quoted
 fs.writeFileSync(old,current.replace(/(<script\b[^>]*\b)id="engine"/,"$1id='engine'"));
 fs.writeFileSync(content,one);
 r=run('deck','inject',old,content);assert.equal(r.status,0,r.stderr);
 assert.ok(/data-asset="icon-users-acc"/.test(fs.readFileSync(old,'utf8')));
});
test('an unknown icon, an unknown colour and a branding without a plain colour stop the tool',()=>{
 const content=path.join(dir,'icons-bad.html'),file=path.join(dir,'icons-bad-deck.html');
 const attempt=(img,...more)=>{fs.writeFileSync(content,`<section class="slide" id="s01"><h1>T</h1>${img}</section>`);
  const r=run('deck','new',file,'--content',content,'--force',...more);fs.rmSync(file,{force:true});return r;};
 let r=attempt('<img data-icon="shield-tick">');
 assert.equal(r.status,1);assert.match(r.stderr,/Unknown icon "shield-tick" \(close names: [^)]*shield-check/);
 r=attempt('<img data-icon="shield purple">');assert.equal(r.status,1);assert.match(r.stderr,/the colour is one of acc, bg, ink/);
 r=attempt('<img data-icon="shield bg extra">');assert.equal(r.status,1);
 const charte=path.join(dir,'icons-var.css');fs.writeFileSync(charte,asset('default.css').replace('--acc:#14517A','--acc:var(--mid)'));
 r=attempt('<img data-icon="shield">','--charte',charte);assert.equal(r.status,1);assert.match(r.stderr,/no plain colour for --acc/);
 for(const bad of ['#14517A" onload="x','url(#a)','rgb(1,2,3) url(x)','red<']){
  fs.writeFileSync(charte,asset('default.css').replace('--acc:#14517A','--acc:'+bad));
  r=attempt('<img data-icon="shield">','--charte',charte);assert.equal(r.status,1,bad+r.stdout+r.stderr);
 }
});
test('the icon set holds drawing elements only, and the catalogue, the name list and the set agree',()=>{
 const set=iconSet(),names=Object.keys(set);
 assert.ok(names.length>=150&&names.length<=200,'a small set: '+names.length);
 for(const [name,body] of Object.entries(set)){
  assert.match(name,/^[a-z][a-z0-9-]*$/);
  assert.match(body,/^(<(path|circle|rect|line|polyline|polygon|ellipse)( [a-z0-9-]+="[^"<>&]*")+\/>)+$/,name);
  assert.ok(!/href|style|on[a-z]+=|url\(/i.test(body),name);
 }
 const catalogue=fs.readFileSync(path.join(root,'plugin/skills/html-slides/references/CATALOGUE.md'),'utf8');
 const section=catalogue.slice(catalogue.indexOf('## Icons'),catalogue.indexOf('## Sizes'));
 const listed=section.split('\n').filter(l=>/^- [A-Z][a-z, ]+: (`[a-z0-9-]+`(, )?)+$/.test(l)).flatMap(l=>[...l.slice(l.indexOf(':')).matchAll(/`([a-z0-9-]+)`/g)].map(m=>m[1]));
 assert.deepEqual([...listed].sort(),[...names].sort(),'CATALOGUE › Icons lists the set');
 const wanted=fs.readFileSync(path.join(root,'tools/icons.txt'),'utf8').split('\n').map(l=>l.replace(/#.*/,'').trim()).filter(Boolean).map(l=>l.split('=')[0].trim());
 assert.deepEqual([...wanted].sort(),[...names].sort(),'tools/icons.txt lists the set');
 assert.deepEqual(run('deck','icons').stdout.trim().split(' '),names);
 assert.match(asset('engine.js').slice(0,60000),/Lucide Icons and Contributors/,'a deck carries the icons\' licence notice with its engine');
});
// ---------- composition notices and contact sheets ----------
const detached=inner=>`<section class="slide" id="s01" data-layout="default" data-detached><h1 style="--x:64;--y:84;--w:1080;--h:80">Short title</h1>${inner}</section>`;
const notices=inner=>{
 const content=path.join(dir,'compose-content.html'),file=path.join(dir,'compose.html');
 fs.writeFileSync(content,detached(inner));
 let r=run('deck','new',file,'--content',content,'--force');assert.equal(r.status,0,r.stderr);
 r=run('check',file,'--json');
 const out=JSON.parse(r.stdout).out;
 assert.equal(r.status,0,'notices never block: '+r.stdout);
 assert.ok(out.every(x=>x.level==='notice'),r.stdout);
 return out.map(x=>x.msg);
};
const box=(x,y,w,h,text='Text')=>`<div class="box bg-tint" style="--x:${x};--y:${y};--w:${w};--h:${h}">${text}</div>`;
const ev=n=>'Evidence. '.repeat(n);
test('the checker names an empty part of the page, a mostly empty frame, edges that almost align and unequal gaps',()=>{
 const full=box(64,192,564,476,ev(115))+box(652,192,564,476,ev(115));
 assert.deepEqual(notices(full),[],'a full page gets no notice');
 let m=notices(box(64,192,1152,200,ev(115)));
 assert.deepEqual(m,['The content ends at y 392: the page is empty below it, down to 668']);
 m=notices(box(64,192,700,476,ev(130)));
 assert.deepEqual(m,['The content ends at x 764: the page is empty right of it, up to 1216']);
 m=notices(box(64,192,564,476,'One line')+box(652,192,564,476,ev(115)));
 assert.equal(m.length,1);assert.match(m[0],/^The frame is 476 px high and its text ends after \d+: enlarge the text/);
 m=notices(box(64,192,564,476,ev(115))+box(652,196,564,472,ev(115)));
 assert.equal(m.length,1);assert.match(m[0],/^Edges almost align: top 192 and 196 \(e\d+, e\d+\)$/);
 m=notices(box(64,192,360,476,ev(66))+box(448,192,360,476,ev(66))+box(856,192,360,476,ev(66)));
 assert.deepEqual(m,['Unequal gaps along the row at y 192: 24, 48 px']);
 // a row of cards is judged by its fullest card, and fills the frame it is given
 const cards=text=>`<div class="cards cols-2" style="--x:64;--y:192;--w:1152;--h:476"><div class="card">${text}</div><div class="card">Short</div></div>`;
 assert.deepEqual(notices(cards(ev(120))),[]);
 m=notices(cards('Short'));assert.equal(m.length,1);assert.match(m[0],/^The frame is 476 px high/);
 // an unfilled text counts down to its last line, not to its frame
 m=notices(`<div class="body" style="--x:64;--y:192;--w:1152;--h:476">One line</div>`);
 assert.equal(m.length,1);assert.match(m[0],/^The content ends at y 2\d\d:/);
});
test('the composed example of the skill builds without error or notice, and --shots writes its contact sheet',()=>{
 const file=path.join(dir,'composed.html'),shots=path.join(dir,'composed-shots');
 let r=run('deck','new',file,'--content',path.join(root,'plugin/skills/html-slides/examples/composed-content.html'));assert.equal(r.status,0,r.stderr);
 r=run('deck','pack',file);assert.equal(r.status,0,r.stderr);
 fs.mkdirSync(shots);fs.writeFileSync(path.join(shots,'sheet-07.png'),'stale');
 r=run('check',file,'--shots',shots);
 assert.equal(r.status,0,r.stdout+r.stderr);
 assert.match(r.stdout,/6 slides · 0 error\(s\) · 0 other notice\(s\)/);
 assert.match(r.stdout,/contact sheets sheet-01\.png to sheet-01\.png/);
 assert.deepEqual(fs.readdirSync(shots).sort(),['sheet-01.png',...[1,2,3,4,5,6].map(n=>`slide-0${n}.png`)],'one sheet for six slides, and no stale sheet');
 const png=fs.readFileSync(path.join(shots,'sheet-01.png'));
 assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1560,1328],'two columns and three rows of slides at 768 × 432');
});
