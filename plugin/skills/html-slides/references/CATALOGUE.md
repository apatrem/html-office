# html-slides catalogue

**Layouts** structure a slide; **archetypes** organise its content. Both are examples to draw on, not moulds: compose slides freely with the free-composition primitives below, and reuse a layout or an archetype as it is only where it fits the content and fills the page. `references/composed.png` shows six composed slides; `<skill>/examples/catalogue.html` holds one slide of each layout and archetype.

## Layouts

| `data-layout` | Use | Expected elements |
| --- | --- | --- |
| `cover` | Cover | `.kicker`, `h1` (≤3 lines), `.lead`, `.note`, `.tracker`, `.cartouche` |
| `default` | Title and 12-column content | `.tracker`, `h1`, `w-*` content, `.sticker`, `.source` |
| `top-left` | Larger impact title | Same as `default` |
| `mid-left` | Transition: left title, right content | `h1`, stacked content |
| `section` | Section divider | `.num`, `.tracker`, `h1`, `.lead` |
| `quote` | Quotation | `blockquote`, `.author` |
| `panel-14`, `panel-13`, `panel-12`, `panel-23` | Tinted left panel (¼, ⅓, ½, ⅔) | `.in-panel` KPI/stack/chart, then title and content |
| `three-lines` | Three parallel findings | `.tracker`, `h1`, three `.band` elements (label and sentence) |
| `end` | Closing slide | `h1`, `.lead`, `.tracker`, `.cartouche` |

`class="slide dark"` is a dark variant. Use sparingly, at most once per section.

```html
<section class="slide" id="s01" data-layout="cover">
  <p class="kicker">Community garden · Example</p>
  <h1>Small weekly tasks keep the shared garden growing</h1>
  <p class="lead">Season plan — discussion draft</p>
  <p class="note">All figures are illustrative.</p>
  <p class="tracker">Fictional example</p>
  <div class="cartouche">
    <div><span>Topic</span>Shared garden</div>
    <div><span>Date</span>2026-10-14</div>
    <div class="acc"><span>Pages</span>9</div>
  </div>
</section>

<section class="slide" id="s03" data-layout="section">
  <p class="num">01</p><p class="tracker">Part 1</p>
  <h1>Weekly activities</h1><p class="lead">How volunteers share routine tasks</p>
</section>

<section class="slide" id="s06" data-layout="panel-13">
  <div class="stack in-panel"><p class="kpi">2 of 6</p><p class="body">activities need extra volunteer time.</p></div>
  <p class="tracker">02 · Activities</p><h1>Two practical changes free up weekly time</h1>
  <figure class="chart" data-type="bubble"><script type="application/json">{…}</script></figure>
  <p class="source">Source: fictional example</p>
</section>
```

## Archetypes

| Archetype | Composition | Layout |
| --- | --- | --- |
| Summary | `.body.w-8` (bold answer +3–5 bullets), `.stack.w-4` (KPI + decision callout) | `default` |
| Agenda | `.body` with `<ol>` | `default` / `mid-left` |
| Time series | `column`/`line` `w-8`, commentary `w-4` | `default` |
| Ranking | `hbar` with a highlighted category | `default` / `panel-14` |
| Breakdown | `stacked`/`hbar` and commentary | `default` |
| Bridge | `waterfall.w-8`, `.stack.w-4` | `default` |
| Action cards | `.cards.cols-3` (`cols-2` / `cols-4`), `.card` with `h3` +short text | `default` / `top-left` |
| 2×2 matrix | `.matrix`: four `.q` (one `.q.on`), `.ylab`, `.xlab` | `default` |
| Budget | `table.t`, `th.n`/`td.n` numbers, `tr.tot` total, callout | `default` |
| Schedule | Full-width `gantt` | `default` |
| Cash flow | Annual `column`/`waterfall` | `default` |
| Risks | `table.t` or `three-lines` | `default` / `three-lines` |
| Decision | Recommendation `.body` +KPI | Dark `panel-13` |
| Process | `.steps.cols-4`, children `<div><b>Step</b>duration</div>` | `default` |

