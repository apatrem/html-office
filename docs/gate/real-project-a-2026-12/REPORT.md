# Runs on real project A, 7 to 9 December 2026

On 7 December 2026 the owner asked for a first test on a real, existing project instead of the fictional briefs of [ADR-016](../../decisions/016-slides-go-stop-gate.md): one source document and one model presentation, summarised by an assistant as html-slides and as a `.pptx`, with a very short prompt. This page reports the runs that followed and what they changed in the skill ([ADR-017](../../decisions/017-slides-free-composition.md)).

**The source documents are confidential.** This repository holds measures and conclusions only. The documents, the generated decks, their PDFs and page images stay on the measuring machine; no title, excerpt, client or project name appears here. "Real project A" is one long report (`source.docx` in the prompts) and one model presentation (`model.pptx`).

**These runs are not the campaign of ADR-016** and do not enter its decision grid: one project, no defect count by a model of another family, no owner's sample of pages. They were used to choose between variants of the skill.

## How the runs were made

- The bench of the gate kit (`tools/gate-bench/lib/session.mjs`): a new Claude Code session per run, `claude-opus-5-5`, effort `high`, the skill staged as a plugin in an empty folder with the input files, no network, nobody to answer questions. No run was void (usage limit, network outage, sleep or shutdown, as ADR-016 defines it) and none failed: every session ended with its file.
- PowerPoint skill: the copy frozen for the pilot of 7 December 2026.
- html-slides skill: release 0.7.3, then drafts of the skill (V1 to V4, local branches that were not pushed), then the first two commits of the pull request that carries ADR-017 (V4 and V5 below; the runs came before the review fixes of that pull request).
- Each html deck was checked with `check.mjs`: **0 error on every one**. Each result was rendered to PDF and page images.
- Time is the session's duration; tokens are all tokens of the session, cache reads included; cost is the price the session reports.
- Words per slide are counted on the text of the slides, charts excluded.

## Prompts

With the model presentation, html-slides (the "short prompt"):

> Use the html-slides skill. First build a theme from "model.pptx". Then create a presentation that summarises "source.docx" with that theme. Save it as summary.html in the current folder.
>
> Both files are in the current folder. Nobody can answer questions: decide yourself. Do not install software or use the network.

PowerPoint: the same without the first sentence, with "template" for "theme" and `summary.pptx`.

