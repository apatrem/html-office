# Pilot of the gate bench, 7 December 2026

The pilot that [ADR-016](../../decisions/016-slides-go-stop-gate.md) §8 orders before the campaign: one subject, one run per format, through the whole chain. Its purpose is to test the bench. **Its figures are one run per format: they prove nothing about either format and do not enter the gate's results.**

The campaign is on hold. On 7 December 2026 the owner said they do not want fictional briefs and want to generate from real, existing projects; ADR-016 is to be amended first. The [last section](#what-depends-on-a-brief-written-in-advance) says which parts of the kit that change touches.

## What was run

| | |
| --- | --- |
| Subject | 3, the diagnostic (8 slides, then three edits that add a ninth) |
| Bench | commit `0584b27` on `claude/gate-pilot`, no uncommitted change |
| html-slides skill | 0.7.3, `plugin/skills/html-slides` at commit `4d983df` (the folder of the tag `v0.7.3`, which was published the same day, after the runs) |
| PowerPoint skill | the copy Claude Desktop installed on 5 December 2026, frozen into the runs folder at the first PowerPoint run |
| Model, effort | `claude-opus-5-5`, `high`, Claude Code 2.1.332, claude.ai subscription (no API key, no overage) |
| Machine and tools | as in the setup table of the [README](../README.md#the-powerpoint-skills-environment); [`environment.json`](environment.json) |
| Runs folder | `~/gate-bench-runs/pilot-2026-12-07`, a new folder: the one of 27 November held a partial run and a `node_modules` folder of an earlier layout that a session could have found |
| Command | `node tools/gate-bench/gate.mjs pilot --runs ~/gate-bench-runs/pilot-2026-12-07 --subject 3` |

The whole pilot took 12 minutes of wall clock, from the first usage check (21:06 UTC) to the grid (21:18 UTC). No run was void, none failed, nothing was run twice.

## Measures per format (one run each)

| | html-slides | PPTX |
| --- | --- | --- |
| Generation: time | 1.5 min | 4.2 min |
| Generation: tokens | 482,854 | 882,926 |
| Three edits: time | 1.4 min | 2.6 min |
| Three edits: tokens | 661,445 | 1,404,163 |
| **Run: time** | **2.9 min** | **6.8 min** |
| **Run: tokens** | **1,144,299** | **2,287,089** |
| of which output tokens | 17,217 | 45,495 |
| of which cache reads | 1,031,420 (90 %) | 2,100,892 (92 %) |
| Cost at list price (an estimate; the subscription was not billed per token) | 1.32 USD | 2.46 USD |
| Tool calls, generation and edits | 27 and 25 | 27 and 28 |
| Scripted move: targets applied | 3 of 3 | 3 of 3 (the box is three shapes, moved together) |
| Moves kept after the edits | yes, all three | yes, all three |
| The format's own check on the final file | passed (`check.mjs`: 0 errors) | passed (`validate.py`) |
| Final file opens, pages | yes, 9 | yes, 9 |
| Defects counted by Codex | 0 blocking, 0 minor | 0 blocking, 0 minor |
| Usable run | yes | yes |

Both time limits (45 and 30 minutes) were far from reached. No session tried to install anything or was refused a command. The three edits were made in both formats: the control below shows that the counter sees them when they are missing.

The token figure is the kit's reading of "tokens": every token read or written. Nine tenths of it are cache reads, so it mostly measures how many model calls a session made over a growing context. The record keeps each category; the ratio html-slides to PPTX is 0.50 on all tokens, 0.38 on output tokens, 0.54 on the list-price estimate and 0.43 on time.

## The count

Codex (`gpt-6.1-sol`, `high`) counted each result once: 39 s and 14 s, 121,323 input tokens in all, no defect on any of the 18 pages.

Two checks of the counter, made outside the pilot's folder so that they change nothing in it:

- **Repeated.** Each result counted again at `high` and once at `xhigh`: no defect, three times out of three for both.
- **Control.** The pages of each deck *before* its edits, with the same expected content. The counter reported the same eight blocking defects (B5) for both formats: the old figure in the summary, the two old steps of the waterfall, the missing slide, the old title, the lever not removed, and three page numbers that the missing slide shifts. So it reads the content, and it reads it the same way in both formats.

What the control does not test is the counter's eye for layout defects (the four minor codes): both decks were nearly clean. Reading the 18 pages myself, I found three things a person could count and the counter did not. They are my reading, not the owner's sample:

1. **html-slides, page 6 (the added line chart).** Only the last value carries a label (354). The five others (412, 401, 389, 372, 361) can be read from the axis to about ±10 only. The brief asks that each chart "shows every value given". [DEFECTS.md](../DEFECTS.md) says a value "is read from its label, or from the axis when there is no label", which does not say how exactly. Counted as B3 it is a blocking defect, and the run is not usable.
2. **PPTX, pages 3 and 5 (charts).** The labels read "9,1" and "46,0" where the brief has 9.1 and 46.0. The file holds 9.1 with the format `0.0`: PowerPoint prints the decimal comma because this Mac's locale is `fr_FR`. The titles and texts of the same deck keep the point. DEFECTS.md lists "another valid notation" as not a defect.
3. **PPTX, page 3 (waterfall).** Two labels (−0,5 and −0,4) sit across the lower edge of their bar, readable. This is close to the example of M2 ("a label on a line").

The first two are questions about the defect list, and the answer changes a result; they are for the owner, and I changed nothing. The final PDFs are in `~/gate-bench-runs/pilot-2026-12-07/subject-3/<format>/run-1/render/deck.pdf`.

## The grid, as a dry run

[`grid-dry-run.md`](grid-dry-run.md) is what the grid script prints on these two runs. It reads "equivalent" (no defect on either side) and "cheaper" (R = 0.5003), hence the cell "Maintain Slides alone". **This is the script's output on two runs out of thirty, without the owner's preferences and without the sharing check: it is not a reading of the gate.**

It did show one defect of the kit, fixed in this pull request: the ratio was printed "0.500" beside "the 50 % gain is R ≤ 0.50" while the cell, computed exactly, was the one for a ratio above 0.50.

## Usage windows

| | Before the pilot | After the last session |
| --- | --- | --- |
| Five-hour window | 6 % | 26 % |
| Seven-day window | 61 % | 64 % |

So the pilot (four sessions and three short usage checks) took at most 20 points of the five-hour window and 3 points of the seven-day window. "At most": the account's other sessions draw on the same windows, and the service reports whole points only. Seen from the windows, the html-slides run and the PPTX run cost about the same (about 10 and 9 points), although the second used twice the tokens; the windows do not weigh cache reads like output.

## Estimate for a campaign of 30 runs

**An estimate from one run per format on one subject.** It assumes the other subjects cost what subject 3 cost; two of them have five slides instead of eight, and the diagrams of subject 5 may cost more.

| | Estimate | Range I would plan for |
| --- | --- | --- |
| Session time, 30 runs | 2.4 hours | 2 to 6 hours |
| Tokens, 30 runs | 51 million | 35 to 100 million |
| Five-hour window | 300 points, so four windows at the 80 % ceiling | four to six windows: two days, or one long day from an empty window |
| Seven-day window | 45 points | 30 to 60 points |
| The count, 30 results | 15 minutes, 1.8 million input tokens on the Codex subscription | |

What follows for the schedule:

- About eight runs fit in one five-hour window when nothing else uses the account. The bench stops by itself at the ceiling and resumes with the same command.
- The seven-day window is the tight one. A campaign needs it at 50 % or lower when it starts, and 35 % to be safe. It stood at 64 % after the pilot and resets on 8 December at 17:00 UTC.
- A failed run can cost far more than these runs: up to 75 minutes of session time (the two limits), and it still counts.

## What worked

- The runner: four headless sessions, each with one staged skill, no MCP server, no user setting; time, tokens per model and the usage windows recorded for each.
- The scripted move on both formats, on the three kinds of target (a text box, a chart, a table), and the check that the moves were kept. In the `.pptx` the box was three shapes and was moved as one.
- Rendering: the skill's export for html-slides, PowerPoint for the `.pptx` (33 seconds for the final check and the renderings of that run), then PDFKit for the page images.
- The two formats' own checks, the count through Codex with its fixed answer format, the grid.
- The copy of the PowerPoint skill in the runs folder. Claude Desktop had replaced the skill a third time, on 5 December; the pilot used that copy from its first PowerPoint run to the last.
- The owner's installs: `doctor` found every item, and the PowerPoint sessions used `soffice`, `pdftoppm` and Python 3.14 from the bench folder.

## What broke, and what had to be decided

Fixed in this pull request:

- **A ratio printed as a threshold it does not equal** (above). `shownRatio` adds decimals until the printed value differs from the threshold; one regression test with the pilot's own figures.
- **The README**: the LibreOffice cask (`libreoffice-still`), the installed versions, the PowerPoint skill of 5 December, the published tag.

Seen and not changed:

- **The Playwright links** that the owner's `npm install --prefix` removed were put back by `doctor`, as designed.
- **Claude Code's built-in plugins vary.** One of the four sessions listed a fifth built-in plugin (`cc-plugin-easel`); the skills offered were the same in all four. The bench records it and cannot remove it.
- **PowerPoint follows the Mac's locale** (point 2 of the count). A recipient with a French PowerPoint sees the same commas.
- **The PowerPoint skill checks its work with LibreOffice**, the bench renders with PowerPoint: already listed as a limit.
- **The usage figures are coarse** (whole points, shared with other sessions): the estimate above cannot be made finer without running more.
- **The counter counts each consequence of a missing slide** (three shifted page numbers as three B5). It changes nothing here; the defect list could say whether they are one defect.

Decided by me, for the pilot only:

- A new runs folder instead of the one of 27 November (reason in the first table).
- The two checks of the counter and my own reading of the pages. They are not steps of the pilot as ADR-016 defines it, and their results are kept apart (`~/gate-bench-runs/pilot-2026-12-07-recount`).

## Questions for the owner

1. Is a chart value without a label, readable only roughly from the axis, a blocking defect (B3)? In this pilot the answer decides whether the html-slides run is usable.
2. Is a decimal comma that PowerPoint prints because of the reader's locale a defect?
3. Should the pre-edit pages become a standing control of the counter (it costs one Codex call per result)?

## What depends on a brief written in advance

For the amendment of ADR-016. "Real project" below means a source document (for example a `.docx`) and possibly a model deck, instead of a slide-by-slide brief.

**Works unchanged:**

- The runner: new session per step, model and effort, isolation, time limits, void and failed runs, the usage ceiling, time and token records.
- Which skill a run uses, and the frozen copy of the PowerPoint skill.
- The mechanics of the scripted move (the drag in the editor, the offsets in the slide XML) and the check that moved elements kept their place.
- Rendering to PDF and page images; the two formats' own checks.
- The count's plumbing: anonymised pages, shuffled order, fixed answer format, the owner's sample.
- The defects that are visible on the page alone: B1 and B2 (text cut, overlap that hides), M1 to M3 (overflow, harmless overlap, misalignment).
- The grid, as long as there are five subjects and three runs per format; the owner's preference per subject; the token cost of an edit.

**Depends on the brief, and needs a decision:**

| Part | What it takes from the brief today | With a real source document |
| --- | --- | --- |
| The prompt of a generation | The whole brief, as text; the session's folder starts empty | The source files must be placed in the session's folder, the same for both formats. A session has to read them: the PowerPoint skill reads a `.pptx`; neither skill mentions a `.docx`, and the bench folder has no library to read one. What each format may use to read the source must be fixed, or it becomes part of what is measured. |
| Expected content for the count | The brief and the edits, given to the counter | Without a slide-by-slide expectation, B3 (chart values), B4 (content missing or different) and M4 (secondary content) have nothing to be checked against. Checking against the source document is another, heavier judgement, and it sends the real document to the counter's provider. |
| The three edits | Written in the brief, with slide numbers | Can still be written in advance per subject, but not with slide numbers or figures of a deck that does not exist yet. B5 needs them in writing. |
| The targets of the scripted move | Slide number, kind and text, written in the brief | Cannot be named before the deck exists. They would be chosen by a rule after the generation (for example the first chart, the first table and one text box), the same rule for both formats; that is a new piece of the bench. |
| "No blocking defect" in a usable run | Mostly B3 to B5 | Narrows to what remains countable. |
| `docs/gate/briefs/`, `lib/briefs.mjs`, `tests/briefs.test.mjs` | The five briefs and the checks that both formats get the same text | Replaced by a description of each subject: its source files (outside the repository), the instruction, the edits. |
| What is committed | `counts.json` quotes the text of each defect; the pilot's files are fictional | With real projects the counter's answers quote real content. They, the page images and the PDFs must stay out of the repository, or be reduced to numbers. |

One observation, from one subject: a brief that fixes every title and figure left little for either format to get wrong (no defect counted on either side). Whether that holds on other subjects is not known.

## What to write in the status files

Not edited here. Proposed:

- **`docs/STATUS.md`**, current gate: "The measurement kit is merged (#134) and its pilot ran on 7 December 2026 (one subject, one run per format; report in `docs/gate/pilot-2026-12-07/REPORT.md`). The bench works end to end. The campaign is on hold: the owner wants real projects instead of fictional briefs, and ADR-016 is to be amended first."
- **`docs/VALIDATION-V1.md`**, the go/stop measurement: "Pilot done on 7 December 2026; it tests the bench and gives no result. Campaign not run."