```html
<div class="body w-8"><p><b>The conclusion comes first.</b></p>
  <ul><li>Argument 1</li><li>Argument 2</li><li>Argument 3</li></ul>
</div>
<div class="stack w-4"><p class="kpi">24 hours<small>weekly volunteer time</small></p>
  <div class="callout">Decision: agree on a simple rota.</div>
</div>

<div class="cards cols-3">
  <div class="card"><h3>Title</h3>Short text.</div>
  <div class="card"><h3>Title</h3>Short text.</div>
  <div class="card n"><h3>Secondary title</h3>Short text.</div>
</div>

<div class="matrix w-6">
  <div class="q"><b>High benefit, slow</b>…</div><div class="q on"><b>High benefit, quick</b>…</div>
  <div class="q"><b>Low benefit, slow</b>…</div><div class="q"><b>Low benefit, quick</b>…</div>
  <div class="ylab">Benefit</div><div class="xlab">Speed</div>
</div>

<table class="t w-8"><tr><th>Activity</th><th class="n">Hours</th></tr>
  <tr><td>…</td><td class="n">2.4</td></tr><tr class="tot"><td>Total</td><td class="n">6.8</td></tr>
</table>
```

## Free-composition primitives

Compose a slide freely by making it detached. Charts (`figure.chart`), tables (`table.t`), and images take coordinates like the classes below. Position each element with `--x`, `--y`, `--w`, `--h`, preferably on an 8 px grid, inside x=64–1216 and y=44–668.

| Class | Appearance |
| --- | --- |
| `.box` with `bg-*` | Outlined (no fill class), tinted, accent, or dark box with rounded corners; legacy `.box.tint/.accent/.dark` remain supported |
| `.shape[data-shape]` | Filled geometric shape, chevron, or arrow; short centred text (see FORMAT.md) |
| `.arrow` | Centred text arrow (→ ↓ ⇄) |
| `.rule` | Horizontal rule |
| `.callout` | Tinted block for the takeaway |
| `.kpi`, `.kpi.sm` | Key figure; `<small>` for its label |
| `.lead`, `.body`, `.t2` | Introduction, body, secondary text |
| `.hl`, `.neg` | Inline accent emphasis, negative/alert emphasis |
| `img[data-asset]` | Image with alt text |
| `img[data-icon]` | Icon, alone or on a badge (see Icons) |
| `.cards.cols-N`, `.steps.cols-N`, `.matrix`, `.stack` | The archetypes' containers in one frame: equal blocks and gaps from the theme. A row of cards or steps fills its frame; give a matrix or a stack the height of its content |

```html
<section class="slide" id="s07" data-layout="default" data-detached>
  <p class="tracker" style="--x:64;--y:44;--w:600;--h:16">03 · Season plan</p>
  <h1 style="--x:64;--y:84;--w:1080;--h:80">The season has three simple phases</h1>
  <div class="box bg-tint" style="--x:64;--y:216;--w:336;--h:168"><h3>Prepare</h3><p>…</p></div>
  <div class="arrow" style="--x:400;--y:272;--w:72;--h:56">→</div>
  <div class="box bg-acc" style="--x:472;--y:216;--w:336;--h:168"><h3>Plant</h3><p>…</p></div>
  <div class="cards cols-3" style="--x:64;--y:408;--w:1152;--h:136">
    <div class="card"><h3>Tools</h3>…</div><div class="card"><h3>Seeds</h3>…</div><div class="card"><h3>Water</h3>…</div>
  </div>
</section>
```

## Icons

```html
<img data-icon="shield-check" style="--x:64;--y:200;--w:48;--h:48">
<img data-icon="shield-check bg" class="bg-acc" style="--x:64;--y:200;--w:56;--h:56">
<div class="card"><img data-icon="droplets bg" class="bg-acc"><h3>Water early</h3>Before nine.</div>
```

- `data-icon` holds a name from the list below and, optionally, a colour of the branding: `acc` (default), `bg` (the page colour: for a badge or a dark slide), `ink`, `mid`, `lig`, `alert`, `t2`. `deck.mjs new` and `inject` replace it with an embedded picture and add the `alt` text and the `icon` class; `deck.mjs icons` prints the names.
- A fill class makes a badge: `class="bg-acc"` with the `bg` colour is a white icon on an accent disc (a square when the branding sets `--radius:0`). The badge follows a later change of theme; the icon keeps the colour it was embedded with.
- The colour is the one the deck shows at its root: the token that the branding declares on `:root` as a plain colour (hex, `rgb()`, `hsl()` or a name), or the built-in theme of the deck. A token written with `var()` or `color-mix()` stops the tool, and so does one set on the root by another selector (`:root:not(…)`, `html.x`) or inside a conditional rule other than `@media print`; a token set for dark slides only is not read.
- `inject` into a deck built before the icons asks for `deck.mjs upgrade` first: the engine carries the icons' licence notice.
- On a detached slide an icon takes coordinates, square: 40–72 px. Inside a card, a box, or a callout it comes first, 48 px, above the heading.