Without the model presentation (9 December 2026, at the owner's request): "Create a presentation that summarises "source.docx". Save it as …", with "Use the html-slides skill." first on the html side, and only `source.docx` in the folder.

Sentences added to the short prompt in some runs of 0.7.3:

- **free**: "Compose every slide freely: use detached slides, with each element placed by hand, instead of the catalogue's layouts and archetypes."
- **identity**: "Reuse the model's visual identity as far as the format allows: its cover photo, its logo, the marker in front of slide titles and its dark cover and closing slides."
- **inspiration**: "Treat the catalogue's layouts and archetypes as inspiration, not as moulds: compose each slide freely so that it fills the page, and reuse a catalogue block only where it fits as it is."

Edits: one prompt with three changes (a figure corrected, a glossary slide added, a case removed), applied to a deck generated earlier.

## Skill variants

| Variant | What it changes in the skill |
| --- | --- |
| 0.7.3 | The released skill: layouts and archetypes first, numeric density limits |
| V1 | Free composition by default; "fill the page without overflow" instead of the density limits |
| V2 | As V1, but layouts kept for the cover, sections, quotations, the closing slide and plain text slides |
| V3 | V1 plus the procedure "Brand from an existing presentation" |
| V4 | V3 plus the composition rules: one grid and one gap per slide, fixed bands, like blocks through containers, text sized to its frame, restrained fills |
| V5 | V4 plus: a visual element on every slide, one motif, dark cover and closing slide, text in blocks at 16 px or more, no accent rules; theme with rounded blocks and no accent rule |

## Generation with the model presentation

| Run | Skill and prompt | Time | Tokens | Cost | Slides | Words per slide |
| --- | --- | --- | --- | --- | --- | --- |
| R1 | PowerPoint | 15.3 min | 6.62 M | $5.34 | 19 | 142–154 over the two runs |
| A3 | PowerPoint, repeat | 12.1 min | 5.59 M | $4.41 | 28 | |
| R2 | 0.7.3, short prompt | 5.6 min | 3.58 M | $2.48 | 18 | 96 |
| R3 | 0.7.3 + free | 7.5 min | 3.59 M | $2.74 | 15 | |
| A1 | 0.7.3 + free, repeat | 7.9 min | 1.91 M | $2.47 | 19 | |
| A2 | 0.7.3 + free, repeat | 6.9 min | 2.80 M | $2.48 | 17 | |
| A4 | 0.7.3 + free + identity | 8.9 min | 4.28 M | $3.06 | 18 | |
| A5 | 0.7.3 + inspiration | 9.2 min | 2.68 M | $2.89 | 22 | |
| B1 | V1, short prompt | 10.4 min | 4.71 M | $3.42 | 21 | |
| B2 | V2, short prompt | 6.8 min | 2.54 M | $2.53 | 19 | 118 |
| B3 | V3, short prompt | 10.2 min | 4.38 M | $3.43 | 19 | 143–157 over the two runs |
| B4 | V3, short prompt, repeat | 9.5 min | 4.16 M | $3.33 | 18 | |
| D1 | V4, short prompt | 10.9 min | 5.49 M | $3.73 | 18 | 135 |
| D1b | V5, short prompt | 9.1 min | 4.44 M | $3.13 | 17 | 130 |

## Generation without the model presentation

| Run | Skill | Time | Tokens | Cost | Slides | Words per slide |
| --- | --- | --- | --- | --- | --- | --- |
| N1 | PowerPoint | 6.2 min | 1.14 M | $1.93 | 23 | |
| N2 | 0.7.3 | 3.8 min | 1.83 M | $1.76 | 21 | 95 |
| N3 | V4 | 7.1 min | 2.01 M | $2.54 | 19 | 145 |
| N3b | V5 | 8.9 min | 3.03 M | $2.93 | 20 | 136 |

## Three edits on a generated deck

| Run | Deck edited | Time | Tokens | Cost |
| --- | --- | --- | --- | --- |
| A6 | R1 (PowerPoint) | 3.3 min | 2.07 M | $1.44 |
| A7 | R2 (0.7.3) | 1.8 min | 0.61 M | $0.74 |
| A8 | R3 (0.7.3, free composition) | 1.6 min | 0.68 M | $0.78 |
| B5 | B3 (V3) | 2.3 min | 0.97 M | $1.04 |

The three edits were applied in each case, and no page was broken in the freely composed decks.

## A fictional subject, to check that the new skill does not harm a simple brief

| Run | Skill | Time | Tokens | Cost | Slides |
| --- | --- | --- | --- | --- | --- |
| Pilot of 7 December | 0.7.3, subject 3 of the kit | 1.5 min | 0.48 M | | 8 |
| C4 | V3, subject 3 of the kit | 3.4 min | 0.91 M | $1.23 | 8 |

## What the pages showed

This is the reading of the agent that wrote the variants, mostly on reduced page images, and it is not blind. The owner read the first pairs and gave the judgements quoted in ADR-017; the owner's ranking of the later decks is not recorded here.

- **0.7.3, short prompt (R2, N2).** Correct and sparse: several slides are a title over a table or a list with the lower half empty, about 95 words per slide. With the model, only its colours are carried.
- **Free composition asked in the prompt (R3, A1, A2).** Pages are filled and composed: rows of boxes, chevron processes, diagrams redrawn with shapes. Three runs out of three, at one to two minutes more.
- **V3 (B3, B4).** With the short prompt alone, the level of the run where free composition and the model's identity were both asked for (A4): the model's cover picture, logo, title marker, dark cover and closing slide. Pages mix block styles (bordered, tinted, rule on the left, dark), put halves above thirds, and keep 14 to 15 px text in frames that are half empty.
- **V4 (D1).** Rows of equal cards through containers (nine containers against boxes placed one by one), one neutral fill and one accent block per slide, larger text (1 element at `fs-s` against 19 to 33 with V3; the run without the model, N3, still had 34). Some slides leave the lower quarter empty, as PowerPoint's do.
- **V5 (D1b).** The same regularity as V4, with one motif through the deck (a numbered mark opening each block, a section label above each title), dark cover and closing slide with the model's pictures, and no accent rule. The session read the model's blocks as square and set `--radius:0`, as the procedure asks, so this run does not show the rounded blocks. Two slides leave their lower third empty.
- **Without the model (N1, N2, N3).** PowerPoint chooses a palette, icons and dark section slides by itself, in less time and fewer tokens than V4 (6.2 min and 1.14 M against 7.1 min and 2.01 M). V4 fills and composes its content slides in the default theme; its cover and closing slide were the catalogue's plain ones.
- **V5 without the model (N3b).** Dark cover and closing slide, rounded blocks without rules, a numbered disc opening each column, one neutral fill and one accent block per slide, 4 elements at `fs-s` against 34 in N3. It costs more than N3 and than PowerPoint (8.9 min and 3.03 M tokens against 6.2 min and 1.14 M), and still has no icon or picture.
- **PowerPoint keeps an advantage** on icons, on photographs for section slides and on the variety of its diagrams. html-slides has no icon set.

## Limits

- One real project and one model, `claude-opus-5-5`. One run for V1, V2, V4 and V5, two for V3, three for free composition asked in the prompt. Time and tokens vary by a factor of almost two between repeats of the same run (A1 against R3).
- No count of defects, and no reading by a person other than the owner.
- The measuring machine has LibreOffice, Poppler and Pillow installed. Sessions used them to render the model and, in some runs, to darken a picture under white text. An environment without them may carry less of a model's identity.
- The variants had no cross-lineage review before these runs.
