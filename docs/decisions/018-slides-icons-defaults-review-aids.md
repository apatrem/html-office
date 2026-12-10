# ADR-018 — Slides: icons, block defaults and review aids, to bring a generated deck up to a generated PowerPoint one

Status: **accepted**, 10 December 2026. After reading the runs of [ADR-017](017-slides-free-composition.md) on real project A, the owner approved the follow-ups proposed with them (icons, block text and gaps aligned with the composition rules, then tests of several wordings of "fill the page") and asked for the work to go on, without a stop at each step, until a generated html-slides deck is close to, or better than, the PowerPoint deck generated from the same request. This record is the owner's written decision that [AGENTS.md](../../AGENTS.md) asks for before a feature during the freeze of [ADR-016](016-slides-go-stop-gate.md). The measures it cites are in [docs/gate/real-project-a-2026-12/REPORT.md](../gate/real-project-a-2026-12/REPORT.md).

## Context

With the skill of ADR-017 and no model presentation, the html-slides deck of real project A had full pages, one neutral fill and a repeated motif, and no checker error. Against the PowerPoint deck made from the same one-line request it still fell short on three counts (report, runs N1 and N3b):

- **What a slide shows.** The PowerPoint deck opened its blocks with icons and reused pictures of the source. The html-slides format had no icon: the assistant drew numbered discs instead.
- **How a block reads.** The theme set cards at 14.5 px and boxes and callouts at 15 px, with 20 px between cards, while the skill asked for 16 px text and one 24 px gap. The assistant had to add a size class to every card, and often forgot (34 small-text elements in one run).
- **What a run costs.** 8.9 minutes and 3.03 M tokens against 6.2 minutes and 1.14 M. The session log shows where it went: 31 model turns against 16. The assistant rendered the example deck and the catalogue to see what blocks look like, read the theme to find their sizes, then read every slide's screenshot one by one, twice. The PowerPoint session read contact sheets of six slides.

## Decision

### 1. Icons are pictures that the tool embeds