- People and organisations: `user`, `users`, `user-check`, `contact`, `handshake`, `briefcase`, `building`, `building-2`, `factory`, `landmark`, `school`, `hospital`, `store`, `house`, `graduation-cap`, `hard-hat`
- Strategy and method: `target`, `flag`, `compass`, `map`, `map-pin`, `milestone`, `route`, `signpost`, `rocket`, `lightbulb`, `puzzle`, `layers`, `network`, `workflow`, `git-branch`, `split`, `merge`, `link`, `key`, `search`, `filter`, `list-checks`
- Figures and money: `chart-column`, `chart-line`, `chart-pie`, `chart-no-axes-combined`, `trending-up`, `trending-down`, `activity`, `gauge`, `calculator`, `coins`, `banknote`, `wallet`, `piggy-bank`, `percent`, `euro`, `dollar-sign`, `receipt`, `scale`
- Time: `calendar`, `calendar-check`, `clock`, `timer`, `hourglass`, `history`
- Status: `check`, `circle-check`, `circle-x`, `triangle-alert`, `info`, `circle-help`, `ban`, `thumbs-up`, `thumbs-down`, `star`, `award`, `trophy`
- Risk and security: `shield`, `shield-check`, `shield-alert`, `lock`, `lock-open`, `eye`, `fingerprint`, `siren`, `flame`, `bug`, `radiation`, `biohazard`, `life-buoy`
- Documents and communication: `file-text`, `files`, `folder`, `clipboard-list`, `clipboard-check`, `book-open`, `scroll-text`, `stamp`, `gavel`, `mail`, `message-square`, `megaphone`, `phone`, `presentation`, `newspaper`, `pen-line`, `languages`
- Technology: `cpu`, `server`, `database`, `cloud`, `wifi`, `smartphone`, `monitor`, `laptop`, `code`, `bot`, `brain`, `settings`, `wrench`, `hammer`, `plug`, `zap`, `battery-charging`, `radio-tower`, `satellite`, `cable`, `qr-code`
- Industry, energy, transport: `truck`, `ship`, `plane`, `train-front`, `car`, `anchor`, `package`, `boxes`, `warehouse`, `container`, `fuel`, `atom`, `wind`, `sun`, `droplets`, `waves`, `thermometer`, `snowflake`, `leaf`, `sprout`, `recycle`, `tree-pine`, `mountain`, `globe`, `construction`, `pickaxe`, `flask-conical`, `microscope`
- Health and daily life: `heart`, `heart-pulse`, `stethoscope`, `pill`, `accessibility`, `utensils`, `shopping-cart`, `tag`, `gift`, `camera`, `image`
- Arrows and signs: `arrow-right`, `arrow-up-right`, `arrow-down-right`, `refresh-cw`, `repeat`, `shuffle`, `maximize-2`, `minimize-2`, `plus`, `minus`, `equal`

## Sizes

To size frames before rendering (detached slide, default layout):

| Element | Size |
| --- | --- |
| Cover and closing slide | `h1` 46 px on 52 px lines; `.kicker` and `.tracker` 11 px; `.lead` 19 px; a thin frame 28 px inside the slide; elements down to y 692 |
| Bands | `.tracker` y 44 (h 16); `h1` y 84 (h 80: two lines of 34 px); content from y 192; `.source` y 644 (h 16), the content then ends at y 620; `.sticker` x 916, y 44, w 300 |
| `.body`, `.box`, `.card`, `.callout` | Text 16 px on 23 px lines (22 in a box); with `fs-l`, 20 px on 29 px lines. Padding: card 18 × 20 px, callout 16 × 20, box 14 × 16, body none |
| `h3` in a card or a box | Card: one line of 25 px plus 8 px under it. Box: 24 px plus 6 px. The theme styles `h3` in these two only: elsewhere write a heading as `<b>` on its own line |
| `.kpi`, `.kpi.sm` | 88 px and 56 px high, plus 30 px for its `<small>` label (15 px text) |
| `table.t` | Text 14.5 px; header 25 px; a row 42 px for one line of text (44 px with `fs-m`), 21–23 px more per extra line; the rows share out a taller frame |
| `.steps` | 14 px text; 70 px high with a bold label and one line |
| `figure.chart` | At least 240 px high; about 40 px per bar of an `hbar` plus 80 px for the title and axis |

## Density limits

Title: two lines (roughly 110 characters). One slide communicates one message. Fill the page without overflow and without text below `fs-s`; split when the content does not fit, and merge slides that are each half empty.
