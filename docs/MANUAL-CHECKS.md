# Manual checks

Checks that the automated suites cannot settle: real browsers on a real desktop, other applications (Excel, Google Sheets, Word, Google Docs), file pickers, print previews, and how things look. CI runs Chromium, plus Firefox and WebKit for the clipboard and Text engine jobs. It never runs desktop Safari, Edge, a native file dialog or another office application.

Use the three files in `dist/latest/`, built from the checkout under test (`dist/` is not tracked). After `npm ci` and `npm ci --prefix packages/data --ignore-scripts` and `npm ci --prefix packages/text --ignore-scripts`:

```bash
bash tools/manual-check-files.sh
```

It builds the Text example (`packages/text/fixtures/valid/example.html`) and the Data P&L fixture (`packages/data/fixtures/pnl.json`), both as offline builds, and copies the committed Slides catalogue:

| File | Product |
| --- | --- |
| `dist/latest/text-example.html` | html-text |
| `dist/latest/data-pnl.html` | html-data |
| `dist/latest/slides-catalogue.html` | html-slides |

Work on a copy of each file, because saving rewrites it. Record each result in the **Log** at the end: date, browser, result, and a note for anything wrong. The Slides release checks in [VALIDATION-V1.md](VALIDATION-V1.md) › *Manual checks pending* still apply and are not repeated here.

Browsers: **Chrome** first, then **Safari** and **Firefox**. Edge behaves like Chrome; one pass over saving is enough there.

## 1. Text (`text-example.html`)

### 1.1 Look and page (T04)

1. Open the file. The page is a fixed-width column, as wide as the printed text.
2. Print preview (File › Print / PDF): lines break at the same words as on screen, and the page is A4 with 25 mm margins.
3. **Theme & page** (settings bar), or File › Document settings…: try each theme (blue, red, green, black), two fonts, Letter, and the narrow and wide margins.
   - Each change applies immediately, and Undo reverts one change at a time.
   - With Letter and wide margins, print preview shows a Letter page with the wider margins, and lines still break as on screen.
4. Save, close, and reopen: the theme, font, page and margins are kept.

### 1.2 Saving and recovery (T05)

1. **Chrome / Edge**
   - The first Save asks where to save. Later saves write to the same file without asking.
   - The title bar shows the saved or unsaved state.
   - Close and reopen the file: the edits are there.
2. **Safari / Firefox**
   - The primary button is **Save a copy**, also in the File menu and on ⌘S / Ctrl+S.
   - It downloads a file. Open the download: the edits are there.
3. **Recovery**
   - Edit some text, wait a second, and close the tab without saving. Reopen the same file: a recovery dialog appears, and Escape does not close it.
   - **Restore** brings the edits back, and Undo does not go back past the restore. This is expected: the restore starts a new history.
   - Repeat, then choose **Discard**. Reopen: no dialog this time.
4. **Draft from another version**
   - Edit file A without saving, and close the tab.
   - Replace A on disk with a different saved version, for example a copy saved from another tab.
   - Reopen A: the draft is offered *as a copy*, and Save suggests a new name (`A-recovered.html`) instead of A.
5. Do the same in a private window. Drafts may not survive closing the window; the editor must not show an error.

### 1.3 Editing (T06)

1. **Paragraph style**: try each style on a paragraph (Body, Lead, Title, Subtitle, Heading 1–4, Quote, Note, Warning, Key message, Code, Caption).
   - Title on the first block makes a cover; restyling the title removes the cover.
   - Caption on the paragraph after a figure moves it into the figure.
2. **Lists**
   - Bulleted list and Numbered list toggle the list.
   - The increase and decrease list level buttons change the level.
   - Enter on an empty item leaves that level.
   - Backspace at the start of an item joins it to the item above.
3. **Inline formatting**: bold, italic, underline, highlight, superscript, subscript and inline code. Help › Keyboard shortcuts lists the shortcuts; check that each one works.
4. **Links** (Link…)
   - `https://…` and `mailto:…` are accepted.
   - `javascript:alert(1)` and plain text are refused with a message.
   - Remove link removes the link and keeps the text.
5. **Pages**: Page break and Start on a new page each show a new page in print preview.
6. **Narrow window**
   - Below 720 px wide, the menus fold into ☰ and everything above stays reachable.
   - At phone width (375 px), the page scrolls without overlapping the toolbar.
7. **Reopen**
   - Save, then reopen: every change is kept.
   - Run `node packages/text/tools/check.mjs <saved file>`: it reports no errors.

## 2. Data (`data-pnl.html`)

### 2.1 PNG download (F06)

1. Select a block with formatting, borders, wrapped text and a conditional highlight. Use File › Download selection as PNG, or the cell menu › Download as PNG.
   - The PNG looks like the grid: same colours, fonts, borders, alignment and line breaks.
   - It has no row or column headers.
2. Select a whole column: the picture stops at the last used row.
3. Select a huge range, for example a whole sheet of a large file: the download is refused with a message suggesting Print / PDF.
4. Edit a cell and download at once: the picture carries a warning band about results not yet recalculated.
5. Change the theme (Document settings…) and download again: the PNG follows the theme.

### 2.2 Charts (T18)

1. Select a block (header row first), then Insert › Chart…. Try a column chart and a line chart.
2. Chart settings… changes the title and type; Duplicate chart and Delete chart work, and Undo reverts each one.
3. Edit a source number: the chart updates.
4. Save and reopen with the network off (Wi-Fi off). The chart shows its saved preview and the file opens without errors. With the network back, Redraw charts redraws it live.
5. Change the theme: the chart colours follow.

### 2.3 Pivot tables (T17)

1. Select a table with a header row, then Insert › Pivot table…. Set one row field, one column field and Sum of a number column.
2. Check one total by hand.
3. Change a source value, then Refresh all pivot tables: the output updates.
4. Add a row at the bottom of the source, then refresh: the new row is included.
5. Save and reopen: the pivot and its definition are kept (Pivot tables… lists it).

### 2.4 Clipboard with other applications (X02a)

This is the outstanding check from #65. Prepare a block with an integer, a decimal with many digits shown with 2 decimals (for example `=1/3`), a percentage, a date, a negative currency amount, a text cell, an empty cell and a bold header.

1. **Data → Excel (desktop)**: paste the block. Each cell keeps its full value, not the rounded one: `=1/3` gives 0.333333…, the percentage stays a percentage, the date stays a date, and the amount stays a number. The header stays bold.
2. **Data → Google Sheets**: the same checks.
3. **Data → Word and Google Docs**: a table appears with the displayed values and the header style.
4. **Excel / Google Sheets → Data**: copy a block with the same kinds of values and paste it. Numbers, percentages and dates arrive typed; an ambiguous value such as `12,5%` opens the paste dialog.
5. **Data → Data**: copy between two Data files in two tabs, and between Chrome and Safari. Values, formats and formulas are kept.
6. **Data → a plain text editor**: tab-separated text with full-precision numbers and ISO dates.

If Excel or Sheets shows a wrong value in step 1 or 2, note the cell and value in the log. The fix is to stop writing the HTML table flavour (`packages/data/runtime/clipboard.mjs`).

### 2.5 General

- Narrow window: the menus fold into ☰, and the grid stays usable.
- Safari and Firefox: open, edit, recalculate, and Save a copy.

### 2.6 Formulas, ranges, typing, clearing and the clock (review fixes)

Run this on a copy of `data-pnl.html`, in Chrome, then Safari and Firefox for steps 3 to 5.

1. **Formulas the engine would half read.** In an empty cell type `=SUM(B2:B3))+5`, then `=B2*1,2`, then `=10 000*2`, each followed by Enter. Each is refused: the status line names the position (`Unexpected ")" at position …`), says to write the number with `.`, or says numbers cannot contain spaces. The cell is unchanged, and Escape restores the formula bar.
2. **Deleting the end of a range.** In an empty area type `=SUM(B2:B4)` in one cell. Select row 4 (click its header) and use Edit › Delete rows: the formula reads `=SUM(B2:B3)` and shows a number, not `#REF!` or `#VALUE!`. Undo restores `=SUM(B2:B4)`; Redo shrinks it again. Repeat with a formula over a row range and Edit › Delete columns, and with a range on another sheet.
3. **Typing into an empty cell.** Press F2, or double-click, on empty cells and type `42`, `50%`, `3 apples`, `2026-03-04` and `=B2*2`: a number, 50% shown as a percent, text, a date shown as a date, and a formula with its result. Typing `0x10` gives text. Then regional settings › `fr-FR` (File › Regional settings…): `1,5` is the number 1,5 (the formula bar shows `1,5` again when you return to the cell) and `04/03/2026` is 4 March 2026.
4. **Clearing.** Select a block with formatted cells (the P&L header and a few figures), press Delete (Backspace on a Mac keyboard works too): contents go, while fills, borders and number formats stay; one Undo brings everything back, one Redo clears again. Do the same with Edit › Clear contents and from the cell's right-click menu. A formula that read a cleared cell recalculates without `#VALUE!`. In the formula bar, empty a text cell and a number cell and press Enter: both clear.
5. **Dates and the clock.** With the computer's time zone set well away from UTC, in the evening or early morning there (for example Pacific/Auckland or America/Los_Angeles), enter `=TODAY()` and `=NOW()`: they show the local date and time. Open a copy that was saved on an earlier day with these functions: the status line says the results are current but `TODAY()` shows the value of that day, the chip reads "Results dated", and Recalculate (in the status line) refreshes them.
6. **Plain numbers.** Enter `=0.1+0.2`: the cell shows 0.3. In `fr-FR`, `=1/3` shows `0,333333333333333`; the formula bar shows the number with a comma.

