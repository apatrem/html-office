# ADR-017 — Slides skill: free composition by default, composition rules, blocks without accent rules

Status: **accepted**, 9 December 2026. The owner decided each point below on 7 and 9 December 2026, after reading generated decks side by side. It changes what the html-slides skill asks an assistant to do and how the theme draws a block. It does not change the document format, the checker or the editor, and it does not give the outcome of the gate of [ADR-016](016-slides-go-stop-gate.md).

## Context

ADR-016 orders a campaign of 30 generations from five fictional briefs. Its pilot ran on 7 December 2026 ([report](../gate/pilot-2026-12-07/REPORT.md)). The same day the owner said they did not want fictional briefs and asked for a first test on a real, existing project, with two very short prompts: one source document and one model presentation, summarised once as html-slides and once as a `.pptx`.

The owner's reading of that first pair: the html-slides deck was much weaker than the PowerPoint one, because the skill made the assistant pour the content into the catalogue's layouts and archetypes. Slides were half empty, several were a title over bullets, and nothing of the model's identity was carried besides its colours.

Further runs on the same project, one variable at a time, are reported in [docs/gate/real-project-a-2026-12/REPORT.md](../gate/real-project-a-2026-12/REPORT.md). The source documents are confidential: the repository holds measures and conclusions under the label "real project A", and no document, title, excerpt, client or project name.

What the runs showed, with the limits stated in the report (one project, one model, mostly one run per variant, pages read by the author of the variants):

- Asking for free composition in the prompt was enough to fill the pages and to replace bullet lists by composed slides, at about the same cost. The catalogue was the constraint, not the format.
- The numeric density limits (60 words in a body, six bullets, and so on) kept slides sparse: 96 words per slide against 142 to 154 for PowerPoint on the same source.
- With a procedure to follow, the assistant carried the model's cover picture, logo, title marker and dark cover and closing slides. Without it, only the colours.
- PowerPoint's pages still looked more regular. The cause was not alignment: it was like blocks of equal size on one grid, larger text that fills its frame, one neutral fill with one accent, and rounded blocks without rules, where the html-slides pages mixed halves and thirds, four block styles and 14 px text in half-empty frames.

## Decision

### 1. Free composition is the default

The skill asks for detached slides, each element placed by hand, so that the composition follows the message and fills the page. The catalogue's layouts and archetypes stay in the format and in the guide as examples to draw on; a layout is used as it is only where it fits the content and leaves no large empty area.

### 2. "Fill the page without overflow" replaces the numeric density limits

The limits on words, bullets and steps are removed from the skill and the catalogue. The rule is now: nothing clipped, overlapping or outside the margins, no text below `fs-s`; split a slide whose content does not fit, merge two slides that are each half empty.

### 3. A procedure to brand a deck from an existing presentation

The skill describes how to read a model `.pptx` (theme, masters, media), write the charte from it, add its logo and pictures, build the cover and the closing slide as detached slides, repeat its recurring marks, and say in the delivery note what was not carried.

### 4. Composition rules

One column grid per slide (two, three or four columns, or 760 + 368 px, with 24 px gutters) and one 24 px gap between frames (the catalogue's containers keep their own inner gap: 20 px between cards, 8 px between steps, 6 px between matrix cells). Title, content and source at the same place from slide to slide. Like blocks alike, through the catalogue's containers (`.cards`, `.steps`, `.matrix`) placed in one frame. Text in blocks at 16 px or more, and sized to its frame. One neutral fill and one accent. Every slide carries a visual element, one motif repeats through the deck, and the cover and closing slide are dark by default. The visual check compares each slide with its neighbours. The deck is fitted to its use: spoken or read alone.

These are the skill's own wording of common design practice. The PowerPoint skill was read to understand why its output looks regular; none of its text is reproduced.

### 5. Blocks without accent rules

The theme no longer draws an accent rule on top of a card, on the left of a callout or above the closing title: a block is set apart by its fill. The closing title keeps its place (its text starts 293 px from the top, where it started under the rule). Cards, callouts, boxes, matrix cells and filled text blocks have rounded corners, 10 px by default; a charte sets `--radius:0` for square corners. The heading of a card or a box scales with the block's text size. The skill forbids accent rules and stripes as decoration; a recurring mark of the user's own brand is not decoration.

An existing deck keeps the theme it was built with, so its look does not change. `default.css` is not changed, so the Data and Text skills, which copy it, are not touched.

## Relation to ADR-016

- **The freeze stands.** Data and Text take defect fixes only. This record is the owner's written exception for the Slides skill's instructions and the block style of the Slides theme, nothing else.
- **The gate has no outcome.** The runs on real project A are not the campaign of ADR-016 and do not enter its decision grid: no defect count by another model family, no owner's sample, one project.
- **The campaign is on hold**, as the pilot report records. Whether it runs, and on what subjects, is the owner's to decide.
- V1-06 (text density per layout region) and V1-07 (annotate the catalogue so that an assistant picks layouts) were written for a skill that fills layouts. They stay paused, and need re-reading against this record before they resume.

## Not decided

- A change of the format: an icon set, brand tokens in the charte (title colour, title marker, logo), a full-bleed picture below y 668 on a slide with a footer (the cover and closing layouts already accept one, under a thin frame; the section and quotation layouts are exempt from the limit too), cards on the 24 px grid (their gap is 20 px), a dark overlay for a picture under text.
- Composition notices in the checker (unequal gaps, edges that almost align, like blocks of unlike sizes, mostly empty frames).
- The wording of "fill the page": it pulls against leaving room to breathe. The owner asked to test several wordings in generation runs before changing it.
- A release that carries this skill.

## Options considered

| Option | Why not |
| --- | --- |
| Keep the catalogue as the default and ask for free composition in the prompt | Works, but every user would have to know the sentence; the short prompt is the real use |
| Layouts for the cover, section, quotation, closing and plain text slides, free composition for the rest | One run: cheaper (6.8 min against 10.4) with content pages of the same level, but the cover and the closing slide stay the catalogue's, so a model's cover picture and dark slides are not carried |
| Keep the density limits beside "fill the page" | The two rules contradict each other, and the limits won in the first run |
| Keep the accent rules and add the rounded corners | A rule along a rounded block looks broken, and the rules were the "four block styles" problem |

## Consequences

- Generation costs more than with 0.7.3: about 10 minutes and 4 to 5.5 million tokens with a model presentation, against 5.6 minutes and 3.6 million. PowerPoint took 12 to 15 minutes and 5.6 to 6.6 million on the same task. Edits stay cheaper than PowerPoint's.
- A deck generated by this skill is almost entirely detached slides. The editor handles them; the layout grid no longer reflows such a slide when text is added.
- `SKILL.md` is longer (13,791 bytes against 7,560), and every generation reads it.
- The look of a new deck changes for everyone: rounded blocks, no accent rule. Decks already built are unchanged.