- The content names an icon: `<img data-icon="shield-check bg" class="bg-acc">`. `deck.mjs new` and `inject` replace `data-icon` with a `data-asset` that holds the icon as an SVG picture, drawn in one colour of the deck's branding (`acc` by default, `bg`, `ink`, `mid`, `lig`, `alert`, `t2`; a built-in `data-theme` overlays the charte), and add the `alt` text and the `icon` class.
- **`data-icon` is an input of the tool, not part of the format.** A saved deck holds an ordinary image and its asset. The engine, the editor, the clipboard and the inert checker treat it as the picture it is: nothing in them changes but one word of vocabulary, the class `icon`.
- The theme draws `img.icon` at 48 px in a block and at its frame's size on a detached slide. A `bg-*` class puts it on a badge, round by default and square under `--radius:0`.
- The set is 175 icons of [Lucide](https://lucide.dev) (ISC licence; some derive from Feather, MIT), chosen for business and technical decks and listed in the catalogue. It ships in the skill as `assets/icons.json` (35 KB) with `assets/LUCIDE-LICENSE.txt`; every deck carries that notice with its engine, as it carries ECharts'. The set is rebuilt by `tools/icons.mjs` from a copy of react-icons that is already on the developer's machine: nothing is downloaded and the repository gains no dependency.
- The tool reads each `<img data-icon>` with the HTML parser of the inert checker, as a browser reads it, and rewrites that tag only. An icon never takes the id of a picture the deck already holds. The colour is the one the deck shows at its root (`:root` of the charte, then the built-in theme, `!important` first); a value that is not a plain colour stops the tool. `inject` refuses a deck whose engine predates the icons and asks for `upgrade`, so that a deck with an icon always carries the licence notice.
- **Limit, accepted:** an icon keeps the colour it was embedded with. A white icon on a badge follows a change of theme, since the badge is drawn by the theme; an icon without a badge does not, until it is named and injected again.

### 2. Blocks read at the size and on the gap the skill asks for

- Text of cards, boxes and callouts: 16 px (was 14.5 and 15). Gap between cards and inside a stack: 24 px (was 20), the gap the skill asks for between frames.
- On a detached slide a row of cards or steps fills the frame it is given, in rows of equal height, so that the frame an author sets is the block a reader sees.
- A key figure inside a block keeps 14 px from the text around it, and its label is 15 px (was 14). The label takes the text colour of an accent or dark fill; the lead, the kicker and the note of a dark slide take the light colour of the theme: they were grey on a dark ground. A card or a callout on a dark slide is a lighter panel of the dark ground.
- The closing slide's title is as large as the cover's (46 px) and grows upwards from a fixed line; its lead is 19 px.
- As in ADR-017, an existing deck keeps the theme it was built with, and `default.css` is not changed.

### 3. The checker helps the review, without blocking

- `check.mjs --shots` also writes **contact sheets** of six slides. The skill asks to read them first and to open a single slide only where needed.
- On slides with the default layout the checker prints **composition notices**: content that ends well above the bottom or left of the right margin, a filled frame whose lower quarter is empty, and, on a detached slide, edges that miss each other by 2 to 6 px and unequal gaps between neighbours along a row. A notice never changes the exit code.
- The skill ships **one composed example**, six fictional slides (`examples/composed-content.html`) and their picture (`references/composed.png`), and the catalogue gives the **sizes** of the blocks. The skill no longer asks to render an example deck before starting.

### 4. Wording of the skill

Icons join the motifs that a deck repeats, with a rule for their use (one per block, chosen for what the block says, one size and one colour on a slide). The cover, the closing slide and section dividers are dark by default, and the cover and the closing slide are composed like the other slides: the deck's themes beside the cover's title, the recommendation and its next steps on the closing slide. Without a brand to follow, the assistant picks the built-in theme that suits the subject and keeps the alert colour for risks, gaps and losses. No structure carries more than one slide in three. Pictures that carry information are taken from the source documents; a sequence in time is shown as steps or a schedule; a document is named by its title, never by its file name.

## Relation to ADR-016 and ADR-017

- **The freeze stands** for Data and Text, and for any other feature of Slides. This record is a second bounded exception: the tools, the theme, the instructions and the examples of the Slides skill, for generation quality only.
- **The gate has no outcome.** These runs are not its campaign.
- Of the points ADR-017 left undecided, this record settles three: an icon set (as pictures, with no change of the format), cards on the 24 px gap, and composition notices in the checker.

## Not decided

- Brand tokens in the charte (title colour, title marker, logo), a full-bleed picture below y 668 on a slide with a footer, a dark overlay for a picture under text.
- An icon that follows the theme and can be recoloured in the editor: see the options.
- A further wording of "fill the page". Three wordings were run (report, "Three wordings"): the full one of this record, the aim alone, and a tiling procedure. None gave a first draft without half-empty frames (5, 9 and 7), and each session removed them all once the checker named them. The full wording is kept; a better one would have to show its effect over several runs.
- The size of the text in charts (legends, axis labels), which the blind readers found small: it belongs to the chart code shared with Data and Text.
- A release that carries this skill, which also rebuilds the example decks with the new theme.

## Options considered

- **An icon as an element of the format** (`<span class="icon" data-icon>` drawn in `currentColor` by the engine). It would follow the theme and take the editor's colours. Rejected for now: it changes the format, the engine, the editor, the clipboard between decks and the checker, during a freeze, for a gain that a white icon on a themed badge already gives. It stays open if recolouring in the editor is asked for.
- **The whole Lucide set** (about 1,500 icons, 600 KB) or a set in the engine: every deck would carry icons it does not use. A deck embeds only the icons it names.
- **Icons drawn for this project**: no licence to carry, but a weaker set than one that is maintained.
- **Blocking composition errors** instead of notices: a half-empty frame or an empty lower third is sometimes meant. The author decides; the checker only makes sure it was seen.
- **Leaving the block sizes to size classes**, as ADR-017 did: the runs show the classes forgotten on a third of the blocks.

## Consequences

- **Measured on real project A** (report, runs of 10 December; single runs, one project, one model). Without the model presentation: 7.0 to 7.6 minutes and 1.46 to 1.51 M tokens, against 8.9 minutes and 3.03 M before, and 6.2 minutes and 1.14 M for PowerPoint. With it: 9.3 minutes and 3.56 M, against 15.3 minutes and 6.62 M for PowerPoint.
- **Read blind against the PowerPoint decks** by two sessions of the same model per pair: the html-slides deck is preferred on the real project, with the model and without it, for its message, composition, legibility and finish; PowerPoint keeps the lead on visual richness when a model presentation is given. On the kit's short fictional brief the two readers split. This is not the owner's reading, nor the count by another model family that ADR-016 asks for.
- A new deck embeds the icons it names (about 0.5 KB each) and the Lucide notice in its engine (about 2 KB).
- The example decks of the skill are rebuilt at a release only: until then they show the previous theme. `references/composed.png` must be regenerated when the theme or the composed example changes ([DEVELOPMENT.md](../DEVELOPMENT.md)).
- A deck checked by a previous checker gets no notice; a deck checked by this one may print notices it did not print before, with the same exit code.
- Manual checks: [MANUAL-CHECKS.md](../MANUAL-CHECKS.md), Slides item 9.