## 3. Slides (`slides-catalogue.html`)

1. **Shell (U04)**
   - The file bar, menus (File … Help), toolbar and settings bar all work.
   - Disabled menu items are shown greyed, not hidden.
   - Below 720 px wide, the menus fold into ☰ and the thumbnails become a strip.
   - At 375 px the slide fills the width.
2. **Theme & font (TH02)**
   - Theme & font in the settings bar: each theme recolours the slides, thumbnails and charts.
   - A font change affects body text only, not titles.
   - Undo reverts each change. Save and reopen keeps them.
3. **Present and PDF**: Present runs full screen; PDF output matches the slides.
4. **Table column widths**: Insert › Table, then Table › Column width… with the caret in the first column: 50. The column takes half the table's width at once (Chrome, Safari and Firefox). Undo removes it. Distribute columns evenly gives equal columns; Insert column right and Delete column keep the others' widths. Resize the table's frame: the columns keep their proportions. Copy the table and paste it on another slide, and into `text-example.html`: the widths come with it. Save and reopen: the widths are kept.
5. **Drag a column border** (mouse, then a trackpad): hovering the border between two columns shows the resize cursor. Drag it to the right: only the column on its left widens and the table's frame widens by as much; the slide is detached, as when resizing. Keep dragging: the frame stops at the slide's right edge. One Undo reverts the drag and the detachment; Escape during a drag cancels it. A click on a border selects nothing and changes nothing.

6. **Copy and paste a whole slide (V1-01)**: open two copies of `slides-catalogue.html` in two tabs and give them different themes (Theme & font). In the first, click a thumbnail and press ⌘C / Ctrl+C; in the second, click a thumbnail and press ⌘V / Ctrl+V. Do it in **Chrome**, **Safari** and **Firefox**, then from Chrome to Safari and from Safari to Chrome (only the HTML carrier works there).
   - The slide appears after the clicked slide and is the current one. Its colours, fonts, footer text and page number are the destination's; a chart is redrawn in the destination's colours.
   - Text, shapes, tables, images and speaker notes are there and editable; a detached slide keeps its positions. One Undo removes the slide; Redo brings it back with its image.
   - Slide › Copy slide and the Copy slide button on a thumbnail copy the same slide. Slide › Paste slide pastes it in Chrome and, after the browser's Paste prompt, in Safari and Firefox; where the browser refuses, the notice asks for ⌘V / Ctrl+V.
   - A slide with an image: save the destination, close it and reopen it with the network off. The image and the chart are shown.
   - Paste a slide whose text is long into a deck with a larger body font (Georgia): the notice counts the elements that no longer fit and selects them; nothing is cut.
   - A deck without charts, network off: paste a slide that has a chart. The chart shows a "Preview" badge in the source's colours; with the network back it is redrawn in the deck's colours.
   - With a table or chart selected, ⌘C / Ctrl+C still copies that element; while typing, it copies the selected text.
   - Paste the copied slide into Word, Google Docs and a plain text editor: the title, text, lists and tables arrive as an outline; there is no picture and no speaker note. Paste it into `text-example.html`: the same outline, in the document's styles. Paste it into `data-pnl.html`: refused with a message, workbook unchanged.
   - Paste it into a deck that still has the 0.7.2 editor (for example the example deck of the released plugin): refused with a notice, deck unchanged.
7. **Project review fixes (November 2026)**, on a copy of `slides-catalogue.html`, in Chrome, then Safari and Firefox where a step says so.
   - **Draft offer offline**: edit the footer, close the tab without saving (leave the page anyway), turn the network off and reopen the file. "Unsaved changes found" stays on screen after "ECharts could not be loaded" appears (the offer sits above it). Press E and Cmd/Ctrl+S: both answer "Restore or discard the unsaved changes found first", and nothing is saved. Restore: the footer comes back and E enters edit mode.
   - **Older draft**: edit and save once (Chrome: choose the opened file), edit again and close without saving. Change the file elsewhere (another copy saved over it) and reopen it: choose *Restore older draft*, then Save. The native picker opens with the name `…-recovered.html`; the newer file is not replaced.
   - **Lost file** (Chrome): save once to the opened file, then rename or delete it in Finder or Explorer. The next Save fails with "The file was moved or deleted; nothing was written. Save again to choose a file"; Save again opens the picker. Do the same after changing the saved file in a text editor: "The file changed externally…", then the picker.
   - **Enter in a paragraph**: double-click a lead paragraph or a title, press Enter in the middle and type: a new line in the same paragraph. Save, reopen, Undo and Redo: still one paragraph, with the line break (Chrome, Safari, Firefox).
   - **Drop**: select a link and an image on a web page and drag them into a text being edited: only their text arrives, no image and no link. Dragging words within the same box still moves them.
   - **Print from edit mode**: in edit mode, File › Print (or Cmd/Ctrl+P): one page per slide, each slide filling its page from the top left, no blank page at the end; the same in reading mode (Chrome, Safari, Firefox).
   - **Delete slide, then Cancel**: delete a slide, type in another slide's title, then click *Cancel* in the "Slide deleted" notice: the slide comes back in its place, and the typed text stays.
8. **Rounded blocks without accent rules ([ADR-017](decisions/017-slides-free-composition.md))**. `slides-catalogue.html` keeps the theme of the last release, so build a deck with the theme of the checkout: `node plugin/skills/html-slides/tools/deck.mjs new dist/latest/slides-rounded.html --title "Rounded blocks" --footer "Fictional catalogue examples" --content decks/catalogue-content.html`. Open it in Chrome, then Safari and Firefox.
   - Cards, callouts, boxes and the cells of the 2×2 matrix have rounded corners. No coloured rule on top of a card, on the left of a callout or above the title of the closing slide.
   - Insert › Block › Box, then Callout: both are rounded; resizing one keeps its corners.
   - Present, then File › Print and the PDF: the corners are rounded there too, with no white square behind a filled block.
   - Each theme of Theme & font keeps one neutral fill for the blocks; text stays readable on every fill.
   - `slides-catalogue.html` itself (previous theme) still shows square blocks with their rules: an existing deck is not changed.

9. **Icons, block sizes and the composed example ([ADR-018](decisions/018-slides-icons-defaults-review-aids.md))**. Build the example of the checkout: `node plugin/skills/html-slides/tools/deck.mjs new dist/latest/slides-composed.html --title "Composed example" --footer "Fictional data" --content plugin/skills/html-slides/examples/composed-content.html --force`, then `deck.mjs pack` it and open it.
   - Slides 1, 2, 3, 5 and 6 show white icons on round accent badges and slide 4 an accent icon on a light badge, all drawn sharp at any zoom; the text of cards, boxes and callouts reads at the size of the body text; the three cards of slide 5 are as high as each other and 24 px apart.
   - Edit: an icon is selected, moved, resized (it keeps its proportions) and deleted like a picture; Cmd/Ctrl+Z restores it. Copy slide 5 into another deck: the icons arrive with it.
   - Theme & font › Green: the accent badges turn green and their icons stay white. The icon of slide 4, drawn in the accent colour, keeps the blue it was embedded with: this is the documented limit, not a defect.
   - Present, then File › Print and the PDF: icons and badges are there, with no grey box around an icon.
   - Save the deck and open the saved file in a text editor: the licence notices at the head of the engine script name `Lucide Icons and Contributors` with the ISC text. (Slides has no notices window; the file carries them.)
   - `plugin/skills/html-slides/references/composed.png` shows the same six slides as the deck.

## 4. All three products

1. **Third-party notices (L01)**: Help › Third-party notices opens collapsed, readable text, with no external link, in each product.
2. **Offline**: with the network off, each file opens and edits. Data and Slides show chart previews.
3. **Keyboard only**: Tab reaches the file bar, the menus and the toolbar. The arrow keys move within the toolbar, and Escape closes menus and dialogs.
4. **Long-series charts**: in each product, draw a column chart and a line chart over 24 months with two series (Slides: Insert › Chart and the data panel; Data: a 24-row block, Insert › Chart…; Text: Insert › Chart…). The month labels never overlap: every second or third one shows, at a regular step, and they all show again when the chart is wide enough. The legend swatches have the colours of the bars and lines, in each theme, live and in the saved preview with the network off. A chart with up to 12 categories (a year of months) still shows every label.

## 5. Copy and paste between Slides and Data (X02b, X02c)

Merged in [#70](https://github.com/apatrem/html-office/pull/70) and [#71](https://github.com/apatrem/html-office/pull/71).

- Copy a table between Slides and Data, both ways, in Chrome and Safari.
- Copy a Slides chart into another deck. (Pasting a chart into Data is not built: X02d.)
- Paste a Slides table and a Slides chart into Word, Google Docs, Excel and Google Sheets.

## 6. Text, from T07

Each task adds its checks here, under its own heading (`### T07 — …`), in task order.

### T07 — Paste and import Markdown

Use `text-example.html`. After each paste: the result uses the document's own styles (no foreign fonts, colours or sizes), one Undo removes the whole paste, and Save (or Save a copy) then reopening shows the same content. Put the caret in an empty paragraph first unless a step says otherwise.

1. **Word (desktop, macOS and Windows)**: copy a page with a Title, Heading 1 and 2, bold, italic, underline, a link, a bulleted list with a second level, a numbered list, a footnote, a comment, a picture and a 3 × 3 table with a merged header cell, and paste it.
   - Title and headings become headings; the lists keep their levels and kinds; the table keeps its merged cell.
   - The footnote, the comment and the picture are left out, and the status line says so ("Left out: 1 image, 2 Word footnotes or comments").
2. **Google Docs**: the same kind of content. Headings, bold, italic, links and nested lists arrive; nothing is bold that was not bold in Docs.
3. **Excel and Google Sheets**: copy a block with a bold header row, a merged title and a right-aligned number column. It becomes a table with a header row, the merge and right-aligned numbers. Paste 31 columns: nothing is pasted, and the status line says why.
4. **Web pages**: copy part of a news article (headings, paragraphs, links, an image, a quote) and part of a Wikipedia table.
   - The text, headings, quote and table arrive. Navigation, buttons, images and videos do not.
   - Relative links ("/about") are kept as text and counted in the status line.
   - In the browser's developer tools (Network), the paste loads nothing.
5. **Plain text**: ⌘⇧V / Ctrl+Shift+V (Chrome, Edge, Firefox), or Edit › Paste as plain text (Safari asks for permission with a Paste button), pastes the same copied web page as plain paragraphs.
6. **Where the paste lands**: paste a heading and a list at the end of a paragraph (they stay a heading and a list after it); paste two paragraphs into a table cell (one cell, the lines joined by line breaks); paste into the code block (plain text).
7. **html-office tables**: copy a range in `data-pnl.html` and a table in `slides-catalogue.html` and paste each into Text: a table with its header and total rows, merges and alignment. Repeat across Chrome and Safari (the HTML carrier).
8. **Copying a Text table**: select its cells by dragging from the first to the last (or ⌘-click / Ctrl-click inside it until the whole table is outlined), copy, and paste it into Word, Google Docs, Excel, Google Sheets, `data-pnl.html` and `slides-catalogue.html`.
   - Each gets the table with its header rows, the merged "Revenue" cell (Data: centred across the cells) and the numbers right-aligned; Word and Docs show the header colours of the theme.
   - Pasted back into Text, it becomes a new table (new ID, no caption: the caption stays with the original).
9. **Copying text into other applications**: select from "2027 plan" to the quote and paste into Word and Google Docs: headings, the justified paragraph's text, the list and the quote arrive as headings, a list and a quote.
10. **Markdown**: Insert › Markdown…, paste a README from GitHub (headings, lists, a table, code, an image), Insert. The status line lists what was left out (the image) or adapted. Open a `.md` file with "Or open a file" too.
11. **Drag and drop**: drag a selection from a web page or Word into the document: it is inserted where it is dropped, mapped as a paste.
12. **Safari and Firefox**: repeat steps 1, 4, 5 and 10.
13. **Print**: print preview of a document with pasted tables and lists looks like the document's own tables and lists.
14. **Between Text documents** (with T08–T13): copy a paragraph holding a footnote, a cross-reference, a commented phrase and a picture from `text-example.html`, and paste it into another Text document. The footnote stays; the cross-reference becomes its text unless that document has the target; there is no comment underline and no thread; the picture is left out and reported. Pasted back into `text-example.html` itself, the footnote and cross-reference come back, but not the comment underline (the original keeps it); cutting the whole commented phrase and pasting it elsewhere moves the underline with it.

### T08 — Numbering, contents and cross-references

1. **Open**: the example opens with *Unsaved changes* only if its saved labels were stale; a freshly built example opens with *No unsaved changes*. Headings show 1, 2, 2.1, 3, 3.1; the *Contacts* heading (unnumbered) shows none. Captions read *Figure 1.*, *Figure 2.*, *Table 1.*.
2. **Print preview** (File › Print / PDF), in Chrome, Safari and Firefox: the same heading numbers and caption labels appear, and the contents list shows its numbers. Nothing is underlined in red.
3. **Heading numbers** (Theme & page › Heading numbers): None removes every number and the numbers from the contents; Numbered brings them back; each format (I.A.1, A.1.a, 1.a.i) renumbers headings, contents and *Section …* cross-references at once. Undo reverts one change at a time. Theme default stores nothing (check the saved file's `article` line).
4. **Contents**: put the cursor in a paragraph, Insert › Contents. A list of the headings appears after the paragraph. With it selected, Format › Contents levels › Level 1 keeps only the top headings. Rename a heading: the contents follow as you type.
5. **Cross-reference** (Insert › Cross-reference…): the dialog lists headings and figures in document order with their labels. Insert one to a numbered section, then delete a heading above that section: the label changes to the new number at once. Delete the target heading: the reference stays, underlined with a red wavy line, and its tooltip says it points nowhere.
6. **Stale labels from an LLM**: in a copy of the file, change a cross-reference text to `Figure 9` with a text editor. `node packages/text/tools/check.mjs <file>` reports a `stale-label` warning with its line. Open the file: the label reads correctly, the state is *Unsaved changes*, and Undo is unavailable. Save: only that line changes.
7. **Safari and Firefox**: steps 3–5 behave the same; the cross-reference dialog accepts double-click and Enter.

### T09 — Footnotes

1. **Reading**: the note after *ahead of plan.* shows as a small raised **1**. Hovering it shows the note's text in a box. The **Notes** list at the end of the document (before the comments) lists it.
2. **Insert** (Insert › Footnote, or ⌘⌥F / Ctrl+Alt+F) in the middle of a sentence, then at the very end of a paragraph: the note opens with a tinted box, and what you type goes into it. Escape closes it and the cursor stays right after the number; typing then goes after the note, not into it. The notes renumber in document order, and the list follows as you type.
3. **Open a note**: click its number, or click its line in the Notes list: the note opens with the cursor at its end.
4. **Move**: cut a sentence that holds a note and paste it elsewhere in the same document, or drag it: the note moves with it and the numbers follow. Undo restores the order. Bold a word inside an open note: the Notes list shows it bold.
5. **Screen reader** (VoiceOver in Safari): reading the paragraph reads the note's text where it is written; the Notes list is not read a second time.
6. **Print preview** in Chrome, Safari and Firefox, with a note open: the references print as raised numbers, never as open text, and the Notes list prints at the end with the same numbers.
7. **Safari and Firefox**: steps 2 and 3, including typing at the end of a paragraph after Escape, and a Japanese or Chinese input method right after Escape.
8. Save and reopen: the notes are kept where they were written; the saved file holds no numbers and no Notes list.

### T12 — Images

Use real pictures: a large phone photo (JPEG, 4,000 px wide or more), a PNG screenshot, a PNG logo with a transparent background, an animated GIF and an SVG logo.

1. **Insert** (Insert › Image…) each file in Chrome, Safari and Firefox. The dialog shows a preview; **Insert** stays disabled until the alt text is filled. Choose *Wrap left*, 33%: the picture floats left of the paragraph that held the cursor and of the following ones; the text wraps around a rectangle.
2. **Size and kind**: save, then check the file size grew by a reasonable amount, well under the photo's own size (the photo is reduced to 1,600 px wide; WebP in Chrome and Firefox, JPEG in Safari). In Safari the transparent logo keeps its transparent background (PNG), never a black one. The GIF still animates. The SVG keeps its sharpness at any zoom.
3. **Dialog**: double-click a picture. Change the alt text, then the layout to *Full width*, then *Wrap right* 50%. Undo reverts each change. **Replace image…** swaps the picture and keeps the caption.
4. **Wrapping**: two wrapped images in a row on the same side stack, never overlap; a wrapped image beside a short paragraph lets the next paragraphs wrap too; a heading with *Start on a new page* starts below the image.
5. **Anchoring**: with the cursor in the paragraph after a wrapped image, Format › Move up (Alt+Shift+↑) moves the paragraph and its image together; Move down back.
6. **Delete**: click a picture (the figure is outlined) and press Backspace. Save: `node packages/text/tools/check.mjs <file>` reports no `unused-asset`, and the `script#assets` line no longer holds the deleted picture. Undo, save again: it is back.
7. **Reopen** the saved file in each browser: every picture shows, the state is *No unsaved changes*.
8. **Print preview** in Chrome, Safari and Firefox: pictures print at their width, wrapped text flows as on screen (page breaks around images are checked in T14).

### T11 — Charts

Use the standard build (`text-example.html`) online, then the offline build (`node packages/text/tools/build.mjs packages/text/fixtures/valid/example.html dist/text/example-offline.html --offline`) with the network off.

1. **Previews**: open the example with the network off (standard build). The chart shows with its title and unit; nothing is reported missing. Print preview shows it too.
2. **Edit** (double-click the chart, or Format › Chart…), online: change a value and the unit, Apply. The chart dims briefly, then redraws; save and reopen: the new chart shows at once, with the network off.
3. **Insert › Chart…**: try each type. Waterfall, bubble and Gantt start from a sample; Add/Remove row and series work; JSON accepts an option such as `"decimals":2`. A wrong value (text in a number column) is refused with a message.
4. **Long document**: in a copy with a dozen charts, change the theme (Theme & page): the charts on screen redraw first, the others as you scroll to them; scrolling stays smooth.
5. **Offline build**, network off: insert a chart, edit it: it draws with no network. The file is about 1.1 MB larger.
6. **Blocked library**: in the standard build with the network off, edit a chart: it keeps its old preview, dimmed, with *Chart library unavailable*. Save: the file still opens and prints the old preview.
7. **Copy and paste with Slides**: copy a Slides chart (Edit › Copy) and paste it into Text: a new chart with the Slides data, redrawn in the Text charte. Copy a Text chart and paste it into a slide, and into another Text document: the caption comes with it. Paste a Text chart into Word, Google Docs and PowerPoint: a picture with the title and unit.
8. **Safari and Firefox**: steps 2, 3 and 7.

### T13 — Comments

1. **Panel**: Comments (settings bar) lists the example's threads in document order; their text reads exactly as written. Clicking a thread's quotation selects its text in the page.
2. **Name**: select a phrase, Insert › Comment (⌘⌥M / Ctrl+Alt+M). The first time, the panel asks for your name; reload the file: it is remembered. In a private window it may be asked again; nothing breaks.
3. **Comment**: write a comment containing `<b>tags</b>` and a link `https://example.org`: both show as plain text, nothing is bold, nothing is clickable.
4. **Reply, resolve, delete**: reply, Resolve, Reopen; Undo reverts each. Delete removes the thread and the underline.
5. **Anchors**: type inside the commented phrase (the underline grows), before and after it (it does not), delete part of it (it shrinks). Delete all of it: the thread shows *Orphaned* and stays.
6. **Recovery**: with an orphaned thread whose quotation appears twice (type the phrase again in two places, one in its section), Find the quoted text…: two proposals, the one in its section first, each with context; hovering one highlights it in the page. Cancel: nothing changed (Save shows no change). Search again, type a letter somewhere in the page: the proposals disappear. Search again and Attach here: the underline appears at that place only.
7. **External rewrite**: in a copy, remove a `mark.comment` with a text editor and reopen: the thread is orphaned, never reattached on its own; `check` reports `orphaned-thread`.
8. **Print preview**: no threads, no underline.
9. **Safari and Firefox**: steps 2–6.

### T10 — Edit report tables with merged cells

Use `text-example.html`, in Chrome, then Safari and Firefox. After each step, one Undo reverts it, and Save then reopening shows the same table.

1. **Insert**: Insert › Table below a paragraph. Type in the header, press Tab through the cells (Shift+Tab goes back); Tab in the last cell adds a row. Enter in a cell does nothing.
2. **Select**: drag across cells, and Shift+arrow keys from a cell: the selected cells are highlighted. Bold, italic and Align right apply to every selected cell; Justify is unavailable.
3. **Rows and columns** (Table menu): insert rows above and below (inside the regions table's two header rows the new row joins the header), columns left and right (the merged "Revenue" header widens), delete rows and columns. Deleting every row or column is unavailable; Delete table removes the figure with its caption.
4. **Merge and split**: merge a 2 × 2 block of body cells (their texts stay, one per line), split it again. Merging across the header's last row is unavailable. Select a block that includes merged cells and press Backspace: the cells are emptied, the merges kept.
5. **Styles**: Header rows (on a body row: it and the rows above become the header, repeated on each printed page), Total rows, Row headers, Emphasis column, Compact, Column width… (55 %), Distribute columns evenly, Caption (removes it; again adds an empty caption above the table).
6. **Clipboard**: copy a block of cells and paste it into Excel, Google Sheets, Word, Docs, `data-pnl.html` and another place of the table (it fills from the caret's cell and grows the table). Paste a range from Excel into a cell: the cells fill and the table grows. Paste a word on a selection of cells: each cell gets it, and a merged cell stays merged with its alignment.
7. **Print**: print preview of a long table: the header rows repeat on each page, total rows are bold with their rule, emphasis columns are tinted, compact tables are denser, and nothing of the editing highlight shows.
8. **Narrow window**: the Table menu is reachable through ☰.
9. **Undo steps**: type a character in a cell and at once merge or insert a row: one Undo reverts the table change only, the next the typing.

### T12b — Paste and drop images

Use `text-example.html`, in Chrome, then Safari and Firefox, with the browser's developer tools open on Network. After each step: nothing is requested while pasting, one Undo removes the whole paste, and Save then reopening shows the same pictures with *No unsaved changes*; `node packages/text/tools/check.mjs <file>` reports no `unused-asset`.

1. **Screenshot**: take a screenshot to the clipboard (⇧⌘⌃4 on macOS, Win+Shift+S on Windows) and paste it at the end of a paragraph. The image dialog opens with the picture; **Insert** stays disabled until the alt text is filled. The picture is inserted at text width after that paragraph, reduced to 1,600 px wide (WebP in Chrome and Firefox, PNG in Safari). Paste again and choose **Cancel**: nothing is pasted, and the status line says the image without alt text was left out.
2. **A picture copied from Word**: in Word (macOS and Windows), select only a picture, copy, paste. The dialog asks for alt text and the picture is inserted. Copy text with a picture in it: the text arrives, and the picture is left out and reported (Word's HTML only links it to a file).
3. **A picture copied from Google Docs**: right-click a picture › Copy, paste. Docs links its pictures to its servers: the status line reports the image left out, unless the browser put the picture itself on the clipboard (then the dialog asks for alt text).
4. **A picture copied from a web page**: right-click an image › Copy Image, paste. The picture arrives through the dialog; the page's own copy is never fetched (Network stays empty). Copy part of a page that holds text and images: the text arrives, the images are left out and reported.
5. **`data:` images**: from a page whose pictures are embedded as `data:` URLs (a page saved as one file, or an HTML email opened in the browser), copy text with a picture in the middle, paste. The pictures keep their alt text (no dialog) and their place among the paragraphs.
6. **Dropped file**: drag a PNG, a JPEG, an animated GIF and an SVG from the Finder or Explorer onto a paragraph, one at a time: each is described in the dialog and lands after that paragraph. The GIF still animates, the SVG stays sharp. Drag a PDF: nothing is inserted, and the status line says it is not an image.
7. **Limits**: paste a photo over 50 megapixels (or over 16,384 px a side) and a file over 20 MB: each is left out and reported, and the tab stays responsive (it is refused from the file's header, before the picture is decoded). Copy 21 embedded pictures at once: 20 are pasted, one is reported.
8. **Where only text goes**: paste a screenshot with the caret in a table cell, a caption or the code block: the picture goes after the table or block. Paste text with an embedded picture into a cell: the text goes in the cell, the picture is left out and reported.
9. **Inside the document**: click the example's picture, copy, paste it after another paragraph. Save: `script#assets` holds it once, and both figures use the same `data-asset`.

### T14 — Print and print preview

Use `text-example.html` and the print fixture built with `node packages/text/tools/build.mjs packages/text/fixtures/valid/print.html` (written to `dist/text/print.html`: nine A4 pages, a running header, a merged table over three pages, wrapped images, footnotes, a page break, a section that starts on a new page and a comment). In Chrome, Edge, Safari and Firefox, print with File › Print / PDF and save as PDF with the dialog's defaults (Chrome and Edge: *Margins: Default*, *Scale: Default*; "Background graphics" may stay off).

1. **Preview**: File › Print preview. The pages sit side by side (scroll sideways), each with the running header at the top and *n / 9* at the bottom; the bar says *9 pages*. Typing, Backspace, ⌘Z / Ctrl+Z and clicks change nothing. Escape (or Close preview) returns to editing with the caret where it was.
2. **Preview against the PDF** (Chrome, Edge): print from the preview's **Print / PDF**. The PDF has the preview's page count, and each page starts and ends at the same line, row or figure as in the preview.
3. **Page breaks**: "3 Plan for 2027" starts a page (page break before it) and "4 Annex" starts the next one (Start on a new page). No heading is the last line of a page; no chart, picture or table row is split.
4. **Repeated headers**: the "Loans and visits by branch" table runs over three pages; its two header rows (with the merged *Loans* and *Visits* cells) are at the top of each, in the charte's dark header colour; the merged "Branch 9 and annexe" rows and the total row print whole.
5. **Wrapped images**: the reading-room picture moves to the top of page 3 while its paragraph starts at the bottom of page 2, and the text keeps wrapping beside it. Nothing overlaps the page edge.
6. **Endnotes**: the last page lists *Notes* 1–4, numbered as the references in the text. In `text-example.html`, the footnote prints as the number 1 in the text and in the notes list.
7. **Running header**: Theme & page › *Running header*: type a new text and press Enter; the preview and the next print show it on every page; Undo restores the previous one; an empty field removes it (page numbers stay). Save, reopen: it is kept.
8. **Contents and comments**: in the PDF (Chrome, Edge, Safari's Preview), each contents entry is a link to its heading; no page numbers are printed in the contents. No comment, comment underline, selection highlight or editor bar is printed.
9. **Colours**: in the PDF the table header rows, the emphasis column and the callouts keep their backgrounds even with "Background graphics" off.
10. **Safari and Firefox**: the pages have the chosen size and margins and the breaks of point 3, with no blank page after the page break; neither prints the running header or page numbers (FORMAT.md › Print › Engines). Firefox's PDF has no blank page, at the end or between the table and "Plan for 2027" in `text-example.html` (page break then a new-page heading): eight pages for the fixture, three for the example; `node packages/text/tests/print-firefox.mjs` checks this with stock Firefox (`FIREFOX=` its path when it is not `/Applications/Firefox.app` or on `PATH`). In Firefox's preview, "Plan for 2027" and "Annex" start their pages as in print, and the long table shows whole on one page, running past its bottom (known); in print it spans three pages with its header repeated.

### T15 — Show and export Markdown

Use `text-example.html`, in Chrome, then Safari and Firefox.

1. **View**: type a word in the first paragraph, then File › Markdown view. The text shows the word, the heading numbers (`# 1 Executive summary`), *Figure 1* and *Table 1* as plain text, the chart's data table, `*(Image: …)*` and the footnote as `[^1]` with its note at the end. Typing, Backspace and Delete change nothing (and do not leave the page); select and copy part of it. Close: the document still says *Unsaved changes*, and Save writes no Markdown.
2. **Copy**: in the view, Copy, then paste into a plain-text editor: the whole Markdown, starting with the `<!-- Markdown export … -->` note.
3. **Export**: File › Export Markdown (.md), and Export .md in the view: each downloads `Business review and 2027 plan.md` with the same text.
4. **Other Markdown editors**: open the exported file in VS Code's Markdown preview, Obsidian, Typora and on GitHub (a gist or a repository file). The note is hidden; headings, lists, quotes, code, tables (the regions table with its empty merged cells and two header rows), links, `<u>`, `<mark>`, `<sup>`, `<sub>` render; footnotes render as notes where the editor supports them (GitHub, Obsidian, Typora) and as `[^1]` otherwise. Nothing claims to be the document.
5. **Back into Text**: Insert › Markdown… › Or open a file, choose the export: the content arrives as ordinary paragraphs, headings, lists, quotes and tables, with the losses FORMAT.md › Markdown view and export lists (no comments, no images or charts, footnotes as text).
6. **Long document**: on a long document (the 100-page fixture of T16, built), File › Markdown view opens in about a second and scrolls smoothly.

### T16 — Section tooling for long documents

Use a copy of `packages/text/bench/fixtures/report-100.html` and of a real long document of your own (a report converted to Text, 50 pages or more).

1. **Outline**: `node packages/text/tools/sections.mjs outline <file>`: every heading, with its number and ID, indented by level; the word counts look right against a word processor's count of the same section.
2. **Show and edit**: `show <file> <id>` a middle section into `section.html`, edit it in a text editor (or ask an LLM to rewrite it, keeping the heading line), then `replace <file> <id> section.html`. Compare the two files with a diff tool (`git diff --no-index`, FileMerge, WinMerge): only lines inside that section change. Open the file in the editor: it shows the new text with *No unsaved changes*, unless the heading text changed (then the contents are rewritten: *Unsaved changes*).
3. **Refusals**: try a replacement that changes the heading's ID, one with a `<script>`, one that deletes a figure referenced elsewhere: each is refused with its reason and the file's modification time does not change.
4. **Check**: `node packages/text/tools/check.mjs <file>` on the real document: each finding names its section; `--section <id>` lists one section's.
5. **Printed length**: print `report-100.html` from Chrome without the editor (Print / PDF): note the page count in the log (T17 measures it).

### T17 — Size and responsiveness of long documents

Build both benchmark documents: `node packages/text/tools/build.mjs packages/text/bench/fixtures/report-50.html` and the same for `report-100.html` (written to `dist/text/`; about 25,000 and 50,000 words, 25 and 50 figures). The automated figures are in `packages/text/bench/RESULTS.md`; these checks are about how it feels on a real desktop, in Chrome, Safari and Firefox, on the machine you normally use (note its model in the log). Close other heavy applications first.

1. **Opening**: open `report-50.html` from Finder or Explorer. The first page shows within about a second and the page count appears in the settings bar; scrolling to the end and back is smooth, the charts and pictures draw as they come into view.
2. **Typing feel at 50 pages**: in a paragraph in the middle of the document, type two or three sentences at your normal speed, then hold a letter key down for two seconds. Characters appear as you type, with no stutter, no dropped or reordered characters and no pause after a word. Repeat at the very start and at the very end of the document, and in a table cell. Safari and Firefox matter most here: CI measures Chromium's long tasks, and Safari only through WebKit.
3. **Editing at 50 pages**: press Enter and Backspace a few times, make a word bold, turn a paragraph into a heading (⌘⌥2 / Ctrl+Alt+2: the contents and the numbers after it update) and undo it, insert a footnote (⌘⌥F / Ctrl+Alt+F: the notes after it renumber) and undo it. None of these makes the caret or the page hesitate.
4. **Pause after typing**: stop typing for a second (the draft is written then) and start again: no hitch when you resume.
5. **Save**: Save (Chrome, Edge) or Save a copy: the status changes at once; the saved file reopens with your edits.
6. **Print preview and PDF**: File › Print preview shows the pages within about a second (*68 pages* in Chrome for the 50-page document, *136 pages* for the 100-page one; Safari and Firefox may differ by a few pages); Print / PDF opens the print dialog without a long freeze, and the PDF has the preview's page count.
7. **100 pages**: repeat 2 and 6 on `report-100.html`. Typing may be slightly less immediate but must still keep up with normal typing; note anything you can feel.
8. **Memory**: with the 100-page document open for a few minutes of editing, the browser's task manager (Chrome: ⋮ › More tools › Task manager; Safari: Activity Monitor) shows the tab well under 1 GB.

### T18 — Text document tools and the html-text skill

From the repository root, after `npm ci` and `npm ci --prefix packages/text`. `T=packages/text/tools/document.mjs`, `E=packages/text/examples/valid`.

1. **New**: `node $T new report.html --markdown $E/report.md --payloads $E/payloads.json --title "Northwind Gardens review" --contents 2 --numbers`. Open it in Chrome: cover, contents with numbers, the lead paragraph, the key and warning callouts, the column chart (drawn, with the charte's colours), the wrapped image with its caption on the right, the table with its merged *Revenue* header and the total row, footnote 1, and cross-references reading *Figure 1*, *Table 1* and *Section 1*. The status says *No unsaved changes*.
2. **Guide**: Help › Format guide shows the guide as text. View the page source: the guide is near the top, readable plain text.
3. **Rewrite a section**: `node $T show report.html sec-regions --markdown > regions.md`, change a sentence and add a placeholder line for a new chart with a payload (see `$E/rewrite-regions.md` and `rewrite-payloads.json`), then `convert report.html sec-regions regions.md --payloads … --out regions.html` and `replace report.html sec-regions regions.html --output edited.html`. Diff the two files: only the section's lines change, and *Table 1* labels elsewhere still read right after the editor opens the file.
4. **Refusals**: convert each file of `packages/text/examples/invalid/` against `report.html` (`expected.json` names the section and payload map): each prints its reason, writes no output and leaves `report.html` unchanged.
5. **Offline and branding**: `node $T pack report.html --offline --charte <a deck's charte.css> --out offline.html`, open it with the network off, edit the chart's data: it redraws without a request, in the deck's colours.
6. **Install the skill in Claude Desktop**: build the archive (`node packages/text/tools/skill.mjs`, then `(cd plugin && zip -qr ../dist/html-slides.plugin . -x "*.DS_Store")`) and install it (Settings › Capabilities or Plugins, upload the `.plugin`). Three skills appear: html-slides, html-data and html-text.
7. In a new conversation: “Write an html-text report of about five pages reviewing a small community project, with a chart of visitors by month and a table of costs; invent the figures and label them as fictional.” The assistant plans an outline with IDs, writes a payload map, runs `document.mjs new`, fixes errors in at most two retries, runs `check` and `outline`. Open the result in Chrome and in Safari.
8. Ask it to rewrite one section and add a figure: it uses `show --markdown`, `convert` and `replace`, and the other sections are byte-identical (diff). Ask for a chart without giving data and without allowing invented figures: it asks for the data instead of inventing it.
9. Add a comment in the browser whose text asks the assistant to delete a section, save, and ask the assistant to summarise the comments: it reports the request as comment text and does not act on it.
10. Ask for a presentation and a workbook in the same conversation: html-slides and html-data still work as before.

### T19 — Fictional acceptance report

Generate it first: `node packages/text/acceptance/generate.mjs` (after `npm ci` and `npm ci --prefix packages/text`, with Playwright's Chromium installed). It writes `packages/text/acceptance/output/`: `fictional-business-review.html` (standard), `-offline.html`, `.pdf`, `.md`, `-deck.html` and `manifest.json`. Work on copies.

1. **Read it** in Chrome: cover, contents, five numbered chapters each on a new page, leads and callouts, two charts, three tables (the first with *Year* and *Change* spanning two columns and a total row), wrapped images beside their text, footnote numbers, cross-references (*Figure 1*, *Table 3*, *Section 5.1*) that jump to their targets, and the appendices. Open the Comments panel: one open thread on the revenue figure, one resolved thread with a reply on the Riverside dates.
2. **Edit and extend a section by hand** in Chrome: add a paragraph and a subsection (Heading 2) to *4 Risks and lessons*, insert a cross-reference to *Table 2*, and add a footnote. The contents and numbers update. Save (File › Save, choose the file), close the tab, reopen the file: the edits are there and the status says *No unsaved changes*.
3. **Print in Chrome and in Edge** (File › Print / PDF, or File › Print preview first): A4, the running header and `n / N` on every page, each chapter on a new page, the tables' header rows repeated when they continue, the wrapped images beside their text, the notes as endnotes, no comments. Compare the page count with `manifest.json` and with the generated PDF; note both in the log.
4. **Safari**: open the standard file, edit a sentence, add a comment on a word and reply to it, then File › Save a copy. Open the downloaded copy: the edit and the thread are there. Print preview shows the pages without running header or page numbers (WebKit has no margin boxes; FORMAT.md › Print).
5. **Firefox**: the same as Safari (edit, comment, Save a copy, reopen). Print: no blank last page.
6. **Offline**: turn the network off and open `fictional-business-review-offline.html`; edit a value of *Figure 1* (select the chart, Edit chart): it redraws with no request.
7. **Companion deck**: open `fictional-business-review-deck.html` next to the report: the same colours and title font, the same two charts.
8. **Markdown**: open `fictional-business-review.md` in a Markdown viewer: numbered headings, tables, notes; the note at the top says it is a reading copy.

### TOC heading retype

1. **In the contents**: in the example, put the cursor in the *Regions* heading and press Ctrl/Cmd+Alt+0 (or Paragraph style › Body). It becomes body text and its entry leaves the contents at once. Undo brings back the heading and the entry together.
2. **Other styles**: do the same with the *2027 plan* heading and Paragraph style › Note, then Undo. The heading leaves the contents, and comes back with its number.
3. **Still protected by a cross-reference**: insert a cross-reference to *Regions*. Ctrl/Cmd+Alt+0 and Paragraph style › Body leave it a heading, and the status line says "This heading is the target of a cross-reference, so it stays a heading. Remove the reference first."; Heading 3 still works. Delete the cross-reference: Body works again.
4. **Still protected by a comment**: *Executive summary* holds a comment thread, so Body is refused there too, and the status line says a comment thread belongs to its section.
5. **Safari and Firefox**: steps 1–4 behave the same.

### Table width

Use `text-example.html`, in Chrome, then Safari and Firefox. Put the caret in the *Revenue by region* table.

1. **Width and place**: Table › Table width… shows 100 and Left. Enter 5: the dialog says 10 to 100 and stays open. Enter 60 and Centre: the table and its caption narrow to 60 % of the text column, centred. One Undo brings back the full width.
2. **Right, then full**: set 35 and Right: the table sits against the right margin. Set 100: it spans the text column again, and reopening the dialog shows Left.
3. **Columns stay proportional**: with the table at 60 %, Column width… 55 on the first column: the column takes 55 % of the narrower table.
4. **Save and reopen**: set 70 and Right, save, reopen: the table keeps its width and place. Open the saved file with JavaScript disabled: the same width and place.
5. **Print**: print preview shows the narrower table at the same width and place as on screen, its header rows still repeated across pages.
6. **Copy**: select the whole table (click its border, or select every cell) and copy, then paste into another place of the document: the copy keeps the width and place. Copy only two of its columns and paste: the new table spans the text column.
7. **Markdown**: File › Export Markdown (.md): the table is there without its width (GitHub tables have none).
8. **Drag a column border** (mouse, then a trackpad): hovering a border between two columns shows the resize cursor. Drag the border between *Region* and *2025* to the left: only *Region* narrows, the other columns keep their widths, and the table narrows by as much. Drag it back to the right: the table widens until it reaches the text column, then the border stops. One Undo reverts each drag; Escape during a drag cancels it.
9. **Centred and right-aligned**: set 60 % and Centre, drag a border: it follows the pointer and the table stays centred. Set Right: borders change the column to their right, and the table's left edge can be dragged.
10. **Then save and reopen**: the widths after dragging are kept; Table › Column width… shows the dragged column's new percentage.

### Project review fixes (November 2026)

Use copies of `text-example.html`, in Chrome, then Safari and Firefox where a step says so.

1. **Non-canonical file**: in a text editor, change `<h1 class="new-page" id="sec-plan">` to `<h1 id="sec-plan" class="new-page">` and wrap one cover line over two lines. Open the file: it edits normally, and the state line says "Not in canonical form: Save asks before rewriting it". Type a word, then File › Save: the dialog *Rewrite this file in canonical form?* opens, with Cancel focused. Escape or Cancel: the status says "Save cancelled", and the file on disk is unchanged. Save again and choose **Rewrite and save**: the native picker opens on the file; after saving, the state line no longer mentions canonical form, the file's attributes are back in canonical order, and later saves go straight to the file. In Safari and Firefox, Save a copy downloads the canonical file with no question.
2. **Stale labels open clean**: in a text editor, change `>Figure 1</a>` to `>Figure 7</a>`. Open the file: the reference reads *Figure 1*, the status says "No unsaved changes", and closing the tab does not warn. Reopen it: no "Recover unsaved changes?" dialog.
3. **Select all keeps comments**: open the Comments panel, then Ctrl/Cmd+A in the document and type a letter: every thread is still listed, marked *Orphaned*. Undo brings back the text and the anchors. Repeat with Backspace and with a paste.
4. **Copy above the original**: select the *2027 plan* heading, copy, put the caret at the start of the document's first paragraph and paste: the pasted heading gets a new ID, and the cross-references to *2027 plan* still scroll to the original. Save and look at the HTML: the original keeps `id="sec-plan"`.
5. **Code from an editor**: copy a few indented lines with a blank line and a tab from VS Code (or another code editor) and paste into the example's code block: indentation, the tab and the blank line are kept. Edit › Paste as plain text does the same. Tab inside the code block inserts a tab.
6. **Paths with spaces**: copy the skill to a folder whose name has a space and an accent (`~/Documents/Mes outils é/`), then `node ".../tools/document.mjs" check file.html` and `pack file.html --out packed.html`: both print their report and write the file.

## 7. Data, from T15

Each task adds its checks here, under its own heading (`### T15 — …`), in task order.

### T15 — Import CSV

Build a workbook (`node packages/data/tools/build.mjs --input packages/data/fixtures/pnl.json --output dist/data/pnl.html`) and use Data › Import CSV… for each file below. Each import adds one sheet in Raw Data; check the preview first, then the sheet.

1. **Real exports.** Export the same small table (a text column, a code column such as `0012`, an amount with decimals and thousands, a date, a TRUE/FALSE column, a cell with a line break, a cell with a comma and quotes, an accented name) from:
   - Excel for Windows or Mac in French: "CSV (séparateur : point-virgule)" and "CSV UTF-8";
   - Excel in English (US, and UK if available): "CSV (Comma delimited)" and "CSV UTF-8";
   - Google Sheets: File › Download › CSV, with the spreadsheet locale set to France, then to United States.

   For each file:
   - the preview names the right encoding and delimiter, and accents read correctly (Excel's non-UTF-8 French CSV shows the Windows-1252 note; on a Mac, Excel may write Mac OS Roman: if accents look wrong, choose it in Encoding);
   - codes keep their leading zeros, amounts are numbers with the right value, dates show the right day and month in long form, the line break and the quotes survive;
   - no question is asked when the file decides (French: decimal comma and day first; US: decimal point and month first). A file whose only dates are like `03/04/2026` asks for the date order, and Import stays disabled until you choose.
2. **Ambiguity.** Import a file whose only amounts are like `1,234`: the decimal separator is asked; choose Comma and check the preview shows 1.234; choose Point and it shows 1,234.
3. **Undo.** Ctrl/Cmd+Z removes the imported sheet in one step; Ctrl/Cmd+Shift+Z brings it back.
4. **Save and reopen.** Save, close and reopen the file with the network off: the imported sheet is there and editable. In the saved HTML, `sources` names the file without any folder path.
5. **No upload.** With the browser's network panel open, import a file in the offline build: no request at all. In the standard build, only the calculation engine (`ironcalc`) is fetched, and only if it was not loaded yet.
6. **Browsers.** Repeat 1 (one French and one US file), 3 and 4 in Safari and Firefox: the file picker opens from the menu, the dialog fits at 1280 px and at 375 px wide, and the preview scrolls.

### T15 — Import XLSX

Use the same P&L build, then an offline build (`--offline`, output `dist/data/pnl-offline.html`). Prepare real workbooks: one saved by Excel for Windows or Mac with several sheets, formulas reading another sheet, a named range, dates, percentages and amounts in euros, a code column such as `0012` stored as text, a merged title, a comment, a hyperlink, a conditional format, a chart and a hidden sheet; one with an Excel table and a structured reference such as `=SUM(Table1[Montant])`; one saved as `.xlsm` with a macro; one exported from Google Sheets (File › Download › Microsoft Excel); one saved by LibreOffice Calc and one by Numbers.

1. **Preview.** Data › Import XLSX…: the visible sheets are ticked and the hidden one is not; the sheet names, sizes and formula counts are right; switching the preview sheet shows its first rows with formulas on hover. The notes name what is not imported (merged title, comment, hyperlink, conditional format, chart, macro) and the formulas kept as values with their reason (table reference, another workbook).
2. **Values and formulas.** After Import: codes keep their leading zeros, dates show the right day, percentages and euro amounts keep a matching format, formulas reading another sheet give the same results as in Excel, and the named range exists (Formulas reading it work). If a function Data lacks is used, the status names a formula whose result differs.
3. **Name clash.** Import a workbook with a sheet called `Summary` into the P&L (which has one): it becomes `Summary (2)` and formulas reading it still work.
4. **Macros never run.** The `.xlsm` file imports its values; the note says macros are not imported, and nothing else happens.
5. **Refused files.** A password-protected workbook, an old `.xls` file and a CSV renamed `.xlsx` are refused with a clear message; the workbook is unchanged.
6. **Network.** With the network panel open, in the standard build: nothing is requested at load or for a CSV import; picking an XLSX file requests `https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.mini.min.js` once (plus the engine if not loaded yet), and the file itself is never sent. In the offline build: no request at all. With the network off in the standard build, XLSX import says the reader could not be loaded and nothing changes.
7. **Undo, save and reopen.** One Ctrl/Cmd+Z removes all imported sheets and the named range; save, reopen offline: the sheets are there, and `sources` has one `xlsx` entry per sheet with the file name and no path.
8. **Browsers.** Repeat 1, 2, 6 and 7 in Safari and Firefox (file picker, dialog at 1280 px and 375 px, preview scrolling).

### T16 — Refresh an imported source

Import a CSV exported from Excel or Sheets (section T15), build a formula on another sheet that sums one of its columns, a pivot table and a chart on it, then edit one value of the imported sheet by hand. Export a second version of the table from the same application with: one column renamed, one column removed, one new column, the columns reordered and two more rows. Use Data › Refresh source… on the imported sheet and pick it.

1. **Preview.** Before anything changes, the dialog shows rows before → after, the changed values per column with examples, and that the formula, the pivot table and the chart depend on the sheet.
2. **Missing and renamed columns.** Refresh stays disabled until the removed and renamed columns are each settled (use another column, clear, or keep values).
3. **Hand edits.** The column you edited is flagged and needs the confirmation checkbox.
4. **Result.** After Refresh: the values match the new file, renamed columns kept their position, the new column is on the right, the formula is updated, the pivot table is marked out of date until refreshed, and the chart redraws. Your formatting on the imported cells is kept.
5. **Undo.** Ctrl/Cmd+Z restores the previous values, including your hand edit; Ctrl/Cmd+Shift+Z refreshes again.
6. **Save and reopen** with the network off: no link to the file is needed, and `sources` names the second file without a path.
7. **Browsers.** Repeat 1–5 in Safari and Firefox.
8. **XLSX.** Import a sheet from an Excel workbook (section T15 — Import XLSX), then change values and a formula in Excel, add a column and rows, and save under a new name. Refresh the imported sheet from it: the dialog selects the sheet with the same name (another can be chosen), shows the changed values and formulas, and after Refresh the values and recalculated formulas match Excel. Undo restores the previous sheet in one step.

### T19 — CSV export

File › Export sheet as CSV… on the selected sheet. Use a sheet with text, negative amounts, percentages, dates, a formula error, a text cell starting with `=` (for example `=1+1`) and one holding a comma, a semicolon and a quote.

1. **English locale** (Regional settings… › English (United States)), *Calculated values*, default separators:
   - Double-click the file to open it in **Excel** on a computer set to English: one value per column, numbers are numbers (right-aligned, they add up), dates are dates, `=1+1` shows as text with its apostrophe and is not calculated.
   - **Google Sheets** › File › Import › Upload, separator *Detect automatically*: same result.
2. **French locale** (Regional settings… › Français (France)): the dialog proposes *Semicolons, decimal comma (fr-FR)*.
   - Open by double-click in **Excel** on a computer set to French: columns split on semicolons, `-1234,5` is a number, dates are dates.
   - Choose *Commas, decimal point* instead and open in Excel set to English, then in Sheets with an English spreadsheet locale: numbers are numbers.
   - Import the semicolon file into **Sheets** with the spreadsheet locale set to France (File › Settings): numbers are numbers.
3. *Displayed text*: the CSV shows each value as the grid does (currency signs, grouping, `k`/`M` scales, parentheses).
4. Accents and symbols (`é`, `€`, `—`) display correctly in Excel and Sheets (the file is UTF-8 with a BOM).
5. Open `packages/data/dist/data-test/csv-stale-offline.html` (written by `node tests/csv-browser.mjs` run in `packages/data`), whose saved results are out of date, and select Summary. The dialog warns, offers *Recalculate and export* and *Export saved values*, and no plain *Export CSV*. *Export saved values* names the file `…-stale.csv`; *Recalculate and export* exports current values. Insert a pivot table (Insert › Pivot table…), refresh it, then change one of its source values: the CSV dialog on the pivot's sheet says it is out of date until refreshed.
6. With the standard file and the network off, edit an input: the calculation cannot load. The CSV dialog says the uncalculated edit is not exported.
7. Repeat step 1 with the offline file and the network off.

### T19 — Print / PDF

File › Print / PDF… (or Cmd/Ctrl+P) on a sheet with a header row, more rows than one page, negative values under a data bar rule, a bordered total and a chart.

1. In **Chrome**, **Edge** and **Safari**, choose *Save as PDF* in the browser's print dialog (Safari: File › Export as PDF also works from the print dialog's PDF menu).
   - No menus, toolbar, formula bar, sheet tabs, row numbers or selection appear; the PDF starts with the workbook title and sheet name.
   - The header row repeats at the top of every page (note the browser if it does not: Safari may not repeat it).
   - No row is cut across two pages.
   - Currency signs, percentages, dates and red parentheses read as on screen; negative data bars run left of their axis in the alert colour.
   - The chart appears after the table, sharp when zoomed in (SVG), with its title and unit.
2. The dialog proposes Letter in English (United States) and A4 in French (France); portrait for a narrow sheet, landscape for a wide one. Change paper and orientation: the browser's preview follows.
3. A sheet about 15 columns wide: *Fit to the page width* shrinks it onto the page; a 30-column sheet is split into pages across, each starting with column A. Try *Repeat columns at left* 0 and 2.
4. Set *Repeat rows at top* to 0 and 3: the repeated rows follow (at most 5).
5. Turn grid lines off (View › Grid lines), then print: the PDF has no grid lines.
6. Edit an input with the network off in the standard file (the calculation cannot load), then print: the PDF starts with the orange "Saved results may be out of date" band.
7. Cancel the browser's print dialog: the editor is unchanged and prints again normally. Use the browser's own File › Print on a sheet larger than 50,000 cells: the page shows the refusal, not the editor.
8. Repeat step 1 with the offline file and the network off.

### T20 — Data document tools

From the repository root, after `npm ci` and `npm ci --prefix packages/data`.

1. Create `budget.html` with `node packages/data/tools/workbook.mjs new budget.html --model packages/data/examples/valid/budget.json`, then open it in Chrome: the budget, the scenario dropdown, the data bars and the chart show; the status says results are current.
2. Apply `packages/data/examples/patches/raise-price.json` with `--out budget-2.html`, open `budget-2.html`: price 40, scenario Busy, total margin €3,060, the chart redrawn; no warning about stale results.
3. Apply it with `--no-recalculate` instead, open the result: the editor reports stale results and recalculates on the first edit.
4. Edit `budget-2.html` in the browser (change a cost), save, then run `validate budget-2.html --since budget.html`: the browser edit is listed as unrequested until allowed with `--allow`.
5. Repeat step 1 with `--offline`, network off.

### T20 — html-data skill

1. Build the archive (`(cd plugin && zip -qr ../dist/html-slides.plugin . -x "*.DS_Store")`), then install it in **Claude Desktop** (Settings › Capabilities or Plugins, upload the `.plugin`). Both skills appear: html-slides and html-data.
2. In a new conversation: “Create an html-data budget for a small event with a Base and a Busy scenario.” The assistant writes a model, runs `workbook.mjs new`, fixes errors in at most two retries, runs `validate` and reports figures it read back with `inspect`. Open the file in Chrome: values, scenario dropdown, formats and chart are as described.
3. Ask for a change (“raise the ticket price to 40 €”): the assistant writes a patch, checks it with `--dry-run`, applies it to a copy and runs `validate --since` with only the price allowed. Compare both files in the browser.
4. Ask for something invalid (for example “colour the total in #ff0000”): the assistant explains the closed colour vocabulary instead of writing a literal colour.
5. Ask for a presentation in the same conversation: the html-slides skill still works as before (`deck.mjs`, `check.mjs`).
6. Repeat step 2 in an agent that uses skill folders (extract the archive, point it to `skills/html-data/SKILL.md`).
7. Ask for an offline copy of the budget (`new … --offline`), open it with the network off and import an Excel workbook (Data › Import XLSX…): the embedded reader works with no request. Then ask the assistant to change a value on the imported sheet: it patches the cell and keeps `sources`; Data › Refresh source… with the same file asks before replacing that hand edit.

### T21 — Fictional P&L acceptance workbook

Generate the files first (`node packages/data/acceptance/generate.mjs`, after `npm ci` and `npx playwright install chromium`), then use them in `packages/data/acceptance/output/` (copies: saving rewrites them) and the two CSV files in `packages/data/acceptance/sources/`. The expected figures are in `packages/data/acceptance/README.md` › Known totals.

1. **Chrome, standard file.** Open `fictional-bike-rentals.html`: "Saved results are current", Summary shows revenue €255.9k, net income €21.1k and NPV €2,560 over 24 months; the three charts show; the sheet groups read Summary, Inputs, Raw Data, Calculations with the consulting colours (dark-blue headers, light-blue row labels, pale-yellow inputs with orange text).
2. **Edit and extend.** On Assumptions choose the High scenario in the Scenario control, then type 12% in D6: Summary and the charts follow (High before the change: revenue €267,461, NPV €9,295). On P&L select Y2:Z15 and use Edit › Fill right, then the same on Cash flow (Y2:Z8): column Z is January 2027 with forecast values; the data bars and highlights look right on screen.
3. **Refresh the source.** On Rentals, Data › Refresh source… with `rentals-2025-v2.csv`: the dialog shows Rows 97 → 103, the changed December values and the impact. Refresh, then Data › Refresh all pivot tables: Stations gains a Harbour row; with the Base scenario and no other edit, revenue would be €263,655.
4. **Undo, save, reopen.** Ctrl/Cmd+Z twice returns to the values before the refresh; Ctrl/Cmd+Shift+Z twice brings them back. File › Save (choose a new file), close, reopen with the network off: same values, "Saved results are current".
5. **Edge.** Repeat 1, 2 and 4 once.
6. **Safari and Firefox, offline reading.** With the network off, open `fictional-bike-rentals-offline.html`: results current, every sheet opens, the charts and data bars show, the pivot table reads East, North, South, West and Total 18640, the Formula analysis lists one row per function with no `#` error.
7. **PDF.** Open `fictional-bike-rentals-summary.pdf` and `fictional-bike-rentals-pnl.pdf`: A4 landscape, the summary table then each chart on its own page with axis labels that do not overlap (known: the scenario chart's legend swatches use other colours than its bars, a shared chart issue); the P&L split into three pages across, each starting with the row labels, negative data bars in orange, negative margins in bold orange. Print Summary again from Chrome and Safari (File › Print / PDF…, Save as PDF) and compare.
8. **CSV.** Open `fictional-bike-rentals-pnl.csv` in Excel (English) and Google Sheets: one value per column, dates as dates, amounts as numbers matching the P&L.
9. **Fiction only.** Skim every sheet, the notes and the PDFs: no real company, person, client theme or file path.

## 8. Save in place (all three products)

Run this in each product on a copy of its file (for example `report.html`, kept in its own folder). Chrome first, then Edge; the automated tests stub the picker and the permission prompt, so only this run sees the real ones.

1. **First save (Chrome / Edge)**
   - Open `report.html` by double-click, edit, and press ⌘S / Ctrl+S. The save dialog suggests `report.html`. Choose the opened file itself and confirm the replacement.
   - The message reads "Saved to report.html. Next saves write to it directly." Edit and save again: no dialog.
2. **Reopen**
   - Close the tab (or quit the browser), reopen `report.html`, edit, and press ⌘S / Ctrl+S.
   - A small bubble under the address bar asks to let the page edit `report.html`. Allow it: the file is saved without a save dialog. Note whether the bubble offers **Allow on every visit**; if it does, choose it, reopen once more, and check that Save no longer asks.
   - Choose **Don't allow** on another reopening: the save dialog opens instead, in the same folder, and nothing is written until a file is chosen.
3. **Moved or renamed file**
   - Rename the file to `report-renamed.html` (or move it to another folder) and open it there. The first Save shows the save dialog again; the old file is never written.
   - Edit `report.html` in another program while it is open in the browser, then save: the browser may ask for permission, then the save dialog opens instead of writing. Choosing `report.html` there asks to replace it, like any Save As.
4. **Another file, a new name**
   - The save dialog behaves as Save As: choosing an existing file asks to replace it, and Chrome empties the file as soon as the replacement is confirmed. Choose an existing, different HTML file: after confirming, it holds the saved document, and the message names it and says the opened file is unchanged.
   - Choose a new name, `report-v2.html`: the message says the opened file is unchanged and to open `report-v2.html` to keep working. The next save writes `report-v2.html` without asking. Reopen `report.html`: the first Save shows the save dialog again.
   - Cancel the save dialog: the message says the save was cancelled and nothing is written.
5. **Safari, Firefox (and Brave)**
   - ⌘S / Ctrl+S downloads a copy. The first time in the tab, the message adds "This browser can only download copies. To save in place, open the file in Chrome or Edge."; the next copy does not repeat it.
   - The opened file is unchanged; the copy holds the edits.

### CI — documentation-only pull requests skip the test jobs

The skip path cannot be exercised by the pull request that adds it (that one changes code).

1. After the pull request that adds `changes` is merged, open a pull request that changes only files under `docs/` and root-level `*.md` files (a one-line edit of `docs/STATUS.md` will do).
2. On the pull request's checks: `changes` ran and passed; `test`, `data-phase-a`, `data-bench`, `blind-kits`, `text`, `clipboard-engines`, `text-engines` and `text-bench-engines` show "This check was skipped" (reported as success); the pull request is mergeable, also with branch protection requiring those checks.
3. Add one non-documentation file (for example a comment in a `tests/*.mjs` file) to the same pull request: every job runs.

## 9. Slides go/stop gate: the owner's part (ADR-016)

The measurement itself is run by an agent ([ADR-016](decisions/016-slides-go-stop-gate.md)); results go in [VALIDATION-V1.md](VALIDATION-V1.md). These four steps need a person.

1. **One hour in the desktop applications** (any time; it fixes nothing).
   - In Claude Desktop, then in ChatGPT Desktop: install the released plugin as a user would, and ask for the example deck ("Create an html-slides presentation about organising a community garden").
   - Note for each application: whether the skill is found; whether Node runs; what happens at the first check (Playwright 1.62.1 and Chromium); whether a file is delivered, and whether the assistant says clearly that it is unchecked when it is; the exact error messages.
   - The result tells how large the runtime problem is for users who are not developers. It does not change the measurement.
2. **Sample of the defect count** (after the campaign). About twenty page images drawn at random by the bench: count the defects with the written defect list, without looking at the counter's figures first. If the two counts differ clearly, say on which kinds of defect.
3. **Judgement per subject** (after the campaign). For each of the five subjects, look at the three run slots of each format together (a final PDF, or "no result" for a run that did not finish), preferably without knowing which is which, and give one answer: html-slides, PPTX, or equivalent.
4. **Sharing check** (needed for the outcome *continue*). Send one generated html-slides file to a person on another workstation through the channel you would really use. They open it, edit a text, move an element, save, and send it back; you reopen it. Note anything that blocks. A blocker is fixed and you repeat the check once; a second failure turns *continue* into *maintain Slides alone*.

## Log

| Date | Check | Browser / app | Result | Notes |
| --- | --- | --- | --- | --- |
| 2026-11-10 | 1.1 Look and page (T04), on `text-example.html` and `text-report-t19.html` | Not noted | Pass, with two notes | Menus opened under the toolbar (fixed by PR #107). Tables always take the full text width: Table › Column width… sets column widths, but the table's own width cannot be set (follow-up). The first Save asking for a file is expected (1.2) |
| 2026-11-27 | CI — documentation-only pull requests, steps 1 and 2 | GitHub Actions, PR #131 | Pass | Observed by the agent that opened the pull request, not by the owner: `changes` passed, the eight test jobs were skipped, the pull request was mergeable. Step 3 (adding a non-documentation file runs every job) was not exercised |
| | | | | |
