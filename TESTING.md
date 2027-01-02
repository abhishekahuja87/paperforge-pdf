# Testing notes

## Baseline: November 8, 2026 (everyday utilities)

Checks for the batch that added 12 tools (simple/compound interest, RD, CAGR, age,
date difference, percentage, discount, unit converter, word counter, case
converter, number to words, password generator) and the general-purpose rebrand.
The working environment for this batch had no installed packages and no network,
so the full `pnpm build` and `pnpm lint` could not be run there. Run both after
merging and treat the first hosted build as the real check.

- The calculation modules in `src/lib/utilities/` were type-checked with `tsc
  --strict` and exercised with a Node script: leap-day and short-month age
  arithmetic, next-birthday on 29 February, weekday counts, text statistics,
  case conversion, rupee amounts in Indian and international words, unit
  factors including temperature, interest, recurring deposit and CAGR figures.
  Two defects found this way (negative days in some month-end ranges and word
  splitting in mixed-case text) were fixed.
- `en.json` was parsed after the edits and every new tool id was confirmed to
  have catalog, steps and article entries.
- The social preview image was regenerated and viewed.
- Not checked: rendering of the new components in a browser, mobile layout,
  the generated static pages and sitemap, other-language fallbacks for new keys.

## Update: November 8, 2026 (calculators batch 3)

Gratuity, lumpsum, inflation, BMI and bill splitter were added. Their maths in
`src/lib/utilities/more.ts` type-checks under `tsc --strict`; spot values
(gratuity 50,000 × 15 × 11 ÷ 26 = 3,17,308; ₹1 lakh after 10 years at 6% inflation
≈ ₹55,839) were checked by hand. `en.json` parses. As before, no build, lint or
browser rendering was possible in that environment; run `pnpm build` and `pnpm lint`.

## Update: November 8, 2026 (depth pass)

Extras added to the new tools. Helper logic was exercised in Node: zodiac date edges,
month-end addition (31 Jan + 1 month = 28 Feb), toggle/alternating case, line clean-up
ops, word statistics, PIN length, guess-time text (40 bits is about 55 seconds at 10
billion guesses a second) and the calorie formula. The components were type-checked
against a minimal stub of React (no real React types were installed), which only
flagged event-handler parameters that the stub leaves untyped. Not checked: browser
rendering, mobile layout, printing, clipboard behaviour, build and lint.

## Update: November 8, 2026 (form photo tools)

The unit-to-pixel conversion was checked in Node (35 × 45 mm at 300 DPI gives 413 × 531
px; 2 inch gives 600 px; 3.5 cm gives 413 px). The resizer component was type-checked
against a React stub with no errors of its own. Not checked: the actual resizing in a
browser with the new background colour, the preset buttons on mobile, the four new
landing pages, build and lint. Test with a real photo and signature after deploying,
and confirm the output size in KB and pixels.

## Update: November 8, 2026 (accessibility round)

Added dialog keyboard handling (`useDialog`) to the six Document Studio dialogs, linked
18 visible labels to their inputs with `htmlFor`/`id` (found by a script that looks for
inputs with no label), added `aria-label` to 11 controls that had none, and enlarged
six small buttons. A script check found no remaining icon-only buttons without a name
and no unlabelled inputs in the tool components (apart from hidden and file inputs).
One wrong label link the script made (Add Page Numbers, skip-first-page checkbox) was
found in review and fixed. Not checked: real keyboard and screen-reader use, focus
return in each dialog, mobile tap targets, build and lint. Test: open each Document
Studio dialog, press Tab repeatedly (focus must stay inside), press Escape (it must
close and focus must return to the button that opened it).

## Update: November 8, 2026 (GST invoice generator)

The GSTIN validator was checked against a known valid number (27AAPFU0939F1ZV passes;
altered, short and wrong-state-code numbers fail). Invoice maths was checked by hand for
an intra-state and an inter-state example (taxable 1,539.97; CGST and SGST 73.60 each;
total 1,687.17 rounded to 1,687; the IGST version differs by one paisa because each
half is rounded separately, which is expected). The component type-checks against a
React stub. Not checked: the print-to-PDF layout in real browsers (especially mobile),
localStorage save and removal, build and lint. Test by printing an invoice to PDF on
desktop and phone and by ticking and unticking 'Remember my business details'.

## Update: November 8, 2026 (twelve new guides)

Twelve guides were added (interest, RD vs FD, gratuity, CAGR, inflation, age on cut-off dates,
GST invoices, photo and signature sizing, passwords, amounts in words, BMI, percentages). Every
tool id they link to was confirmed to exist, and worked numbers were recomputed (for example
31 years 4 months 17 days from 15 Aug 1995 to 1 Jan 2027 with the age code, and the interest,
gratuity, inflation and BMI examples by hand). Statements about tax limits (gratuity ₹20 lakh) and
BMI cut-offs are as the tools use them and should be rechecked when rules change. Not checked:
rendering of the new guide pages, build and lint.

## Update: November 8, 2026 (batch 4: EPF, time zones, developer utilities)

Checked in Node: colour conversions and the WCAG ratio (black on white 21:1), UUID format, epoch
seconds and milliseconds, time zone conversion (9:00 IST is 03:30 UTC and 10:30 pm the previous day
in New York; a July noon in New York is 16:00 UTC), lorem ipsum output and the EPF split (a
₹15,000 wage over one year at 0% gives 28,206 contributed, 21,600 from the employee). Components
type-check against a React stub. Not checked: rendering, the clipboard, the nonexistent-time case
in a daylight saving gap, build and lint.

The November 7 baseline below is historical: it predates the finance, guides,
image resizer and utilities work, and its "27 tool routes" count is out of date
(the catalog now has well over fifty).

## Baseline: November 7, 2026

The following checks were performed on the then-current working tree, including
the document digitization, studio layout, localization, and POS changes. They
are a snapshot, not an automated regression suite or a guarantee for future
changes.

- `pnpm build` passed after fixing an unused import.
- `pnpm lint` passed with two warnings: the date in the footer render and a
  state update in a POS effect.
- `pnpm install --frozen-lockfile --ignore-scripts` and `git diff --check`
  passed.
- All 27 tool routes were opened and their headings checked.
- PDF smoke checks exercised merge, split, rotate, compress, delete pages,
  page numbers, watermark, crop, sanitize, N-up, flatten, PDF-to-images,
  extract text and organize. Output page counts and/or extracted text were
  checked for merge, split, rotate, delete, N-up and page numbering.
- Password protection and unlocking were exercised in sequence; the unlocked
  result was opened and its page count checked. The PDF inspector displayed
  test metadata. A sample PDF was generated.
- Image-to-PDF, image conversion and image compression were exercised with a
  generated image. JSON formatting and Base64 text encoding were checked.
- Master Studio produced a PDF with a linked contents entry. Display Studio
  loaded and played a slide. Their guides hid after adding content and returned
  after clearing it.
- Digitization produced searchable English text from a generated image, and
  separate searchable PDFs in a ZIP. A blackout was drawn and its covered words
  were absent from extracted text in that test. Production preview loaded the
  OCR worker, engine and model from the application origin.
- POS setup, browser profile save and reload, billing, note editing and the
  sharing guard during note editing were exercised. The test profile was
  removed afterwards.
- The desktop featured cards were checked for two columns; the mobile tools
  menu was checked for viewport fit and scrolling. Featured card translations
  were checked in all six languages, and their locale arrays were checked for
  matching lengths.

These are smoke checks with small synthetic files, not exhaustive tests of all
settings, output fidelity, redaction cases, devices, browsers, languages, or
accessibility. The reused digitization editor still has English-only controls.

## Careers pack (manual check needed)

Logic checked in Node: resume checklist findings, month and range formatting, imported-file clean-up, notice-period dates (calendar, working days, months with month-end clamping, buyout, leave, joining gap), file-name clean-up and the size, type, page and name checks. The screens were not run. After deploying: Resume Builder (load the example, change layout/paper, press Print and check that only the resume prints, the PDF text is selectable, the page count matches, Save and Open data file round-trips, the Remember box keeps and clears the saved copy); Notice Period (compare a few dates by hand, check a shared link restores the inputs); Upload File Checker (a large PDF, a protected PDF, a scanned PDF, a JPG and a file named with spaces; the fix links open the right tools).

### FAQ clean-up and situation questions (17 Nov)

Not run: full tsc, vite build, browser check. JSON files parse and round-trip.

- [ ] Wide pages (25 Dec): at 1440x900 and 1920x1080 the tool pages, header, footer, home and topic pages fill up to 1600 px with equal side margins; quick starts and option buttons sit in longer rows; the preview panel is larger from 1280 px; nothing stretches oddly (sheet previews, calendar, video maker, PDF page lists) and text-only tools stay narrow; at 375px and 768px nothing changes and nothing scrolls sideways.
- [ ] Compress PDF, Image Compressor, Image Converter, Images to PDF, PDF to Images, Protect PDF, Percentage, EMI, SIP and Word Counter pages show the new questions, with the privacy question still reading naturally; EMI examples read about 20,758 EMI and about 2,45,501 interest (10,00,000 at 9 percent for 5 years) and about 12,668 and 5,20,109 for 10 years.
- [ ] Age Calculator no longer shows the leap-day question twice; Upload File Checker shows one privacy question, not two.
- [ ] Switch language to German on /image-compressor: the first four questions keep their translations in order and the new ones follow in English.

### Image resizer merge (17 Nov)

Not run: full tsc, vite build, browser check. Parse-checked only.

- [ ] `/image-resizer` shows KB buttons (20, 30, 50, 100, 200) that fill the Maximum file size box and show a pressed state; the quick presets for forms still work.
- [ ] The page FAQ has the signature 20 KB, exam photo 50 KB, passport photo and "20, 30, 50, 100, 200 KB" questions, and the article has "Common sizes for forms".
- [ ] `/resize-image-to-20kb`, `/30kb`, `/50kb`, `/100kb`, `/200kb`, `/passport-photo-resizer`, `/signature-resizer` and `/exam-photo-resizer` show the not-found page; the sitemap has none of them; home Images group shows Image Compressor, Image Converter, Image Resizer and Screenshot Redactor; no "Need an exact file size?" box.
- [ ] The two guide articles (reduce image size for online forms; passport photo and signature) still open and list Image Resizer.

### Students pack

Logic checked in Node: credit-weighted GPA, CGPA conversions and the next-term target, weighted final grade and the score needed, citation text for APA, MLA, Chicago and Harvard (with and without authors) and the study plan allocation. The screens were not run. After deploying: GPA calculator (all four modes; the 10-point and 4.0 scales; custom points; the target result when it is above the scale); Final Grade (the sample, an empty score, weights not adding to 100); Citation Generator (each style and source type, Copy with italics pasted into a document, the reference list sorting and removal); Study Planner (two subjects, a subject that cannot fit shows the warning, weekday buttons, copy and print).

## Shareable links (manual check needed)

Not run in the sandbox. On EMI, Unit converter (change the unit type to Temperature and pick units), Time zone converter, HRA (tick metro), Date difference (Add or subtract mode) and Percentage: change the inputs, press Copy link, open the link in a new tab and confirm every input and the result match. A tampered value (letters in a number field, an unknown option) must be ignored, and the address bar should lose its query once the page loads.

## Topic pages review (manual check needed)

Not run in the sandbox. After deploying, open each topic page (PDF, Photo, QR, Everyday, Tax, Loan, Sports, Printables, Work, Student, Kids, Audio and video, Developer, Display, Excel): the line under the heading reads well, the task table lists every tool, the common questions open the right tools, and the Work page has one Excel question while the Excel page has the four specific ones. Search for sign pdf, fill form, qr stand, habit tracker, maze, barcode and random teams: the matching tool is near the top.

## Home search ranking (manual check needed)

Not run in the sandbox. On the home page search for merge: Merge PDF is first, and only tools named or tagged for merging follow. Then try split, compress, qr, emi, invoice, excel, "reduce pdf size" and a word that only appears in a description: each should show the tool you expect near the top, and a search with no strong match should still list tools that mention the word.

## Home page hero wording (manual check needed)

Not run in the sandbox. After deploying, open the home page on a phone and a desktop: the headline reads "Free online tools, utilities and calculators", every topic tile shows a short line of jobs and a count (it should wrap to at most two lines and not be cut off), and the Excel tile reads "Excel templates and makers". View the page source and check the title and description. In Search Console, request indexing for the home page.

## Excel template makers section (manual check needed)

Not run in the sandbox. After deploying, open `/excel-template-makers`: all sixteen tools are listed, the tool count says 16, and the FAQ links open the right tools. On the home page check the new "Excel template makers" hero tile and section, and that the Work section no longer lists the four workbook tools. Open each workbook tool: the top link should read Excel template makers and lead to the section page.

## Password-protected PDFs (manual check needed)

Not run in the sandbox. After deploying, upload a password-protected PDF to Split, Rotate, Compress, Merge and Organize. Expect a password dialog; a wrong password shows an error and stays open; the right password continues with the pages; Skip file drops it; an owner-password-only file opens with the field left empty.

## Performance note (static review, not measured)

The sandbox cannot run `pnpm build`, so the per-tool lazy loading in `UtilityPage` was checked only by reading the code and imports. After the next Amplify build, compare chunk sizes in the build log and run Lighthouse on `/` and one utility page.

## Future changes

Start with focused checks for the changed behavior and its directly affected
surfaces. Expand to broader checks when shared code, dependencies, risk, or a
failure warrants it; do not treat the baseline above as proof for new changes.

### Freelancers pack

Logic checked in Node: rate build-up (tax, overhead, benefits, buffer, billable hours), income at a given rate, project price, margin and markup conversions, price for a target margin, discount impact, break-even, quotation totals with rounding, payment split adding up exactly. The screens were not run. After deploying: Freelance Rate (change each input and watch the rate; the check-my-rate and project boxes; a shared link restores the numbers); Quotation (add items, discount, tax, deposit and a 30,40,30 split; Print and check only the quotation prints; the remember box keeps and clears details after reload; a split that does not total 100 shows the warning); Margin (all four modes; 40% margin = 66.67% markup; a discount that removes all profit).

### Page depth

41 core tool pages gained two extra article sections and two FAQs each (`locales/depth/core.en.json`). After deploying, open a few (for example /case-converter, /emi-calculator, /watermark-pdf) and check that the new sections show before the Privacy section, the FAQ list ends with the privacy question, and nothing is duplicated in the page or in the prerendered HTML.

### Page depth, second round

A further 18 PDF, image and utility pages gained extra sections and FAQs (rotate PDF gets sections only). Spot-check /rotate-pdf, /resize-image-to-50kb and /protect-pdf for the new sections before the closing Limits and privacy section.

### New guides

Seven guides were added (GPA and CGPA, citations, freelance rate, margin vs markup, resume, study planning, notice period). Check /guides lists them, each opens, the "Try it" tool links work, and the sitemap has the seven URLs.

### Stationery pack (paper maker)

Paper flow (17 Nov), not run in a browser (full tsc, vite build, styled check). Checked in Node: for all 11 styles, `forStyle` keeps the page size, page count and binding and never throws when the sheet is built.

- [ ] The home Printable list shows Printable Paper Maker, planner and flashcards only; the dot grid, graph, Cornell, hexagon, calligraphy and cross-stitch addresses still open.
- [ ] In the paper maker only "Choose the paper" (style grid) is open; there is no quick start or "Paper for one use" row. "Adjust everything" is closed; opening it shows the style settings, page and margins, ink, header and extras, and "How many pages" is below it.
- [ ] Picking a style gives that paper's sensible start (dot: 5 mm dots; graph: 5 mm squares with axes; habit tracker: landscape) and keeps your page size and orientation. Plain lined keeps the plain defaults.
- [ ] Every paper page shows the full grid. Picking a paper with its own page (dot grid, graph, hexagon, Cornell, calligraphy, cross-stitch) goes to that address and the heading, FAQ and article match; picking lined, isometric, music, storyboard or tracker goes to `/printable-paper-maker`; picking one on the same address just switches in place. The page size, count and orientation chosen carry across. Reset returns to that page's own paper.

Geometry checked in Node: for all seven styles in portrait and landscape (and isometric in all four modes) no line, dot or text lies outside the printable area; binding margins on the front, back and landscape; segment clipping; settings validation and file round trip; presets. The screens and the PDF export were not run. After deploying: on /printable-paper-maker try each style and preset and check the preview changes at once; Download PDF for 1 page and for 50 pages (file stays small, opens, lines are sharp when zoomed); Print this sheet (only the sheet prints, at the page size); with Binding and Switch edge on, 2+ pages, compare Front and Back preview and the PDF; page numbers with a start number; Save and Load settings round trip; a margin below 5 mm shows the warning; habit names with non-Latin letters show as ? in the PDF. Also open /dot-grid-paper-generator, /graph-paper-generator and /cornell-notes-template and check each opens on its template.

### Printable meal planner (17 Nov)

Not run: full tsc, vite build, styled browser check. Checked in Node: 2,304 pages (week, day and month in both orientations on every paper size, one and five meals, shopping and notes on and off, a very long typed dish) keep every line and text origin inside the margins. Checked in Chromium (unstyled): the three kinds render, typed dishes appear in the preview, meal chips toggle, no errors.

- [ ] `/printable-meal-planner` opens, is in the Printable group and New tools, with a guide, FAQ (nine questions) and article.
- [ ] Weekly: seven days down, chosen meals across, shopping list on the right; switching it off widens the grid. Daily: one block per meal. Monthly: calendar with lines under each date.
- [ ] Meal chips: at least one stays on. Adjust everything opens dates, extras, typed dishes (not for monthly), paper and ink.
- [ ] Typing dishes prints them in the cells (long ones wrap to two lines, then end in ...); Clear all dishes empties them; the PDF download and print show the same sheet.

### Planners pack

Merge (17 Nov), revised: `/printable-calendar-maker` and `/daily-planner-printable` are back as link-reached addresses of the one planner (same pattern as the paper maker).

- [ ] Both old addresses open the planner maker (no blank page, no 404); the maker opens on Month and the Month, Week, Day and Year buttons work.
- [ ] The home page lists one planner tile and one meal planner tile, one paper tile, and none of the variant pages (also not under More tools); the sitemap lists the variant addresses; on each page the kind buttons change the address and keep paper, margins and title; the Back button returns to the previous kind; the page FAQ and article now cover calendars for any year and the daily schedule.

Layout checked in Node for all four kinds in portrait and landscape: nothing falls outside the page area; November 2026 with a Monday start puts day 1 in the last column; weekly headings; month rollover from December to January; Spanish, French and German names. Screens and the PDF were not run. After deploying: /printable-planner-maker, /printable-calendar-maker and /daily-planner-printable each open on the right kind; change month, year, week start and language and watch the preview; count 12 gives 12 pages and the previous/next buttons work; Download PDF opens with the same pages; Print this page prints one page; paper-maker FAQs now mention the clef, non-Latin names and printing bundles.

### QR pack

The encoder was checked in Node against OpenCV's QR decoder for 11 strings (versions 1 to 36, all four error correction levels, unicode, a Wi-Fi string, 2,400 bytes) and every one decoded to the original text; the payload builders for Wi-Fi (with escaped characters), vCard, event, geo, SMS, email and link decoded correctly too. Screens were not run. After deploying: /qr-code-generator, /wifi-qr-code-generator and /vcard-qr-code-generator open on the right content type; scan each code with an iPhone and an Android phone (Wi-Fi should offer to join, contact to save, event to add); change colours and see the low-contrast and inverted warnings; add a logo and confirm error correction switches to High and the code still scans; PNG sizes 512 to 4096 and SVG download; the green "read back" tick shows in Chrome and is absent (no error) in browsers without BarcodeDetector; "Print the sheet" prints only the copies with captions; pasting more than about 2,900 characters shows the too-much-data message.

### Paper maker extras

Layout checked in Node for hexagon (pointy and flat), calligraphy, cross-stitch and storyboard in portrait and landscape with 3-hole guides and a corner label: nothing falls off the page; the two-up layout gives 297 x 210 mm and is ignored for A4; share links round-trip unicode text; out-of-range values are clamped. The four new sheets were also drawn to an image and looked right (no doubled hexagon edges, slant lines clipped to the writing area, panels in the chosen ratio). Screens and PDF were not run. After deploying: the Paper style list shows 11 styles; /hexagon-graph-paper-generator, /calligraphy-practice-sheet-generator and /cross-stitch-pattern-grid-generator open on the right style; hexagon radius 14.5 mm gives about 1 inch hexes (measure after printing); calligraphy presets 55, 52 and vertical change the lean; cross-stitch 14 count squares measure 1.8 mm; storyboard ratio buttons change the panels; hole guides at 2, 3 and 4 holes appear and the pattern moves clear of them; the corner label moves with the position buttons; A5 portrait plus Two-up gives an A4 landscape PDF with a dashed centre line; Copy link to these settings, then open it in a new tab: same sheet.

### vCard converter

Parser checked in Node: vCard 3.0 with folded lines, escapes and a skipped base64 photo; 2.1 with quoted-printable UTF-8 (Turkish names) including soft line breaks; grouped item1.TEL with an Apple-style label; the result is identical for 200 random chunk splits of the same text; empty cards are counted and skipped; a CSV cell starting with = gets an apostrophe. 150,000 contacts (34 MB) parsed in about 1 s and tabled in under 0.5 s. The XLSX parts were written to disk, zipped and opened with openpyxl (frozen header, bold header, filter, text cells, control characters removed). The screen and a real browser download were not run. After deploying: /vcard-to-csv-converter; export a real phone or Google contacts .vcf (ideally with photos and 5,000+ contacts) and convert; try two files at once; check the counts match the phone; open the .xlsx in Excel and Google Sheets (phone numbers keep +); open the CSV in Excel with and without the Keep + option; duplicates toggle changes the count; a 200 MB+ file shows progress and does not freeze the tab.

### Flashcards

Layout checked in Node against an independent physical model (flip the sheet, see where each back card lands) for portrait and landscape, long and short edge, five grids and two gap sizes: 336 cards, none misaligned. Parser checked for bar, tab and :: separators, \n breaks, quoted CSV. Page rendering checked in headless Chromium: front and back, mirrored columns, shrink-to-fit, long unbroken words, Cyrillic, Greek, accents and Japanese, fold mode with corner ticks. The React screen and the PDF download were not run. After deploying: /printable-flashcard-maker and /double-sided-flashcards-printable; the sample deck shows 8 cards; page 2 (back) has the columns swapped; download the alignment test, print it double-sided and hold it to the light (FRONT n behind BACK n), then try the other flip edge if not; landscape with long edge; fold mode one-sided; import a CSV from Google Sheets and one from Quizlet/Anki; a Hindi or Arabic deck prints in the right script; 100+ cards builds with the progress percentage; print at Actual size and measure a card.

### Deferred items (locale split, Document Studio, pdf.js cleanup)

Checked in the sandbox: en.json round trip equals the old merged data; locale modules type-check; esbuild sizes (core 14.6 KB gzip eager, content 129 KB gzip lazy, was 142 KB eager). `tsc` and `vite build` were not run here.

Check after deploy:
- Open a tool page directly by URL: guide, FAQ and article appear after a brief load, no raw keys such as `pageGuides.x` show.
- Home page and tool search work; Network tab shows a separate content chunk.
- Block the content chunk (offline): home still works; a tool page recovers on retry.
- Document Studio: file names in Hindi or Russian as contents titles, a Hindi watermark, and a Cyrillic page-number format all export legibly; Latin text stays selectable.
- Organize PDF and Unlock: load a good file, a corrupt file and a wrong password; no console errors, memory does not climb across repeats.
- Non-English locales are hidden, so they were not updated; they fall back to English.

### Group settle-up, Screenshot Redactor, slug mode

Checked in the sandbox: `allocate` always sums to the total (2,000 random cases); `minimalTransfers` settles every balance and matches a brute-force minimum on 400 random groups of 2 to 8; a 25-person greedy case settles; slugify cases (accents, apostrophes, Hindi kept, symbols only gives empty); redaction in headless Chromium (solid box exact colour, pixelate yields a few flat tiles, pixels outside boxes unchanged, drag then Download gives an image with the box burned in); Group Settle and Redactor screens mounted with React in Chromium (add expense, payments listed, picture 1080 px wide, equal mode still works). `tsc` and `vite build` were not run.

Check after deploy:
- Bill Splitter: Equal split still gives the same numbers as before; no rupee sign anywhere; old share links with round=5 still open correctly.
- Group settle-up on a phone: add 4 people, 3 expenses (one with Unequal shares and one person left out), check the payments add up by hand; Download picture and Copy picture; reload the page and confirm the data is still there; Clear all.
- Screenshot Redactor on a phone: choose a screenshot, drag a box with a finger, turn off Draw mode and scroll, undo, download PNG and JPG, open the saved file and confirm the covered text cannot be read. On desktop test Ctrl+V of a copied screenshot and the Paste from clipboard button (Safari may ask permission).
- Large image (for example 4000 by 8000 px) stays responsive; an image above 80 megapixels shows the message.
- Case converter: URL slug for "Café Münster: Don't Miss!" gives cafe-munster-dont-miss.
- New page /screenshot-redactor appears in search, home page list, footer and sitemap, and its static HTML has the heading and FAQ.

### Home page redesign (trial)

Checked in the sandbox: with the real catalogue, all 96 available tools get a link on the home page (92 in topics plus 4 workspaces), none twice, none left in "More tools"; type-check of the changed files (only missing-package noise); render in Chromium without errors. Not checked: how it looks, because the sandbox has no Tailwind CSS, and `tsc`/`vite build` were not run.

Check after deploy (phone first):
- Page order: search, topic chips, Most used (12), New tools (scrolls sideways on a phone), slim Workspaces, then 9 topic panels.
- Workspaces row is small (two per row on a phone) and each card opens its tool.
- Each topic panel shows up to 6 tools plus "Show N more"; tapping opens the rest. The Images panel has KB chips (20, 30, 50, 100, 200).
- Topic chips jump to the right panel and the heading is not hidden under the header.
- Long tool names are shortened (for example "Printable Flashcard Maker") and none overflow.
- Search still finds every tool, including ones that were footer-only before.
- Page length on a phone is acceptable; if it is too long, lower `COLLECTION_PREVIEW` in `src/config/homeSections.ts`.

### Home page polish

Checked in the sandbox (Chromium, real catalogue, no CSS): the PDF topic shows 6 tiles and "Show 13 more"; pressing it shows all 19 and the button becomes "Show fewer" below the tiles; pressing again folds back; `aria-expanded` follows. The earlier "all tiles highlight on hover" came from the fold container sharing the `group` class with the tiles; the container no longer uses it. Looks were not checked (no Tailwind in the sandbox).

Check after deploy:
- Hover one tile inside an opened topic: only that tile highlights.
- The button stays below the tiles when open and says Show fewer.
- Workspace cards show the heading, the use-case label and the full description; none are cut off.
- Topic tiles are small (two per row on a phone), names are shortened and the full description appears when you hover or long-press.
- Topic descriptions read well and the "New" tag shows on the recently added tools.

### Home page: one column on phones

Check after deploy: on a phone, Most used and every topic list show one tile per row (for example Merge PDF, then Split PDF, then Compress PDF); on a tablet or computer the layout is unchanged and every tile in a topic is visible with no Show more button; on a phone the button still shows "Show N more" and toggles.

### Jump chips and size links

Check after deploy: the topic chips under the search box show on a phone and not on a tablet or computer; /image-resizer and each /resize-image-to-<n>kb page show a "Need an exact file size?" box with 20, 30, 50, 100 and 200 KB chips, the current page is highlighted, and each chip opens that page with its limit set. Passport, signature and exam photo pages do not show the box.

### Fixes from an outside test report

Checked in the sandbox: Notice Period with a 30-day notice and 100-day buyout now gives the resignation date, 30 days applied and a note (also with the resignation day counted as day 1, in months, and in working days); Group settle-up pairs equal and opposite balances then finds the exact fewest payments for up to 20 people (20 people in under 0.1 s; matches a brute-force minimum on 300 cases with matched pairs), and flags larger groups as close to, not proven, the fewest; Document Studio page labels and file names no longer contain `outputPdfPag`.

Not reproduced in the sandbox: the Time Zone Converter's 62 px sideways scroll at 360 px (no app CSS here). I made the field grid unable to grow past the screen; check it on a 360 px phone and, if it still scrolls, tell me which element sticks out.

Check after deploy:
- Notice Period: 30-day notice and 100-day buyout shows the resignation date and the "reduced" note.
- Bill Splitter: Equal split shows the Copy link bar; Group settle-up does not; an old link with round=5 still works.
- Upload File Checker: pick 21 or more images and all are listed; over 100 shows the warning; the drop box no longer says PDF only.
- Group settle-up with 18 people: no "close to the fewest" note; with 25 people the note shows.
- Document Studio and Digitize: page badges read "Page 1", and a downloaded page is named output-page-1.pdf.
- After deploy, load `/ac1` (curl -I) and check the `x-robots-tag: noindex, nofollow` header.

### Offer Poster Maker and /ac1/poster

Checked in the sandbox (headless Chromium, real bundled fonts): all 18 designs drawn in post, portrait, story and A4 with 2, 4, 6, 9, 12 and 15 products, with empty name, heading, tagline, prices and badges; list designs fall back to a grid when rows would be too thin. Both pages mounted with React: public page (15 rows, pre-filled contacts, badge edits, download 1080x1080 and 1080x1920) and /ac1/poster (pencil buttons for every element, edit name, subheading, price, photo zoom, clear a contact, download omits the cleared contact; the chooser shows 18 previews and the count/size selectors change the links). `tsc` and `vite build` were not run.

Check after deploy:
- /offer-poster-maker on a phone and desktop: designs show their real fonts (condensed Teko/Bebas/Anton, scripts like Pacifico/Dancing/Lobster, serifs like DM Serif/Abril/Playfair). In DevTools Network no request leaves mydailyutils.in (fonts are woff files from the site).
- Change shop name, prices and a photo; thumbnails and preview update; old price struck through; badges editable or empty. Download PNG in each size and open it. Story: nothing important in the top 150 px or bottom 190 px.
- 15 products: zoom into the PNG, names and prices readable. Long names, an empty price, a Hindi name, a very large photo.
- Reload: shop details are remembered, photos are not.
- /ac1 (chooser): new designs first, count and size selectors, "Use design" opens /ac1/poster with the right design, count and size; classic designs below still open /ac1/edit.
- /ac1/poster on a phone: tap the pencil on the shop name, a price, a product name and a footer contact; the editor panel appears under the picture; photo buttons replace, zoom and move; Download PNG matches the screen. The page is not indexed (`x-robots-tag` header).
- /offer-poster-maker is in search on the home page, footer and sitemap.

### Poster QR codes, WhatsApp QR kind, home colours

Checked in the sandbox: the QR row decoded with OpenCV for all three contacts in post, story, A4 and portrait (wa.me/917804991800 from 78049-91800 with code 91, the Facebook and Instagram profile links); both pages toggle it, and the public page shows the country-code field only when QR is on. WhatsApp kind in the QR generator builds `https://wa.me/<digits>?text=<message>`. Colours not checked visually (no Tailwind in the sandbox). `tsc` and `vite build` were not run.

Check after deploy: scan each poster QR with a phone camera (WhatsApp should open a chat with the number; Facebook and Instagram should open the profile); try a number with +, one with 10 digits, one starting with 0; /qr-code-generator > WhatsApp, scan; home page: PDF, Images, Money, Everyday topics should be clearly different colours from each other and from the orange tiles above.

### Rent Receipt, Price Tag Maker, Bulk QR

Checked in the sandbox (headless Chromium, logic only, no Tailwind so styled layout is not judged): number-to-words (7, 15,000, 1,25,000, 12,34,567, paise), month ranges (12 months, 36 cap, end before start), PAN shape, 6 receipts on 2 pages; price tags with Code 128 and QR, copies, an unencodable code flagged; bulk list with comma, tab and link-only lines, ZIP built, all three PNGs decoded with OpenCV and list.txt correct. The Code 128 output was decoded from rendered pixels (start, check digit and text matched for five strings). `tsc` and `vite build` were not run.

Check after deploy:
- /rent-receipt-generator on a phone: fill details, choose 12 months, Print or save as PDF: 4 A4 pages, three receipts each, signature lines, nothing cut across pages. Rent above Rs 8,333 a month shows the PAN reminder without a PAN. Amount in words correct.
- /price-tag-maker: paste the sample, print at 100% on A4: tags are in an even grid, prices large, old price struck through. Scan a printed barcode with a scanner or phone app. Try small, medium, large and QR.
- /bulk-qr-code-generator: paste 3 lines, download ZIP, unzip, scan each PNG; SVG option; print the labelled sheet.
- All three appear in search, the sitemap, and the home page (rent receipt under Money, tag maker under Work, bulk QR under Sharing).


## Test round checklist: November 9, 2026 (everything merged since the Offer Poster Maker)

Use this as one pass on a real phone (and once on a desktop). Tick each line; note the page, device and what you saw for anything that fails. Nothing here was visually verified in the sandbox (no Tailwind), and `tsc` and `vite build` were not run, so the first check is that the Amplify build is green.

### A. Build and routes
- [ ] Amplify build for the latest main succeeded with no TypeScript errors.
- [ ] `/catalog-templates` now shows the 404 page (it was removed). `/ac1`, `/ac1/edit` and `/ac1/poster` still open, and `curl -I` on each shows `x-robots-tag: noindex, nofollow`.
- [ ] `/sitemap.xml` lists `/offer-poster-maker`, `/rent-receipt-generator`, `/price-tag-maker`, `/bulk-qr-code-generator` and does not list `/catalog-templates` or `/ac1*`.
- [ ] Search on the home page finds all three new tools ("rent receipt", "price tag", "bulk qr"); each appears in the footer tool list.

### B. Home page colours (#55, #58)
- [ ] Each topic heading icon and its tiles share one colour; PDF, Images, Money, Everyday, Work, Study, Sharing, Dev are clearly different from each other (especially PDF vs the orange tiles, and Money vs Images).
- [ ] Most used tiles and the Workspace cards each have their own distinct colours.
- [ ] New tools row shows Rent Receipt, Price Tag, Bulk QR first with the "New" tag; Rent Receipt is also under Money, Price Tag under Work, Bulk QR under Sharing.

### C. Offer Poster Maker (`/offer-poster-maker`)
- [ ] Designs show their real fonts (check Network: fonts load from your own domain, no requests to Google).
- [ ] Sizes: square, portrait, story, A4. Product counts 2, 4, 6, 9, 12, 15; photos get most of the space. Download a PNG of each size and open it.
- [ ] Header and footer bars are compact (#57) and nothing overlaps on 15 products or with long names.
- [ ] Edit shop name, heading, tagline, corner badge, each product name, old price, new price and each photo badge (percentage, amount or words); empty fields are hidden.
- [ ] Footer: WhatsApp number, Facebook name and Instagram ID appear; turn QR on, scan each QR with a phone camera (WhatsApp opens a chat; Facebook and Instagram open the profile). Try a number with +, a 10-digit number and one starting with 0.
- [ ] Reload: shop details are remembered, photos are not.

### D. Private poster pages (`/ac1`, `/ac1/poster`, `/ac1/edit`)
- [ ] `/ac1` chooser: new designs first, count and size selectors work, "Use design" opens `/ac1/poster` with the right design, count and size; classic designs open `/ac1/edit`.
- [ ] `/ac1/poster` on a phone: tap the pencil on the shop name, a price, a product name and a footer contact; the editor appears under the picture; photo buttons replace, zoom and move; Download PNG works. List-style designs show 3 to 6 readable rows.

### E. QR code generator (`/qr-code-generator`, Wi-Fi, vCard)
- [ ] WhatsApp kind: number plus message, scan, chat opens with the text.
- [ ] Wi-Fi and contact codes still scan; PNG and SVG download.

### F. Rent Receipt Generator (`/rent-receipt-generator`)
- [ ] Fill tenant, landlord, address, rent 15000, April 2026 to March 2027: 12 receipts, 4 pages, amount shows "Rupees Fifteen Thousand Only", each period runs from the 1st to the last day of its month.
- [ ] Rent 9000 a month with no PAN shows the PAN reminder (yearly rent over Rs 1 lakh); a PAN like ABCD1234F shows the format error; ABCDE1234F is accepted.
- [ ] Last month before first month shows the error and disables printing. A 40-month range warns it is capped at 36.
- [ ] Print or save as PDF: three receipts per A4 page, dashed cut lines, nothing split across pages, the form is not in the PDF. Check the revenue stamp box option.
- [ ] Tick remember, reload: names, PAN and address come back; untick clears them.
- [ ] Another currency shows the amount without words.

### G. Price Tag Maker (`/price-tag-maker`)
- [ ] "Fill with an example" shows 3 products. Switch small, medium, large: 40, 24, 10 tags per sheet; text stays readable and nothing overflows the tag.
- [ ] Barcode: print at 100% on A4 and scan a printed barcode with a scanner or a phone barcode app. QR: scan a tag's QR.
- [ ] Old price is struck through and "Save %" is correct; turn the saving off. Shop name bar and colour change work.
- [ ] A code with Hindi or over 40 characters shows the warning and prints without a code.
- [ ] Copies 3 triples the tags; 400-tag limit message appears for large lists. Print preview: all sheets print (not only the first two), one A4 page per sheet, no blank last page.
- [ ] Paste columns from a spreadsheet (tab separated) and a comma separated list.

### H. Bulk QR Code Generator (`/bulk-qr-code-generator`)
- [ ] Paste 3 lines (label, link). Download the ZIP: files named from labels, `list.txt` matches, every PNG scans with a phone. Repeat with SVG.
- [ ] Link containing a comma (`https://example.com/a?x=1,2`) scans correctly; a line with only a link is named from the link; a tab-separated line works.
- [ ] Choose light colours: the contrast warning shows.
- [ ] Print the labelled sheet with 3, 4 and 5 per row: labels under each code, all codes printed even when over 24.

### I. Still on you (not testable by me)
- [ ] AdSense Auto-ads exclusions for `/ac1`, `/ac1/edit`, `/ac1/poster`, legal pages and the 404 page.
- [ ] EEA/UK/CH consent message, Amplify bare-domain redirect, Analytics and AdSense link, Search Console sitemap submission (add the three new URLs).

When reporting: page, device and browser, what you did, what you expected and what happened; a screenshot helps most for layout problems.

### Audit fixes (November 9, 2026)

Checked in the sandbox: bulk QR file names for labels foo, foo, foo-2, foo give foo, foo-2, foo-2-2, foo-3 (no repeats); rent amounts Infinity, 1e12, -5 and abc show an error and disable printing, 15000 works. Not verified: the Time Zone Converter width (no Tailwind in the sandbox, `tsc` and `vite build` not run).

Check after deploy:
- [ ] Bulk QR: labels foo, foo, foo-2 give three files in the ZIP and `list.txt` names each once.
- [ ] Rent receipt: typing Infinity or a negative number shows the error and Print stays disabled.
- [ ] /time-zone-converter at a 360 px wide phone: the page does not scroll sideways; only the results table scrolls inside its box.
- [ ] /privacy section 2 lists the poster maker, group settle-up, resume, quotation and rent receipt storage.
- [ ] `/ac1`, `/ac1/edit`, `/ac1/poster` return HTTP 404 with `x-robots-tag: noindex, nofollow`. This is expected: the Amplify rule is `404-200`, so unlisted addresses fall back to the app. If you would rather they return 200, change the rule (in the Amplify console, not the repository).

### Time Zone Converter pictures

Checked in the sandbox (logic and DOM only, no Tailwind so colours and sizes are not judged): for 10:00 India time the India strip is centred on hour 10 and runs 22 to 21; New York shows the right hours; India and London overlap 4 hours; the clock hands for 10:30 are at 315 and 180 degrees; a 360 px page renders 4 clocks, 5 strips (4 zones plus the overlap row) and 24 boxes per strip with no errors. `tsc` and `vite build` were not run.

Check after deploy:
- [ ] /time-zone-converter on a phone: a row of clocks (night zones look dark), then one strip per zone with the hour numbers readable in each box (9 px text, check at 360 px) and the orange line in the middle.
- [ ] Green is 9 am to 6 pm, amber is 7 to 9 am and 6 to 10 pm, dark is night; the legend matches.
- [ ] Pick India, New York and London: the "Everyone in working hours" bar and its sentence agree with what the strips show. With zones that never overlap it says there is no overlap.
- [ ] Change the time and zone: clocks and strips move; remove a zone with the table button and its clock and strip disappear.
- [ ] A half-hour zone (India, Nepal) shows the right hour numbers and the line is still in the middle.
- [ ] The table is still there below, and the page does not scroll sideways at 360 px.

### Time Zone Converter: half-hour strips, draggable line, day buttons

Replaces the earlier checks for the strips. Checked in the sandbox (logic and DOM at 360 px width, no Tailwind so look and size are not judged): each strip has 48 half-hour boxes; the slider changes the Time field (600 minutes = 10:00; 1140 gives 19:00); dragging across the strip moved the time to 12:00 at the middle; Next day moved the date 9 to 10 Nov; Auckland is +1 day when New York is the same day for 18:30 UTC; month and leap-edge date shifts are right; "Next day / Previous day" badges and "new day" markers appear. `tsc` and `vite build` were not run.

Check after deploy:
- [ ] On a phone the clocks are one per row, stacked, each with its time, date and a "Next day" or "Previous day" tag when the date differs from your zone's.
- [ ] Each zone has a strip for one whole day (midnight to midnight in your zone) with thin half-hour boxes and the hour written at each hour (check the numbers are readable at 360 px).
- [ ] Touch and drag the orange line across all strips: the time field, clocks and table all update, and the line stays under your finger. Dragging sideways does not scroll the page; swiping up and down over the strips still scrolls.
- [ ] The slider under the strips moves the line in 30-minute steps and matches the Time field; typing a time moves the line.
- [ ] Previous day and Next day change the date and everything refreshes. Pick India, Tokyo and New York around midnight: the "new day" marker shows where each zone's date changes and the clock tags say Next day or Previous day correctly.
- [ ] Half-hour zones (India, Nepal) look right and the overlap bar agrees with the strips.

### Time Zone Converter: date above each strip

Checked in the sandbox: for 10:00 India the New York strip title reads "11:30 pm, Sun 8 Nov" with a "Previous day" tag while the others read "Mon 9 Nov"; at 20:30 all four read Mon 9 Nov with no tag. `tsc` was not run.

- [ ] Above each strip the title shows the time and date (for example "11:30 pm, Sun 8 Nov") and follows the orange line as you drag it.
- [ ] When a zone's date differs from your zone's, an orange "Previous day" or "Next day" tag shows next to it. Drag the line across midnight in a zone and the date and tag change at exactly that point.

### EMI Calculator: month-wise table, extra payments, ways to pay less interest

Checked in the sandbox (logic and DOM at 400 px, no Tailwind so styling is not judged): the schedule matches the old calculator for 25 lakh, 8.5%, 20 years (EMI 21,696, interest 27,06,939, same yearly rows) and the principal repaid always adds up to the loan; 5,000 every 6 months from month 6 plus 2 lakh in month 12 ends the loan in 15 years 6 months and saves about 8.4 lakh interest; a 0% rate works; yearly table has 20 rows, monthly 240 (186 with those extras), with "Dec 2026" style months when a first-EMI month is chosen; a one-time payment after the loan ends shows a note and is ignored; the advice section hides at 0% rate and with no tenure. `tsc` and `vite build` were not run.

Check after deploy:
- [ ] /emi-calculator: Year-wise and Month-wise buttons switch the table; month-wise scrolls inside its box and the header stays visible; the first-EMI month adds real month names.
- [ ] Add a repeating extra payment (for example 5,000 every 6 months from month 6) and a one-time payment (month 12, 2,00,000): new cards show the earlier end date, interest saved and extra paid; the tables get an extra-payment column; the yearly balance reaches 0 in the last year; Clear all extra payments restores the plain result. Add and remove several one-time rows on a phone.
- [ ] Spot check by hand: with no extras the first month's interest is balance x rate / 12 / 100.
- [ ] Ways to pay less interest appears below the tables: the suggested shorter loan card (EMI no more than 20% higher), four tables, and the caution note. Numbers look sensible (a shorter tenure has a higher EMI and less interest; a 1% lower rate saves more than 0.25%).
- [ ] Layout at 360 px: tables scroll sideways inside their boxes, nothing makes the page itself scroll sideways.

### EMI Calculator: ways to pay less interest as big numbers

The "longer loan, keep paying your current EMI" comparison was removed. "Ways to pay less interest" now shows each variation (shorter tenure, small extra payments, borrow less, lower rate) as a card with three big numbers: loan amount, total interest and years, plus the EMI and what you save. No tables there.

- [ ] /emi-calculator: under "Ways to pay less interest" the first card is your loan as entered; the others show Loan amount, Interest and Years in large type. No longer-loan section remains.
- [ ] Spot check: a shorter tenure has a higher EMI and less interest; "5% less" borrowed shows the smaller loan amount; 1% lower rate saves more than 0.25%.
- [ ] At 360 px the cards stack and nothing scrolls sideways.

### Sports Court and Ground Size Guide (`/sports-court-size-guide`)

Checked in the sandbox: every sport, version, fact, mark and margin id in the data has text in the locale file; the fit maths (both orientations, run-off per court) gives expected counts; diagrams render (27 versions). `tsc` and `vite build` were not run and styled layout was not viewed.

Check after deploy:
- [ ] Page opens; the sport list has 13 sports; each sport and version shows a court drawing in proportion with a dotted clear-space box, and the lines look like the real court.
- [ ] Spot check against a source you trust: badminton 13.4 x 6.1 m (44 x 20 ft), tennis 23.77 x 10.97 m, pickleball 13.41 x 6.1 m, cricket pitch 20.12 m, basketball FIBA 28 x 15 m, volleyball 18 x 9 m.
- [ ] Lengths read like "13.4 m (43 ft 11.6 in)". Marking plan shows the diagonal and line distances.
- [ ] Fit my space: enter 20 x 10 m: badminton fits; enter 10 x 6 m: tennis does not and shows how short. Switch to feet and the result is the same space. Extra clear space of 1 m removes some courts.
- [ ] Show this court jumps to the sizes tab for that court.
- [ ] Notes and risks, how to play, sources (links open) and the checked date appear for every sport. At 360 px nothing makes the page scroll sideways.
- [ ] The drawing itself shows the length and width (metres with feet and inches) along the top and right, numbered points under or beside the court that match the numbered marking plan, and the dotted clear-space box with its caption.
- [ ] Save as image (PNG) and Save as PDF download one A4 page for the chosen sport and version: drawing with all measurements, marking plan, notes, sources and the checked date. Open the PDF on the phone; nothing is cut off. Try a small court (table tennis), a long one (football) and a ground (cricket).

### Sports Court Size Guide: full marking guide

Checked in the sandbox: all 27 versions produce 2 to 4 valid A4 pages; the set-out numbers on the drawing match the step list (football: outer shape, penalty and goal areas, centre circle, spots, penalty and corner arcs; hockey: goals outside the end lines, circles, 23 m lines); a four-page sheet stacks into one 1573 x 8900 px PNG in Chromium. The PDF step (pdf-lib) and `tsc` were not run here.

- [ ] Open a sport and expand "Full set-out": numbered drawing with corners A to D and both diagonals, a "Before you start" list, one numbered step per line/circle/arc/spot with its position from end A and end B (or side A and side B), and "Check before you finish".
- [ ] Save as image (PNG): one tall image containing every page; zoom in on a phone and the text is readable. Save as PDF: 3 or 4 A4 pages (football 4), nothing cut off, page numbers "n / total".
- [ ] Hand check against a tape or a map: badminton (13.4 x 6.1 m; singles line 0.46 m from side A and from side B; short service line 1.98 m from the net), football common (105 x 68 m; penalty mark 11 m; penalty area 16.5 m x 40.32 m; centre circle 9.15 m), hockey (23 m lines 22.9 m from each end; shooting circle radius 14.63 m).
- [ ] The page says that line width inside or outside the sizes depends on the sport's rules, and tells you to confirm with the rulebook.

### Sports Court Size Guide: measurements on the drawing

Checked in the sandbox: the set-out drawing (page 2 of the saved file and under Full set-out) carries the distances itself; for football, hockey, badminton, basketball and kabaddi the grey figures are readable and the chains do not collide. `tsc` and the PDF step were not run.

- [ ] Full set-out drawing: light grey figures along the top (from end A), bottom (from end B), left (from side A) and right (from side B) for every line, rectangle edge, circle centre and spot; "R ..." radius on every circle and arc; rectangle sizes inside penalty and goal areas. Corner captions say which side is which.
- [ ] Saved PNG and PDF show the same grey figures. Zoom into the football image: every figure is readable; nothing is hidden behind the orange numbers.
- [ ] Spot check football (105 x 68 m): top chain reads 5.5, 11, 16.5, 52.5, 88.5, 94, 99.5 m; left chain reads 13.84, 24.84, 34, 43.16, 54.16 m. Badminton: 0.76, 4.72, 8.68, 12.64 m along; 0.46, 3.05, 5.64 m across.

### Sports Court Size Guide: names and details written on the drawing

Checked in the sandbox: all 27 versions have no unnamed lines or shapes; pages render as valid SVG. `tsc` on components, `vite build`, the PDF step and styled layout were not run. Football and badminton are crowded and use numbered badges.

- [ ] Volleyball: the drawing itself says "Attack line - 3 m (9'10.1") from the net", "Net", net heights; no need to read any list.
- [ ] Every sport: each line, circle, arc, box and spot has its name and size on or beside it (grey figures for distances). Any numbered badge has its line under the drawing.
- [ ] Saved PNG/PDF: page 1 is the labelled drawing, page 2 notes and sources, then the set-out pages. Note anything overlapping or unreadable (sport, version).

### AdSense readiness

Not run: `tsc`, `vite build`, prerender, live site (sandbox cannot reach it).

- [ ] Build passes on Amplify; /editorial-policy opens, is in the footer, About and sitemap.xml, and view-source of /editorial-policy shows the text without JavaScript.
- [ ] View source on any page: `google-adsense-account` meta is present in the head.
- [ ] /resize-image-to-20kb, 50kb, 100kb, 200kb each read differently, no leftover empty headings; the tool still works.
- [ ] https://mydailyutils.in (no www) redirects to https://www.mydailyutils.in and https://www.mydailyutils.in/ads.txt opens.

### Tool extras, batch 1

Checked in the sandbox: `sipForTarget` reproduces the target exactly; `inflationAdjusted(1000, 6, 10)` = 558.39; tax break-even for 15 lakh salary is 544000 and old tax at that amount equals the new regime. `tsc`, `vite build` and a browser test of the PDF rendering were not run.

- [ ] Compress PDF > Reduce to a size: a text PDF of a few pages at 1 MB stays selectable ("Text is still selectable"). A scanned PDF of 5 MB or more at 200 KB becomes pictures, shows dpi and quality, and is at or under 200 KB. An impossible limit (10 KB on a 20-page scan) shows "Could not reach" with the smallest size. Open the downloaded PDF on the phone: pages are in the right order and sizes.
- [ ] Clean up only still works as before.
- [ ] SIP: 10000 a month, 12 percent, 15 years, 6 percent inflation shows value in today's money. Goal 1 crore gives about 19,819 a month with no step-up (about 11,516 with 10 percent step-up).
- [ ] Income tax: salary 15 lakh, 80C 1.5 lakh: the note says the old regime needs about 5.44 lakh in deductions. Salary 9 lakh shows 3.5 lakh. A very high income shows "new regime costs less at any level".
- [ ] Image resizer: each result lists size, exact pixels and JPG ticks; tapping the small picture shows it larger; with two images "Download all" saves both (phones may ask to allow multiple downloads).
- [ ] What is each tool still missing? Note it here.

### What's new notices

Not run: `tsc`, `vite build`, browser.

- [ ] /whats-new lists the entries by date and each tool link opens the right tool.
- [ ] Open Compress PDF, SIP, Income Tax, Image Resizer, EMI, Sports Court Guide: an orange "New (date)" note sits above the tool with a link to all updates. A tool without an entry shows no note.
- [ ] Home page shows a "What's new" strip with 3 cards before Workspaces; tapping one opens the tool. Searching hides it.
- [ ] Footer has the What's new link; view-source of /whats-new shows the list without JavaScript.
### Tool extras, batch 2

Checked in the sandbox: eligibility dates for a 15 Aug 1995 birth (min 21, max 30: eligible from 15 Aug 2016, until 14 Aug 2026; "below 30" ends 14 Aug 2025) and a 29 Feb 2000 birth (turns 21 on 1 Mar 2021). `tsc`, `vite build` and the browser were not run.

- [ ] Age: open "Check age eligibility", min 21, max 30, born 15-08-1995, age on 01-01-2026: within the limit, eligible until 14 Aug 2026. Switch to "Below 30": not eligible, says over the limit. Add 5 relaxation years: eligible again.
- [ ] GST: "Find the GST rate": 1000 and 1180 gives 18% and closest slab 18%; 1000 and 1050 gives 5%; 1000 and 1075 shows no standard slab. Add mode with "Between states" shows IGST.
- [ ] What is each tool still missing? Note it here.


### Tool extras, batch 3

Not run: `tsc`, `vite build`, browser.

- [ ] Merge PDF: add two PDFs; each shows its page count and the total is correct. Type 1-2 in the first file: the total drops accordingly; the merged file has only those pages from that file. Type 99: red "no pages match" and merging shows a clear error. Sort A to Z orders scan 2 before scan 10. Password-protected PDFs still ask for the password.
- [ ] Percentage: each of the five boxes shows a "Working:" line that matches the answer; blank input hides it.
- [ ] What is each tool still missing? Note it here.

### Tool extras, batch 4

Not run: `tsc` on components, `vite build`, browser.

- [ ] FD 5 lakh at 7 percent for 5 years with tax rate 30: tax, interest after tax, maturity after tax and after-tax yield appear and the after-tax yield is below the pre-tax yield. Tax rate 0 hides them.
- [ ] FD 20 lakh at 7 percent for 1 year: the amber TDS note appears for Below 60 and also for Senior citizen above 1 lakh; 5 lakh at 7 percent for 5 years (about 2.1 lakh over 5 years, about 42,000 a year) shows no note for either.
- [ ] RD with tax rate 20: two extra stats appear.
- [ ] Check the TDS limits against the bank or Income Tax Department before relying on them.

### Home guides strip and Split PDF

Not run: `tsc`, `vite build`, browser.

- [ ] Home page: a Guides section with four cards sits between What's new and More tools; each card opens its guide; "All N guides" opens /guides; hidden while searching.
- [ ] Split PDF: on a 10-page PDF, Odd pages fills 1, 3, 5, 7, 9 and says 5 of 10 selected; Even pages the other five; typing 99 shows the red message; the split file has exactly the selected pages.
- [ ] Anything else you notice missing from any tool: note it here.

### Compact footer

Not run: `tsc`, `vite build`, browser.

- [ ] Phone: the footer shows the brand line, one row of company links, and 2 columns of category rows with counts, folded. Tap one: it opens full width with the tool list in the sentence; tap again to close. The whole footer is about one screen.
- [ ] Tablet width: three columns of rows; opening a category lists tools in two columns.
- [ ] Desktop (1024px and wider): every category is open as a column; tapping the heading does nothing.
- [ ] Every tool link in the footer still opens the right tool. Resize from phone to desktop and back: no broken state.

### Slim footer

Not run: `tsc`, `vite build`, browser.

- [ ] Phone: footer is about three lines: links (two lines at most), a closed "All tools (N)" row, and a brand/copyright line. Tap All tools: category rows appear; open one and its tools list; all links work. Tap again to close.
- [ ] Desktop: the same closed row; opening it shows seven open columns.
- [ ] Privacy, Terms, Contact, About, Guides, What's new and the editorial policy links are visible without opening anything.

### Header tools menu

Not run: `tsc`, `vite build`, browser.

- [ ] Phone: tap Explore tools: a search box and about 7 folded category rows (with counts) appear, no long scrolling. Tap a category: only its tools show; tapping another closes the first. Tapping a tool opens it and closes the menu.
- [ ] Type "pdf", "emi" or "photo": a flat list of matching tools replaces the categories; a nonsense word shows "No tools match". Enter opens the first match.
- [ ] Typing in the search box on iPhone does not zoom the page. Escape and tapping outside still close the menu.
- [ ] Desktop: the panel is the same width and works the same way.
- [ ] View-source/DOM check: the tool links exist in the page even when the menu is closed (inspect `#explore-tools-menu`).

### Same groups in header, footer and home

Not run: `tsc`, `vite build`, browser.

- [ ] The names and order of groups are identical in the header menu, the footer's All tools row and the home page: PDF tools, Image and photo tools, Tax loans and investing, Everyday calculators, Printables and stationery, Jobs freelancing and business, Students and writing, QR codes and contacts, Developer and data tools, Workspaces.
- [ ] Every tool appears in exactly one group in the header and footer (spot-check 5 tools: resize-image-to-20kb, sports-court-size-guide, gst-invoice-generator, word-counter, display-studio).
- [ ] No group called "More tools" appears. If it does, a tool is missing from `COLLECTIONS`; tell me which.
- [ ] View-source of any page: the no-JavaScript link lists use the same group names.

### Home page order

Not run: `tsc`, `vite build`, browser.

- [ ] Home page order is: search, Most used, Workspaces, topic lists, What's new (short lines), Guides (four linked titles). Together the last two take only a few lines.
- [ ] Each What's new line and guide title opens the right page; "All N guides" opens /guides. While searching, they are hidden.

### Tool page columns and Collapse all

Not run: `tsc`, `vite build`, browser.

- [ ] Desktop and tablet (768px and up) on /merge-pdf: the article is on the left and "How to use" (steps stacked) with the questions on the right; the page is clearly shorter than before.
- [ ] Phone: the steps and questions come first, then the article, then the ad. Nothing overflows sideways.
- [ ] All questions are open on first load. "Collapse all" folds them all and the label becomes "Expand all"; opening a single question by hand updates the label correctly.
- [ ] A tool with no article (for example one without a written article) shows the guide centred, with three steps in a row on a wide screen.
- [ ] Check three more tools: EMI calculator, Compress PDF, QR code generator. Report any that look uneven or broken.

### Focus mode and Collapse all

Not run: `tsc`, `vite build`, browser.

- [ ] On /merge-pdf, a "Focus mode" button and a "Collapse all" button sit above the article and guide. Tapping Focus mode hides the header (a slim bar with "Exit focus (Esc)" remains), footer, article, steps, questions and the ad; only a one-line title and the tool stay. The address now ends with ?focus=1.
- [ ] Escape and the Exit focus button return to the normal page and the ?focus=1 is removed.
- [ ] Open the copied link with ?focus=1 in a new tab: it opens in focus mode. Open the home page in that tab after turning focus on: the home page is normal. Open another tool: it opens in focus mode (same visit) and the address shows ?focus=1.
- [ ] Close the tab and open the tool again: normal view.
- [ ] Collapse all folds the article sections and the questions together; the label changes to Expand all; opening one section by hand while all are closed keeps the label right (Expand all until every section is open).
- [ ] Tools without an article or without questions still show the buttons correctly (Collapse all hidden when nothing can fold).

### One accordion for article and questions

Not run: `tsc`, `vite build`, browser.

- [ ] On /merge-pdf, the article sections and the questions appear as ONE list with the same look (same row style, title size, plus icon, text size). No second set of differently styled questions.
- [ ] Wide screen: the list is on the left; "How to use" steps and the privacy note are on the right. Phone: steps first, then the list.
- [ ] Every row is open on load, no text is hidden; the article text appears only once on the page.
- [ ] Collapse all / Expand all folds and opens every row; the label follows manual changes.
- [ ] A tool with an article but no guide still shows the article in the same look.
- [ ] Focus mode still hides all of this. Report any tool that looks uneven.

### Stacked guide

Not run: `tsc`, `vite build`, browser.

- [ ] /merge-pdf: "How to use" steps (three across on a wide screen), then the single accordion, then the privacy note, all in one centred column with no empty side space.
- [ ] Phone: same order, nothing overflows.

### Update note removed from tool pages

Not run: `tsc`, `vite build`, browser.

- [ ] No "what changed" note appears above any tool. /whats-new still lists everything, including today's two entries, and the home strip and footer link still work.

### Tool header bar and fold toggle

Not run: `tsc`, `vite build`, browser.

- [ ] Desktop: title on the left, description and "runs in your browser" on the right of the same row; Focus mode is an orange button at the top right and the first thing the eye lands on. Phone: stacked and centred, Focus button on the same row as "All tools".
- [ ] Collapse all / Expand all sits at the top right of the list heading and works; label follows manual changes. A tool with only an article shows it above the article.
- [ ] Focus mode still works (Esc exits).

### Header alignment

Not run: `tsc`, `vite build`, browser.

- [ ] Desktop: the title, description, tool card and guide all start at the same left edge and end at the same right edge; the Focus button ends flush with the tool card on the right. No text floats at the far page edges.
- [ ] Wide tools (for example the Sudoku or image tools) use the wider column for the header too.
- [ ] Phone: left-aligned, title wraps beside the Focus button without overlap.

### Guide text audit, batch 1

Not run: `tsc`, `vite build`, browser.

- [ ] Phone: no sideways scroll on any tool page; "runs in your browser" wraps under the description.
- [ ] /merge-pdf step 2 and the second question mention page ranges and Organize PDF.
- [ ] /compress-pdf steps and questions mention Reduce to a size and Clean up only, matching the two buttons.
- [ ] /split-pdf steps and questions mention All, Odd and Even pages.

### Upload box and workspace headers

Not run: `tsc`, `vite build`, browser.

- [ ] Compare the upload box on Merge PDF, Split PDF, Compress PDF, Image Resizer, Image to PDF, JSON Formatter and Base64: same height, same title style, one grey hint line listing types (for example "PDF · Stays on your device"). Multi-file tools say "Choose files or drop them here".
- [ ] Choosing a file shows "Reading your file…" while it loads.
- [ ] Master Document Studio, Digitize and Display Studio: before adding files the header lines up with the centred card; after adding files it lines up with the wide workspace. POS invoice stays wide.
- [ ] Switch the site to Hindi or Spanish: the upload box text is translated.

### Download names and topic borders

Not run: `tsc`, `vite build`, browser.

- [ ] Merge two PDFs and download: the name looks like `merged_2026-11-10_22-56_documents_2files.pdf` (your local time).
- [ ] Spot-check Split, Compress, Rotate, Protect, Unlock, Organize, Flatten, Extract text (.txt), PDF to images (each page), Image resizer / compressor / converter, JSON formatter, QR code (PNG, SVG, ZIP), Settle up, Planner, Paper maker, Offer poster, Screenshot redactor, Flashcards, vCard converter, Resume data: each file name starts with the feature, then the date and time.
- [ ] Downloading twice a minute apart gives two different names; the newest sorts last in the folder.
- [ ] Home page: each topic panel has a light border in its own colour; it is subtle, not heavy, in light and dark themes.

### Home top trial

Not run: `tsc`, `vite build`, browser.

- [ ] Desktop (1024px and wider): search and heading on the left, a topic panel on the right filling the space; no big empty areas at the top.
- [ ] Each topic chip scrolls to its panel; counts match the panel headings.
- [ ] Phone and tablet: top looks exactly as before; the mobile jump bar still shows.
- [ ] Typing in search still switches the page to results.
- [ ] Tell me what you like or dislike; this is a trial and easy to revert.

### Home top at md

Not run: `tsc`, `vite build`, browser.

- [ ] Phone in desktop-site mode (about 980px): search on the left, topic panel on the right.
- [ ] Normal phone: centred top as before plus one line "Files stay in your browser · Free, no sign-up · N+ tools" under the request link.
- [ ] Topic chips are not cut off at 768px (names truncate with an ellipsis).

### Home top v2

Not run: `tsc`, `vite build`, browser.

- [ ] Desktop mode and tablet: heading left, large search right, three pills underneath; the band is short and tools start sooner.
- [ ] Normal phone: centred heading, description, search, request link, then the pills.
- [ ] Search still switches to results.

### Smaller home top

Not run: `tsc`, `vite build`, browser.

- [ ] The heading is visibly smaller and the top takes less height on phone and desktop mode.
- [ ] The description is one short line; the pills still show underneath.
- [ ] Home page still has readable text for Google: heading, description, pills, topic panels.

### Home top centred

Not run: `tsc`, `vite build`, browser.

- [ ] Phone and desktop mode: everything centred in one column; heading smaller than before; pills under the request link.
- [ ] Search still switches to results.

### Privacy badge on tools

Not run: `tsc`, `vite build`, browser.

- [ ] Any tool: the top row shows "← All tools" on the left and the badge on the right; the description below has no extra sentence; the header is one line shorter.
- [ ] Phone: the badge does not push the row sideways (no horizontal scroll).
- [ ] Switch to Hindi or Spanish: the badge text is translated.

### Privacy badge position

Not run: `tsc`, `vite build`, browser.

- [ ] Any tool: "← All tools" and the badge sit together on the left; nothing is above the Focus mode button on the right.
- [ ] Very narrow phone: the badge wraps below the link instead of overflowing.

### Resume templates

Not run: `tsc`, `vite build`, browser.

- [ ] /resume-builder: a gallery of 13 template pictures; tapping one changes the preview. The selected one is highlighted. Click "Load an example" to see a full resume in each.
- [ ] Check each template at A4 and US Letter, with Compact, Normal and Large text: nothing overflows, text stays readable on the gradient and banner colours (try a very light accent such as yellow and a very dark one).
- [ ] Colour templates show the accent colour picker; Classic, Minimal and Developer do not. Changing the accent recolours gradients and banners. Switching templates keeps a colour you chose.
- [ ] Ocean column and Mist column: the column background reaches the bottom of the content; with a long resume it continues on page 2 without cutting text.
- [ ] Print or save as PDF with "Background graphics" on: colours and gradients appear and the text is selectable. Turn it off to see what plain printing looks like.
- [ ] "Remember my resume": reload the page and the chosen template returns. An old saved resume (Classic or Modern) still opens.
- [ ] The page has one h1 (the tool title); the gallery pictures add no extra headings.
### Random text generator

Not run: `tsc`, `vite build`, browser.

- [ ] /lorem-ipsum-generator: four buttons (Lorem ipsum, Random sentences, Random words, Random characters); each shows the right options and the output changes with them.
- [ ] Random sentences read as English, with capital letters and full stops; HTML mode wraps each paragraph in p tags.
- [ ] Random words: separators work; 1000 words fine. Random characters: set lengths and tick/untick sets; with none ticked a message appears and the box is empty.
- [ ] Search the home page for "random text generator" and "random word generator": the tool is found.

### Big-screen tools (interval timer, routine display, exam hall, menu, token, timings, spelling bee, notices)

Not run: `tsc` (project), `vite build`, browser, real phone, TV or projector. Only `lib/screens/*` was strict type-checked and tested in Node, and the components were type-checked against stub React types.

For every tool: the page opens; the quick start buttons show "Loaded" and the page scrolls to the list; every list has Add, move up/down, remove, Clear all; the screen fills the display, buttons fade when idle and return on touch, Escape or Close leaves; reload keeps your settings.

- [ ] /interval-circuit-timer: Tabata gives 8 work rounds of 20 s with 10 s rest; Circuit names repeat; total time shown matches; green work, blue rest, countdown red in the last 3 seconds; beeps with the volume up; Pause, arrows, Next skip.
- [ ] /step-by-step-routine-display: Morning stretch loads 7 steps with pictures that fade between two photos; "Add from the exercise list" adds a step with its pictures; "Add your own step" with and without an own picture; Breathing and Kids' routine have no library pictures; "Paste many at once" with `name | cue | seconds`; Start routine shows name, cue, picture, countdown, next step; Done slide at the end.
- [ ] /exam-hall-display: "Start when I press" runs from that moment; "Start at a set time" counts down to the time and "Use the time now" fills it; amber for the last N minutes, red "Pens down" at the end; rules show; beeps at the phase changes.
- [ ] /menu-board-display: Cafe menu sample shows 3 sections; items per screen and seconds change paging; the symbol is put before number-only prices; it loops; empty section uses the board name.
- [ ] /queue-token-display: Call next number, Go back, Jump to number, Start again; letter and digits change the number (A07); chime; big screen Next button, right arrow, space; numbers called before are listed; reload keeps the count.
- [ ] /daily-timings-board: times are sorted; the current row is green with NOW, the next has NEXT, earlier rows fade, and this changes as the clock moves; 12-hour and 24-hour; clock on and off.
- [ ] /spelling-bee-display: "Spell it" shows the clue then the word with spaced letters; "Read it" shows the word then the meaning; click, space and arrows move; auto mode uses the think and answer seconds; Shuffle changes the order.
- [ ] /notice-board-display: messages show in their colours with an optional picture; it loops; seconds per message work; a large picture is shrunk.
- [ ] Pictures and video: a menu item picture shows beside its price; a spelling word picture shows with the clue and the answer; a notice picture and a notice video (muted, loops) play; after a reload the video is gone but pictures stay; the logo shows small in the bottom left corner of every screen.
- [ ] Consistency round (22 Nov), every PDF tool (Merge, Split, Rotate, Organize, Delete pages, Crop, Compress, Protect, Unlock, Sanitize, Flatten, Watermark, Add page numbers, N-up, Extract text, Inspect, PDF to images, and Smart Split, Redact, Fill, Sign, Make fillable, Compare, Bates numbers): the upload is the orange dashed box; after choosing, a bar shows the name, "N pages • size" (same wording and order, also in the Merge list) and Change; Change goes back to the upload box; no numbered step cards; no "More about this tool" panel anywhere; the main orange button is named for the action; after it, the green banner with pencil rename and Save, then a grey "another" button; changing a setting turns the banner amber and brings the main button back.
- [ ] Password box: upload a password-protected PDF in Sanitize, Protect, Flatten, PDF to images, Smart Split, Redact, Fill, Sign, Make fillable, Bates numbers (box asks for the password; wrong password shows an error; Skip file works) and in Extract text and Compare (the original file is read with the password, so the text is real text); Inspect shows "Encrypted: Yes" without a box.
- [ ] Checkboxes everywhere are orange, not blue: Protect PDF (allow printing, allow copying), Sanitize, N-up, Add page numbers, Watermark.
- [ ] Flatten: only one green banner after flattening (the Save banner), no second "Successfully flattened" banner.
- [ ] PDF to images: after converting, green banner with Save ZIP (one page: Save image) and a grey "Convert another PDF"; the small per-page Save links still work.
- [ ] Document scanner: a new photo starts on Original (not grey); one orange "Create PDF" button below the options, then the green banner with rename and Save PDF, then a grey "Scan another document"; the page size option and "Save this page as a picture" are not inside a numbered step; camera button shows on a phone.
- [ ] Redact, Fill, Sign, Make fillable, Smart Split, Bates: after the main button the banner shows with the right file (open it), start-over works, and the Redact note says covered text is gone.
- [ ] /digitize-documents: choose several images; they list in order with a thumbnail and size, and can be moved or removed; language (English, or Hindi and English) and, with two or more images, One PDF or Separate PDFs (ZIP); "Create searchable PDF" shows progress with Cancel; afterwards the green banner appears with the pencil rename and Save PDF (or Save ZIP), and the grey "Convert other images" starts again; changing the order, language or output clears the banner; there is no editor page and no automatic download; a non-image file shows a friendly message; the text in the saved PDF can be searched and selected.
- [ ] PDF tool buttons: no main button says Save or Download (Rotate PDF, Organize PDF, Compress PDF, Crop PDF, Delete Pages, Extract Pages, Add Watermark, Add Page Numbers and so on). After the file is made the main button is replaced by the green banner and a grey "... another PDF" button that starts again; changing a setting brings the main button back and turns the banner amber. Merge shows "Merge other files". Main action buttons are orange in all of them.
- [ ] Organize PDF shows "N pages" (not "remaining") next to the file.
- [ ] Rotate PDF on a 360 px wide phone: the three angle options stack and nothing goes outside the box.
- [ ] Every PDF tool page has, at the end of Related tools, the card "Want to mix and match several PDF steps?" linking to Master Document Studio.
- [ ] PDF tools, one consistent result: in Merge, Split, Compress, Rotate, Crop, Delete pages, Add page numbers, Watermark, N-up, Sanitize, Images to PDF, Flatten, Organize, Protect, Unlock and Generate sample, the green banner appears above the action button with the file name, a pencil and Save PDF. The pencil lets you type a new name (extension kept, slashes and similar characters replaced, Enter or Done to accept, Escape to cancel) and Save uses it. Change a setting after the file is made: the banner turns amber and cannot be saved until you run it again. Saving after a rename downloads the new name.
- [ ] File sizes: a small PDF (a few KB) shows KB, a large one shows MB, in every PDF tool.
- [ ] Merge on a phone: the up, down and delete buttons sit at the top right of each file row, away from the "Pages to use" box, and the box wraps without overlapping.
- [ ] Back link: a tool page (for example Merge PDF) shows "PDF Tools" at the top and goes to the PDF tools page; that page shows "All tools" and goes home; tools in no collection show All tools.
- [ ] Notes under an upload: Compress shows a small "Typical size limits" table in grey; Protect and Unlock keep their warnings in amber with the same shape; Merge's empty hint is the same grey note.
- [ ] Report link: on any tool page, "Report a problem or suggest an idea" opens the contact page with the heading "Report a problem or suggest an idea", the tool name, a choice of problem or idea, and the message arrives with a subject naming the tool; the plain contact page is unchanged.
- [ ] /spinner-wheel-display: sample list shows a wheel; Spin turns about 5 seconds (about 1 second with reduced motion) and the pointer at the top ends on the winner shown below; the winner shown always matches the slice under the pointer; "Take a choice off the wheel" removes winners and "Put removed names back" restores them; 40 choices max with a note; long names are shortened; big screen spins with space, Enter or the Spin button.
- [ ] /lucky-draw-display: ticket numbers 1 to 100 with letters and 3 digits give A001 style numbers; a list of names works; prizes show above the number in order; the number rolls then stops; no ticket repeats; Start again resets; the big screen draws with space; last number smaller than first shows a message.
- [ ] /team-scoreboard-display: quick team buttons; plus and minus change the score by the step; "highest first" sorts and shows 1st, 2nd; equal scores share a place; on the big screen tapping a card and keys 1 to 9 add points; scores survive a reload; Reset scores.
- [ ] /classroom-seating-plan-display: names plus seats per row make rows numbered from the front; Mix, Keep my order and A to Z behave; tapping two seats swaps them; an incomplete last row shows empty seats; Copy as text; big screen shows the plan; plan survives a reload.
- [ ] /random-name-picker: "Show on the big screen" fills the screen with the name, picks with space, six colours work.
- [ ] More menu: every tool page shows a "⋯" button after Pin and Focus mode (not in focus mode) and no "Found this useful?" tile under the tool; it opens as a short list (Share this tool on phones, Copy link, a thin line, Report a problem, Suggest an idea); Copy link turns green "Link copied"; Report and Suggest open the contact form; arrow keys move, Escape or a click outside closes it.
- [ ] Screen colours: each tool has the colour picker (exam hall, token, timings, spelling bee, menu, routine); the screen uses the chosen colour, text is readable on all six, exam amber and red warnings still show, the timings board highlights NOW and NEXT on every colour, and the choice is still there after reload. The interval timer has no picker by design.
- [ ] On a phone: forms are usable and fit the width; the screens fill the display. In full screen the buttons are at the top, so the browser's own message along the bottom does not cover them (check Interval timer, Quiz, Workout slideshow too).

### Classroom Quiz Display

Not run: `tsc` (project), `vite build`, browser, real phone or projector. Only `lib/classroom/quiz.ts` was type-checked and tested in Node.

- [ ] /classroom-quiz-display opens empty; Start is disabled until there are valid questions.
- [ ] "Create questions" with 5 multiple choice and with true or false; "Try a sample quiz" fills 3 questions; Undo restores.
- [ ] A question: write text, 2 to 6 options (Add an option, remove down to 2), tick the correct one, add a picture to the question and to an option (shrunk, thumbnail shows), remove the picture, explanation.
- [ ] Move up/down, copy and remove a question. An incomplete question lists a problem under "How to play" and blocks Start.
- [ ] Phone: Create questions, Try a sample quiz and Add these questions scroll to the Questions list.
- [ ] Paste questions: numbered questions, A) B) C) D), "Answer: B", "Explanation: ..." are read correctly; the correct option is selected.
- [ ] Save quiz file, reload, Open a quiz file: everything including pictures comes back. A random JSON file shows a friendly message.
- [ ] Learn: click, space or right arrow shows the answer (correct option green, others faded, explanation), the next click moves on; left arrow goes back; the Next button is orange.
- [ ] Mock exam: timer counts down per question (turns red in the last 5 seconds), then the answer shows for the set seconds, then the next question by itself; Pause works; last slide says it was the last question.
- [ ] Real exam: timer per question, no answers while it runs, final "Answer key" lists every question with the correct option and explanation.
- [ ] Show options (name, subject, date, number, timer, explanations, light screen) and Shuffle questions/options change the screen; the correct answer is still right after shuffling options.
- [ ] Copy question paper and Copy answer key paste readable text.
- [ ] Phone: forms are usable; the quiz fills the screen. Escape or Close leaves.

### Workout Planner and Gym Display

Not run: `tsc` (project), `vite build`, browser, real phone or TV.

- [ ] /workout-planner opens with three empty parts: Warm-up, Main workout, Cool-down; Start slideshow is disabled.
- [ ] Each quick start (Mix day, Push, Pull, Legs, Full body, Home, Cardio and core) fills all three parts; Undo restores the earlier plan.
- [ ] In every part: add from the list (group chips, search), move up/down, edit the note, remove.
- [ ] In every part: "Add your own" with a name and a note adds an entry with "No picture".
- [ ] Start slideshow: intro, then each exercise with picture (library items only), countdown, rest, end screen; custom entries show text only.
- [ ] Arrow keys, space and Escape work; buttons hide after a few seconds and return on touch or mouse move; closing returns to the planner.
- [ ] Phone, slideshow on an exercise with long steps: the picture is never cut or pushed off the screen; name, note and timer stay visible; "Show muscles and steps" opens them (and pauses) and "Hide details" folds them; on a computer or TV they always show.
- [ ] Phone, tapping Mix day (or any quick start): the button shows "Loaded" and the page scrolls to the Warm-up, Main and Cool-down lists; Undo and Clear remove the "Loaded" mark.
- [ ] Display options (date, name, gym, pictures, muscles, steps, timer, next, light screen) change the slideshow.
- [ ] "Show all on one screen": three parts side by side (stacked on a phone), small flipping pictures for library items only, no steps text; tapping a time button counts down that exercise and ticks it at 0; the circle ticks/unticks; session clock starts, pauses; restart icon clears ticks and clock; Escape and Close leave.
- [ ] Reload: the plan is still there. "Copy plan as text" pastes a readable list.
- [ ] On a phone: fullscreen works or the overlay still fills the screen; screen stays awake.

### Exercise library (trial)

Not run: `tsc`, `vite build`, browser.

- [ ] /exercise-library opens; with All selected you see eight sections (Chest to Stretching) on one page, 141 exercises in total.
- [ ] Each card shows a picture that fades between two positions; images load as you scroll (check the Network tab: not all 280 at once). With "reduce motion" on in your phone settings the picture stays still.
- [ ] Body area chips, Equipment, Level and the search box combine; the count updates; "Clear filters" resets; an empty result shows the message.
- [ ] "How to do it" opens the steps on every card.
- [ ] Pictures load on the live site (the host must not rewrite /exercises/*.webp to the home page).
- [ ] Find it from the home page under Everyday, in the footer list and by searching "gym exercises".
- [ ] Report: do the pictures look good enough, is the fade too fast or too slow, which exercises are missing?
### Solar System Explorer (trial)

Not run: `tsc`, `vite build`, browser.

- [ ] /solar-system-explorer: enter a birth date and weight; each planet row shows age, next birthday date and weight. Check: Mercury age is about 4.15 times your Earth age; 60 kg on Mars is about 22.6 kg; a future date shows the warning.
- [ ] kg / lb buttons relabel the result (the number you typed is taken as that unit).
- [ ] Compare two worlds: pick Jupiter and Earth: the sentence says about 11.2 times wider and about 1,410 Earths by volume; picking the same world twice shows a friendly message.
- [ ] The planets-to-scale picture fits the phone width with no sideways scroll; labels do not overlap. The fact table scrolls sideways inside its own box only.
- [ ] Found from the home page under Everyday and by searching "age on mars".
### Visiting Card Maker

Not run: `tsc`, `vite build`, browser.

- [ ] /visiting-card-maker opens with an example card already drawn (Banner design) and every field filled in.
- [ ] Editing any field updates the big preview and all 17 thumbnails; empty fields disappear from the card without leaving gaps that look broken.
- [ ] Try a very long name, title and address on a few designs: text shrinks to fit and never runs off the card or into the QR code.
- [ ] Colours: two-colour designs list Bold pairs and Soft and light pairs; picking a soft pair also changes the paper tone and nothing becomes unreadable. One-colour designs show round swatches (pastels included) and Any other colour. The new layouts (Slash, Crest, Tab, Soft circles, Luxe frame, Sidebar, Halftone, Steps) read well with a QR code and long details.
- [ ] Phone and Second phone each have "A phone number / A WhatsApp number / Phone and WhatsApp": with an icon style chosen the card shows a phone icon, a WhatsApp icon or both beside that number, and the Labelled panel says Phone, WhatsApp or Phone / WhatsApp. Reload: the choice is kept.
- [ ] Layout section: a "Whole colour look" row (As the layout, Black and gold, Espresso and caramel and more) recolours the card, its paper and its shine for any layout, and all 31 tiles preview it; Colours has no Dark group and picking a pair there does not change Paper or Coloured areas beyond a soft pair's paper tone; Coloured areas offers As the layout, One colour, Gradient, Metallic, Two-colour blend and Glow. Try every Dark and rich pair on Diagonal and Ribbon: the name and contact lines stay readable and the Ribbon pattern stays inside its band. Picking another layout resets the fill and paper.
- [ ] Designs with two colours (Diagonal, Angle cut, Orbit, Notch, Wave, Gold ring, Ribbon, Geometric, Pulse, Slant) show Colours as 12 ready-made pairs plus the design's own, with no separate pickers; other designs keep the single colour picker. Switching layout puts the colours back to that layout's own.
- [ ] Size sliders: raise Company or shop to 150% in every layout (a long name goes onto two lines), and Phone, email and address to 150%: all lines stay the same size and nothing overlaps at normal details.
- [ ] The 13 layouts with shapes (Diagonal, Gold chevrons, Angle cut, Wave, Orbit, Notch, Gold ring, Pin lines, Diamonds, Geometric, Pulse, Ribbon, Slant) look like printed cards. For these, Second colour, Shapes and lines (off gives a plain card with the same text) and Swap left and right change the preview. Icons (As the layout, None, Dots, Round, Square, Outline) works on every layout, including right-aligned and centred ones. With a long address, two phones, GSTIN and a QR code nothing overlaps (a long address wraps onto two lines).
- [ ] Layout, Look and Sizes sections: 31 layouts; Colour, Font, Paper, Coloured areas, Margins, Name weight, Short line, Name capitals and the italic toggle change the preview and the thumbnails; each size slider (60 to 150%) changes only its part; Reset sizes restores them. Untick Show beside a line: it disappears and its text stays in the box. The line under the company or shop name appears directly under the company in every layout (top of the card for Executive and Labelled panel). A card saved before this change with Noir, Cream, Gala or similar opens as Classic or Elegant with dark or warm paper.
- [ ] Walk through all 31 layouts on a phone, also on Dark paper and at 130% sizes: none has unreadable text. The colour box changes coloured designs only and Reset restores the design colour.
- [ ] Add a QR code with "Saves my contact details", scan the preview with a phone: the contact opens with name, phone, email, company. Switch to "Opens my website": the link opens.
- [ ] Download the PNG: file name starts with visiting-card_ and the date/time; it is 1050 x 600.
- [ ] Download "PDF, one card": a 89 x 51 mm page with the card filling it. Download "A4 sheet of 10": two columns by five rows, centred, cutting marks in the margins; printing at 100% makes each card 3.5 x 2 in.
- [ ] Reload: the last card and design return.
- [ ] Search the home page for "business card maker" and "visiting card": the tool is found.
### Job Description Builder

Not run: `tsc` on the page, `vite build`, browser.

- [ ] /job-description-builder opens with an example (Marketing Executive, Corporate style) fully filled in, and a preview below the controls.
- [ ] Change the job title and company: every {title} and {company} in the preview updates. Clear the company: the text says "our company".
- [ ] Try all 8 templates: look and wording change; edit one section, switch template, and that section keeps your text while the others change.
- [ ] Empty a section: it disappears from the preview, PDF and text.
- [ ] Print or save as PDF: only the job description prints (no controls), colours and the band header show with background graphics on, A4, the file suggests a job-description_ name.
- [ ] Plain text (.txt) downloads with headings in capitals and dashes for bullets; Copy for job portals pastes the same text.
- [ ] Reload: last description and template come back. On a phone the preview wraps without sideways scrolling.
- [ ] Search the home page for "job description" and "jd maker": the tool is found.

### Learn the Clock

Not run: `tsc` on the components, `vite build`, browser (the time-wording and answer-option logic was run in Node).

- [ ] /learn-the-clock opens on the Learn tab with Learn, Quiz and Worksheet as large buttons at the top.
- [ ] Learn: dragging near the edge moves the long blue hand, near the middle moves the short red hand; both work with a finger on a phone and the page does not scroll while dragging.
- [ ] Moving the long hand past 12 moves the short hand on to the next hour (and back when going the other way); at 3:30 the short hand sits halfway between 3 and 4.
- [ ] "Tap to see the time" shows e.g. 3:30 and "Half past three"; tapping again hides it. Quick buttons set the long hand; Random time works; the step menu snaps to 1, 5 or 15 minutes; numbers toggle hides the 1-12; the button fallback works.
- [ ] Quiz, Read the clock: four answers, one right; right turns green with "Well done!", a wrong one says the correct time and in words; after 10 questions "You scored X out of 10. Play again". Changing level or type restarts.
- [ ] Quiz, Set the clock: time and words shown, hands can be moved, Check judges it; hands are locked after checking.
- [ ] Worksheet: both kinds, all levels, New worksheet makes a different set; Show the answers fills in hands or times; Print gives a clean A4 sheet with only the worksheet.
- [ ] Search the home page for "clock", "learn the clock" and "telling time": the tool is found.

### Money Shop, Tambola, Solar System sharing, Kids group

Not run: full `tsc`, `vite build`. Checked: the Tambola book maker (2,000 books, all valid), the PDF, and the three screens in a Chromium smoke test (unstyled, no Tailwind): money paying, change and shop flows, 90 unique calls, undo, saved game, Solar System link filling the fields.

- [ ] Home page: a "Kids and learning" group with Learn the Clock, Money Shop and Tambola; Learn the Clock is no longer under Students and writing.
- [ ] Money Shop, Pay: tap notes and coins, the total grows; tap one in the tray to take it back; Pay with the exact amount shows "Thank you"; too little says how much more; too much says how much too much; "Show me" explains a way to pay. After 5 questions the score line and Play again appear. Levels change the prices.
- [ ] Money Shop, Give change: the customer's note is shown; right change turns green, wrong shows the working and an easy way to make it.
- [ ] Money Shop, My shop: + and - on items; the basket total updates; paying more than the total shows the change; Parents section changes names and prices and they are still there after a reload; "Put the original prices back" works.
- [ ] Tambola, Tickets: preview shows 6 tickets; each has 15 numbers, 5 per row, numbers rise down each column; "New tickets" changes them; 3 sheets gives a 3-page PDF with every page using 1-90 once; title, footer and colour appear; a title with Hindi letters shows the warning.
- [ ] Tambola, Number caller: the big button calls a new number each time, never repeating, until 90; the board fills; Undo last works; New game needs a second tap; closing and reopening the page keeps the game; Voice on reads the number (and stays quiet when off).
- [ ] Solar System: type a name, the heading and the table header use it and a Mars line appears; Copy link and open the link in a new tab: name, birth date, weight, unit and compared worlds are filled in.

### Shadow and Sun Explorer (/shadow-explorer-for-kids)

Not run: full `tsc`, `vite build`, styled browser check.

- [ ] Explore: drag the sun along its dashed path (finger or mouse). Sun on the left throws the shadow right, sun on the right throws it left; low sun gives a long shadow, the top gives a small patch under the feet.
- [ ] Drag the person, then switch to Tree and Flagpole; the shadow starts at the feet and the dashed ray from the head ends at the shadow tip.
- [ ] "Hide the shadow so I can guess" shows a ? box; "Show the shadow" reveals it. The sliders do the same as dragging.
- [ ] Quiz: Easy asks left or right, Medium adds long or short and "right under the feet", Hard adds "move the sun" questions with a Check button. After answering, the shadow appears and a plain explanation shows. Ten questions, then a score.
- [ ] The page does not scroll while dragging the sun on a phone, but scrolls normally elsewhere.
- [ ] Home: the tool appears in "Kids and learning" and in New tools.

### Solar System picture (/solar-system-explorer)

Not run: full `tsc`, `vite build`, styled browser check, phone share sheet.

- [ ] Enter a name and date of birth: a "Save a picture to share" preview appears with the age on all eight planets and a small light "Made at www.mydailyutils.in" at the bottom.
- [ ] "Show weight on the picture too" adds a weight column; it is off by default.
- [ ] "Download picture" saves a PNG named after the person. On a phone, "Share picture" opens the share sheet with the image.
- [ ] A long name shrinks to fit; a name in Hindi or another script shows correctly.

### Duplicates and click feedback (16 Nov)

Not run: full `tsc`, `vite build`, styled browser check.

- [ ] `/double-sided-flashcards-printable` shows the not-found page (removed); the home page and the Printable group list only one flashcard tool. The FAQ covers long edge, short edge, landscape and printers without duplex.
- [ ] Calligraphy, dot grid, graph, hexagon, Cornell and cross-stitch pages: no paper-type grid, a heading like "Calligraphy settings", quick starts only for that type, and an "Other paper types" row of links that open the other pages.
- [ ] Printable Paper Maker (lined page): clicking a quick start highlights it, shows "Applied: ..." and the preview changes; changing any control clears the highlight.
- [ ] Watermark PDF presets, Age calculator quick dates and Learn the Clock "Try these" buttons highlight the chosen one.


### Addition and subtraction pages (16 Nov)

Not run: full `tsc`, `vite build`, styled browser check. Checked in Node: for about 95,000 sums and differences (up to 999) the last step's answer digits are right. Checked in Chromium (unstyled): Watch and You try on 58+67 and 304-158 run to the end, wrong answers show "Try again", Show me works, no errors.

- [ ] `/addition-with-carrying-for-kids` and `/subtraction-with-borrowing-for-kids` open, are in "Kids and learning" and New tools, and have a guide, FAQ and article. `/learn-carry-and-borrow` was removed.
- [ ] Watch: Play and the arrows step through; the orange line shows the working; the small 1 appears above the next column when carrying; borrowed digits are crossed out and rewritten.
- [ ] You try: the sum shows one step behind and asks for the next number. A wrong answer says "Try again", after two tries "Show me" appears, and the end shows a star or "x of y right". "Another sum" gives a new one.
- [ ] Examples, the shuffle button and My own numbers (up to 999; sums under 1000; first number bigger for taking away) work. The page is simple on a phone: two big buttons, five sums, the sum, and the controls.

### Long multiplication page (17 Nov)

Not run: full `tsc`, `vite build`, styled browser check. Checked in Node: for about 24,000 products (3 digits by up to 2 digits) the rows and the final answer are right. Checked in Chromium (unstyled): Watch and You try on 47 × 6 and 46 × 23 run to the end, no errors. Addition and subtraction were re-run after the shared StepLesson change and still work.

- [ ] `/long-multiplication-for-kids` opens, is in "Kids and learning" and New tools, with a guide, FAQ and article.
- [ ] Watch 47 × 6: `7 × 6 = 42`, `Write 2, carry 4` with a small 4 above the 4, then `4 × 6 + 4 = 28`, `Write 28`.
- [ ] Watch 46 × 23: row 138, then `Start with a 0`, row 920, then `138 + 920 = 1058`, with the answer in green.
- [ ] You try: multi-digit answers (like 1058) fit in the box; wrong says Try again; Show me after two tries; a score at the end.
- [ ] My own numbers: up to 3 digits times 2 to 99; otherwise the = button stays off.
- [ ] Addition with carrying and Subtraction with borrowing still behave the same.


### Long division page (17 Nov)

Not run: full `tsc`, `vite build`, styled browser check. Checked in Node: all 7,920 sums (10 to 999 divided by 2 to 9) give the right answer digits and remainder. Checked in Chromium (unstyled): Watch and You try on 85 ÷ 4, 612 ÷ 6 and 487 ÷ 5 run to the end with "All right", no errors.

- [ ] `/long-division-for-kids` opens, is in "Kids and learning" and New tools, with a guide, FAQ and article.
- [ ] Watch 85 ÷ 4: `4 goes into 8, 2 times`, `2 × 4 = 8`, `8 - 8 = 0`, `Bring down the 5` (orange), `5 - 4 = 1`, and the answer `21 r 1` in green.
- [ ] Watch 612 ÷ 6: the middle digit of the answer is 0 (`6 goes into 1, 0 times`).
- [ ] Watch 487 ÷ 5: starts with `4 is too small, so start with 48`.
- [ ] You try: three questions per round (how many times, the multiplication, the subtraction); the bring down is shown for you. Wrong says Try again, Show me after two tries, a score at the end.
- [ ] My own numbers: 10 to 999 divided by 2 to 9; otherwise the = button stays off.
- [ ] Addition, subtraction and multiplication pages still behave the same.


### Print pages as addresses (17 Nov)
- [ ] /daily-menu-planner-printable and /monthly-menu-planner-printable open the meal planner on that kind; the weekly, daily and monthly buttons switch the address and keep meals, dishes and paper.
- [ ] Search for "calendar maker" finds the planner; the footer lists the variant pages.
Checked with a router stand-in in an unstyled browser: address and highlighted kind change on every button for both makers. Full tsc, vite build and the styled view were not run.

### FAQ batch 3 (17 Nov)
- [ ] Page numbers, watermark, N-up, sanitize, inspect, crop, delete, JSON formatter, sample, extract, flatten, organize and unlock each show one or more new situation questions (the privacy question is no longer last on these pages). Each answer matches the tool: positions, formats, units, page choices and limits.

### Topics and search (17 Nov)
- [ ] Home shows topics in this order: PDF, Scan and digitize, Images, Tax and loans, Everyday, Sports and fitness, Printables, Jobs and business, Display and presentation, Students, Kids, QR, Developer. The Workspaces row has only Master Document Studio and POS & Bill Studio.
- [ ] Rent receipt is under Jobs and business; BMI under Sports and fitness; solar system explorer under Kids; the header menu and footer show the same groups.
- [ ] Search: "reduce pdf size" finds Compress PDF; "scan to searchable pdf" finds Digitize; "badminton court size" finds the court guide; "slideshow from pdf" finds Display; "hex to rgb" finds the colour converter.
Checked with a Node script against the real config (groups, workspaces, eight searches). The styled home page was not run; check the three new topic colours (teal, sky, indigo).
- [ ] Search ranking: "jpg to png" lists Image Converter first; "qr" lists the QR code tools before others. Checked with a Node script; styled page not run.

### Tool names (18 Nov)
- [ ] /digitize-documents still opens (same address) with the title Scan to Searchable PDF (OCR); it is the fifth tile in the PDF topic; there is no Scan topic and the Workspaces row has two tiles.
- [ ] Renamed tiles and page titles: Add Page Numbers to PDF, Extract Text from PDF, Multiple Pages Per Sheet (N-Up PDF), Remove PDF Metadata (Sanitize PDF), Inspect PDF: Page Size, Metadata and Security, Word and Character Counter. Search "ocr" and "page numbers" still find them. The pre-built page titles in dist match.
Checked: JSON parses and the config was read in Node; the styled home page and a build were not run.

### Money topics (18 Nov)
- [ ] Home has Tax, salary and GST (6 tools) and Loans and investing (9 tools) in place of one money topic; colours emerald and teal; tiles show EMI Calculator, SIP Calculator and so on (text before the colon); page titles show the longer names.
- [ ] Search "emi", "fixed deposit maturity", "provident fund" find the right tools. Checked in Node; the styled page and a build were not run.

### Health and care sheets (20 Nov)
- [ ] The Printables topic shows one new tile, Medicine Schedule Chart Printable; the other four pages are not on the home page or under More tools but are in the sitemap, footer and search.
- [ ] Each of the five addresses opens the same maker on its sheet; the five buttons change the address and keep name, doctor, medicines, paper and ink; Back returns to the previous sheet.
- [ ] Medicine chart: type three medicines (one with 1/2 and one with a long name), set Large print, add two tick weeks. Plan page shows the amounts under the right part of the day, the note, and the reminder line; tick pages show a row per medicine and time with seven boxes and dates; the PDF matches the preview.
- [ ] Health log: toggling columns re-spaces the table; rows and pages work (up to 20 pages). Emergency card: cards give 8 per A4 with cut lines, the fridge sheet one big card; long text wraps and ends with a dot dot dot. Visit sheet: each section can be switched off and the others grow. Caregiver log: 1 to 31 pages, correct weekday and date on each.
- [ ] Print this page prints only the sheet shown at actual size. Search "medicine chart", "bp log", "emergency card" finds the tools.
Checked in Node and an unstyled browser: all five layouts rendered and read by eye (plan, tick chart, cards, fridge sheet, log, visit, caregiver), the link flow with a router stand-in. Full tsc, vite build and the styled page were not run.

### Household, shop and pet sheets (20 Nov)
- [ ] Home: Printables shows Milk and Maid Attendance Calendar and Pet Health Record Card; Jobs and business shows Staff Attendance Register; the other seven pages are not on the home page but are in the sitemap, footer and search ("udhaar", "khata", "pet sitter", "warranty").
- [ ] Each of the ten addresses opens its sheet; the buttons in each family change the address and keep paper and ink and the heading (month, shop or pet name); Back returns.
- [ ] Milk: pick a February in a leap year (29 rows), add a fourth item, totals row on. Budget: edit lines, planned off. Warranty: type 3 items, service log on gives two pages.
- [ ] Attendance: 30 names, 31-day month fits one landscape page; weekday letters and salary columns toggle. Udhaar: 3 names give 3 pages. Daily cash: 7 days give 7 pages with right weekdays. Stock: 60 items spread over pages.
- [ ] Pet record, tracker (6 pages) and sitter sheet print on one page each as expected; download PDF matches the preview; Print prints only the sheet.
Checked in Node and an unstyled browser: all ten layouts rendered and most read by eye, link flow with a router stand-in. Full tsc, vite build and the styled page were not run.

### Private Document Maker and Lock a File (20 Nov)
- [ ] Home: Share privately topic shows Private Document Maker; Lock a File with a Password is not on the home page but is in the sitemap, footer and search ("password protect pdf", "send salary slip safely").
- [ ] Both addresses open the maker; the two buttons switch between writing and locking a file; what was typed in the document is still there after switching and coming back (not after a refresh).
- [ ] Editor: pick each of the nine templates (the "Replace what you wrote?" question appears when the page has text); styles menu (title, headings, quote, code), font and size, bold/italic/underline/strike, colour and highlight, alignment, bullet, numbered and checklist, indent, link (with and without a selection), picture (a large photo shrinks; tap it to resize, align, describe, remove), table (insert; add and delete row and column; header row; stripes; borders; delete), line, page break, signature line, date, the four boxes. Paste text from Word or a web page keeps simple formatting without junk.
- [ ] Look and page: theme, accent colour, A4, Letter, wide, margins, spacing, text size, header, footer and watermark change the editor and the locked page and the printed page.
- [ ] Lock: a short or very common password is refused; Make a passphrase and Make a random password fill the field and the strength bar; Lock takes a few seconds, shows the step messages, downloads a file named locked_date_time_title.html and says it was opened again to check.
- [ ] Open the downloaded file by double-clicking it (a computer) and on a phone (save it, then open it in Chrome or Safari): a wrong password says so; the right one shows the document with the same look; Print or save as PDF works; the watermark prints; Lock again returns to the password screen. Try attaching it to an email or WhatsApp and opening it on another device; note any app that only shows a preview or blocks .html.
- [ ] Lock a file: a PDF, a Word file, a photo and a ZIP each lock, unlock and download the identical file (compare sizes and open them); the unlocked screen shows the original name; a file over 16 MB is refused with a clear message; locking an .html file offers "Show it as a page" or "Offer it as a download".
Checked in a real Chromium from the command line: locked pages for a document, a file and an HTML page opened from `file://` with a wrong and the right password; scripts, handlers and javascript: links in a document were removed; all nine template layouts were rendered after unlocking and read by eye; table, font size, block style and checklist helpers ran in a real browser. The React editor screen, the lock panel and the styled site page were not run, and neither was the full tsc or vite build.

### Teacher and cleaning sheets (20 Nov)
- [ ] Home: Students and writing shows Class Attendance Register; Jobs and business shows Tuition Fee Register and Office Cleaning Checklist; Printables shows Weekly Cleaning Schedule. The other 13 pages are not on the home page but are in the sitemap, footer and search ("PTM", "ODC cleaning", "lift cleaning", "tank register").
- [ ] All 17 addresses open their sheet; the family buttons change the address and keep paper, ink and the heading; Back returns. The closing note under each family reads correctly (cleaning note mentions contractors, not rules).
- [ ] Attendance: 40 students, skip Sundays, month and 3 months; totals columns. Marks: 8 tests, max marks on. Fees: 12 columns start at the chosen month. Timetable: start 09:00, break after 4. Diary: 12 pages. PTM: one page per student.
- [ ] Cleaning checklists: edit the task list (20 tasks), sign-off rows, skip Sundays off by default. Round sheet: 08:00, every 2 hours, 6 rounds, 31 days. Weekly schedule and deep planner on landscape A4.
- [ ] Download PDF matches the preview; Print prints only the sheet.
Checked in Node and an unstyled browser: layouts rendered and most read by eye. Full tsc, vite build and the styled page were not run.

### More printable sheets: 40 pages (20 Nov)
- [ ] Home: Students and writing shows Exam Timetable Planner; Printables shows Wedding Shagun Register, Baby Feeding Log and Habit Tracker; Everyday calculators shows Vehicle Service Log; Jobs and business shows Customer Order Register. The other 34 addresses are not on the home page but are in the sitemap, footer and search ("kitty party", "petty cash voucher", "rent register", "packing list").
- [ ] Open each family's pages (study 6, event 7, baby and family 6, vehicle and home 8, life and business 13); the buttons switch the address and keep paper, ink and the heading. The closing note under each family matches it (the baby note says no medical advice).
- [ ] Typed lists print in the first column: weekly study timetable time slots, packing list and grocery items, chore chart chores, rent and utility months, wedding checklist tasks. A list longer than the rows adds pages.
- [ ] Habit tracker: pick February, three months, weekday letters off. Petty cash voucher: business name prints top right, four to a page. Meeting minutes: 3 and 10 action rows. Kitty tracker: 12 month columns fit one landscape page.
- [ ] Download PDF matches the preview; Print prints only the sheet.
Checked in Node and an unstyled browser: all 40 layouts rendered and about eight read by eye. Full tsc, vite build and the styled page were not run.

### Worksheets, puzzles, certificates, labels, notices and trackers: 46 pages (20 Nov)
- [ ] Home: Kids shows Maths Worksheet and Maze; Printables shows Certificate of Achievement, Name Tags, Recipe Card and Rangoli Dot Grids; Jobs and business shows Society Notice, Content Calendar and Door Signs. The other 36 are not on the home page but are in the sitemap, footer and search ("word search", "sudoku", "gate pass", "place cards", "kitty").
- [ ] Maths worksheet: each kind of sum (division answers are whole numbers, subtraction never goes below zero), stacked and in a line, 60 sums gives three pages, answer page matches the sums, a new puzzle number changes the sums and the same number gives the same sheet.
- [ ] Word search: 24 words, each grid size and direction level; words that cannot fit are left out; the answer page shows the words in bold. Maze: three sizes, six mazes, answer route runs start to end. Sudoku: 4, 6 and 9 grids, three levels, answers match; hard 9 by 9 builds in about a second.
- [ ] Tracing sheet, bingo (3, 4, 5; free space; different cards), rangoli (all five patterns, six on a page) and recipe card (three sizes, two layouts) print as expected.
- [ ] Certificates: eight pages, four borders, 30 names give 30 pages, long names shrink to fit, wording and signature labels change. Labels: every sheet, repeat on and off, address slashes make lines, door sign custom text, seating chart 24 tables. Notices: text wraps, 14 paragraphs fit, gate pass four to a page.
- [ ] Download PDF matches the preview; Print prints only the sheet.
Checked in Node and an unstyled browser: worksheet, puzzle and recipe layouts rendered and read by eye; certificate, label, notice and tracker layouts rendered. Full tsc, vite build and the styled page were not run.

### Colour themes and fonts for printable sheets (20 Nov)
- Open any records sheet (for example /exam-timetable-printable). Under "Colour, font and lines" pick Ocean, then Serif: the title, rule, table header and striped rows turn blue, text is in Times; the preview matches the downloaded PDF.
- Pick Classic and Sans: output is the same as before this change.
- Typewriter (Courier): typed text still fits cells and wraps inside the page, nothing runs off the edge.
- Certificates: try each border (band, sidebar, tinted, ribbon) with a coloured theme; names stay centred.
- Notice templates: letterhead line, band and box; name tags: header band and filled border.
- Night theme: print preview still readable, no large black areas other than bands.

### Logo, remember and styles on every maker (20 Nov)
- Any records sheet: under "Name on the sheet" add a PNG or JPG logo. It shows in the preview (title bar, certificate top, notice letterhead, each name tag corner) and in the downloaded PDF. Remove clears it. A see-through PNG stays see-through.
- Tick "Remember", type a name, reload: name, logo, theme and font come back. Untick, reload: they are gone. Private window: nothing breaks.
- Certificates with Ribbon, Band and Tinted borders: the logo sits clear of the bands.
- Name tags: paste two columns from Excel (name, class): each tag shows two lines. A list longer than one page makes more pages (up to 12).
- Paper maker, Planner, Meal planner, Care sheets: pick Ocean + Serif; calendars get a blue header band, titles turn blue, text is in Times. Classic or an older ink tone looks as before. Shared paper links with no theme still open.
- Courier on the meal planner and care sheets: typed dishes and medicines still wrap inside their cells.

### Documents, photos and shop sheets: 13 pages (20 Nov)
- /signature-maker: draw with a finger, Undo, Clear, change ink and thickness; Type it shows a script name; download PNG (see-through and white background); the picture is trimmed to the ink.
- /sign-pdf: open a PDF, draw or upload a signature (turn on "see-through" for a photo on white paper), tap the page to place it, size slider, this page / last page / every page; the downloaded PDF shows it in the right place on a phone and a computer. A password PDF gives a clear message.
- /document-scanner: Take a photo opens the camera on a phone; Choose pictures takes several; check Clean colour, Clean gray, Black and white; rotate, trim, reorder, remove; PDF in A4 and in picture size; a very large photo still works.
- /passport-photo-sheet-maker: crop with zoom and move; 35x45, 2x2, custom size; 4x6, 5x7 and A4 fill; print the PDF at 100% and measure a photo with a ruler.
- /photo-grid-splitter: 3x3 square and 3x1; the zip has numbered JPGs; numbering runs 1 at the bottom right to the highest at the top left.
- /photo-collage-maker: 2 to 9 photos, grid and one-big layouts, gap, rounded corners, story and A4 sizes.
- /secret-santa-generator: 4 names with a pair rule, nobody draws themselves or a banned partner; each name opens once; impossible rules show a message.
- /stamp-maker: round and rectangle, curved text fits, worn ink, PNG is see-through.
- /id-card-maker-printable (8 cards on A4, logo in the band, typed and blank), /upi-payment-qr-stand-printable (scan the printed code with a real UPI app; name and amount match), /wifi-password-sign-printable (scan with a phone camera and join), /restaurant-menu-card-printable (sections, leaders, two columns, a long menu goes onto a second page), /question-paper-template-printable (marks add up, MCQ options, =b answer key page, long paper paginates).

### Sitemap lastmod (20 Nov)
- After a build, open dist/sitemap.xml: pages with an entry in updateEntries.ts (for example /merge-pdf, /digitize-documents) have `<lastmod>YYYY-MM-DD</lastmod>`; the home page has the newest update date; pages without an entry have only `<loc>`. No date is in the future.
- Search Console > Sitemaps > open sitemap.xml: status Success, no errors about the date format.

### Take a photo button (20 Nov)
- On a phone or tablet, image tools (/image-resizer, /image-compressor, /image-converter, /images-to-pdf, /screenshot-redactor) show a Take a photo button under the upload box; on a laptop it is not shown. Tap it: the camera opens, the photo loads into the tool like a chosen file. Images to PDF: take two photos in a row and both are listed.
- Tools that take PDFs or documents (merge, compress PDF, etc.) show no camera button.
- /passport-photo-sheet-maker, /photo-grid-splitter, /photo-collage-maker (adds one photo each tap, stops at 9) and the logo picker on the printable makers: same button beside Choose.
- Cancel the camera: nothing changes, no error. A 10 MB phone photo still resizes and compresses quickly.
- iPhone Safari, Android Chrome, and a tablet; Hindi page shows the Hindi label.

### Six new tools (20 Nov)
- /photo-name-date-strip: choose or take a photo, name and date appear on a strip below (or above); white, yellow, black; width 400 and 50 KB gives a JPG under 50 KB with a readable face; a very long name shrinks to fit; no limit (blank) saves at high quality.
- /fill-pdf: open a one-page and a multi-page PDF (and a scanned one); Text, Tick and Cross placed with a tap; drag an item to move it; Today's date; size and colour; the downloaded PDF has everything where it was on screen (open in a phone viewer and a computer viewer); "Rs." works, a rupee sign or Hindi shows the message; a password PDF shows the message.
- /whatsapp-link-generator: India 98765 43210 with a message gives https://wa.me/919876543210?text=...; a leading 0 is removed; Test the link opens WhatsApp; scan the QR with a phone camera; too short or too long a number shows a message.
- /barcode-generator: Code 128 "SKU-1042" scans with a phone scanner app; EAN-13 400638133393 (check digit 1 added) and 4006381333931 scan; a wrong last digit explains the right one; PNG and the A4 label sheets (12, 21, 24) print at 100% and scan.
- /random-name-picker: 10 names, pick 1 then 3; no repeats until Start over; "Everyone has been picked" message; duplicate names are separate entries.
- /random-team-generator: 7 names into 3 teams gives 3, 2, 2; people per team 3 gives 3 teams; shuffled order is numbered; Copy result pastes cleanly.
- Home page lists the six tools; /sitemap.xml after a build lists them with dates.

### Install app, Your tools and offline (20 Nov)
- After deploy, in Chrome on Android: open the home page, the install bar shows Install (or the browser menu shows Install app); install, open the icon: it opens full screen with the orange wrench icon and no address bar. Long-press the icon: shortcuts Merge PDF, Image Resizer, Sign PDF.
- iPhone Safari: the home page bar says tap Share then Add to Home Screen; Add; the icon is correct. Chrome on iPhone shows no bar.
- Hide the bar with the X: it stays hidden for 30 days. Not shown inside the installed app.
- Open three tools, go home: "Your tools" shows them under Recently used. On a tool page tap Pin (star turns filled): the tool moves to Pinned on the home page; tap again to unpin; Clear empties both; a private window does not break anything; search hides the row.
- Offline: open a few tools online, then turn on airplane mode and open the app: home and the visited tools open and work (merge, compress, calculators); a tool never opened offline falls back to the home page. Ads simply do not show.
- After a new deploy, reload once online: the new version appears (pages are network first). DevTools > Application > Service Workers shows /sw.js activated; the cache holds only same-site files (no googlesyndication, no googletagmanager).
- After `pnpm run build`, run `node scripts/check-page-opens.mjs <tool>` for each new or changed tool: all four lines (normal, full, broken, offline) say ok. Each page must open as itself, never the home page or an error (29 Dec).
- Google Search Console: pages still fetch normally with "Test live URL" (the service worker does not affect crawlers).

### Why trust us page and 11 new guides (20 Nov)
- /why-trust-us opens from the footer ("Why trust us") and from About; one H1, no horizontal scroll at 360 px; the links at the bottom work; after a build the page is in dist/why-trust-us/index.html and in the sitemap.
- Run the two-minute test on the page yourself: open Merge PDF, go offline, merge two PDFs, it still works.
- /guides lists 49 guides (15 from toolGuides.ts); open each new one (sign PDF, fill PDF, scan, passport photos, name and date strip, WhatsApp link, barcode labels, UPI stand, Secret Santa, random teams, certificates and name tags): the "Try it" buttons open the right tools; every step matches the tool as it is today.
- The "reduce a photo" and "passport photo and signature" guides now point to the Image Resizer presets and KB buttons, not to pages that no longer exist.

### Safe sharing: Redact PDF, Compare PDF and Text, Remove Location from Photos (21 Nov)
Not run in the build environment (no packages, no browser). Please check on a real phone and a computer.
- /redact-pdf: open a text PDF, type a word that appears twice, tap Find and cover (boxes appear on every match; remove one); draw a box with a finger in Draw mode; Scroll mode moves the page; download, open the file, try to select or search the covered text (must not be possible); pages without boxes still have selectable text; turn off "Keep other pages as normal text" and every page becomes a picture; a scanned PDF still works with hand-drawn boxes; a password PDF shows the message; a long PDF (100+ pages) works, slowly on a phone; document title and author are empty in the result.
- /compare-pdf-and-text: paste two texts with one changed word (Word by word marks only that word); lines mode with "Show only the changed lines"; two PDFs with text; a scanned PDF shows the OCR message; two long unrelated texts show the "too long" message instead of freezing; identical texts say "No difference found".
- /remove-photo-location: a phone JPG with location on shows coordinates, phone, time and the map link (check the spot is right); a photo with location off says no hidden details; a PNG shows the "only JPG details" line; the clean copy has no location (open it in the tool again) and looks upright; several photos with Clean all (allow multiple downloads); camera button on a phone.
- /guides lists the three new guides; the home page lists the three tools under PDF tools and Image tools.

### QR scanner, Fill PDF fields, Hindi OCR, Related tools and collection pages (21 Nov, second batch)
A fill-in results sheet covering these and every earlier pending check is in `TEST-RESULTS-TEMPLATE.md` (repo root). Not run in the build environment: no packages could be installed and no browser was available, so nothing in this batch has been built or opened. Run `pnpm install` first (new packages `qr-scanner` and `@tesseract.js-data/hin`).

### No-limit tools and the free promise (21 Nov, third batch)
Not run in the build environment: no packages, no build, no browser. Test on a real phone and a computer; sheet K in `TEST-RESULTS-TEMPLATE.md`.
- /make-pdf-fillable: draw a text box, a tick box and a drop-down; download; open in a phone viewer and a computer viewer and type into them; repeat on a page rotated 90 degrees (fields must sit where drawn); two fields with the same name must be refused.
- /smart-split-pdf: every N pages; blank-page mode on a scanned batch with blank separators; bookmarks on a PDF with a table of contents; by size (parts under the limit); read the list before downloading; ZIP opens.
- /bulk-image-tools: 30+ photos to WebP with a watermark; ZIP size matches the before and after line; check the phone does not run out of memory with about 100 photos.
- /pdf-bates-numbering: three PDFs with keep counting on; check numbers run unbroken; header/footer tokens {page}, {pages}, {file}, {date}; rotated page.
- /social-image-resizer: Fill and Fit, move the crop, ZIP of sizes with the right pixel sizes.
- /gif-maker: 5 pictures, 1 second each; GIF plays in WhatsApp and a browser; loop on and off.
- Promise: green badge shows on those tools and on Merge/Compress/Split but NOT on Document Scanner or Digitize Documents; home strip and /free-no-limits load; footer link works; Sign, Fill, Redact and Compare accept a large file with no size message.

### One promise pill (21 Nov, fourth batch)
Not run in the build environment. Check on a phone: every tool page shows ONE orange pill under the back link (full wording on PDF/photo tools such as Merge, Fill, Smart Split, Bulk Images; "Stays in your browser" on calculators, text tools, sheet makers, the scanner and Digitize Documents); tapping it opens /free-no-limits or /why-trust-us; no green box anywhere; the home page shows the pill and the tool count only, no green strip; Fill PDF, Redact, Compare, Remove Location, Sign and Passport Photo no longer repeat "stays in your browser / never uploaded" under the tool.

### Home page top (21 Nov, fifth batch)
Not run in the build environment. On a phone and a computer: headline "Free PDF, photo and everyday tools. No limits. Nothing uploaded."; one orange pill above it; search box; four quick-link buttons (PDF, Photo, QR and sharing, Everyday) that open the collection pages; request link underneath; nothing overflows at 360 px width; search still filters the tool list. Page title and meta description in the browser tab / view-source (description now mentions no limits).

### Home hero v2 and eight topic pages (21 Nov, sixth batch)
Not run in the build environment. Desktop (1280 px+): hero is two columns (tags, headline, description, search and request link on the left; 13 tiles on the right), no wide empty bands. Phone: tags, headline, search, then the tiles in 2 columns. Check the label "Browse N+ tools" (N is the number of tool pages rounded down to ten), each tile's count, and that every tile opens its page: /pdf-tools, /photo-and-image-tools, /tax-and-salary-calculators, /loan-and-investment-calculators, /everyday-tools, /qr-and-sharing-tools, /printables-and-templates, /jobs-and-business-tools, /student-and-writing-tools, /kids-learning-tools, /sports-and-fitness-tools, /developer-and-data-tools, and /display-studio (the tool itself). Each new page lists all its tools. Search still filters the home page tool list.

### Hero polish (21 Nov)
Not run. Desktop: left and right hero columns are the same height (tiles stretch to the left column); the last tile (Display and slides) is a full-width bar; headline is one size smaller; the last tag reads "Why is it free?" and opens /why-trust-us. Phone: last tile spans both columns.

### Hero polish 2 (21 Nov)
Not run. Headline "Free online tools and calculators / for PDFs, photos, money and everyday work." (smaller on phones); "Browse N+ free tools" is large above the tiles and N matches the topic pages; "Why is it free?" opens /free-no-limits which starts with that answer; wider hero and grid on desktop (4 tile columns at xl); Display tile is a normal tile; on a phone the search box and the request box run edge to edge.

### Free page and count (21 Nov)
Not run. Home: heading reads "Browse 250+ tools and templates". /free-no-limits now has a whole-site title ("Why MyDailyUtils is free...") and starts with "Why is it free?". Linked from the hero tag, the footer, the full-wording pill on file tools and the sitemap.

### Related tools in the same box (21 Nov)
Not run. On a tool page, Related tools is a white rounded box with the same small heading and + sign as the questions, the same width as the other sections, open by default, and it folds with the page Collapse all button. Tiles are two across on a phone-wide screen and larger, one column on very narrow phones.

### Topic pages with task tables (21 Nov)
Not run. Open each of the 13 topic pages from the hero tiles (including /display-and-presentation-tools). Check: smaller headline; "What can I do here?" table (stacked rows on a phone, three columns from sm up) and every tool link opens the right tool; "Ideas for your situation" cards; the full tool list at the bottom. Read the rows against the tools for accuracy. Hero tiles now use each topic's colour (the same as the sections below) and brighten on hover.

### Header width and popular tools (21 Nov)
Not run. Desktop: logo and header buttons line up with the hero's left and right edges; footer too. Home: row is called "Our popular tools" with 12 tiles (merge, compress, fillable, smart split, redact, tax, EMI, bulk photos, social sizes, sign, remove location, resume); tiles and the Workspaces cards are noticeably smaller; nothing is cut off. The 404 page's popular list still looks sensible.

### Alignment and topic page header (21 Nov)
Not run. Desktop: the hero's left and right edges line up exactly with the logo and header buttons, the tool grid and the footer. Topic pages (e.g. /pdf-tools): back link, headline and subtitle are left-aligned like a tool page, with the tags row under the subtitle.

### Popular tiles (21 Nov)
Not run. "Our popular tools" tiles: icon and title side by side, one-line description below, same shape and height as the Workspace cards; no tile is taller than the Workspace cards.

### Orange action buttons (21 Nov)
Not run. In Merge, Split, Compress, Rotate, Crop, Watermark, Protect, Unlock, Flatten, Organize, Delete Pages, Page Numbers, N-Up, Images to PDF, Sanitize, Sample PDF, Court Guide and the POS backup buttons: the Save / Download button is orange (same as the main action button) while the "Ready" panel and check marks stay green. Download again in the Master Document Studio is an orange outline.

### Topic page header symmetry (21 Nov)
Not run. On /pdf-tools and the other topic pages the header looks like a tool page: "All tools" link and one pill (Free · No limits · Stays on your device) on the same line, then the headline and the subtitle, all left-aligned; no separate tag row.

### Jump-link scroll gap (21 Nov)
Not run. On a phone, tap a topic chip (for example PDF tools) under the search box: the topic panel stops with the same small gap below the sticky header as the gap between two panels (about 12 px), not a larger one.

### Your tools columns (21 Nov)
Not run. Pin a few tools and open a few more: the Your tools box (Pinned, Recently used) now shows tiles in the same 4 columns, same size and spacing as the topic sections below (1 column on phones, 3 on tablets).

### Advanced colour picker (22 Nov)
Not run. Every place that asks for a colour (Colour Converter, Watermark, Image Resizer, QR and Bulk QR, Resume, Price Tag, Screenshot Redactor, Photo Collage, Visiting Card, Display Studio, Social Image Sizes, Job Description, Document Editor text colour) shows the same swatch button. Tap it: a sheet opens with the colour area, hue slider, hex box, RGB boxes, Recently used and Ready colours. Cancel or Escape keeps the old colour; Done keeps the new one and adds it to Recently used. "Pick from screen" appears only in Chrome and Edge on a computer. Check it on a phone (drag works, sheet fits, no page scroll behind it). In the Document Editor the text you selected is recoloured.

### Unix Timestamp Converter upgrade (22 Nov)
Not run. Live clock (seconds and milliseconds, Copy). Paste 10, 13, 16 and 19 digit values: the unit note says seconds, milliseconds, microseconds, nanoseconds. Zone picker changes the time shown; the table has ISO, RFC 2822, relative, weekday, day of year, ISO week and quarter. Date to timestamp respects the chosen zone. Add or subtract (including 31 Jan + 1 month = 28/29 Feb). Time between two timestamps. Batch: paste several, Copy as CSV.

### JSON to CSV Converter (22 Nov)
Not run. /json-to-csv-converter: use the sample, a .json file and pasted text. A file with several lists asks which one. Nested objects become dotted columns; the three list modes work; unticking columns removes them; separator, quote-all, header, empty text and BOM options change the file. Open it in Excel (Hindi text correct) and Google Sheets. A cell beginning with = shows a leading apostrophe unless formula-safe is off. Invalid JSON shows the error and the "Remove comments and trailing commas" button when it applies. After Save, changing any option marks the saved file outdated.

### JSON Viewer (22 Nov)
Not run. /json-viewer: sample, file, paste. Tree: arrows open/close, Expand all, Collapse all, Level 1 to 4. Search jumps between matches, opens parents, Enter and Shift+Enter move. Tap a row: path (e.g. $.branches[0].city) with Copy path and Copy value. A list of over 100 items shows "Show more". Sort keys A to Z. Table view with filter and the link to JSON to CSV. Text view with 2, 4 and minified, Copy and Save. Try a 20 MB file on a phone and note any slowness.

### Free-more tools (22 Nov): Resize PDF Page Size, PDF Booklet Maker, Grayscale PDF, Extract Images from PDF, Audio Cutter and Joiner
Not run. Check each on a phone and a computer; all use the standard upload box, file bar, orange main button and green Save banner.
- [ ] Resize PDF Page Size (/resize-pdf-page-size): a mixed-size PDF becomes all A4; a PDF with sideways (rotated) pages comes out upright; Fit, Fill, Stretch and a 10 mm margin look right; text is still selectable; changing a setting after saving turns the banner amber and brings the main button back.
- [ ] PDF Booklet Maker (/pdf-booklet-maker): an 8-page PDF lists Front 1: 8 | 1, Back 1: 2 | 7, Front 2: 6 | 3, Back 2: 4 | 5; a 5-page PDF shows blanks. Print a 4-page test double-sided (flip on short edge) and fold: pages read 1, 2, 3, 4. Right-to-left swaps the sides.
- [ ] Grayscale PDF (/grayscale-pdf): grey and black-and-white both work on a colour PDF, a photo PDF and a scan; progress shows page by page; the note about text not being selectable is visible; a 100-page file does not crash a phone.
- [ ] Extract Images from PDF (/extract-images-from-pdf): a PDF with photos gives a ZIP of .jpg files opening at original quality; a PDF with logos/PNG gives .png with transparency kept; "Skip tiny icons" removes bullets; a text-only PDF shows the "No pictures found" note.
- [ ] Globe Video Maker (/globe-video-maker): a photo added to a stop pops up above its name when the trip reaches it and fades when it leaves, and the stop is held a little longer; a logo shows in the chosen corner and size; music plays in the saved video, fades out at the end and the video still plays in the gallery and WhatsApp (on a phone where Smooth mode cannot add music, the note says it is recorded in real time); distance labels show km or miles; route colour changes the line, the marker and the label; with 3 or more stops each leg can have its own vehicle; Show night shades the far side and stays put while the camera moves; photos, logo and music are gone after reopening the page (settings stay); typing "bangalore", "bombay" and "saigon" finds Bengaluru, Mumbai and Ho Chi Minh City; typing "hosur" shows Search more places, tapping it finds Hosur in Tamil Nadu (and the button is not shown again for that letter); with no connection the button shows a retry message; picking a city shows a tick box "Highlight <country>" that colours the country in the preview; Train, Car, Bus and Ship show the vehicle and switch the route to flat, Plane switches it back to lifted, Railway line shows track; Smooth mode (default) shows a progress percentage and time left, finishes with an MP4 of the chosen length at 30 and at 60 frames a second, and plays smoothly in the phone's gallery; Quick mode still works; a browser without Smooth falls back to Quick with no mode choice shown; on a real phone, India to United States previews and plays; typing "Tokyo", "UK" and "28.61, 77.21" each find a place; Add a stop in between works and the globe visits it; all six looks change the preview; 9:16, 16:9, 1:1 and 4:5 change the shape; Make video records in about the length chosen, plays back and saves (MP4 on iPhone and Chrome, WebM where MP4 is not offered; check WhatsApp and Instagram accept it); 1080p on an older phone shows the slow-device note or stays smooth; Save picture gives a PNG; Start again needs a second tap and resets places and looks; closing and reopening the page keeps the settings.
- [ ] Globe Video Maker links: /globe-video-maker links all six globe pages through the example buttons at the top (the six pages also have a "More globe videos" line at the bottom); the Media hub question about making a globe video links the same six pages.
- [ ] Globe Video Maker example buttons: the "Start from an example" row shows on /globe-video-maker and on all six globe pages; tapping a button opens that page (the address changes) with its example ready; the button for the page you are on is highlighted orange and none is highlighted on /globe-video-maker; going from one page to another resets to that page's own example and settings.
- [ ] Handwriting Video Maker (/handwriting-video-maker): the preview writes the lines one after another with a pen and a wavy underline under the first line; the time slider scrubs it; editing a line rebuilds the preview after a moment; up to 6 lines of 40 characters; the four fonts, five backgrounds (whiteboard, chalkboard, paper, black, green), ink colours, speed, pen and underline switches all change the preview; Hindi text is written (look depends on the device font); 9:16, 16:9 and 1:1 change the shape; Make video gives an MP4 of the same length as the preview, plays in the phone gallery and WhatsApp, with no sound; Save picture gives a PNG of the finished frame; 4K shows only where the browser can make it; Start again needs a second tap; settings stay after reopening the page. The tool appears in the Media section on the home page and on /audio-and-video-tools.
- [ ] Sequence Diagram Video Maker (/sequence-diagram-video-maker): each of the nine "Start from an example" buttons fills the box, shows as selected and draws in the preview; a line that cannot be read (for example "this is nonsense") is listed under "Fix these lines" with its line number, and an "alt" without "end" is reported; the Syntax guide opens, lists every kind of step with a code sample, and Add appends it to the diagram; solid, dotted, open, slanted and self arrows, notes on the left, right and over one or two names, a note with several lines, state boxes, alt/else/opt/loop/par/seq/break boxes (also nested), active bars (A->+B, A->-B, activate, deactivate), A->*B creating a name part-way down, destroy, dividers, delays, "pause 3", title, autonumber and a # comment all work; "Show the arrows" off shows only the text moving between the names; Number the steps, the four backgrounds, two fonts and three speeds change the preview; a diagram taller than the picture scrolls down as steps appear while the names stay at the top; Record voice and tap through asks for the microphone, shows the next step to say, Next step shows each step at the moment of the tap, Finish gives "Voice added" and Play then plays the voice with the picture; Cancel stops without keeping anything; adding an audio file spreads the steps to its length and the switch turns that off; Make video gives an MP4 with the voice in it that plays in the phone gallery and WhatsApp (on a browser that cannot add sound to Smooth mode it records in real time); 9:16, 16:9, 1:1 and 4:5; Save picture gives a PNG; Start again needs a second tap, removes the voice and restores the first example; the text stays after reopening the page but the voice does not. On the Media hub (/audio-and-video-tools) the tool is listed.
- [ ] Explainer Video Maker styles, icons and motion: the five styles (Clean, Bold, Cartoon, Neon, Chalkboard) change the background, boxes, outlines, shadows and glow and each picks a matching font; the icon list shows about 35 drawn icons and tapping one adds an "icon: name Caption" line; "left: :truck: Delivery" shows the icon above the words inside the box; an unknown icon name is reported; Layout Automatic stacks left, arrow and right vertically on 9:16 and 4:5 and puts them side by side on 16:9, and Side by side / One above the other override it; the arrow in a stacked row points down (arrow-back points up) with its label beside it; text pops in with a small bounce, "Typed letter by letter" types it, "Zoom in a little on each step" pushes in on the current step and eases back, a bright dot keeps travelling along finished arrows and icons gently bob; the example buttons (eight now) still fill and play.
- [ ] Explainer Video Maker (/explainer-video-maker): each of the eight "Start from an example" buttons fills the box, shows as selected and builds up in the preview; left, right and middle lines slide in, an arrow line draws between left and right with its label above (arrow-back points the other way), down: draws an arrow down with a label, big: pops in large, dash lines appear as bullets one by one, a second left, arrow or right line starts a new row, "slide" starts a new slide with a short transition and its title, "pause 3" holds the picture; a line that cannot be read is listed under "Fix these lines" with its line number and a picture name that was never added is reported; Add a picture accepts a photo, shows it in the list, "Use on left / in middle / on right" appends the line and the picture shows in the preview, Remove removes it (the line then reports a missing picture), at most 6; "Draw boxes around left and right text", the four backgrounds, two fonts and three speeds change the preview; a slide with too much text is shrunk and the page names the crowded slide; the Syntax guide lists every kind of line with an Add button; Record voice and tap through asks for the microphone, shows the next step to say, each tap shows the step at that moment, Finish gives "Voice added" and Play plays the voice with the picture; adding an audio file spreads the steps to its length; Make video gives an MP4 with the voice in it (plays in the phone gallery and WhatsApp); 9:16, 16:9, 1:1 and 4:5; Save picture gives a PNG; Start again needs a second tap, removes pictures and the voice; the text stays after reopening the page but pictures and voice do not. The tool is listed on the Media hub (/audio-and-video-tools).
- [ ] Map Video Maker (/region-map-video-maker): each of the four examples fills the box and plays; typing a country (also USA, UK, UAE, South Korea) lights it and the map flies to it; a line with several countries lights them together; pin: Mumbai and pin: 19.07, 72.87 Name drop a pin; a city written without pin: and an unknown country show a clear fixed-this-line message; the country search adds a country; the four map styles, the camera, keep-lit, counter and end zoom-out switches change the video; the running count and the end card can each be switched off and take own words with {n}; tapping through with the microphone times the places; MP4 plays with sound; Save picture gives a PNG; Start again needs a second tap. Check on a real phone (Chrome and Safari) that 1080p and 4K finish.
- [ ] Speak-to-Captions Video Maker (/speak-to-captions-video-maker): the privacy note shows above the Start button; each of the six starters sets language, words at a time and look; on a real phone and a computer in Chrome, Edge and Safari, speak in English, Hindi and a mix and check the words appear while speaking; Stop gives phrases in order with sensible times; fixing a word and removing a phrase update the captions; words at a time 2 to 10; timing nudge; the sample works without a microphone; blocked microphone shows the message; an unsupported browser (Firefox) shows the message; recording and recognition at the same time on Android Chrome; SRT and WebVTT download; captions video has the recorded voice.
- [ ] Video Compressor and Trimmer (/video-compressor-and-trimmer): each of the five starters sets the size limit, picture size and quality; add an MP4 from a phone and a MOV from an iPhone; the preview plays and the info line is right; Start here and End here set the numbers and the new video holds only that part; a recorded WebM with no length opens; the estimate changes with the limit, size and frames a second; a very small limit shows the warning; the new MP4 plays with sound on iPhone, Android and in WhatsApp and is under the limit; turning the sound off makes a silent video; a video that is already small says the new file is not smaller; Cancel stops it; Chrome, Edge and Safari make the video frame by frame and Firefox plays it in real time; Start again asks twice.
- [ ] Subtitles Burner (/burn-subtitles-into-video): each of the five starters sets colour, place, size and font; add a video and an SRT and a WebVTT file and check the caption count; a file with odd blocks reports skipped parts; the preview shows the captions over the playing video and they match the saved video; Use sample captions works without a file; editing a word in the box updates the preview; the timing shift moves every caption; captions starting after the end are reported; bottom, middle and top; four colours; two fonts; Hindi text in a caption draws correctly; picture size and quality change the estimate; the new MP4 plays with sound and the captions are on the picture; Cancel stops it; Start again asks twice.
- [ ] Voice Clean-up (/voice-noise-remover): each of the five starters sets the options; add an MP3, an M4A and a video file; record with the microphone and stop; the sample sound plays and has hiss and hum; Clean up audio on the sample makes the hiss and hum much quieter and the result shows the noise in dB before and after; Play original and Play cleaned play one at a time and Stop works; noise Off, Light, Medium and Strong; rumble, even out the volume and make it louder toggles; cut start and end and shorten long pauses give a shorter file with no cut words; a 10 minute recording finishes and Cancel works; the WAV plays in another app; Make a small file works in Chrome and Safari and plays; a blocked microphone shows the message; Start again asks twice.
- [ ] Background Remover (/background-remover): each of the five starters sets the amount, edges only, shrink and soften; the sample picture loses its wall and keeps the white circle inside the mug when edges only is on; a product photo on white; a signature on paper with edges only off; a person in front of a plain wall; a green screen picture with the colour tapped; the colour found from the edges is shown and tapping the picture changes it; Find it automatically goes back; Show original and Show result; transparent, white, black and a colour behind; PNG keeps transparency when placed on a coloured page; JPG for filled; a 12 megapixel phone photo opens and the preview stays smooth; Start again asks twice.
- [ ] Screen Recorder with Face Bubble (/screen-recorder-with-face): on a laptop in Chrome, Edge and Firefox: each of the five starters sets face, corner, size, shape and voice; Start recording shows the browser's picker and the camera and microphone prompts; the 3, 2, 1 countdown shows and recording starts; switch to another window and keep recording for one minute, come back and check the preview and the saved video are not frozen; the face bubble is in the chosen corner, size and shape and mirror works; voice is recorded and the sound of the screen when chosen; Pause and Resume leave no gap; Stop and save, and the browser's own Stop sharing button, both save the video; the MP4 or WebM plays and can be opened in the Video Compressor and Trimmer; a blocked camera or microphone shows the message; on a phone the page shows the not supported message and the button is disabled; Start again asks twice.
- [ ] WhatsApp Chat to PDF (/whatsapp-chat-to-pdf): with a real exported chat from an Android phone and from an iPhone (with and without media): the date order is right or the Day first / Month first choice fixes it; Try a sample chat shows the preview straight away; each of the three looks changes the pages; the preview scrolls through every page and the page number follows; Change goes back to choosing a file; after Make the PDF the button gives way to the green banner, Save as Excel and Convert another chat; Hindi and emoji look right in the preview and in the saved PDF; a zip with photos shows the photos; the date range, people and word filters change the page count; Hide phone numbers hides numbers in names and messages; the PDF opens on a phone and prints on A4 and Letter; a chat over 500 pages offers parts and the page numbers carry on; Start again asks twice.
- [ ] Teleprompter with Video Recording (/teleprompter-with-video-recording): on a phone in Chrome and Safari, portrait and landscape: each starter fills the script; Start camera asks for the camera and microphone and shows the picture; Practice scrolls the text at a readable speed with no recording; the 3, 2, 1 countdown shows; the text scrolls while recording and the Slower, Faster, Back a bit and Pause text buttons work; tapping the text pauses it; Stop and save gives a video with your voice and without the script; the saved MP4 plays on the phone and in WhatsApp; the front and back camera choice works; a blocked camera shows the message; Hindi text looks right; Start again asks twice.
- [ ] Whiteboard Lesson Recorder (/whiteboard-lesson-recorder): on a phone and a tablet with a finger and a pen, and on a laptop with a mouse: each starter sets board, shape, thickness and voice; Try a sample drawing draws on the board; all five pens, the eraser, the three thicknesses, Undo and Clear board (asks twice) work; the page does not scroll while drawing on the board; Start recording asks for the microphone; draw and talk, Pause and Resume leave no gap, Stop and save gives a video that shows the drawing with your voice; the video plays on the phone and in WhatsApp; changing the shape clears the board; Start again asks twice.
- [ ] Before and After Video Maker (/before-and-after-video-maker): on a phone and a laptop: each starter sets the reveal, length, title and tags; Try sample photos shows the preview and the Play button and slider work; real photos (including a phone photo taken sideways) are the right way up; the four reveals look right; fill and fit; reel, square, portrait and wide; Make the video saves an MP4 that plays on the phone and in WhatsApp; added music fades in and out and plays in the video; a very large photo works; Start again asks twice.
- [ ] Bulk Certificate Maker (/bulk-certificate-maker): on a phone and a laptop: each starter changes the design and wording; Use sample names shows the preview and the arrows change the name; a Hindi name and a very long name look right and the name is not oversized; the date switch is off by default and the date is missing from the preview, PDF and zip until it is turned on; each of the seven designs and each lettering choice shows in the preview and the PDF; a name | reason line replaces the common line; one PDF has one page per name and prints at actual size; the zip opens and each PDF has the right name; names are gone after reloading; Start again asks twice.
- [ ] Report Card and Rank List Maker (/report-card-and-rank-list-maker): on a phone and a laptop: each starter changes what is printed; Use sample marks shows a card and the rank list; pasted marks from Excel (tab) and a CSV both load; a (50) heading sets the maximum; AB shows as absent; own grade bands and a pass mark change grades and Fail; ties share a rank; one PDF has the rank list then the cards; the zip has one PDF per student; the CSV opens in Excel; marks are gone after reloading; Start again asks twice.
- [ ] PDF Table to Excel (/pdf-table-to-excel): on a phone and a laptop: Try a sample PDF shows 13 rows and 6 columns and the Excel file opens with real numbers; each starter changes the rows; a real bank statement, a marksheet and an invoice from your own files give a table close to the PDF; a password-protected PDF asks for the password; a scanned PDF shows the no-text message; one sheet per page gives one sheet each; CSV opens in Excel with Hindi intact; numbers starting with 0 stay as text.
- [ ] Focus mode on a computer, any tool with a side panel: no empty strip at the bottom, and no scroll bar when all options fit.
- [ ] Tool page videos stand in the tile "New here? Watch how it works" at the top of the tool. "Full guide" plays the wide video on a computer and the phone video on a phone; "Quick look" always plays tall. OMR shows both in this tile above "What do you want to do?" (gone once filled sheets are added), as two light cards (clear picture with the length, title, one line of text; one below the other on a phone), in Print and in Mark, and nowhere else. Close and Esc work, no sideways scroll at 375px.
- [ ] /whatsapp-chat-to-pdf (30 Dec): the video tile stands above the upload box with Quick look (0:30) and Full guide (1:12), is gone after the sample or a file is added, and comes back with Change. Below the upload box there are only "How to get the file" and "What you will get".
- [ ] OMR Sheet Scanner and Maker (/omr-scanner-and-grader), rebuilt 29 Dec, on a phone and a laptop: the top asks "What do you want to do?" with two cards, Before the test and After the test, one saying "Open now" and the other "Tap to open"; only the steps of the open one show; after a reload the tool opens on Print again (the choice is not saved, the settings are); the Mark filled sheets button far down the page goes back up to the cards; Mark starts with the upload box; both panels have Full screen; Full screen of the result shows ranks and Question results, and the Excel file has both (CSV has marks only); View opens a sheet over the whole window with Close, Previous and Next at the top; the three sample sheets show Asha, Daniel and Fatima with marks, Lucas as absent, and two items in Please check. **With real paper:** print at actual size, fill with a pen, a light pencil and ticks, photograph tilted, upside down, slanted and in dim light, and compare every answer by hand. No wrong answer may appear without being in Please check. A photo with a corner cut off or covered gets no marks. Scan several sheets to one PDF and add it. Print 50 questions, keep the settings at 20 and add it: the settings change by themselves. Paste a class list from Excel (names, absent, a roll number not in the list, the same number twice). Tap a circle in the full screen picture to change an answer. The Excel file has names, marks, To check and absent students. A refresh keeps the settings and key, not the names or marks. Start again asks twice. /omr-answer-sheet-printable opens this tool.
- [ ] Blur Faces or Number Plates in a Video (/blur-faces-or-plates-in-video): on a phone and a laptop: Try a sample video shows a face box and a plate box that slides; boxes drag and resize by finger and mouse; the effect check shows blur, blocks and black correctly on a paused frame; start and end times hide a box outside its time; a real phone video (including portrait) comes out upright with the boxes on the right things; the MP4 plays in WhatsApp with its sound, and Keep the sound off makes it silent; a very long video stops at 10 minutes; Start again asks twice.
- [ ] Review Us Sign Maker (/review-us-sign-maker): on a phone and a laptop: the preview updates as you type; each starter and theme and border changes the look; the tent PDF prints two strips with a dashed fold line and the back half upside down;  the star rating and review count show sample figures by default with a visible warning, can be switched off, and the count sits centred under the middle star; the logo sits left of the name; each platform in the list fills in its wording and shows its own link help; an Instagram handle like @mycafe, a 10-digit WhatsApp number and a pasted link all make a valid QR; Add another QR code builds a 2, 3 and 4 code sign and every code scans from a printout; the follower count shows without stars for follow platforms; all 13 themes and the Rounded border look right; Start again asks twice; scan a printout with two phones
- [ ] Review Us Sign Maker, customer review cards (24 Dec): Customer review cards starters (Google, hotel style, cafe, clean, fresh, Hindi) show a large review, the customer name with five stars, the rating, the review count, the business name and a small code; with the review box empty the card shows grey help text and Make is off with a red note; a long review (500 letters) shrinks to fit; Hindi starter draws Hindi labels; the other starters still work; all five sections show on a desktop, on a phone only Quick start and Your details are open.
- [ ] Bulk Letter Maker (/bulk-letter-maker): on a phone and a laptop: each starter changes the wording and the sample columns; paste the sample list, upload a CSV (UTF-8 with Hindi, and a semicolon Windows-1252 one), upload an .xlsx with several sheets, dates, hidden rows, merged cells and formulas, and check the What we read panel matches your sheet (first and last rows, counts, warnings); an old .xls shows the save-as message; a field with no column turns red and blocks Make; [square brackets] block Make; the zip has one PDF per person named from the chosen column; a long letter flows onto a second page; Start again asks twice
- [ ] Gantt Chart Excel Maker (/gantt-chart-excel-maker): on a phone and a laptop: each starter shows a different sample; paste the sample list and an Excel file with dates, check the What we read panel and the preview; Days and Weeks change the timeline; download and open in Excel, Google Sheets and WPS: bars follow the start, end and Done %, a late task turns red, the today column is yellow, the Owners sheet and chart fill in; change a date in the file and the bar moves; Start again asks twice
- [ ] Attendance Register Excel Maker (/attendance-register-excel-maker): on a phone and a laptop: each starter sets days off and months; add holidays (one bad line shows a warning); paste names and upload an Excel list; preview tabs show the month sheets with weekends and holidays grey; download and open in Excel, Google Sheets and WPS: the day drop-downs work, P/A/L/HD colour the cells, Present/Absent/Leave and the percentage update, Summary adds the months, changing the month cell updates the days; Start again asks twice
- [ ] Invoice Excel Template Maker (/invoice-excel-template-maker): on a phone and a laptop: each starter changes title, lines and notes; type three taxes (rates only what you type); paste or upload an item list and a customer list; preview shows the invoice; download and open in Excel, Google Sheets and WPS: picking a customer fills address and phone, picking an item fills the rate, discount and round off work, balance due and Paid/Due status update, Invoice Log shows Paid/Part paid/Unpaid/Late and the chart, the Invoice prints on one page; Start again asks twice
- [ ] Stock Register Excel Maker (/stock-register-excel-maker): on a phone and a laptop: each starter changes the sample; paste a list and upload an Excel file; download the .xlsx and open it in Excel, Google Sheets and WPS; check formulas, drop-downs, colours and the Start again button; Blank has no sample rows and With sample data shows realistic ones.
- [ ] Credit Ledger (Udhaar Khata) Excel Maker (/credit-ledger-excel-maker): on a phone and a laptop: each starter changes the sample; paste a list and upload an Excel file; download the .xlsx and open it in Excel, Google Sheets and WPS; check formulas, drop-downs, colours and the Start again button; Blank has no sample rows and With sample data shows realistic ones.
- [ ] Timesheet Excel Maker (/timesheet-excel-maker): on a phone and a laptop: each starter changes the sample; paste a list and upload an Excel file; download the .xlsx and open it in Excel, Google Sheets and WPS; check formulas, drop-downs, colours and the Start again button; Blank has no sample rows and With sample data shows realistic ones.
- [ ] Fees and Rent Tracker Excel Maker (/fees-rent-tracker-excel-maker): on a phone and a laptop: each starter changes the sample; paste a list and upload an Excel file; download the .xlsx and open it in Excel, Google Sheets and WPS; check formulas, drop-downs, colours and the Start again button; Blank has no sample rows and With sample data shows realistic ones.
- [ ] Daily Cash Book Excel Maker (/daily-cash-book-excel-maker): on a phone and a laptop: each starter changes the sample; paste a list and upload an Excel file; download the .xlsx and open it in Excel, Google Sheets and WPS; check formulas, drop-downs, colours and the Start again button; Blank has no sample rows and With sample data shows realistic ones.
- [ ] Budget Planner Excel Maker (/budget-planner-excel-maker): on a phone and a laptop: each starter changes the sample; paste a list and upload an Excel file; download the .xlsx and open it in Excel, Google Sheets and WPS; check formulas, drop-downs, colours and the Start again button; Blank has no sample rows and With sample data shows realistic ones.
- [ ] Supplier Payment Tracker Excel Maker (/supplier-payment-tracker-excel-maker): on a phone and a laptop: each starter changes the sample; paste a list and upload an Excel file; download the .xlsx and open it in Excel, Google Sheets and WPS; check formulas, drop-downs, colours and the Start again button; Blank has no sample rows and With sample data shows realistic ones.
- [ ] Lead and Enquiry Tracker Excel Maker (/lead-tracker-excel-maker): on a phone and a laptop: each starter changes the sample; paste a list and upload an Excel file; download the .xlsx and open it in Excel, Google Sheets and WPS; check formulas, drop-downs, colours and the Start again button; Blank has no sample rows and With sample data shows realistic ones.
- [ ] Expense Claim Excel Maker (/expense-claim-excel-maker): on a phone and a laptop: each starter changes the sample; paste a list and upload an Excel file; download the .xlsx and open it in Excel, Google Sheets and WPS; check formulas, drop-downs, colours and the Start again button; Blank has no sample rows and With sample data shows realistic ones.
- [ ] Job and Order Tracker Excel Maker (/job-order-tracker-excel-maker): on a phone and a laptop: each starter changes the sample; paste a list and upload an Excel file; download the .xlsx and open it in Excel, Google Sheets and WPS; check formulas, drop-downs, colours and the Start again button; Blank has no sample rows and With sample data shows realistic ones.
- [ ] Vehicle Log Book Excel Maker (/vehicle-log-book-excel-maker): on a phone and a laptop: each starter changes the sample; paste a list and upload an Excel file; download the .xlsx and open it in Excel, Google Sheets and WPS; check formulas, drop-downs, colours and the Start again button; Blank has no sample rows and With sample data shows realistic ones.
- [ ] Marks and Rank Sheet Excel Maker (/marks-rank-sheet-excel-maker): on a phone and a laptop: each starter changes the sample; paste a list and upload an Excel file; download the .xlsx and open it in Excel, Google Sheets and WPS; check formulas, drop-downs, colours and the Start again button; Blank has no sample rows and With sample data shows realistic ones.
- [ ] Leave Tracker Excel Maker (/leave-tracker-excel-maker): on a phone and a laptop: each starter changes the sample rows; paste and upload a list with and without optional columns; With sample data fills the log and every calculated cell has a value; the blank download opens with no errors; open it in Excel, Google Sheets and WPS: formulas, drop-downs, colours and charts work; tap Start again
- [ ] Daily Sales Report Excel Maker (/daily-sales-report-excel-maker): on a phone and a laptop: each starter changes the sample rows; paste and upload a list with and without optional columns; With sample data fills the log and every calculated cell has a value; the blank download opens with no errors; open it in Excel, Google Sheets and WPS: formulas, drop-downs, colours and charts work; tap Start again
- [ ] Loan and EMI Tracker Excel Maker (/loan-emi-tracker-excel-maker): on a phone and a laptop: each starter changes the sample rows; paste and upload a list with and without optional columns; With sample data fills the log and every calculated cell has a value; the blank download opens with no errors; open it in Excel, Google Sheets and WPS: formulas, drop-downs, colours and charts work; tap Start again
- [ ] Cover Letter Word Maker (/cover-letter-word-maker): on a phone and a laptop: each starter fills the boxes with a full sample; edit a box and the preview changes; add and remove list entries; leave a [bracket] in and the reminder shows; Make Word file downloads a .docx that opens in Word, Google Docs and WPS with the same text; Start again clears.
- [ ] Resignation Letter Word Maker (/resignation-letter-word-maker): on a phone and a laptop: each starter fills the boxes with a full sample; edit a box and the preview changes; add and remove list entries; leave a [bracket] in and the reminder shows; Make Word file downloads a .docx that opens in Word, Google Docs and WPS with the same text; Start again clears.
- [ ] Leave Application Word Maker (/leave-application-word-maker): on a phone and a laptop: each starter fills the boxes with a full sample; edit a box and the preview changes; add and remove list entries; leave a [bracket] in and the reminder shows; Make Word file downloads a .docx that opens in Word, Google Docs and WPS with the same text; Start again clears.
- [ ] Resume Builder (/resume-builder): Download Word (.docx) next to Print or save as PDF: with a Classic and a Modern design the file opens in Word, Google Docs and WPS with the same words, dates and bullets in one column, the accent colour on the headings for coloured designs, and A4 or Letter as chosen
- [ ] Word makers and templates: the preview fits the screen width on a phone with no sideways scroll; Full screen opens a bigger page that scrolls and pinch-zooms, with Close at the top; Start again (tap twice) restores the starter text, scrolls to the top and shows a message
- [ ] Meeting Minutes Word Maker (/meeting-minutes-word-maker): on a phone and a laptop: each starter fills the boxes with a full sample; edit a box and the preview changes; add and remove list entries; leave a [bracket] in and the reminder shows; Make Word file downloads a .docx that opens in Word, Google Docs and WPS with the same text; Start again clears.
- [ ] Notice and Circular Word Maker (/notice-word-maker): on a phone and a laptop: each starter fills the boxes with a full sample; edit a box and the preview changes; add and remove list entries; leave a [bracket] in and the reminder shows; Make Word file downloads a .docx that opens in Word, Google Docs and WPS with the same text; Start again clears.
- [ ] Project Proposal Word Template (/project-proposal-word-template): on a phone and a laptop: the title boxes change the preview; turn the cover page, contents list, page numbers and numbered headings on and off; untick sections and they leave the preview; Edit text changes a section and a dash line becomes a bullet; add and remove your own sections; Make Word file downloads a .docx that opens in Word, Google Docs and WPS: headings appear in the Navigation pane, tables keep their column names, the contents list updates with Update field; Start again goes back to the original
- [ ] Project Report Word Template (/project-report-word-template): on a phone and a laptop: the title boxes change the preview; turn the cover page, contents list, page numbers and numbered headings on and off; untick sections and they leave the preview; Edit text changes a section and a dash line becomes a bullet; add and remove your own sections; Make Word file downloads a .docx that opens in Word, Google Docs and WPS: headings appear in the Navigation pane, tables keep their column names, the contents list updates with Update field; Start again goes back to the original
- [ ] Business Plan Word Template (/business-plan-word-template): on a phone and a laptop: the title boxes change the preview; turn the cover page, contents list, page numbers and numbered headings on and off; untick sections and they leave the preview; Edit text changes a section and a dash line becomes a bullet; add and remove your own sections; Make Word file downloads a .docx that opens in Word, Google Docs and WPS: headings appear in the Navigation pane, tables keep their column names, the contents list updates with Update field; Start again goes back to the original
- [ ] SOP Word Template (/sop-word-template): on a phone and a laptop: the title boxes change the preview; turn the cover page, contents list, page numbers and numbered headings on and off; untick sections and they leave the preview; Edit text changes a section and a dash line becomes a bullet; add and remove your own sections; Make Word file downloads a .docx that opens in Word, Google Docs and WPS: headings appear in the Navigation pane, tables keep their column names, the contents list updates with Update field; Start again goes back to the original
- [ ] Job Description Word Template (/job-description-word-template): on a phone and a laptop: the title boxes change the preview; turn the cover page, contents list, page numbers and numbered headings on and off; untick sections and they leave the preview; Edit text changes a section and a dash line becomes a bullet; add and remove your own sections; Make Word file downloads a .docx that opens in Word, Google Docs and WPS: headings appear in the Navigation pane, tables keep their column names, the contents list updates with Update field; Start again goes back to the original
- [ ] Company Policy Word Template (/company-policy-word-template): on a phone and a laptop: the title boxes change the preview; turn the cover page, contents list, page numbers and numbered headings on and off; untick sections and they leave the preview; Edit text changes a section and a dash line becomes a bullet; add and remove your own sections; Make Word file downloads a .docx that opens in Word, Google Docs and WPS: headings appear in the Navigation pane, tables keep their column names, the contents list updates with Update field; Start again goes back to the original
- [ ] Case Study Word Template (/case-study-word-template): on a phone and a laptop: the title boxes change the preview; turn the cover page, contents list, page numbers and numbered headings on and off; untick sections and they leave the preview; Edit text changes a section and a dash line becomes a bullet; add and remove your own sections; Make Word file downloads a .docx that opens in Word, Google Docs and WPS: headings appear in the Navigation pane, tables keep their column names, the contents list updates with Update field; Start again goes back to the original
- [ ] Internship Report Word Template (/internship-report-word-template): on a phone and a laptop: the title boxes change the preview; turn the cover page, contents list, page numbers and numbered headings on and off; untick sections and they leave the preview; Edit text changes a section and a dash line becomes a bullet; add and remove your own sections; Make Word file downloads a .docx that opens in Word, Google Docs and WPS: headings appear in the Navigation pane, tables keep their column names, the contents list updates with Update field; Start again goes back to the original
- [ ] Event Plan Word Template (/event-plan-word-template): on a phone and a laptop: the title boxes change the preview; turn the cover page, contents list, page numbers and numbered headings on and off; untick sections and they leave the preview; Edit text changes a section and a dash line becomes a bullet; add and remove your own sections; Make Word file downloads a .docx that opens in Word, Google Docs and WPS: headings appear in the Navigation pane, tables keep their column names, the contents list updates with Update field; Start again goes back to the original
- [ ] Status Report Word Template (/status-report-word-template): on a phone and a laptop: the title boxes change the preview; turn the cover page, contents list, page numbers and numbered headings on and off; untick sections and they leave the preview; Edit text changes a section and a dash line becomes a bullet; add and remove your own sections; Make Word file downloads a .docx that opens in Word, Google Docs and WPS: headings appear in the Navigation pane, tables keep their column names, the contents list updates with Update field; Start again goes back to the original
- [ ] Marketing Plan Word Template (/marketing-plan-word-template): on a phone and a laptop: the title boxes change the preview; pick a design; turn the cover page, contents list, page numbers and numbered headings on and off; untick sections and they leave the preview; Edit text changes a section and a dash line becomes a bullet; add and remove your own sections; Make Word file downloads a .docx that opens in Word, Google Docs or WPS Office with the headings, tables and bullets as in the preview; Start again restores the template.
- [ ] Lesson Plan Word Template (/lesson-plan-word-template): on a phone and a laptop: the title boxes change the preview; pick a design; turn the cover page, contents list, page numbers and numbered headings on and off; untick sections and they leave the preview; Edit text changes a section and a dash line becomes a bullet; add and remove your own sections; Make Word file downloads a .docx that opens in Word, Google Docs or WPS Office with the headings, tables and bullets as in the preview; Start again restores the template.
- [ ] Seminar Report Word Template (/seminar-report-word-template): on a phone and a laptop: the title boxes change the preview; pick a design; turn the cover page, contents list, page numbers and numbered headings on and off; untick sections and they leave the preview; Edit text changes a section and a dash line becomes a bullet; add and remove your own sections; Make Word file downloads a .docx that opens in Word, Google Docs or WPS Office with the headings, tables and bullets as in the preview; Start again restores the template.
- [ ] Product Requirements Word Template (/product-requirements-word-template): on a phone and a laptop: the title boxes change the preview; pick a design; turn the cover page, contents list, page numbers and numbered headings on and off; untick sections and they leave the preview; Edit text changes a section and a dash line becomes a bullet; add and remove your own sections; Make Word file downloads a .docx that opens in Word, Google Docs or WPS Office with the headings, tables and bullets as in the preview; Start again restores the template.
- [ ] Training Manual Word Template (/training-manual-word-template): on a phone and a laptop: the title boxes change the preview; pick a design; turn the cover page, contents list, page numbers and numbered headings on and off; untick sections and they leave the preview; Edit text changes a section and a dash line becomes a bullet; add and remove your own sections; Make Word file downloads a .docx that opens in Word, Google Docs or WPS Office with the headings, tables and bullets as in the preview; Start again restores the template.
- [ ] Grant Proposal Word Template (/grant-proposal-word-template): on a phone and a laptop: the title boxes change the preview; pick a design; turn the cover page, contents list, page numbers and numbered headings on and off; untick sections and they leave the preview; Edit text changes a section and a dash line becomes a bullet; add and remove your own sections; Make Word file downloads a .docx that opens in Word, Google Docs or WPS Office with the headings, tables and bullets as in the preview; Start again restores the template.
- [ ] Text to PowerPoint Maker (/text-to-powerpoint-maker): on a phone and a laptop: each starter fills the title boxes and the outline; edit the outline and the slides in the preview change; change the look and font; leave a [bracket] in and the reminder shows; Make PowerPoint file downloads a .pptx that opens in PowerPoint, Google Slides and WPS: titles, bullets, tables and colours match the preview; tap Start again
- [ ] Pitch Deck PowerPoint Maker (/pitch-deck-powerpoint-maker): on a phone and a laptop: each starter fills the title boxes and the outline; edit the outline and the slides in the preview change; change the look and font; leave a [bracket] in and the reminder shows; Make PowerPoint file downloads a .pptx that opens in PowerPoint, Google Slides and WPS: titles, bullets, tables and colours match the preview; tap Start again
- [ ] Business Proposal PowerPoint Maker (/business-proposal-powerpoint-maker): on a phone and a laptop: each starter fills the title boxes and the outline; edit the outline and the slides in the preview change; change the look and font; leave a [bracket] in and the reminder shows; Make PowerPoint file downloads a .pptx that opens in PowerPoint, Google Slides and WPS: titles, bullets, tables and colours match the preview; tap Start again
- [ ] Lesson PowerPoint Maker (/lesson-powerpoint-maker): on a phone and a laptop: each starter fills the title boxes and the outline; edit the outline and the slides in the preview change; change the look and font; leave a [bracket] in and the reminder shows; Make PowerPoint file downloads a .pptx that opens in PowerPoint, Google Slides and WPS: titles, bullets, tables and colours match the preview; tap Start again
- [ ] Project Status PowerPoint Maker (/project-status-powerpoint-maker): on a phone and a laptop: each starter fills the title boxes and the outline; edit the outline and the slides in the preview change; change the look and font; leave a [bracket] in and the reminder shows; Make PowerPoint file downloads a .pptx that opens in PowerPoint, Google Slides and WPS: titles, bullets, tables and colours match the preview; tap Start again
- [ ] School Project PowerPoint Maker (/school-project-powerpoint-maker): on a phone and a laptop: each starter fills the title boxes and the outline; edit the outline and the slides in the preview change; change the look and font; leave a [bracket] in and the reminder shows; Make PowerPoint file downloads a .pptx that opens in PowerPoint, Google Slides and WPS: titles, bullets, tables and colours match the preview; tap Start again
- [ ] Quiz PowerPoint Maker (/quiz-powerpoint-maker): on a phone and a laptop: each starter fills the title boxes and the outline; edit the outline and the slides in the preview change; change the look and font; leave a [bracket] in and the reminder shows; Make PowerPoint file downloads a .pptx that opens in PowerPoint, Google Slides and WPS: titles, bullets, tables and colours match the preview; tap Start again
- [ ] Event Programme PowerPoint Maker (/event-programme-powerpoint-maker): on a phone and a laptop: each starter fills the title boxes and the outline; edit the outline and the slides in the preview change; change the look and font; leave a [bracket] in and the reminder shows; Make PowerPoint file downloads a .pptx that opens in PowerPoint, Google Slides and WPS: titles, bullets, tables and colours match the preview; tap Start again
- [ ] PowerPoint makers section (/powerpoint-makers): open it from the home hero tile, check eight tools are listed, the FAQ links work, and each tool's top link returns here
- [ ] Designs (Word and PowerPoint makers): on a phone and a laptop, tap each of the 12 designs on a Word letter, a Word long template and two PowerPoint makers; the preview shows the colours, font, title style and headings; the downloaded file matches in Word and PowerPoint (or Google Docs, Slides, WPS); the dark and bold slide designs stay readable; the hubs and tool FAQs say no Word or PowerPoint is needed.
- [ ] Invitation Card Maker (/invitation-card-maker): on a phone and a laptop: tap each of the 16 occasions (the boxes fill with sample wording, the suggested designs come first); tap several of the 26 designs, check the preview and the small pictures; change the size (post, square, story, print); edit every box, type a very long name and message (the text shrinks to fit); change the colours, the fonts, the text size, and switch decorations and the frame off; add a photo, try circle, arch and rounded, zoom and move it; download PNG, JPG and PDF and open them (WhatsApp, gallery, PDF viewer); type some Hindi and check how it looks; tap Start again.
- [ ] Product Catalogue Maker (/product-catalogue-maker): on a phone and a laptop: the sample products appear; type your shop details, close the page and reopen it (details are remembered); choose 10 or more photos at once and check each becomes a product named after its file; edit names, prices, old prices, descriptions, codes and badges; add a section heading and check a new page starts; move up, move down, copy and delete products; try 2, 4, 6, 9 and list layouts, A4, A5 and phone sizes; change design, colours, fonts and currency; switch prices, descriptions, codes, photo fit and the QR code; add a logo; flip through every page in the preview; download the PDF and the ZIP and open them; check Hindi text; tap Start again.
- [ ] PowerPoint makers new starters: on each of the eight tools pick every starter (the six on Text to PowerPoint, four on each of the others); the title boxes and outline fill in, the preview shows every slide, the downloaded .pptx opens in PowerPoint, Google Slides or WPS Office; in the quizzes each answer slide matches its question.
- [ ] Monthly Delivery Bill Excel Maker (/delivery-bill-excel-maker): on a phone and a laptop: each starter changes product and unit; paste and upload a customer list with and without price and quantity columns; preview shows the grid filled with usual quantities; download and open in Excel, Google Sheets and WPS: changing a day turns it orange, 0 turns red, Paid updates the balance and status, Bills prints one customer with the name picker, Reminders links open WhatsApp with the message and only for customers who owe and have a phone, Summary charts update; Start again asks twice
- [ ] App & Website Demo Video Maker (/app-demo-video-maker): each of the five starters sets frame and look and Fill empty sentences fills only empty ones; real phone screenshots and a long website screenshot (scrolls); Use sample screens; phone, laptop and no frame; clicking the small picture moves the orange dot and the hidden box; tap circle, arrow and box; zoom on and off; Hide private details blocks the area and a name or number cannot be read in the video; the 9th screen is left out with a message; Up, Down, Remove; slide, fade and zoom changes; tap-through voice changes screens at the taps; MP4 plays with sound; Save picture; Start again asks twice; reload keeps settings, not screenshots.
- [ ] Audio Clip Video Maker (/audio-clip-video-maker): each of the five quick starters sets the title and look; Add audio with an MP3, M4A and WAV; Use a sample sound plays and the bars move with it; bars, mirror bars, wave and circle; bar counts; cover picture as a rounded square and a circle; words lines appear one after another; trim start and end work and a file over 180 s uses 180 s from the start; progress line and time on and off; wide, square and reel shapes; MP4 plays with the right sound; Save picture; Start again asks twice.
- [ ] Tap-to-Time Captions (/tap-to-time-captions): each of the five quick starters fills the box; add an MP3 and a video file; Start plays and the big button and the Space key add taps; Undo goes back and plays again; plus and minus change a time by 0.1; typing a time works; tap delay fix and hold options change the file; No audio with a timer works; SRT and WebVTT download and import in CapCut or YouTube with the right times; captions video makes with sound; looks, text size, position, highlight, card and background picture work; Start again asks twice; reload keeps words and settings, not audio.
- [ ] Photo Story Video Maker (/photo-story-video-maker): Add photos with 1, 3 and 10 photos (an 11th is left out with a message); phone camera photos (large) load; Use sample pictures works; each of the six quick starters sets the title, end card and look and Fill empty captions fills only empty captions; Up, Down and Remove change the order; each of the four looks, three fits, four caption styles, seven moves and four changes plays; one photo set to 8 seconds stays longer; empty title or end skips the card; tap-through voice changes photos at the taps; an audio file fits the video; MP4 plays with sound; Save picture; Start again asks twice; reload keeps words and settings but not photos.
- [ ] Chart Reveal Video Maker (/chart-reveal-video-maker): each of the six examples fills the box, switches the chart type and plays; editing a number changes the chart; switching the type with the same numbers works for bars, horizontal bars, line, pie and donut, and shows a clear message for Race; Race needs Name=number lines and shows a message otherwise; a bad number, a negative number and a line without a colon show fix-this-line messages with the line number; ₹ before and % after numbers show on every number; Indian, international and no-comma styles; sort biggest first; highlight highest, last and none; end card words; count-up on and off; tap-through voice times the steps; MP4 plays with sound; Save picture gives a PNG; Start again needs a second tap. Check 50 steps and 12 pie slices on a real phone.
- [ ] Globe Video Maker layouts and pages: on /globe-video-maker the "Start from an example" buttons fill in places, look and title; Route type has A to B, One to many and Places visited; One to many draws a line from the first place to each other place and pins pop as lines arrive; Places visited shows pins without lines; the seconds minimum rises with more places. Each of /travel-route-video-maker, /flight-path-animation-maker, /moving-abroad-announcement-video, /export-shipping-route-video-maker, /globe-intro-video-maker and /countries-visited-map-video opens with its example, has 4 steps, 8 questions and 3 article sections, keeps its own saved settings apart from the main tool, and links to the others.
- [ ] Globe Video Maker 4K and GPX: in Chrome or Edge the quality list shows 4K; a 5 s 4K video saves as MP4 at 2160 pixels on its short side and plays; with music in a browser that cannot encode AAC, 4K cannot be made and the hint says to pick 1080p; Import a GPX route (trip layout) with a real .gpx file fills 2 to 5 places with a note, a wrong file shows the message and changes nothing; the places are in order and the video plays.
- [ ] Globe Video Maker face and place pictures: choose My photo as the moving marker, add a photo, move the zoom and position sliders, and the round badge in the preview follows them and travels the route; without a photo a dot shows; on a stop, Use a picture of this place shows a picture and its credit under the stop, again says Try another picture, and the credit line appears at the bottom of the video while the picture is shown; a place with no free picture shows a message; Add place pictures to stops without a photo fills only stops without your own photo; nothing is saved after reload.
- [ ] Globe Video Maker notes and cards: a note typed on a stop shows in a dark pill at the bottom of the video while the trip is at that stop and the stop is held a little longer; a very long note shrinks or ends with ...; an intro title or line adds a card before the globe that fades out and the length label says how many seconds of cards are added; an ending title, line or the facts switch adds a card after the globe that fades in; facts show places, countries and (trip layout only) the distance in km or miles to match the distance setting; with no text and facts off there are no cards; the saved video is as long as the preview slider says.
- [ ] Audio Cutter and Joiner (/audio-cutter-and-joiner): an MP3, an M4A and a WhatsApp voice note all open; two files join in the order shown; start/end typed as 1:02.5 and the sliders agree; Play plays the chosen part with fades; the saved WAV plays in the player and on the phone; a 31-minute file shows the memory limit message.

### Kids fixes (22 Nov)
Not run. (1) Addition, Subtraction, Long multiplication and Long division lessons on a laptop (about 800 px tall window): the board, the sentence and the Back / Play / Next buttons are all visible without scrolling, in Watch and You try, and the board is still readable. (2) Learn the Clock on a phone and a laptop: red and blue dots sit on the hand tips; drag each dot and it follows smoothly; touching near a hand moves that hand; touching the middle moves the hour hand, the outer dial moves the minute hand; five-minute steps are the default; Hour and Minutes buttons are visible without opening anything; the Quiz clock is also easier to move.

### Kids tools: desktop and phone layouts (22 Nov)
Not run. On a laptop (1366x768 and 1920x1080) and a phone, open: Addition, Subtraction, Long multiplication, Long division, Kids Money Shop (Pay, Give change, My shop), Shadow Explorer (Explore, Quiz), Learn the Clock (Learn, Quiz). Laptop: the page is wide, the picture or board sits on the left and the controls on the right, and the buttons you press every step (Back/Play/Next, Check, Pay, Next question) are visible without scrolling; nothing overlaps or looks stretched; the tab buttons are not stretched across the whole page. Phone: one column, as before, nothing cut off, the lesson board does not push the buttons off the first screen. Not changed: Solar System Explorer and Tambola, which are forms and printouts.

### Audio and video topic (22 Nov)
Not run. Home page: the "More tools" section is gone (it only held the Audio Cutter and Joiner); a new Audio and video tile (music icon, yellow) sits in the Browse tiles and links to /audio-and-video-tools, which lists the Audio Cutter and Joiner with its task list and guide text; the same tool is listed under an Audio and video heading in All tools by topic; the topic's icon badge and border are yellow on the home page and the tile; /audio-and-video-tools is in the sitemap; the Photo and images page no longer lists the audio cutter.

### Final section names (22 Nov)
Not run. The 14 section names are identical on the home page headings, the Browse tiles, the header tools menu, the footer and each section page's address (see the table in README.md). Browse shows 14 tiles with no clipped text on a phone. No "More tools" section appears. Classroom Quiz Display is under Display and presentation (not Student and writing); Vehicle Service Log is under Printables; WhatsApp Link Generator and Barcode Generator are under QR and sharing; each section page's task table lists only tools in that section. Section addresses did not change.

### Section pages: guides, common questions, related sections (22 Nov)
Not run. Open each of the 14 section pages. Order after the task table and situations: "How-to guides for this section" (up to 6, each links to a real guide), "Common questions" (5 collapsible questions, closed by default, readable on a phone), then the existing "How to choose" and trust text, "All N tools" and "Related sections" (three pills linking to other section pages). View page source or the pre-rendered HTML: the same guide titles and questions appear as plain text. Check no answer states a tax, exam, medical or legal rule, and each answer matches the tool. New guides open: /guides/how-to-extract-pages-from-a-pdf, /guides/how-to-make-a-quotation-for-a-customer, /guides/how-to-make-a-visiting-card-and-print-it. The passport photo guide has a new "If the form still rejects the file" section. Section addresses and headlines did not change. Sitemap has 358 URLs.

### Information pages: left-aligned header (23 Nov)
Not run. Open /whats-new, /guides, any guide, /contact (and /contact?tool=quotation-generator), /about, /why-trust-us, /editorial-policy, /free-no-limits, /privacy, /terms and a made-up address (404). Each has the All tools back link and the Free, No limits, Stays on your device pill on one line, then a left-aligned headline and subtitle, the same as a section page. Nothing is centred in the header. Check phone and desktop widths.

### Linked answers (23 Nov)
Not run. On each of the 14 section pages open every Common question: the tool names in the answers are orange underlined links that open the right tool (no link goes to a missing page). Open three guides: the first mention of each tool in the text is a link, later mentions are plain, and the Try it list still shows every tool. Open a tool page and its written sections and questions: other tools named there are linked once and the page never links to itself. Check on an older iPhone or Safari that the pages still load (no regex error). View the pre-rendered HTML of a section page: questions appear as plain text with tool names and no curly-brace markers.

### Exercise library, yoga and Build me a workout (23 Nov)
Not run in a browser or on a phone. Workout Planner: tap 5 minutes with no equipment and check a warm-up, main part and cool-down fill in and the total time is close to 5 minutes; repeat for 10, 15, 20 and 30 with equipment. Open the details box, pick Yoga, Beginner, 20 minutes and check the plan ends with Corpse pose. Press Build another and check the moves change. Undo brings back the previous plan. Exercise Library: tap Yoga, open a pose and check both pictures show and fade; check the equipment filter label reads Bands, kettlebell, ball or other. Add yoga poses in the Interval Timer, Routine Display and the slideshow. Tap Morning yoga and Evening wind-down. Check page size on a slow phone connection, because the pictures are about 7 MB in total but load only when shown.

### Weekly workout plans, smoother yoga, sport rules (23 Nov)
Not run in a browser or on a phone. Weekly Workout Plans: switch Gym, At home and Yoga and 3, 4 and 5 days (nine plans); the first day is open, each move shows a picture, muscles, equipment and sets or hold; Copy the whole week and Copy this day paste cleanly; "Show this day on a screen" opens the Workout Planner with that day filled in. Yoga: in the Exercise Library, Workout Planner slideshow, one-screen view, Interval Timer and Routine Display a yoga pose moves smoothly start, middle, hold and back, and stays still with reduce motion on. Court guide: each of the 12 sports shows "How to play <sport>" and "<sport> playing rules" with the short check-the-rules note.

### Six more sports and fitness tools (23 Nov)
Not run in a browser or on a phone. Match Score Keeper: for each of the six sports play a game and check the score, the win by two rule, the change ends reminder, Undo and the match winner; reload the page and check the score is still there; New match clears it. Tournament Fixtures Maker: try 4, 5 and 8 teams in each format, check every team plays every other once, byes in the knockout, enter scores and check the points table order, Copy the fixtures, reload and check it is kept. Cricket Run Rate Calculator: check a chase (180 to win, 92 after 10 overs needs 8.80 an over), net run rate with a bowled-out team, invalid overs such as 18.6 show an error, player stats. Workout Log: log 60x8, 60x8, 65x6, check history, progress line and New best on a second better day, delete an entry, copy as CSV, reload. One-Rep Max and Plate Calculator: 80 kg for 6 reps is about 95 kg; 100 kg on a 20 kg bar is 25 + 15 on each side; switch to pounds. Running Pace Calculator: 5 km in 30 minutes is 6:00 per km and 10 km/h; try all three modes, miles, splits and predictions. On every new page check the guide text, FAQs and that the section page and home page counts show 12 sports and fitness tools.

### Cricket Scorer and Quick Scoreboard (24 Nov)
Not run in a browser or on a phone. Cricket Scorer: tap 1, 4, 0, 6, 2, 0 and check 13/0 at 1.0 overs with six balls shown; a wide adds 1 and the overs do not move; No-ball then 4 adds 5 and shows Free hit; Wicket updates wickets and resets the partnership; Undo steps back; set 2 overs and check the innings ends after 12 fair balls and offers the chase with target +1; in a chase check runs needed, balls left and required rate; reload and check the innings is kept; New match clears it. Quick Scoreboard: for each game check the buttons, tap scores for both sides, fouls in basketball, start, pause and reset the clock, change the period, Undo, New game, reload keeps it; the big screen button works on a laptop and is hidden on an iPhone. Check the section page and home page now show 14 sports and fitness tools.

Cricket Scorer over by over (24 Nov): not run in a browser. Score two overs including a wide, open Over by over (it is closed at first) and check each over shows its balls, runs, wickets and total, newest over first, and that the over in progress is labelled.

### Start again buttons (24 Nov)
Not run in a browser or on a phone. For each of Cricket Scorer, Match Score Keeper, Quick Scoreboard, Tournament Fixtures Maker, Workout Log, Seating Plan, Spinner Wheel, Job Description Builder, Menu Board, Notice Board, Timings Board, Spelling Bee, Routine Display, Exam Hall and Interval Timer: add some data, tap the clear or new button once and check it turns red and asks "Tap again", wait 4 seconds and check it goes back to normal without clearing, then tap twice and check the data is cleared and a reload keeps it cleared. The button is disabled when there is nothing to clear.

### Court size pages for kho kho and kabaddi (24 Nov)
Checked in the sandbox: the written sizes, diagonals, baulk and bonus distances match `courtData.ts` (`scripts/check-sports-fitness-logic.mjs`, 100 checks) and the stub-typed `tsc` is clean. Not run: the real `tsc`, `vite build`, the prerender step, a browser or a phone.

Check after deploy:
- [ ] `/kho-kho-court-size` and `/kabaddi-court-size` open and show the court drawn to scale with the sport already chosen, no sport list and no Fit my space tab. Kabaddi still has the Version list (men, women, sub-junior).
- [ ] Sizes read: kho kho 27 m x 16 m (88 ft 7 in x 52 ft 5.9 in); kabaddi men 13 x 10 m, women 12 x 8 m, sub-junior 11 x 8 m. Marking plan shows diagonals 31.38, 16.4, 14.42 and 13.6 m.
- [ ] Each page has 4 steps, 3 written sections and 8 questions; the last is about privacy and names the site. Save as image and Save as PDF work.
- [ ] View page source (or turn off JavaScript) on each page: the heading, steps, sections and questions are in the HTML, the title and description are unique, and the canonical link is the page's own address.
- [ ] `https://www.mydailyutils.in/sitemap.xml` lists both pages. `/sports-court-size-guide` shows "Open the Kho Kho court size page" when kho kho is chosen, and the same for Kabaddi; other sports show no link.
- [ ] Sports and fitness section page FAQ answers both sizes with working links. What's new has the 24 Nov entry.
- [ ] At 360 px nothing scrolls sideways.
- [ ] Search Console: submit the sitemap, then URL Inspection and Request indexing for both pages. Note the date, then check the Pages report and Performance (queries "kho kho court size", "kabaddi court size") after two to three weeks.

### Court size pages for every sport (24 Nov)
Checked in the sandbox: 101 logic checks (every length written in the page text agrees in metres and feet; each page has 4 steps, 3 sections, 8 questions) and the stub-typed `tsc`. Not run: the real `tsc`, `vite build`, the prerender step, a browser or a phone.

Check after deploy:
- [ ] Each of the 12 addresses opens (badminton, tennis, pickleball, basketball, volleyball, cricket pitch, hockey, table tennis, squash, football, kho kho, kabaddi) with that sport chosen, no sport list and no Fit tab.
- [ ] On /sports-court-size-guide, choose each sport: the address changes to that sport's page. In Fit my space, "Show this court" opens the right page and version.
- [ ] Spot check sizes against a source you trust: badminton 13.4 x 6.1 m, tennis 23.77 x 10.97 m, pickleball 13.41 x 6.096 m, basketball 28 x 15 m, volleyball 18 x 9 m, football 105 x 68 m, hockey 91.4 x 55 m, table 2.74 x 1.525 m, squash 9.75 x 6.4 m.
- [ ] Each page has its own title, 4 steps, 3 sections and 8 questions (last one on privacy). Page source shows the text and its own canonical.
- [ ] The sitemap lists all 12 pages. The Sports and fitness section FAQ links work. At 360 px nothing scrolls sideways.
- [ ] Search Console: request indexing for the new pages (the two pilot pages first), then check the Pages report.

### Court size page link in the main guide (24 Nov)
- [ ] /sports-court-size-guide opens on Badminton and shows "Open the Badminton court size page" under the summary; it opens /badminton-court-size. Choosing another sport opens that sport's page straight away. Not run in a browser.

### Tournament size pages (24 Nov)
Checked in the sandbox: 103 logic checks (the page text equals what the generator makes from the fixtures code; no match is repeated; match and bye counts) and the stub-typed `tsc`. Not run: the real `tsc`, `vite build`, the prerender step, a browser or a phone.

Check after deploy:
- [ ] /round-robin-schedule-6-teams opens with 6 teams (Team 1 to Team 6) and "Round robin, everyone plays once" chosen; the on-screen rounds match the written match list further down the page (15 matches, 5 rounds).
- [ ] /round-robin-schedule-5-teams: one team rests in each round. /knockout-bracket-6-teams: Team 1 and Team 2 have byes, 5 matches in all. /knockout-bracket-8-teams has no byes.
- [ ] Type scores on one page, reload: they stay. Open /tournament-fixtures-maker: its own teams and scores are not changed. New tournament, same teams keeps the team names and clears scores; Clear team names empties the box and Fill with Team 1 to Team N brings the names back.
- [ ] Every page has its own title, 4 steps, 3 sections and 8 questions; page source shows the text and its own canonical. All 13 are in the sitemap. The main tool and the section FAQ link to them. No sideways scroll at 360 px.
- [ ] Search Console: request indexing for a few of the pages each day.

### Section links on tool and section pages (27 Nov)
Checked in the sandbox: the real prerender script on the new data wrote 429 pages; 346 of the 348 tool pages carry the section link (the two studios have none); the Merge PDF page has a Home > PDF Tools > Merge PDF breadcrumb in its JSON-LD. Not run in a browser.

Check after deploy:
- [ ] /merge-pdf: the small link at the top says "PDF Tools" (as before) and opens /pdf-tools.
- [ ] Open a sheet variant (for example /cornell-notes-template), a court page (/badminton-court-size) and a globe page: each links to its section (Printables and Templates, Sports and Fitness Tools, Audio and Video Tools).
- [ ] On a phone the link fits on one or two lines beside the "private" pill and does not push the tool down.
- [ ] /pdf-tools: a "Jump to all N tools" button sits above the first section; tapping it scrolls smoothly to the "All N tools" list. N equals the heading of that list.
- [ ] View page source of a tool page: a link to its section appears before the heading, and a "Sections" group in the footer list links all 14 section pages.
- [ ] Rich Results Test or Search Console (Breadcrumbs report): the tool page shows three levels.

## Static pages: shorter shared link list (2026-11-27)

The pre-built HTML no longer lists all 474 tools with descriptions on every page. After deploying, open the page source (View source, not Inspect) of /merge-pdf, /gate-pass-printable, /guides/how-to-split-a-pdf and /contact and check:
- Under the page text there is a "More tools" list with the page's own topic (titles only), Workspaces, Sections (every topic page) and Company. A tool page's own text should be longer than that list.
- /printables-and-templates also lists the option pages ("More Printable Sheets, Planners and Templates"), and /guides lists every guide. Other pages do not.
- The company list includes Guides and "Free, no limits".
- The visible app (header, footer "All tools") is unchanged.
Checked locally: build writes 476 pages, lint has 0 errors, `check-hub-coverage` passes, and every sitemap page is linked from at least one static page.
- Linked tool names (2026-11-27): in `pnpm dev`, open /merge-pdf. In "Getting the order right", "Organize PDF" and "Split PDF" are links. Before the fix they were links only in the built site, because the shared "already linked" list was changed while the text was drawn and dev mode draws every component twice. Also check a guide (/guides/how-to-split-a-pdf) and a topic page (/pdf-tools).

## Office files in real Office (2026-11-27)

Every generated file was opened in Microsoft Excel, Word and PowerPoint on Windows (`scripts/check-in-real-office.ps1`):
- Excel: all 19 makers with sample data open, 27,482 formulas recalculate with no error cells, and every formula result matches the value the app computes for its preview.
- Word: all 21 makers and templates, all letter starters, all 12 designs (on the cover letter) and the Resume Builder's Word download open; contents tables and page fields update; letters fit on one page.
- PowerPoint: every starter of all 8 makers and all 12 designs (46 decks) open, with no text spilling out of its box. Before this fix none of them opened: PowerPoint called every deck corrupted (untyped placeholder on the slide master), and heading-only slides broke the file again (empty text box). `node --experimental-strip-types scripts/check-office-files.mjs` guards both.

To repeat after changing a writer: download a few files from each maker into one folder and run `powershell -ExecutionPolicy Bypass -File scripts/check-in-real-office.ps1 -Dir <folder>`.

Not covered: Excel on Mac, Google Sheets/Docs/Slides, WPS and LibreOffice (only Microsoft Office on Windows was available); very long lists near the row limits; print preview and page scaling.

## Search Console follow-ups (2026-11-27)
- [ ] After deploying, open `/resize-image-to-20kb`, `/signature-resizer` and `/double-sided-flashcards-printable`: each lands on its replacement page with no "page not found".
- [ ] Home page "Our popular tools" shows Booklet, PDF page size, Organize, Fillable PDF, Image Resizer, Court sizes, Visiting card, Quotation, Rent receipt, Audio cutter, Maths worksheet, Compare.
- [ ] Home search: "organiser pdf", "rent slip", "signature resize" and "booklet maker" find the right tool first.
- [ ] On a 360 px phone, /expense-claim-excel-maker and /product-requirements-word-template do not scroll sideways; Pin and Focus mode sit under the title.
- [ ] In Search Console, use URL Inspection on two of the old addresses after a week to confirm Google sees the redirect.

## Guide and option page depth (2026-11-27)
- [ ] Open three guides, for example /guides/how-to-calculate-percentages-and-discounts, /guides/how-emi-works-and-how-to-reduce-interest and /guides/how-to-make-barcode-labels-for-your-shop: the new sections appear before the last section (limits or privacy), and the EMI guide mentions extra payments.
- [ ] Spot-check the worked numbers: EMI of about 8,997 on 10 lakh at 9% for 20 years; EAN-13 check digit 1 for 400638133393; a 45-minute break on a 9:30 to 6:15 day gives 8 hours.
- [ ] Open /gate-pass-printable and /fuel-mileage-log-printable: a new practical section appears in the article and one new question in the FAQ, with the privacy question still last.
- [ ] View page source of one guide and one option page: the new text is in the pre-built HTML.

## Top Search Console tools (2026-11-27)
Checked in the app with generated PDFs and images: booklet with back cover and one-sided printing (11 pages, page 11 stays on the outside back, 6 sides, page ranges shown); page size summary "5 × Letter, 1 × A3 landscape, 1 × A4", the 71% shrink warning and an A4 page kept unchanged; Organize move-to-position, blank page, duplicate, Undo and export; Image Resizer signature 140 × 60 px between 10 and 20 KB (10.5 KB, decodes normally). `node --experimental-strip-types scripts/check-pdf-layout.mjs` passes.
- [ ] Print a 12-page booklet on a home printer with One side only and check the backs line up; note whether your printer needed either switch.
- [ ] Booklet with Sets of 4 sheets on a 40-page PDF: three sets shown in the preview, each folds flat.
- [ ] Resize a PDF that has a truly blank page: no error, the page comes out blank.
- [ ] On a phone, Organize PDF buttons are easy to tap and the position box opens the number keyboard.
- [ ] Image Resizer with a minimum set: upload the result to a test form or check its size in the file manager.
- [ ] Print the sheet tools (Planner maker, Meal planner, Record sheets, Care sheets, Paper maker and the printable pages built on them): tap Print, choose Save as PDF, and open the file: the sheet must show (not a blank page) and be one page per sheet.
- [ ] Home page: the Excel, Word and PowerPoint panels have their own colours (green, purple, orange), and the recently used panel looks like the other panels, with its note under the title.
- [ ] Tournament Fixtures Maker: with 6 teams choose Round robin and Twice, Three times and Four times: the round count is 10, 15 and 20, rounds are labelled First time, Second time, and every pair meets the chosen number of times; Print the fixture sheet: preview with Show the sheet here, then Print or save as PDF: every match has score boxes, the points table is at the bottom, the players page has blank lines (try 5 and 20) and typed names; with Print the scores I have entered on and off; Knockout with 6 teams: the team with a bye is not moved to the final before the other matches are picked.
- [ ] Print credit: on a Planner maker sheet, Print or save as PDF with the "Made with mydailyutils.in" switch on: a small grey line is at the bottom left of every page and does not cover the sheet; switch it off and print again: no line; reopen another printable tool: your choice is kept; the switch is off by default on Quotation, GST invoice, Rent receipt and Resume, and the line never shows on screen.
- [ ] Print file names: in Fixtures, type a tournament name and venue or dates, tap Print or save as PDF and choose Save as PDF: the suggested file name looks like fixtures_2026-11-28_12-00_inter_school_cup_city_ground; the same for Quotation (client and number), GST invoice (buyer and number), Rent receipt (tenant and months), Resume (your name), Planner, Meal planner, Price tags and the other printables. The page title goes back to normal after printing.

- Typing in the middle of a text box (menu card items with long lines, question paper, ID cards, Wi-Fi sign, handwriting video text): click inside a line, type a few letters; the cursor stays there and the rest of the line is not cut. Very long lines are shrunk on the sheet, not cut in the box.

- Explore tools menu: open it and compare with the home page. The same categories in the same order with the same tool counts, and no "More tools" group. Typing a name in its search box still finds sheets such as the menu card.

- Share button (needs a real phone): on a PDF tool, make a file; Save and Share sit side by side. Tap Share, choose WhatsApp, and check the file arrives with its name. Do the same in invitation maker, catalogue maker, flashcards, tambola, visiting card, passport photo, signature, stamp, QR, barcode, GIF, offer poster, screenshot redactor, settle-up picture and Document Studio. Closing the share sheet shows no error. On a desktop browser without file sharing the Share button is not shown.
- Calculator Print or save as PDF: the suggested file name is the calculator name with date and time. Same for settle-up, citations and the POS invoice.

- Calculators remember numbers: on EMI, SIP and FD change a field, leave the page and come back; the number is still there. Open a shared link; its numbers show and your remembered ones are not overwritten. Tap Start again twice: everything returns to the starting values and stays that way after a reload.
- Result picture: under a calculator, tap Save picture and open the image; check the title, your numbers, the result boxes, Indian digit grouping and the mydailyutils.in line. Share picture opens the share sheet on a phone.
- Try a sample PDF: on Merge, Split, Rotate, Compress, Organize and the other PDF tools a small link sits under the drop zone. Tap it: a made-up invoice PDF (two for Merge) is loaded and the tool works on it. The link is not on Unlock PDF, PDF table to Excel or picture drop zones.
- Image resizer form sizes at the top; EMI balance chart and payment schedule PDF (Save and Share); Organize PDF Drag bar reorder with the Undo bar. Test on a real phone: touch dragging, scrolling while dragging, share sheet.
- Page titles: tab title and view-source title match on a short-name tool (brand kept) and a long-name tool (brand left off).
- Tool text per tool: open many different tool pages (PDF, calculators, printables, Word and Excel makers, sports pages) directly by address and by clicking from the home page; steps, FAQs and article are shown with no raw keys; Network tab shows small files, not one large one.
- Camera on a phone: Background remover, Social image sizes, Bulk image tools and the catalogue product photos have a Take a photo button beside Choose picture.

## PDF library files and small fixes (2026-11-28)
- PDF.js support files are served from /pdfjs/<version>/ (copied by scripts/copy-pdfjs-assets.mjs). Measured in the app: a 4-page PDF drew each page in about 15 ms with them and about 1,000 ms without (standard fonts were missing).
- [ ] With a scanned PDF from an office scanner (often JBIG2) or a JPEG 2000 PDF: PDF to Images, Organize, Protect, Unlock, Grayscale and Redact all show the scan, not a blank page.
- [ ] On the live site, open DevTools > Network on /pdf-to-images, convert a PDF, and check there are no requests to cdn.jsdelivr.net.
- [ ] EMI Calculator FAQ "Does this include prepayment or rate changes?" describes Extra payments.
- [ ] Open a tournament schedule page with nothing saved, then check Application > Local storage: no mdu-fixtures key until you change something.

## Make PDF Fillable: automatic fields (2026-11-28)
Checked in the app with a generated two-page form: Find fields automatically found Name (underscores), Date of birth (dots), Phone and Signature (drawn lines), Married and Single (squares) and Address (an empty box, several lines) on each page, skipped the page border and a box with text inside, named page 2 fields "… p2", and saved 8 working fields; Fill PDF lists them and fills them.
- [ ] Try a real government or bank form made on a computer: most blanks are found; remove extras and draw what was missed.
- [ ] Draw a text box by hand on any PDF and save: it now saves (it used to fail with "Could not add the fields").
- [ ] A scanned form: the tool says nothing was found and suggests drawing by hand.

## Audio Cutter and Joiner rebuild (2026-11-28)
Checked in a browser harness with ffmpeg tones (440, 880 and 220 Hz, mixed 44.1 k mono, 48 k stereo and 22 k MP3): join order and frequencies unchanged, fade, cut-out mode (9.0 s minus 1.5 s gave 7.5 s), gap adds exactly 2 s, crossfade overlaps by the shorter half, Smaller file gives mono 22050 Hz with the 440 Hz tone intact, Trim silence found 1.9 s to 5.2 s in a file padded with 2 s of silence each side, handle drag, tap marker, Start here / End here, Apply and Undo, arrow-key nudge, typing 0:01.5, and the playhead appearing and clearing. 33 unit checks on the new `lib/more/audio.ts` functions pass.
- [ ] On a real phone, drag both handles with a finger; the page must still scroll up and down when you swipe on the wave.
- [ ] Play, stop, tap Start here: the start moves to where you stopped.
- [ ] Join two voice notes with Crossfade 1 s and listen: no click at the join.
- [ ] Save Smaller file and play it on the phone and in WhatsApp.
- [ ] Safari on iPhone: files decode, play and save.

## Tools upgrade round 2 (2026-11-28)
Checked in a browser harness: Image resizer outputs for 10, 20, 50, 100 and 300 KB targets all landed under the limit, with a 40 to 50 KB range and a 10 to 20 KB flat image reached by padding; Booklet page order for 8 pages and a 6-page file (4 sides, 2 sheets) pass 7 checks; Convert to black and white preview turns colour pixels grey, the cut-off options change the black pixel count in the right direction and the saved PDF is one A4 page; Fill PDF taps place text at the tapped spot (x 150.0, centred on the line), a drag does not add anything, a form field and a checkbox fill and flatten; Organize PDF delete, keep, move, undo, reset, an out-of-range error and adding three pages from a second PDF produced the order A2 A3 A4 B1 B2 B3 A1; Rent receipt for this financial year gave 12 receipts and, with a rise from October, a total of 1,89,000 with the right amount on each receipt; Freelance rate gave 1,604.17 an hour for the sample numbers and the GST note appeared only above 20 lakh; the notices, certificate and receipt book were rendered to PDF and looked at.
- [ ] On a phone, Fill PDF: tap a small box (use Zoom), swipe to scroll the page, drag a placed item.
- [ ] Organize PDF: type 2-4 and tap Delete these; add pages from a second PDF and download the result.
- [ ] Convert to black and white: change the cut-off and watch the preview; convert a scanned page.
- [ ] Rent receipt: tap This financial year, add a rent rise and a UPI reference, print to PDF and check the amounts.
- [ ] Society meeting notice and maintenance reminder: fill the boxes, switch on the extra sheet, print.
- [ ] Society maintenance receipt book: print one page at 100% and check the counterfoil lines up when cut.
- [ ] Bulk Certificate Maker: try Elegant, Royal and Corporate, change the lettering, switch the date on and off, and make a PDF of 3 names.
- [ ] Interval and circuit timer: tap Tabata and check the round names fill in, try each of the five screen looks on a phone (get ready, work, rest, last 3 seconds), and check the page opens with HIIT filled in, Start works straight away, and every other setting is under Show advanced options with the right values.
- [ ] Display Studio slideshow on a phone: start the show and check the buttons are at the top and nothing is hidden by Chrome's full-screen message at the bottom.
- [ ] Interval and circuit timer on a TV or monitor and a phone held sideways: the ring fills the screen without overlapping anything; tap anywhere to pause and tap again; check the plan bar under the summary matches the timer.
- [ ] Focus mode on a phone, on the interval timer: little space above and below the title; the ready timers wrap and the five looks sit in one row with no sideways scrolling.
- [ ] Interval and circuit timer on a computer: the five screen looks are a sensible size with the summary and Start button beside them; Show advanced options opens in two columns; the phone layout is unchanged.
- [ ] Interval and circuit timer on a computer: Show advanced options opens above the Start timer button, which stays at the bottom.
- [ ] Display tools (Spelling Bee, Menu Board, Notice Board, Routine, Daily Timings, Lucky Draw, Queue Token, Exam Hall, Scoreboard, Spinner Wheel, Seating Plan) on a phone and a computer: main choices visible, Show advanced options opens the rest already filled in, Start is below it, no sideways scrolling, and the display still works with the options closed.
- [ ] Photo Story Video Maker and Handwriting Video Maker on a phone and a computer: Show advanced options opens the rest already filled in, Make video is below it, no sideways scrolling, video still comes out the same with it closed.
- [ ] PDF Booklet Maker and PDF Bates Numbering on a phone: Show advanced options opens the rest already filled in, the main button is below it, and the result is the same with it closed; header and footer text still stamp when set under advanced.
- [ ] Watermark PDF and Add Page Numbers on a phone: load a PDF, Show advanced options opens the rest already filled in, the main button is below it, and the result is the same with it closed (including odd/even pages and skip first page).
- [ ] N-Up PDF, Resize PDF Page Size and Grayscale PDF on a phone: load a PDF, Show advanced options opens the rest already filled in, the main button is below it, and the result is the same with it closed (including black and white cut-off and the fit mode).
- [ ] Invitation Card Maker and QR Code Generator on a phone: Show advanced options opens the rest already filled in; a QR with a centre logo still scans (error correction goes to High) and the card fonts, size, decorations and border still apply.
- [ ] Printable Planner Maker and the PowerPoint makers on a phone: layout and ink options (planner) and font/agenda/answers (decks) open already filled in and still change the preview and the downloaded file.
- [ ] Globe, Chart Reveal, Region Map and Explainer video makers on a phone: Show advanced options opens the rest already filled in, the preview still reflects changes, and a made video is the same with it closed.
- [ ] Tournament pages (e.g. /round-robin-schedule-8-teams, /knockout-bracket-16-teams): the new sections (team-by-team schedule, how long it takes, if the top seeds win) read correctly and the page still loads fast.
- [ ] PDF Booklet Maker: the fold picture shows before a PDF is chosen and fits a phone; the new answers about A5 from A4, stapling and printing from Acrobat/Word/Chrome read correctly.
- [ ] /party-menu-planner-printable opens the Menu planner on Party menu: choose courses, type a party name, date and guests, type dishes one per line, turn on the who-is-bringing-it column and notes lines; the sheet stays on one page, prints and downloads as shown. The Party menu button on the weekly, daily and monthly menu pages goes to this address and keeps paper and style.
- [ ] Menu planners (weekly, daily, monthly, party) and the Planner Maker: type a heading and dishes, refresh the page, and they are still there; Reset clears them; the dates start from today after a refresh; in a private window the tool still works. The note under the preview says it is saved in this browser only.
- [ ] Menu planners and Planner Maker: the Clear saved button has an orange outline and sits with the Print buttons; one tap asks (Tap again to clear), a second tap clears the saved text and resets; it goes back to normal after a few seconds if not tapped again.
- [ ] Menu planners, Planner Maker, paper (graph/lined), record sheets and health sheets: Download PDF and Share include a small grey 'Made with mydailyutils.in' line at the bottom left when the tick box is on, and not when it is off; the line does not cover the content (check with a 5 mm margin).
- [ ] Resume builder: with the 'Made with' tick box on, the downloaded Word file ends with a small grey 'Made with mydailyutils.in' line; off, it does not.
- [ ] Paper maker: choose 2, 3 or 4 punch-hole guides; the grey rings with crosshairs are clearly visible in the preview on a phone and in the PDF, 12 mm from the binding edge.
- [ ] Paper maker: one "Binding and punch holes" choice (None, Margin only, 2, 3, 4 holes) with a one-line explanation under it; "Printing on both sides of the paper?" appears only when a margin is on, and then even pages have the margin and marks on the opposite edge.
- [ ] Paper maker: Page margins quick choice (Normal 12, Narrow 6, None edge to edge, Custom) sets all four sides; lined paper has a Margin line colour choice (soft red, bright red, blue, grey) shown in the preview, PDF and shared link; on a phone the preview box is exactly the paper size (no extra white at the sides).
- [ ] Paper maker preview: the white sheet has a soft shadow and no grey border lines around it (phone and desktop), with the note "Only the white sheet prints and exports" under it; printing is unchanged.
- [ ] Video makers (sequence, photo story, chart, explainer, caption, globe, app demo, handwriting, audio clip, region map): on a phone the preview keeps the same shape as the exported video for portrait (9:16), square and landscape sizes, with no stretching.
- [ ] Planner maker: the monthly calendar shows five designs as small previews (classic, modern band, minimal, photo space, with mini months) in the chosen colours and font; each prints correctly in portrait and landscape. The Notes area switch works on month, week, day and year pages. The weekly planner has an hourly grid in landscape (with the start, end and slot settings) and a note in portrait.
- [ ] Planner maker: weekly (modern band, day boxes, weekly focus), daily (modern, morning-afternoon-evening, checklist) and yearly (modern band, year grid) designs show as small previews and print correctly; the year grid and hourly grid need landscape and say so in portrait; ten Colours and font presets change the previews and the PDF in one tap.
- [ ] Planner maker and other printable makers: the Font choice lists Rounded modern, Elegant serif and Handwriting besides the three older fonts; picking one changes the preview, "Print this page" and the downloaded PDF (text drawn in that font, no empty boxes, accents such as é and ñ show); the font loads only when picked; Warm handwriting, Elegant rose and Clean ocean styles use them.
- [ ] Invitation card maker and price tag maker: type something, refresh the page, and the text and choices are still there (the invitation photo is not); the orange Start again / Clear saved button (two taps) removes them and a refresh then shows the defaults.
- [ ] Recipe card, menu card, math worksheet, timetable and cleaning checklists: type something, refresh, and it is still there; Reset clears it. Wifi password sign, ID card maker, receipt books, ledgers and health or pet sheets keep nothing after a refresh.
- [ ] EMI, FD, percentage, discount, running pace, cricket run rate, lorem ipsum and tambola ticket maker: change a number, refresh, and it is still there; the orange Clear saved button (tap twice) goes back to the examples. There is exactly one Clear saved button per tool.
- [ ] SIP, PPF, GST, CAGR, EPF, lumpsum, RD, simple and compound interest, inflation, margin and colour converter: change a number, refresh, and it is still there; Clear saved (tap twice) restores the examples. One Clear saved button per tool.
- [ ] "More options" / "Adjust everything" sections (paper maker, record sheets, care sheets, meal planner, workbooks, video and caption makers, bulk letter/certificate makers): the orange link opens and closes the settings, values typed inside are kept when closed, and nothing is cut off on a phone. Long labels are left-aligned, and the open state reads "Hide settings".

## Planner maker layout (2026-11-30)
Checked at 1366 x 768, 768 x 1024 and 375 x 812: the preview label stays below the header while scrolling (panel top 72 px, bottom 493 px of 768), Download and Print on one row, sections 1 and 2 open on desktop and all closed on tablet and phone with summaries, sections open and close, no sideways scroll.
- [ ] On your laptop, scroll the options: "Live preview · 297 × 210 mm" stays visible.
- [ ] On a phone: Share appears beside Download and Print and the row does not wrap.
- [ ] Download the PDF and print one page: unchanged from before.

- Planner follow-up (2026-11-30): at 320 px with page text at 130% there is no sideways scroll in any kind (it was 21 px); picking a kind on a phone scrolls to the live preview (panel top 65 px, header 57 px), on a desktop the page stays where it was; the two notes sit under the tool, not behind the sticky preview.
- [ ] On your phone with a large text size: no sideways scroll on the Monthly, Weekly, Daily and Year pages.

- Planner width and new designs (2026-11-30): at 1366 x 768 the options column is 688 px with sections in two columns and the preview 416 px; How to use, the questions, the article and Related tools are 1120 px wide like the tool, questions in two columns; at 375 px the layout is unchanged (preview first, only step 1 open, no sideways scroll). Month with goals, Habit tracker, Month as a list, Week with habits and Daily to-do lists checked in the preview in portrait. The mini-months design printed the typed title twice (once over the mini calendars); now once.
- [ ] On your laptop: the options fit beside the preview with little scrolling; the "Live preview" pill is easy to spot.
- [ ] Print or download Habit tracker and Month with goals in portrait and landscape; the day squares are big enough to tick with a pen.
- [ ] Week with habits and Daily to-do lists: print a week and check the boxes and lines are easy to write in.
- [ ] Other wide tools (for example the paper maker): How to use and the questions line up with the tool and read well in two columns.

- Planner full screen and compact options (2026-11-30): at 1366 x 768 the options end at 1168 px instead of 1250 (Colour, font and lines 342 px instead of 571); Full screen opens a dialog with the page 492 x 696 px, focus on Close, page scroll locked; Esc closes it and unlocks scrolling. At 375 px the page is 351 px wide in the dialog and there is no sideways scroll.
- [ ] Planner on a laptop and a phone: tap Full screen, flip pages with the arrows (and the arrow keys on a laptop), press Esc or Close; you are back where you were.
- Planner equal sections and Good to know (2026-11-30): at 1366 x 768 Dates and Colour, font and lines are both 342 px; closing Colour makes it 59 px and Dates goes back to 301 px. The Good to know box is 1120 px wide with four notes in two columns; at 375 px it is 343 px wide with no sideways scroll.
- [ ] On your laptop: sections 2 and 3 end at the same line on Monthly, Weekly, Daily and Year.
- [ ] Under the tool there is one Good to know box (saving, printing, holidays, languages) and no other loose notes.

- Preview on small phones (2026-12-01): at 328 px with page text at 130% and 3 months, nothing in the preview panel is cut (Download, Print and the page size all fit), the pager and Full screen sit on the line under "Live preview", and there is no sideways scroll; at 375 px the label row is one line (32 px); at 1366 x 768 the label row is one line and the panel is 696 px tall. Focus mode and Download are the same orange.
- [ ] On your phone with large text: make 3 months; the Download button reads "Download", Print is not cut, and the arrows and Full screen do not cover the Live preview label.
- [ ] The white preview panel and the green "Live preview" label look right next to the options.
- Planner alignment sweep (2026-12-01): Monthly, Weekly, Daily and Year at 328 px with 130% text and at 1366 x 768, every section open: no text cut in the tool, no sideways scroll, design names start on one line in every row, sections 2 and 3 the same height, the preview panel 692 px (fits 696).
- [ ] On your phone: design names are not cut, the Year grid thumbnail lines up with the others, and Week starts on and Language are not cut.
- [ ] On a phone, Download on its own row shows "Download PDF" and "3 pages"; Clear saved is an outlined button like Print, turns orange on the first tap and clears on the second.
- Colour and font buttons (2026-12-01): planner section 3 is round colour buttons, six font buttons (each in its own style) and Thin / Normal / Thick; no button text is cut at 1366 px or at 328 px with 130% text; choosing Handwriting marks it and changes the preview. The same picker is used by the paper maker, meal planner, care sheets and record sheets.
- [ ] Paper maker, meal planner, care sheets and record sheets: the Font buttons work and nothing overlaps.
- [ ] Paper maker, Meal planner, Care sheets and Record sheets: Font is now a drop-down and the colour swatches are a little smaller; picking each still changes the preview and the PDF.
- [ ] Planner pages: the guide (steps, questions), the article and the related tools look exactly like on the other tools (same width, one column, white cards). Under the planner the small notes are plain grey lines plus the amber holiday note, with no "Good to know" box.
- [ ] Planner preview panel: same light grey panel and plain "Live preview" label as the paper maker and meal planner (no white card, no green label).
- [ ] Meal planner bottom: same as the paper maker and care sheets: plain Reset button (clears saved choices), one grey print line, and one amber note that also says choices are kept in this browser only. No orange Clear saved button.
- Planner look restored (2026-12-01): at 1366 x 768 on /printable-calendar-maker the Live preview label is green, the preview panel white, Good to know is a box with 4 notes, and the guide is 1120 px like the tool; /long-division-for-kids keeps its 768 px guide.
- [ ] Calendar, planner and daily pages: green Live preview, white panel, Good to know box, How to use and questions as wide as the tool; other tools unchanged.
- Planner full-width sections (2026-12-01): at 1366 x 768 every section is 688 px wide; Dates is one row (155 px calendar, 144 px week and day); no text cut at 1366 px or at 328 px with 130% text, no sideways scroll.
- [ ] Calendar, planner and daily pages on a laptop: sections one below the other, Dates in one row, colours in one row with Font and Lines side by side.
- Planner Good to know folded (2026-12-01): closed it is one 46 px line under Page and layout (75 px at 328 px with 130% text), open it lists the 4 notes; the label beside Live preview reads "A4 portrait" or "A4 landscape".
- [ ] Calendar page: Good to know opens and closes; Live preview shows the paper in words.
- Calendar look on every maker (2026-12-01): calendar, graph and Cornell paper, weekly and party menus, medicine chart, emergency card, staff attendance, certificate of achievement, flashcards and bulk certificates checked at 1366 x 768 and at 328 px with 130% text: sections 688 px wide one below the other, green Live preview, Good to know folded in the options, Start again, guide 1120 px, no text cut, no sideways scroll, preview panel within the window.
- [ ] Open a paper page, a menu, a health sheet, a record sheet, flashcards and bulk certificates on a laptop and a phone: same look as the calendar maker; Download, Print, Full screen and Start again work.
- Remaining printable makers (2026-12-01): price tags, visiting card, invitation card, tambola tickets, bulk QR and product catalogue checked at 1366 x 768 and at 328 px with 130% text: options one below the other at 688 px, preview on the right with Live preview, Start again, Good to know folded, guide 1120 px, no sideways scroll, no button label cut.
- [ ] Price tags: paste products, flip sheets, Print or save as PDF prints every sheet on its own A4 page.
- [ ] Visiting card, invitation and catalogue: Full screen shows the card or page; downloads unchanged.
- [ ] Tambola: New tickets changes the numbers; the Number caller tab still works.
- [ ] Bulk QR: Download ZIP and Print labelled sheet print every code, not only those in view.
- Icon buttons and related tools (2026-12-01): Print and Share are 44 px icons beside Download on every maker; Download PDF with its page count is not cut at 375 px or at 328 px with 130% text; the flashcard maker prints the page shown; daily, monthly and party menu pages list related tools (the weekly meal planner and the other menus first).
- [ ] On a phone: Download shows its page count; Print and Share icons work. Flashcards: Print prints the page shown. Daily, monthly and party menu pages: Related tools at the bottom.
- Certificates merged and Display Studio trial (2026-12-02): sports winner page opens on its starter with gold corners; all 13 designs drawn side by side with a name; Start again keeps the page's starter. Display Studio with three slides at 1366 x 768: sections 688 px, preview 416 px with Start show · 3 slides; clock appears in the preview when ticked; Start show opens the player and closing returns to the options; 328 px with 130% text: nothing cut, no sideways scroll.
- [ ] Certificate pages (achievement, participation, appreciation, completion, sports winner, attendance, employee, best student) and the bulk certificate maker: each opens on its own starter; logo, event line, blank certificates, PDF and zip work.
- [ ] Display Studio: add PDFs and pictures, reorder, tick Show, captions and seconds; the preview follows; Start show plays them.
- Display Studio rows and width (2026-12-02): 1366 x 768, 375 px and 328 px with 130% text: no control past the edge of a slide row, no sideways scroll; the upload area and guide are 1120 px on a laptop with or without slides; the eye button and Full screen open the slide full screen and Esc closes it.
- [ ] Display tools (menu board, notice board, timings, routine, interval timer, exam hall, queue token, spelling bee, spinner wheel, lucky draw, scoreboard, seating plan, classroom quiz): options numbered on the left, Screen preview on the right follows each change (theme, rows, words, names); the pager steps through the slides or questions; the main button opens the big screen as before; Start again / Reset scores / Clear ask for a second tap; on a phone the preview comes first and only step 1 is open; Good to know is folded at the end.
- [ ] Developer tools family (3 Dec): json-formatter, json-viewer, json-to-csv-converter, base64-tool, url-encoder-decoder, timestamp-converter, uuid-generator, color-converter, password-generator and lorem-ipsum-generator are on the wide page (1120 px on a laptop, guide as wide) with numbered sections on the left and a sticky result panel on the right; each opens with a working example; the JSON formatter and Base64 update as you type; a JSON mistake shows its line and column and the Fix button removes comments and trailing commas; the JSON viewer and JSON to CSV start in the same white card as the PDF tools with "No file handy? Try a sample JSON"; no green banners; on a phone the input comes first and nothing is cut at 328 px with 130% text.
- [ ] Display tools family (3 Dec): with this site's data cleared, every display tool opens on a ready example and Show on screen / Start works at once; Start again under the preview needs two taps and brings the example back. Screen colour shows 8 light and 11 dark swatches; light screens have dark words on the big screen and in the preview. Size on the screen (Words, Pictures, Timer) changes the preview and the big screen; the routine starts with large pictures and small words and timer, picture on the left on a landscape screen, nothing cut at 1366 x 768. Menu board: 12 ready boards as mini pictures; List, Two columns and Picture cards; emoji icons; background picture faded behind; six picture cards fit a 1366 x 768 screen. Display Studio: "Added N slides" is a grey line in the playlist, no green banner.
- [ ] Display Studio on a phone: add slides; each row shows Show, preview, arrows, seconds and caption without being cut; the eye opens the slide full screen.
- [ ] Seating plan: change Seats in each row and the plan and swap grid redo themselves at once (no button). Add, remove or fix the spelling of a name: seats already swapped stay put and a fixed name keeps its seat. Changing Order rebuilds the plan; Make a new plan mixes everyone up again.
- [ ] Seating plan: clear the names and refresh, the names box stays empty and a "Fill with sample names" button shows under it; tapping it fills the 16 sample names and the plan appears. The button disappears once there are names.
- [ ] Audio cutter and joiner: the File type choice shows each type with its size (WAV, M4A, Opus (OGG), FLAC, iPhone ringtone M4R). Save each: the file plays, the name ends .wav / .m4a / .ogg / .flac / .m4r, and the size is close to the one shown. A browser without an encoder (some Firefox or older ones) hides M4A, Opus and M4R but always keeps WAV and FLAC. A ringtone part longer than 40 seconds shows the red note and will not save. Quality (Smaller file) makes M4A and Opus clearly smaller.

## Audio toolkit (18 separate pages)

Needs `pnpm add @breezystack/lamejs` first (MP3). Use a 20-second MP3 and a short MP4 with sound.

- [ ] Audio converter (/audio-converter): saves MP3, M4A, Opus, FLAC and WAV; each plays; the size shown first is close to the saved size; types the browser cannot make are not offered.
- [ ] Compress audio (/compress-audio): choosing 1, 2, 5, 10, 16 or 25 MB gives a file under that size; the note says the quality used; a file already small says so; a long file asking for under 24 kbps warns.
- [ ] Extract audio from video (/extract-audio-from-video) and Video to MP3 (/video-to-mp3-converter): an MP4 and a MOV give the right length of sound; a video with no sound shows the error; the video is not changed.
- [ ] Audio speed changer: 1.5x with Keep the pitch gives a file 2/3 as long with the same voice pitch; unticked gives a higher voice; 0.5x doubles the length; the sample plays 15 seconds from the middle.
- [ ] Audio pitch changer: +12 notes is one octave up with the same length; Keep the same length unticked also shortens the file.
- [ ] Reverse audio, Audio looper (4 repeats with a Short join is about 4 x length minus 3 joins; no click at the join), Volume booster (+12 dB with soft peaks is louder and does not crackle), Bass booster, Equalizer (presets move the sliders; moving a slider clears the preset), Echo and Reverb (file is a little longer; sample plays).
- [ ] MP3 bitrate changer: 64 to 320 kbps; the saved size matches the size shown.
- [ ] Voice recorder: allow the microphone; Pause and Carry on keep one recording; Stop shows Polish it; a music file plays under the voice and fades out; the blocked-microphone message shows when blocked.
- [ ] Online metronome (tempo 30 to 240, 2 to 7 beats, accent), White noise generator (1 to 30 minutes, exact length), Binaural beats generator (left and right tones differ by the beat): each plays in the preview and saves.
- [ ] Every page: Start with another file clears everything; Listen first is not shown for the converter, compress, extract, video to MP3 and bitrate pages.
- [ ] Audio cutter zoom and parts: Zoom to selection fills the wave with the chosen part and Move along the wave scrolls; handles outside the view are hidden; Add this part to the list gives numbered coloured bands; tick, play, change, reorder and remove work; the saved length equals the ticked parts plus the gaps; in Cut the part out mode all ticked parts are removed.
- [ ] Audio cutter listening: with two files, Play everything names the file being played; Play selection plays only the handles' part; Play my parts says 'part 2 of 3, ... file 2' and highlights that row and band; each file row has Play and Show; the same button stops; zoomed in, the view follows the playing line.

## Audio and video tools: wide layout (2026-12-02)

- [ ] All 38 audio and video pages are on the wide page (about 1120 px on a laptop, How to use and questions as wide). Tools with something to see or hear have a sticky panel on the right: Live preview (video makers, generators), Your result (audio cutter, voice cleaner), Your video (video compressor), Blur preview, Recorder (screen, whiteboard, voice recorder) or Camera (teleprompter). The panel stays in view while the options scroll.
- [ ] Options are numbered sections that open and close; no section title shows its number twice (for example "1 Your words", not "1 1. Your words"). Small print (credit, tip, what is not saved) is in one closed "Good to know" line at the end of the options. Every page has Start again, which needs a second tap.
- [ ] Audio file tools (speed, pitch, looper, volume, bass, equalizer, echo, reverb, reverse, converter, compress, extract, bitrate) and the audio cutter start in the white upload card with "No file handy? Try a sample tune". With the sample loaded, the speed, pitch and effect pages play a 15-second sample that changes by itself about a third of a second after a slider moves, and keeps playing; Original switches to the untouched sound.
- [ ] Audio cutter: the result panel shows Keeping 0:12.0 of 0:12.0, Play the result, the size and Cut audio; after a change the saved result shows as out of date instead of disappearing.
- [ ] White noise, binaural beats and metronome play a 30-second preview on repeat that changes with each choice; Make the file saves the full length.
- [ ] Chart, handwriting, sequence and region map video makers open on the finished frame; Play starts from the beginning. The saved video is under "Watch the saved video" so the panel stays short.
- [ ] Phone (375 px): the video makers and caption pages show the preview first, the audio generators show the options first and the preview after them; nothing is cut off and there is no sideways scroll.
- [ ] Audio cutter with the sample tune and Smaller file: MP3, M4A, Opus, FLAC, WAV and iPhone ringtone all save (MP3 and M4A used to fail with "Could not make the audio file"). Where the browser cannot make 64 kbps AAC (Chrome on Windows), M4A uses the nearest bitrate it can, and the size shown before saving matches the saved file.
- [ ] Every video preview (chart, handwriting, globe, sequence, explainer, region map, photo story, audio clip, app demo, before and after, tap and speak captions) has the same play row: a round orange play or pause icon, the time slider and the time in seconds. No preview has an orange "Play" text button. The voice cleaner's Play original and Play cleaned are matching white buttons with an icon, and the screen recorder's Start recording looks like every other main button.

## PDF tools: result panel on the right (2026-12-02)

- [ ] Compress, Protect, Unlock, Sanitize, Flatten, Extract text, Extract images, Grayscale, Sample PDF, PDF table to Excel and WhatsApp chat to PDF are on the wide page. Before a file is chosen the white upload card looks as before. After choosing a file, the file bar and settings are on the left and the green result boxes, the main button, Save and start over stay together in a sticky panel on the right (Your result, or Live preview for Grayscale and WhatsApp chat).
- [ ] Nothing else changed: the same buttons, messages, saved file names and sizes as before (checked before and after on a 4-page test PDF; every saved file had the same size). A wrong password on Unlock and a wrong file type on Sanitize show the same errors.
- [ ] PDF table to Excel shows "Your table shows here once the PDF is read." in the panel until a table is read; More options still starts closed.
- [ ] Phone (375 px): settings first, then the panel; no sideways scroll.
- [ ] In every PDF tool the green save banner sits below the main button (Sample PDF had it above; Compress, Sanitize, Add page numbers, Crop, Delete pages, Images to PDF, N-up, Rotate, Split and Watermark had it above the Re-… with new settings button after a change).
- [ ] Grayscale, Extract images, Booklet, Resize page size, Compare, Redact, Fill, Make fillable, Smart split, Bates numbering, Sign and Document scanner start inside the same large card as Compress (they showed a bare upload box on the page background).
- [ ] The rest of the PDF tools use the same layout: Merge, Split, Rotate, Organize, Delete pages, Crop, Add page numbers, Watermark, N-up, Images to PDF, PDF to images, Sign, Redact, Fill, Make fillable, Smart split, Bates numbering, Booklet, Resize page size, Document scanner and Scan to searchable PDF. After choosing a file, settings and page grids are on the left and the main button, the green Save banner (below the button) and start over are in the right panel. Saved files are the same as before (checked before and after on a 4-page test PDF and a PNG).
- [ ] PDF table to Excel and WhatsApp chat to PDF start in the same white card as the other PDF tools; the starters appear after the file or chat loads and still change the result.
- [ ] On a laptop the right panel of the PDF tools is narrower (about 320 px) and the options column wider; the Save banner and file name still fit. Grayscale, WhatsApp chat, PDF table, Extract text and Extract images keep the wider panel.
- [ ] Organize, Sign, Redact, Fill, Make fillable and Document scanner (Clean up page) have a Full screen button beside the section title: the pages fill the window, placing, drawing and dragging still work, and Close full screen or Escape goes back.
- [ ] Whiteboard recorder face bubble: tick Show my face in a bubble; a dashed circle shows the corner; Start recording asks for the camera; the saved video shows the face in that corner with the drawing and voice; a blocked camera shows the message and nothing records; the camera light goes off after Stop.
- [ ] Whiteboard full screen: Start recording fills the screen (real full screen on computers and Android, a page-sized cover on iPhone); the bar has Stop, Pause, timer, Pens and Exit; Pens shows colours, eraser and undo; Esc keeps recording in the normal view and Go full screen returns; Stop shows the normal page with the video; turning the option off keeps the old layout; blocked microphone or camera leaves full screen.
- [ ] Whiteboard teaching tools: Box, Circle, Triangle, Line and Arrow draw clean shapes (Fill tints them); Text places typed words with the maths symbol buttons; each Teaching aid appears where you tap and the clock/fraction pick changes it; Laser pointer leaves a red trail that fades and is not kept; New page, the arrows and Delete page work and the video shows the page you are on; Add a picture shows it behind your drawing; the full screen pen fold-out has the same tools; the eraser still erases.
- [ ] Printable calendar maker: under Date numbers change size, colour, bold, position and the circle/box shape and the preview follows; Week numbers and Moon phases show (full moon 22 Mar 2027); each colourful design (Reading log, Retro arcade, Boho rainbow, Forest friends, Sunny day, Editorial, Recipe month, Bold quote, Blossom) looks right on a phone and prints; Notes off hides the footer; Three months, Two weeks and Two-page week make the right number of pages; Year at a glance with Year starts in June shows 2027–28.
- [ ] Calendar colourful templates (Ocean voyage, Night sky, Sunset arches, Garden, Candy pop, Bold mono, Coffee break, Fitness, Lavender): each looks right in both Portrait and Landscape (artwork and notes on the left, the month on the right on landscape), keeps your number size/colour/shape, and Notes off hides the lists.
- [ ] Calendar maker sharing: pick Garden and Add a photo (it fills the picture area, also in the PDF); the picture button saves a PNG that looks like the preview; Phone screen size makes an upright wallpaper-shaped page; Copy link then open it in a new tab: same design, colours and numbers (no photo); the photo is gone after a refresh.
- [ ] Calendar marked dates and days off: add a date with a label and colour and it prints in its box (bar and label; ranges show a bar on every day); import a .ics file from your phone calendar (repeating birthdays appear in the next two years); Add India national days adds seven; Remove and Remove all work; the marks are gone after a refresh; Days off: tap Fri and Sat and only those are shaded; each Quick start sets a sensible design and keeps your colours and title.
- [ ] Calendar year pack and binding: the Year pack quick start gives a cover, 12 months and a year page; with a photo it fills the cover; Binding Left leaves a wider left margin with two small hole marks (Top: a row of marks along the top); A5 portrait with Two pages on one sheet downloads A4 landscape sheets with two pages and a cut line, and the page count is half.
- [ ] Action bar on mobile: in any page maker at 360 px, Download PDF (with the page count) fills its own row and Print, Share and the other small buttons share an equal row beneath; at tablet width and up they sit in one row.
- [ ] Calendar year pack and binding: the Year pack design gives a cover, 12 months and a year page; with a photo it fills the cover; Binding Left leaves a wider left margin with two small hole marks (Top: a row of marks along the top); A5 portrait with Two pages on one sheet downloads A4 landscape sheets with two pages and a cut line, and the page count is half.
- [ ] Calendar designs: there is no separate Quick start row. The Design grid holds the plain designs and the ready-made ones named by what they do (School term, Exam month, Shift roster, Wall calendar, Year pack; Study timetable, Busy day, School year, Financial year). Exactly one tile is highlighted at a time; picking a ready-made one sets its options, and picking a plain design after it keeps your other choices.
- [ ] Calendar year page, Year grid design: the preview and the PDF show all twelve months side by side with dates 1 to 31 down, in portrait (short month names) and in landscape. Week, Hourly grid: choosing it turns the page to landscape.
- [ ] Calendar marked dates that overlap: mark 1 to 3 Dec as A in green and 1 to 10 Dec as B in red. Days 1 to 3 show a green bar and a red bar, days 4 to 10 only red; captions A and B are in their own colours. In the list design the stripes sit side by side beside the date. The same in a colourful template.
- [ ] Sequence Diagram Video, face bubble: under Voice, turn on Show my face in a bubble, tap Record voice and tap through, allow the camera; you see yourself in the bubble in the preview while tapping. After Finish, play the preview: the bubble moves with the voice. Make video: the bubble is in the file in the chosen corner, size and shape, and disappears if the voice is shorter than the video. Block the camera: a message appears and only the voice is recorded. Remove voice also removes the camera clip. Nothing is saved to the browser except the bubble choices.
- [ ] Sports, fitness and kids width (4 Dec): at desktop width every sports and fitness page (court size guide and the per-sport court pages, cricket scorer, quick scoreboard, match score keeper, fixtures, run rate, exercise library, workout planner, weekly plans, workout log, one-rep max, running pace, BMI) and the Solar system explorer use the same wide page as the PDF and maker tools, with How to use and the questions at the same width; the kids lessons keep their layout and their guide is now as wide as the tool. Nothing else changes: same fields, buttons, results and saved files; no sideways scroll at 375 px.
- [ ] Kids lessons and Money Shop layout (4 Dec): on a laptop, addition, subtraction, long multiplication and long division sit in one white card across the page: the sum and board in a framed panel on the left with the step dots under it, and on the right Watch / You try, the example sums, an orange step panel and My own numbers, with both columns ending at the same line (also in You try). Money Shop Pay and Give change show the level chips, Question x of 5 · Score and a progress bar that fills as you answer; the customer is on the left and the money on the right at the same height; My shop keeps the basket in view while you scroll the shelf. On a phone the order is unchanged. Playing, checking answers and scoring work as before.
- [ ] Word, Excel and PowerPoint layout (4 Dec): every Word letter and template maker, every Excel maker and every PowerPoint maker is on the wide page like the printables. On a laptop the numbered sections are all open on the left (More options and the invoice item and customer lists stay closed) and on the right a sticky Live preview shows the page, the sheets (with sheet tabs) or the slides, with Make Word file / Download the Excel file / Make PowerPoint file, the green Save banner below it and Start again. On a phone the preview comes first and scrolls inside a short box, then the sections: only the first one (plus Your details in the letters, Slides in PowerPoint and Your business in the invoice) is open, the rest show their number and a summary. Small print is in one folded Good to know. The saved files are the same as before.
- [ ] Phone summaries (4 Dec): at 375 px open the explainer, globe, sequence, region map, photo story, handwriting, app demo, audio clip, before and after, caption, screen recorder, teleprompter, burn subtitles, blur, compressor and voice cleaner tools. Every closed step shows its number and a grey line under the title (for example Clean · Automatic · Normal, 9:16 Reel, Short · 1080p, or Not added yet); add a voice or a file and the line changes. Workout planner: open Add exercises on a phone; long names end in … and nothing goes past the right edge.
- [ ] Student and writing tools layout (4 Dec): on a laptop, GPA, final grade, study planner, citation generator, word counter and case converter show numbered sections on the left and a Live result (or Your plan / Your citation) panel on the right that stays in view while scrolling; Good to know is a folded line under the sections. GPA: switching modes keeps focus on the mode button and each mode keeps what you typed. Report card: the page preview, Make the report cards, the saved file, the CSV button and Start again are in the right panel. OMR scanner: steps 1 to 5 on the left (sheet preview and Save PDF in step 2), the marks summary, Save the marks and Start again on the right. Same results and files as before; on a phone the result comes after the inputs.

## Designed Word templates and the Trip Planner (2026-12-04)

- Per-tool designs: sample files for each Word tool in its starting design, and for the framed, side-column, masthead and band covers with a logo, opened in Microsoft Word on A4 and Letter and exported to PDF. A framed title page that pushed a blank first page was made shorter (620 pt) and now fits both sizes.
- Checked by script: the 21 existing Word tools make the same files as before the writer change (576 combinations of tool, starter and design, compared part by part). Files with the new designs and the trip planner (with and without photos) opened in Microsoft Word and were exported to PDF: the poster and masthead covers, page colour, photos, badges, budget and footer credit look as in the preview.
- Checked at 1440 x 900: the page is 1120 wide, the panel stays inside the window after Make Word file. At 375: preview first, Your trip and Day by day open, the other four closed with a summary, no sideways scroll. A test picture of 1200 x 600 was cut to 960 x 720 and shown in the day and the preview.
- [ ] Trip planner: each starting point (Beach holiday, Hill station, Work trip, Blank) fills the days and the packing list; Blank turns on writing lines.
- [ ] Change the first day: every badge shows the new weekday and date; the end date under the field moves.
- [ ] Change Number of days to 8, then back to 5: days 1 to 5 keep what you typed.
- [ ] Add a photo on a phone (camera or gallery) to two days; both show in the preview and in the Word file; Remove photo takes it out.
- [ ] Packing list buttons add only items that are not there yet. Budget shows the total and the amount for each traveller.
- [ ] Open the .docx in Word, Google Docs and WPS: days never split over two pages, the Made with line is at the bottom of the page (or gone when the switch is off).
- [ ] Any Word tool: Layout shows 8 sketches drawn in the chosen colours, Colours shows 22 schemes, and Warm paper page colours the page. Any layout works with any colours (for example Framed with Ocean, Side column with Maroon and gold), in the preview and the Word file. The closed step shows Layout · Colours. Trip Planner shows only Colours and the paper tick.
- [x] Checked by script: the 22 older design names give exactly the same settings through the new layout and colours code, so the starting looks make the same files.

## More PowerPoint designs (2026-12-04)

- Checked: the 12 older designs make the same .pptx files as before (every part compared). The 10 new designs opened in Microsoft PowerPoint and were exported as pictures: title, section, agenda, table and closing slides; words stay clear of the corner circle, side panel and stacked blocks.
- Checked at 1440 and 375: 22 cards, each a small title slide with the deck title, no sideways scroll.
- [ ] Each new design (Coral Corner, Indigo Night, Lavender, Corporate Stack, Ink on Paper, Mint Panel, Berry Night, Desert Sand, Ocean Band, Lime on Charcoal) in the preview matches the file in PowerPoint, Google Slides and Keynote.
- [ ] Type a new title: every card in the picker shows it.
- [ ] A long title on a Coral Corner, Mint Panel or Corporate Stack title slide wraps before the shapes on the right.
- [ ] Each tool opens in its own design: cover letter Columnist, resignation Heritage, leave Sky blue, minutes Warm paper, notice Board; the 16 long templates each start in a different one (proposal Navy and gold, report Warm paper, business plan Midnight and so on). Start again returns to that design.
- [ ] Cover letter: add a photo and key skills; in Columnist the photo, name, job, phone, email, address and skills are in the left column; in Classic a Key skills line comes before the sign-off.
- [ ] Resignation: the key dates box shows both dates with weekdays and the days of notice; Leave out removes it; handover lines show as a list.
- [ ] Leave: the summary box counts the Sundays inside the leave; one day of leave shows one date.
- [ ] Minutes: set statuses; the Status column appears in colour; with no status set the table has three columns. Decisions are in a shaded box with ticks.
- [ ] Notice: add a logo; in Board or Heritage the notice is inside a frame with the reference left and the date right; each reply slip choice adds the right slip under a dashed line.
- [ ] Long templates: add a logo; it shows on the title page in every cover style, and above the title when the title page is off. A4 and Letter: the title page never pushes onto a second page.

## Full screen for long previews (2026-12-04)

- Checked by script at 1440 x 900 on all 48 Word, Excel and PowerPoint pages: the Full screen button shows beside Live preview, the dialog opens with Close on top of everything (not under the site header) and focused, Esc closes it, scrolling is unlocked and focus returns to the button. No sideways scroll.
- [ ] Word maker on a laptop and a phone: tap Full screen beside Live preview; the page is large, Close is at the top right; Close and Esc both go back.
- [ ] PowerPoint maker: Full screen shows every slide one under the other.
- [ ] Excel maker: Full screen shows the sheet with its tabs; switching tabs works inside it.
- [ ] WhatsApp chat to PDF (after loading the sample) and Grayscale PDF (after choosing a PDF): Full screen shows the page as drawn.
- [ ] PDF table to Excel and JSON to CSV: Full screen shows the table with more rows.

## Search wording and sample notices (2026-12-04)

- Checked: every new description is 160 characters or fewer; the browser tab title and description of the meeting notice page show the new wording; the Hindi sample opens and reads correctly at 536 px; the sample text is in the pre-rendered build; check-page-text passes (no society page pair near the limit).
- [ ] Kho kho, kabaddi, squash, knockout 6 to 16, audio cutter and joiner, planner maker, office circular, meeting notice, society notice, maintenance reminder and water notice: the tab title and the line under the heading show the new wording.
- [ ] Kho kho and kabaddi: the diagonal question gives 31.38 m (102 ft 11.6 in) and 16.40, 14.42 and 13.60 m.
- [ ] Meeting notice page: the article has the annual meeting sample, the special meeting sample, the usual agenda and the Hindi sample; the two new questions are above the privacy question.
- [ ] Society notice, maintenance reminder, office circular and water notice pages: each sample reads well and can be pasted into the notice text box; Hindi letters pasted into the printable come out as question marks in the PDF, which is why the page says to use the Hindi wording elsewhere.

## Search wording: booklet and fill PDF (2026-12-04)

- Checked: the three pages show the new tab title and heading, and the new article sections and questions are on each page; descriptions are 160 characters or fewer; check-page-text passes.
- [ ] Home search: booklet creator finds PDF Booklet Maker, fill out pdf online finds Fill PDF, typable pdf finds Make PDF Fillable.
- [ ] Fill PDF: the question about changing answers matches the Lock the filled fields into the page switch (on at the start).
- [ ] Booklet maker: the sheet order example (16 and 1 on the first front, 2 and 15 on its back) matches the page list for a 16-page PDF.
- [ ] PowerPoint makers, Present: tap Present beside Make PowerPoint file. In the box, press a clicker/pen button: the key shows and says next, back or not used. Turn on Move to the next slide by itself with 3 seconds: the thin bar fills and the slide changes; B pauses it on a black screen; Start again after the last slide loops. Page Down/Space/arrows move, Home/End jump, L shows a red pointer dot, F is full screen, tap the right side to go on and the left third to go back, swipe on a phone, Esc exits. Check one dark design and one with a table.
- [ ] Product Comparison Video Maker (/product-comparison-video-maker): on a phone and a laptop: Try an example shows a preview with two phones, the label between them, values at each phone and a note under Screen size; each starter replaces the rows but keeps values for a row with the same name; 2, 3 and 4 products all fit; Battery marks the higher value and Price the lower, equal values both marked; a row with no name and no values is skipped; the final table and score can be switched off; Remove a plain background works on a photo with a plain wall and keeps the photo with a message when little is left; Make the video needs a photo for every product; reload keeps names and rows but not photos; Start again clears everything.
- [ ] Then vs Now Video Maker (/then-and-now-video-maker): Try an example shows two pictures with dates and “5 months later”-style gap; adding a video clip works and Start at/End at trim it; a bad trim blocks Make; side by side and one after another both preview; with quotes switched on a missing source blocks Make; Play in the preview plays the chosen clip's sound and the music; a long clip (several minutes) makes a video with a progress bar and time left and Cancel works; the saved video has the clip's sound; nothing is kept after a reload; Start again clears everything.
- [ ] Lecture Video to Notes PDF (/lecture-video-to-notes-pdf): choose a video, the preview shows the picture with the kept area; crop presets and sliders; Look through the video shows progress and Stop keeps what was found; Slides keeps one finished picture per slide, Whiteboard keeps the picture before a wipe; delete, move and Add this picture work; 1, 2, 3 with note lines and 6 per page, times and heading appear; Start again clears; nothing is saved after reload.
- [ ] Name tracing (/name-tracing-worksheet-printable): one page per name; reload keeps size and rows but not the names.
- [ ] Pre-writing patterns (/pre-writing-practice-sheet-printable): mix and single strokes, three row heights, pages, name and date lines.
- [ ] Tracing sheet (/handwriting-tracing-sheet-printable) has only rows, size, rows style and name lines. OLD: a class list gives one page per child with the name traced; reload keeps the rows but not the names; pre-writing patterns appear at the top (every child's page with a class list, first page otherwise); without a class list the rows work as before.
- [ ] Display & Presentation with PowerPoint (/display-studio): add a .pptx and each slide appears with its text, bullets, pictures, shapes and table close to the original; a deck with a chart shows a grey box and the notice says so; a hidden slide is added switched off; an old .ppt gives a clear message to save as .pptx; Start show with a timer and with arrow keys works; the PowerPoint maker pages show the line linking to Display & Presentation; the PowerPoint category page shows the new first task, FAQ and section.

### MyDailyUtilsDesk

Not run: `tsc`, `vite build`, browser.

- [ ] /my-daily-utils-desk opens with the header (name, last backup, Export, Share backup, Import, Set a PIN), the tab row (Notes active; My Tools, My Links and Widgets marked Soon) and the six "Add a note" buttons.
- [ ] Add one note of each kind. Type in each: it is still there after a refresh. The new note appears first.
- [ ] To-do and shopping lists: ticking moves the item down and the "x of y done" count changes; Enter in the "Add an item" box adds a row; the quantity box is on shopping lists only.
- [ ] Numbers note: amounts add up in the Total; a Reminder shows Today, Tomorrow, In n days or n days late (red).
- [ ] Colour dots, Pin (pinned notes show first), Move earlier/later, Archive (Archived button lists them, Restore brings one back, Delete asks "Tap again"), and Search finds text in titles, bodies and list items.
- [ ] Export downloads my-daily-utils-desk_<date>.json and the header then says Last backup today. Import the file on an empty desk: the notes come back. Import again on a desk with notes: choose Add (no duplicates) or Replace (asks "Tap again"). A random .json file shows a plain error.
- [ ] Set a PIN (4+ characters, both boxes equal): the header says Locked with a PIN. Refresh: the locked screen appears and the notes are not in local storage as text. A wrong PIN says so; the right one opens the desk. Lock now and the automatic lock after about 5 minutes without use both return to the locked screen. Remove PIN stores the desk plainly again.
- [ ] Forgot the PIN: Erase the desk (asks "Tap again") clears everything and you can Import a backup.
- [ ] Erase everything (two taps) clears the desk; it is disabled when there are no notes. On a phone the page fits without sideways scrolling and every button is easy to tap.

### Player Auction Board

- Reset results: after selling a player, Setup shows Reset results, keep setup (two taps); afterwards nobody is sold, teams and players are kept, the link is gone; Undo last step brings the results back. Restoring a setup-only backup opens the Auction page with nothing sold.
- Dates: in Setup > Event set an auction date (one day, then a range) and playing dates; they appear under the auction name, in the Final teams heading and in the PDF, picture and print; clearing them removes them; a backup file keeps them.
- Header and lists: the auction name is at the left of the three steps; Setup list: change a player's position from the dropdown, Sort by Name and Position reorder the list; Final teams: Print, View all teams and Share show only icons (tooltip on hover), Excel: squads and Excel: all players are small links.
- Steps frame: the three steps sit in one frame with the page inside, joined by a line; each step shows a status line; ticks appear when Setup is full and when no player is waiting; Auction still fits 1366x800 for 5 and 10 teams.
- Focus mode (any tool): turn focus mode on and the Good to know box is gone; turn it off and it returns.
- Page width: on a desktop the heading, back link, tool, How to use and questions all share the same wide width with a little space each side; other tools keep their old width. Fixtures PDF: the points table sits below all the rounds, never inside a round column.
- Tags: positions show as light coloured tags in Setup (list is open by default), on the Auction seats and on Final teams, with the same colour for the same position; Setup's link row has Load a sample, Start a new auction and Clear everything.
- Many teams: with 7 and with 10 teams (Setup, Add a team) the Auction screen shows all seats in two rows on a 1366x800 window with no vertical scroll; Bid buttons still work in the dense seats.
- No-scroll auction: with 5 teams and full squads the whole Auction screen (block bar, all teams) fits a 1366x800 window; the Next button above the strip brings the next player without opening it; Final teams: View all teams opens a window with every team, Esc or Close closes it; fixtures points table shows boxes until scores are entered.
- Width and fit: on a desktop the three screens use almost the full window width; with every team's squad filled in the Auction screen grows downwards and Start a new auction / Good to know stay below it; the collapsed list has a Next button; fixtures PDF and print show empty boxes in the points table until scores are entered.
- Layout and fixtures: only Setup / Auction / Final teams are buttons, the rest are links; the centre panel keeps its size when a player is brought, bid on and sold; a position chip brings that position up first; Final teams Fixtures: enter scores, points table updates; PDF, image and print follow Include (both / teams / fixtures) and Show results; knockout winners show in the print.
- Newer checks: pick a sport in Setup and the positions fill; Fill the player list adds only the missing players; hovering the narrow player strip opens it; 5 and 8 teams show with no seat overlapping; Final teams downloads a PDF and a PNG, prints and shares; the top buttons are small and Setup / Auction / Final teams are slightly larger.

Not run: `tsc`, `vite build`, browser.

- [ ] /player-auction-board opens on Setup with an empty auction (no player names). Load a sample auction fills it on the first tap (Undo last step brings the empty one back); Clear everything takes two taps and empties it. The top bar has only Undo last step, Backup and Restore (with tooltips).
- [ ] Setup: change purse, base, step, squad size and retained players; rename teams; paste "Name, Position" lines and Excel-copied columns; add one player; edit a name or position; remove a player; reorder positions; Shuffle again; a duplicate name and a too-short pool show a warning.
- [ ] Give to a team now (playing manager) puts a player in that team at the price and takes the price off the purse; Put back undoes it.
- [ ] Teams on Setup have a Retained players box, one player a line; names typed there count as filled places and appear on the team's card in italics.
- [ ] Auction tab on a laptop screen: a thin player list on the left (only it scrolls) and the teams sitting around a round table with the player on the block in the middle; nothing overlaps and no page scrolling is needed for 5 teams. On a phone the player list, the block and the teams stack. Bid beside a player (a quiet button) puts them on the block at the base price; each team's own Bid button bids the base price first, then a step higher; a team cannot outbid itself; Undo last bid works.
- [ ] Highest bid allowed is purse left minus base for each other empty place (6,000 purse, base 200, 7 places: 4,800). A team over its limit or with a full squad has its button off with the reason.
- [ ] Sold from the leading bid, or by choosing a team and typing a price: a price under base or over the team's limit shows an error. The player moves into the squad, the price shows, the purse, Spent and Highest bid allowed update. The block is empty until the next Bid or Next player in order.
- [ ] Unsold only works with no bid. When the main round ends, "Start second round" offers the unsold players to teams that still need players. The finished message shows when no players are left, with the number of empty places.
- [ ] Put back returns a sold or unsold player to the queue. Undo last step reverses a bid, a sale or an unsold.
- [ ] Refresh keeps everything. Backup downloads a file, Restore brings it back (a wrong file shows an error). On Final teams, Excel: squads and Excel: all players download files that open in Excel. The word Points (not purse) is used for the amount each team gets, Points left and Over the limit.
- [ ] The tabs read 1 Setup, then an arrow, 2 Auction, then an arrow, 3 Final teams. Setup has no Shuffle tile or position order; Maximum team members is the first rule; a closed "See all players" list can remove a player.
- [ ] Team seats show a white Bid button with an orange outline. Retained names are in the same font as players with a green RET at the right.
- [ ] Final teams: big cards for every team with players, prices, Spent and Purse left. Exchange on a bought player moves it to another team or swaps it with a player of another team (prices stay with the players); a retained player can be moved. The cross removes a player from the team (back to the pool). Add a player works from the waiting list or a typed name and goes past the maximum (the card shows "n over the usual limit"; a negative purse shows in red). Print shows only the final sheet, without the controls.

### Kho kho court drawing (8 Dec)
- [ ] `/kho-kho-court-size`: the drawing shows two free zones, post lines, a central lane between them and 8 cross lanes, not a plain rectangle. Facts list free zone 1.5 m, pole distance 24 m, lane gap 2.3 m and pole to first lane 2.55 m.
- [ ] The "set out the court" section shows the same lines numbered; PNG and PDF downloads show them too.

### Kho kho court: sizes on the drawing (8 Dec)
- [ ] `/kho-kho-court-size`: arrows across the top read 1.5, 2.55, 2.3 (x7), 2.55, 1.5 m; "30 cm" points at the central lane and "35 cm" at a cross lane; two poles and 8 amber squares show; nothing overlaps.
- [ ] The same details show in the set-out drawing and in the PNG and PDF downloads.

### Report link is a button (8 Dec)
- [ ] On any tool page, "Report a problem or suggest an idea" opens the contact form with that tool filled in, and Back returns to the tool. View the page source: no `href` contains `/contact?tool=`.

### Printable tools: remembered settings, name and logo, binding (13 Dec)
- [ ] Paper maker (`/printable-paper-maker`): change page size, colour and binding, refresh, open `/graph-paper-generator`: they are kept. Start again returns to the defaults and the next refresh stays default. A shared `#` link still opens exactly as shared.
- [ ] Health log sheet: change page size and colour, refresh: kept. Type a person and medicine, refresh: they are empty again (never saved).
- [ ] Flashcards: type cards, refresh: still there. Start again brings the sample deck back.
- [ ] Planner, meal planner, health log: add a name and a logo under "Your name and logo" (or in the planner's page options): it shows small at the top of every page, in the preview and in the PDF, and is the same in the other printable tools. With a margin under 10 mm the panel says there is no room and the pages are unchanged.
- [ ] Meal planner, health log, a record sheet (for example `/daily-cash-sales-sheet-printable`): "Binding edge" moves the content 12 mm right in portrait (down in landscape) in the preview and PDF.

## Site look: shared styles and home page (2026-12-16)

- [ ] Home page at 1440 and 375: brand-coloured band with the headline, search box and (on a laptop) the drawing, the five white promise tags on one row (laptop), 17 topic tiles and a solid orange request tile over its lower edge, popular tools, then one section per topic with a white card for every tool; colour only on the icons, and on the card border on hover. No sideways scroll. Typing in the search box still filters the tools.
- [ ] Every topic page (17, from the home tiles) at 1440 and 375: coloured band with the headline, tags and (on a laptop) the topic's drawing; all tools come straight after it, four in a row on a laptop and one on a phone; then the task table (stacked on a phone), ideas, text, guides, questions that open and close, and related topics. No sideways scroll.
- [ ] Any tool page: Focus mode is a plain button beside Pin, the main button is the only solid orange one, How to use steps have dark numbers. The tool itself works as before.

## Search Console follow-up: copy and guides (2026-12-21)

- [ ] `/kho-kho-court-size`: the FAQ, the "at a glance" text and the marking steps give the 1.5 m free zone, 2.55 m to the first cross lane and 2.3 m between lanes, and no text says the drawing shows only the outer rectangle.
- [ ] `/guides/how-to-print-a-pdf-as-a-booklet` and `/guides/how-to-fill-out-a-pdf-form-on-your-computer` open, show their "Try it" tool links, and every statement matches the tool.
- [ ] `/resize-pdf-page-size` has the "Legal or Letter PDF to A4" question; `/tambola-ticket-generator` has the "random tambola number generator" question; `/make-pdf-fillable` has "Filling in a form, not building one".
- [ ] Home search finds Fill PDF for "fill out pdf on computer", Tambola for "housie ticket generator", the circular tool for "staff circular", the address label sheet for "address labels", and Resize PDF for "legal to a4 converter".

## Offline website version page (2026-12-21)

- [ ] `/offline-website-version` opens from the footer ("Offline website version"), the home page line under the promise tags, the Privacy Policy (section 1) and the "Why trust us" page.
- [ ] The "What we checked" section shows today's date, the file count and four items that reach other sites, each with what is sent and what the offline version does about it.
- [ ] Request form: "All tools" is the default; "Only some topics" shows one tick box per topic; sending with name and email shows "Request sent" and the form clears; a failed send shows a message and keeps what was typed.
- [ ] Switch the internet off after a tool has loaded and use it with a file: it still works (the page's own test).
- [ ] `node scripts/check-offline.mjs --check` passes; adding a `fetch('https://...')` to any file makes it fail until the file is listed.
- [ ] View source of the built `/offline-website-version/index.html`: the text and the check result are in the page, and the page is in `sitemap.xml`.

## Globe picture disclosure (2026-12-21)

- [ ] The Globe video maker privacy question and the Privacy Policy (section 1) say the place picture button sends only the place name to Wikipedia and Wikimedia Commons, and that they can see your internet address.
- [ ] `/offline-website-version` lists the same wording under "What we checked".

## Offline sample: Image resizer in one file (2026-12-21)

Run `pnpm run build` first (the sample is made at the end; `pnpm run dev` does not serve it).

- [ ] `dist/downloads/image-resizer-offline.html` exists and is a single file (no other files beside it needed). Note its size.
- [ ] Double-click the file: it opens from `file://` with the page styles, the Image resizer heading, presets and the drop area, in a normal browser.
- [ ] Switch Wi-Fi off. Choose a photo, pick "Passport photo", press Resize: the result shows 413 × 531 px under the limit and Download saves a .jpg.
- [ ] DevTools Network tab (F12) while using it: no request other than the file itself.
- [ ] On `/offline-website-version` the "Try one tool now" section shows the download button, and the downloaded file is the same one.
- [ ] The result looks the same as the Image resizer on the website (fields, presets, wording).

## Address labels: From name and address, ready-made looks (2026-12-22)

- [ ] /address-label-printable: the To box says "To: name and address"; the From box takes up to 3 lines (name, then address). Every label shows a thin line and "From: Sharma Stores" with the address lines under it; preview and PDF match; 3 lines never touch the address above.
- [ ] Add a logo in the Logo section (address labels show no name box there): it prints top right; with Courier bold or Home business it moves to the bottom right and the last From line stops before it.
- [ ] Six looks appear at the top of Colour, font and lines (Everyday parcel, Economy, Courier bold in black and white; Shop and office, Festival and wedding, Home business in colour). Picking one fills the colour, typeface, lines, border, accent and size; the "Set now" line lists them; typed addresses stay; the picked card is highlighted until something is changed.
- [ ] Print the three black and white looks on a black and white printer or preview: all text readable, the band is dark grey with white "TO:".
- [ ] Colour accent select (None, Band at the top, Stripe on the left, Line under the heading) works on other label sheets too (name tags, spice jars, gift tags, place cards): nothing overlaps at small, medium and large text.
- [ ] A long address (6 slash parts, or one very long line) stays inside the label and never touches the From lines.
- [ ] 375px: the look cards wrap two per row.
- [ ] Address labels open with sample To addresses and a sample From already filled, so the preview shows full labels; clearing them gives blank labels. Nothing typed is kept after reload.

## Printables audit: looks, samples and name box (2026-12-22)

- [ ] Name tags, Kids name labels, Spice jar, Storage, Place cards, School book labels, Food date labels, Gift tags: each shows 3 or 4 looks at the top of Colour, font and lines; picking one changes typeface, border and layout (band, stripe or line), highlights the card and updates "Set now".
- [ ] Looks marked Black and white print readable on a black and white printer.
- [ ] Name tags, Kids labels and Place cards open with sample names; clearing the box gives blank labels. A band on a label with no header text is plain (no sheet name printed).
- [ ] Bingo and Rangoli: Name and logo shows only the logo (no name box). Label sheets other than Door signs: section is called Logo.
- [ ] Petty cash voucher: no separate business name box; the name from Name and logo prints top right of each voucher.

## Address labels: labels on a page and handling note (2026-12-22)

- [ ] /address-label-printable: Labels on a page offers 1, 2, 4, 8, 14 (default, same as before) and 21. The preview and PDF follow it, the page count matches the number of addresses, and the text, From lines and logo grow with the label (1 per page is large, 21 is small but readable).
- [ ] 1 per page with Landscape under Page fits an envelope; the To block starts top left and From sits at the bottom.
- [ ] 4 per page: four courier slips; every look works (band, stripe, rule, double line).
- [ ] Handling note: FRAGILE, HANDLE WITH CARE, THIS SIDE UP and KEEP DRY print at the top right of each label, left of the logo; with a band the note is white in the band and "TO:" moves left. None prints nothing.
- [ ] A long address (6 slash parts) stays inside the label in every layout and never touches the From lines.
- [ ] Other label sheets (name tags, gift tags and so on) are unchanged.

## Study tools and audio cutter: persona improvements (2026-12-22)

- [ ] /revision-planner-printable: list 12 topics, pick an exam date and a start date: Target date fills with dates from the start to three days before the exam; the Exam line prints the date; no exam date leaves the column blank; typed dates are still editable by hand after printing.
- [ ] /printable-flashcard-maker: Ready decks buttons (times tables 2 to 10: 45 cards; states and capitals: 28; first 20 elements: 20; Hindi numbers: 10) replace the cards; Undo brings the previous cards back; the Devanagari deck prints correctly.
- [ ] /printable-planner-maker: the new FAQs describe Marked dates and the study timetable; the holiday answer no longer says nothing can be printed.
- [ ] /audio-cutter-and-joiner: ringtone, WhatsApp status, voice note and playlist answers match what the tool does (M4R up to 40 seconds, trim silence at the ends, crossfade join).
## Sports pages: persona questions (2026-12-22)

- [ ] /kho-kho-court-size: FAQ now has 13 questions, including sub-junior size (23 m by 14 m), total space (30 m by 19 m) and what to bring to mark a ground; the last one is still the privacy answer. The article's third section mentions the sub-junior ground. The drawing is unchanged.
- [ ] /kabaddi-court-size: FAQ explains 12.5 m by 10 m against 13 m by 10 m.
- [ ] /knockout-bracket-12-teams (and 6, 8, 10, 16): three new questions (unknown strength, more matches, print).

## Review us sign maker: business starters (2026-12-22)

- [ ] /review-us-sign-maker: a second row, Starters for your business, lists cafe, salon, clinic, shop, gym, classes, stay, desk and social; picking one sets the codes (2 to 4), their captions, theme, border and wording and keeps links already pasted for the same place; the hint under the row names the codes.
- [ ] Four-code starters switch the paper to A5; three and two codes keep the chosen paper. All preview and PDF outputs match.
- [ ] A four-code sign is readable and the codes scan (the scan check after Make passes); the codes are larger than before.
- [ ] Quick starters still work; the highlighted button is the one that matches the sign; changing any line clears the highlight.

## Review us sign maker: stand layouts and UPI code (2026-12-22)

- [ ] /review-us-sign-maker: a third row, Stand designs, lists seven starters (strips, rows and one big code); each sets the layout, theme, border, captions, script heading, stars and the codes.
- [ ] Layout choice above the codes: Centred, Colour strips, Icon and code rows, One big code; the preview changes for 1, 2, 3 and 4 codes; strips and rows show a plain line icon for each place.
- [ ] Each code (when the layout is not Centred) has Your own icon: choosing an image replaces the line icon, Remove icon brings it back, removing a code or changing its place clears that icon.
- [ ] More options: Ring around each code, Script heading and thank-you line, Row of five gold stars work on every layout; with a logo the stars do not touch the business name.
- [ ] Arch border (Follow us one big code) draws an arch outline; the headline stays inside it.
- [ ] Pay us (UPI ID): a wrong ID shows the link warning; a good ID with no business name shows the red message and Make is disabled; with a name the sign prints "Pay only if your app shows the name ..." and the code opens a payment app showing that name. Reload: the UPI box is empty again.
- [ ] Scan every design from the PDF on a phone (three and four codes on A5): all codes open the right page.

## Jobs, freelancing and small business: live preview beside the options (2026-12-22)
- [ ] On a laptop each of the 13 tools (resume builder, job description builder, notice period, upload file checker, freelance rate, margin, quotation, GST invoice, rent receipt, offer poster, stamp maker, bulk letters, review us sign maker) shows numbered sections on the left that scroll and a sticky panel on the right (about 30%) with the preview or result and the main button.
- [ ] Closed sections show a summary line ("Not added yet" when empty); on a phone only the key steps start open.
- [ ] Print (resume, job description, quotation, GST invoice, rent receipt) prints only the page, not the panel or options.
- [ ] Typed values, saved settings and downloaded files are the same as before.

## Word templates, audio tools and pre-writing sheet: own text on each page (2026-12-24)
- [ ] Each of the 16 `-word-template` pages shows "A short worked example" and "Mistakes to avoid" before "Finish it in Word"; the sections named in the example match the sections the template really has.
- [ ] The audio pages (converter, speed, pitch, looper, volume booster, equalizer, echo, reverb, extract audio, compress, video to MP3, voice recorder) show "Settings to try" and "When it does not sound right"; every control named exists on that page.
- [ ] The pre-writing practice sheet explains the four strokes and a practice plan.
- [ ] The page text is the same in the pre-rendered HTML (view source) as on screen.

## Own text on 80 more pages Google left out of the index (2026-12-24)
- [ ] Each of the 80 pages (Excel, PowerPoint and Word makers, record printables, display screens, video makers, PDF and image tools, score keepers and calculators) shows two extra sections after its main article, a worked example and a tips section, before the closing privacy section.
- [ ] Every example names only sections, columns, buttons or settings the page really has.
- [ ] `PRERENDER_SSR_DIR=... node scripts/check-page-text.mjs` still reports no pair at 75% or more, and every tool page has 200+ words of its own.

## Kids greeting cards, envelope and colouring page (2026-12-24)
- [ ] Greeting Card Maker for Kids (/greeting-card-maker-for-kids): tap each of the 18 occasions (picture and greeting change; message ideas change); side-fold A6 and A5 show the front on the right, the back on the left and a dashed fold; top-fold shows the front in the lower half and an upside-down picture above; inside choices Lines, Words to trace and Blank; Outside/Inside buttons appear only when there is an inside page; To and From appear on the page; a long greeting shrinks to fit; borders, line thickness and all 14 pictures; PDF has one or two pages; Print prints only the side shown; nothing is kept after reload.
- [ ] Print page 1, turn the paper over like a book page and print page 2: the inside lines up behind the front. Check the fold sits in the middle at 100%.
- [ ] Envelope Template Printable (/envelope-template-printable): each of the four sizes fits its paper (A3 for the A5 card), solid lines cut and dashed lines fold, the folded envelope holds the card, address lines, stamp box, sender lines and corner picture switch on and off.
- [ ] Colouring Greeting Card Printable (/colouring-greeting-card-printable): A4 and A5, all pictures, borders and line thicknesses, the name line, a long greeting shrinks to fit.
- [ ] All three: live preview on the right, Print credit toggle, Download PDF and Share work; each page has its own text and the Kids topic page lists them.

- [ ] Simpler cards (24 Dec): each card tool opens with only the occasion and the greeting (envelope: only the card size); More choices holds fold, size, inside, names, picture, border and lines, and every choice still changes the preview; switching to top-fold hides the inside choices; no control appears twice.
- [ ] Pop-up Card Printable (/pop-up-card-printable): each occasion changes the picture, greeting and the thing that pops up; More choices has What pops up, Line thickness and Picture; Card and How to make it buttons switch the preview; PDF has two pages. Print page 1, cut only the two red lines, fold in half with the pictures inside, crease the strip forward and back, push it toward you: a box stands up, with the front half below the fold and the top half above it.
- [ ] Card instructions (24 Dec): the card, envelope and pop-up tools have a How to make it button and a last page in the PDF; the card shows fold here, write your message on the lines (side-fold inside) and a blue dashed fold line; the envelope has red cut lines, scissors in the top left corner, blue folds, flaps numbered 1, 2, 3 and a key at the bottom; the colouring page has a grey reminder line that does not touch the border or the name line; Print prints only the page shown; the side-fold inside page is still page 2 and the steps page is last.
- [ ] Card templates (24 Dec): the card maker has What to make (opens like a book, opens upwards, single page to colour), four layouts, six colours, five letter styles and 18 occasions; each changes the preview and the PDF; the grey greeting turns the chosen tint; the single page has a name line toggle and its steps page; /colouring-greeting-card-printable opens on Single page to colour and the home page lists only the card maker; the envelope has four shapes: round and wavy flaps print as one closed cut line, the diamond shows four triangles, and only the small card sizes are offered for it; star, rainbow and kite pictures look right.
- [ ] Quick tools pattern (24 Dec): the four new tools open filled in with a sample or ready-made starter (Quick start is step 1: Photo to colouring starts on a sample apple, Handwriting on the sample letter, Splitter on WhatsApp status, Organiser on Number photos by date taken); on a desktop every section is open; at 375 px only Quick start and the main-content step are open and the others show a number and a summary line; no sideways scrolling at 375 px or 1440x900. `node scripts/check-section-pattern.mjs` passes.
- [ ] Photo to Colouring Page (/photo-to-colouring-page, 24 Dec): the sample apple gives a few big closed shapes; a normal toy, pet or fruit photo gives big shapes too (a face becomes simple blobs, which is expected); the four starts change detail and lines; a toy, fruit or pet photo gives clean big shapes at Very simple and Simple; the note under the preview says how many shapes to colour; a busy photo (wood, patterned cushions) shows the too-many-small-shapes warning; Detail, Line thickness, Remove tiny scribbles, Fade the edges and Light grey lines change the page; Pencil sketch looks like soft shading; heading and name line print; A4 turns sideways for a wide photo; the photo is not saved.
- [ ] WhatsApp Status Video Splitter (/whatsapp-status-video-splitter, 24 Dec): a 70 second video at 30 seconds gives three parts of about 23 seconds with Make the parts equal and 30, 30 and 10 without; the bracketed notes say 30 seconds and 15 MB are starting values; typing other numbers changes the plan; each part plays, is under the size and keeps the sound; Cancel stops; Save all as one ZIP works; Chrome and a browser without the fast path both finish.
- [ ] Bulk File Renamer and Folder Organiser (/bulk-file-renamer-and-organiser, 24 Dec): in Chrome or Edge choose a folder of test copies (never the only copy); numbering, prefix, suffix, find and replace, date taken, case and spaces show before and after; names that clash are marked or get (2); Rename changes the files; Undo puts all names back; Sort into folders by month, year and kind; Find copies moves extra copies into Duplicates and keeps the oldest; nothing is deleted or overwritten; Firefox, Safari and phones show the support message.
- [ ] Text to Handwriting Pages (/text-to-handwriting-pages, 24 Dec): the Handwriting style buttons (Flowing, Casual, Neat print, Round and friendly, Playful, Quick scrawl, Slim and tall) change the preview, print and PDF, and each starts loading only when picked; the sample letter looks handwritten; Neat, Natural and Quick scribble differ; Write it again changes the hand without changing the words; ink, ruled, squared and plain paper, A4, A5 and Letter, line spacing and margin line work; Hindi letters give the cannot-draw note; more than one page pages through; print and PDF match the preview.
- [ ] Calendar photo for each month (24 Dec): on a Photo space design with 12 months, A different photo for each month lists each month with Add and Remove; a picture appears on its own month only; a month without one uses the main photo; nothing is saved when you leave.

## Printable Paper Maker: pinned preview and wider page (2026-12-25)

- [ ] Laptop (1440×900 and 1366×768): /printable-paper-maker is wider than other tools, with a small gap at the left and right. The title, Pin, Focus mode, description and all options sit on the left; the live preview starts at the top right, just below the site header.
- [ ] Scroll from the top to the end of the questions: the live preview stays in exactly the same place (no small jump when scrolling starts), with a small gap above and below it, and stops just above the footer.
- [ ] Small laptop (1024×768): the page uses the whole width, the preview fits in the window, nothing scrolls sideways.
- [ ] Focus mode on and off on this page: the preview stays pinned in the same place, also when scrolled right to the end, where the last option and the bottom of the preview line up; the header keeps its normal height in focus mode (logo, name, Exit focus) on every tool.
- [ ] Phone (375 px) and tablet (768 px): unchanged, preview first then the options; no sideways scroll.
- [ ] Other paper addresses (graph, dot grid, Cornell) and other tools keep the normal width and layout.
- [ ] Printable Paper Maker buttons: big Download PDF with Print and Share joined in one outlined button just to its right; Full screen still at the top of the preview. Set 18 pages: the button reads "PDF" with "18 pages" on a laptop and phone, and the text is never cut (320 px shows "18").
- [ ] Section 3 (Pages, size and margins) shows Top, Bottom, Left and Right margins straight away, with no Set each margin fold.
- [ ] Focus mode button has a focus-frame icon, different from the Full screen arrows.
- [ ] Printable Paper Maker at 1920, 1440, 1366 and 1024 wide (and in focus mode): the logo's left edge lines up with the title, and the Explore tools menu's right edge with the preview's right edge. Other tool pages keep their header as before.
- [ ] Printable Paper Maker at 1440: Download PDF, Print and Start again are 40 px, as tall as the choice and Save settings buttons; section 4 shows the colours on one line with Lines beside them and the six fonts on one line below; How to use shows its four steps in one row. At 1366 and on the meal and planner makers, colours, Lines and fonts stack, each on one line. No sideways scroll at 375.

### Sizes, corners and spacing (2026-12-25)
- [ ] Printable Paper Maker at 1440: every button, select and text box in the tool is 40px tall (Download, Print, Start again, choices, Save settings, Page size, Corner label) and Pin, Focus mode, ⋯ and Full screen are 36px; all have 8px corners. Sections are 12px apart; the preview panel has 16px padding.
- [ ] At 1366x768 and 1280x720 the preview panel ends 16px above the window bottom; in focus mode the options and the preview end on the same line.
- [ ] Other tools: text boxes and dropdowns look the same, 2px shorter; the calligraphy and planner makers keep their old preview buttons and fit at 768 tall.
- [ ] Printable Paper Maker breadcrumb: "All tools › Printable Sheets, Planners and Templates › Printable Paper Maker" above the title with a green "Stays in your browser" pill at the right of the same row; All tools opens the home page and the topic opens its page. On a phone the last step is hidden and the pill sits below the trail, no sideways scroll.
- [ ] Good to know (end of the options) is open on a laptop and closed on a phone; its heading is the same height as the numbered section headings.
- [ ] How to use (any tool): each step card has the number and title on the first line, and the description starts directly under the number at the card's left edge, on a laptop and a phone.
- [ ] How to use, About this tool and questions, Related tools (any tool): separate cards as before; step numbers are dark grey circles with white numbers, the same size (24px) as the open section numbers; question titles bold, answers in a softer grey.
- [ ] Printable Paper Maker history: pick Lined, Dot grid, Music staff, Graph; Back three times shows Music staff, Dot grid, Lined (address and heading follow), Forward shows Dot grid. Lined, Isometric, Habit tracker then Back twice shows Isometric then Lined without the page jumping. Refresh keeps the paper shown. Ctrl-click a style opens it in a new tab.
- [ ] Printable Paper Maker cleaner look: Live preview dot is still; open section numbers are dark grey; chosen paper and choices have an orange border and light fill, no ring; hints are 12px. Switch to Habit tracker (landscape): the sheet sits centred on a light grey backdrop and the panel still ends 16px above the window bottom (1440x900 and 1366x768). Phone: no grey backdrop, no sideways scroll.
- [ ] Any tool: the + icons beside questions and in Related tools are grey and darken on hover; Collapse all is a grey underlined link; Good to know notes and the hints under tick boxes are 12px.
- [ ] Chosen options (paper card, line spacing, ink, margins, fonts, colour circle) have the same dark orange border as the slider fill, tick boxes and the Download button, with a light orange inside.

## Every tool page: pinned panel and size scale (25 Dec)

EMI calculator trial (25 Dec): at 1440x900 the Live result sits beside the title and stays in place; it shows the EMI, total interest, total payment and share, the Payment schedule (PDF) button and Start again. Pick Car loan and the numbers change; type a different amount and no starter is chosen. Add an extra payment and the green "Loan ends in" and "Interest saved" figures appear. The table switches between year-wise and month-wise. At 375px the options come first and only Quick start and Your loan are open.

Money calculators (25 Dec): on each of the 14 other calculators the page opens with the first starter chosen; picking another starter changes the numbers and the Live result; typing a different number leaves no starter chosen. At 1440x900 and 1366x768 the Live result sits beside the title and ends above the bottom of the window (tallest measured: EPF, 464px). At 375px the options come first, only Quick start and the numbers step are open, and nothing scrolls sideways. Start again is greyed out until something changes, needs two taps, and brings back the first starter. Income tax: the old-regime deductions are step 3, closed, with their total in the summary; both regime tables are step 4.

Start again (25 Dec): on the medicine chart type a name and a medicine, add a logo under Your name and logo, change the colour, then Start again twice: every field is empty, the logo is gone, the colour is back, and after a refresh nothing comes back (localStorage `mdu_saved_care_look_v1` is `{}` and the brand has no name or logo). Repeat on the calendar maker with a photo and a marked date, on the meal planner, and on one display tool with a logo (the logo goes too). On the paper maker opened from a copied link (#...), Start again also drops the link from the address.

Calendar maker starters (25 Dec): the page opens with One month and Classic grid chosen. Year pack then Coffee break: both stay chosen, 14 pages. School term: School term and Month with goals chosen, 6 pages; then Classic grid: no starter chosen (Your own settings), Classic grid chosen, still 6 pages. Exam month, Wall calendar and Shift roster each light only themselves and their design. Weekly opens on Week, 7:00 to 21:00, Daily on Day, hourly, Year at a glance on Calendar year.

Spinner wheel Quick start (25 Dec): opens on Class names; each of the six starters fills the list (Take turns and Prize wheel also turn on Winners come off); typing over the list leaves no starter chosen; Start again clears a logo too and comes back to Class names.

Age calculator trial (25 Dec): opens with Age today and the Today quick date chosen. Job form, 21 to 30 years sets Age on to 1 January and the limits, and the panel shows the eligibility box; Senior citizen shows Too young for the sample date of birth. Typing your own date of birth keeps the starter chosen (starters never change it). Step 3 is closed with its limits in the summary. Start again is greyed out until something changes, then brings back the sample date of birth and Age today. At 1440x900 the panel ends above the window (577px); at 375px nothing scrolls sideways.

Paper maker settings file (25 Dec): step 6, Settings file (optional), is closed on every screen; Save settings downloads the file and Load settings reads it back.

Quick start on every tool (25 Dec): each tool below opens with one starter chosen; picking another fills in its choices, and changing a choice by hand deselects it. Colour converter, timestamp converter, citations, study planner, freelance rate, rent receipt, tambola, bulk QR, price tags, lucky draw, upload checker, audio cutter, lecture notes, handwriting video, Word templates, and any audio tool after a file is added. No step holds a fold; the syntax guides are their own closed optional step.

Section summaries (25 Dec): on the audio, video, printable and office makers close each step and check its one-line summary; at 375px only one or two steps start open; on a laptop Good to know is open.

PDF Quick starts (25 Dec): on each PDF tool with starters, choose the sample PDF; the first starter is chosen, picking another fills its choices, and changing a setting by hand clears the highlight. Watermark and Crop show no second preset row.

Width check (25 Dec): all 399 tool pages measured at 1440x900 after making wide the default. Every page box is 1360px and no tool card or start screen sits inside a narrower `max-w-*` box (Master Document Studio's start card was the last one). The guide and questions are narrower only where they sit to the left of a pinned panel, which is intended.

- [ ] At 1366x768 and 1440x900 on any tool with a preview or result (a printable, a display tool, a Word/Excel/PowerPoint maker, an audio, video or PDF tool after choosing a file, a developer tool): the panel starts beside the title, stays in place while you scroll through the options, guide and questions, and ends above the bottom of the window.
- [ ] The header logo lines up with the title, and the menu with the right edge of the panel.
- [ ] Every tool page starts with the breadcrumb (All tools › topic › tool) and the green badge on the right.
- [ ] Phones (375px): unchanged one-column page, no sideways scroll.
- [ ] Buttons and fields in the tool are 40px with 8px corners; Full screen and page arrows 36px; no pulsing dot except a recording light.
- [ ] Text inside a tool is 12px or larger, except where it is part of a drawing: DeckPreview, TimeZoneVisual strip labels, EmiBalanceChart, MenuBoard, AuctionBoard, PlanStrip, CourtFit, CourtSetOut, the rent receipt preview, the theme swatch letters, the resume template thumbnails, DeckPresenter, JsonTreeNode, SheetPreview, BoardRows and the recording light on Teleprompter.

### Everyday calculators (25 Dec)

Age, date difference, percentage, discount, unit converter, number to words, BMI, bill splitter (and EMI for Start again):
- [ ] Each opens with one starter chosen in Quick start; every starter lights only itself, and typing a different number clears the lit starter.
- [ ] 1440x900: the Live result panel starts beside the title and ends above the window (tallest seen: age 624px, BMI 504px).
- [ ] Start again (panel, two taps) brings back the first starter and the starting numbers, forgets the numbers kept in this browser (`mdu.calc.v1:<path>`, kept tools `percent`, `discount`, `emi`; the bill splitter's group `mdu-group-settle`), and there is only one Start again on the page (the share bar hides its own when the panel has one).
- [ ] Date difference: the two jobs (days between, add or subtract) keep their own fields when switching. Percentage: one question at a time, each keeps its numbers.
- [ ] Bill splitter: "Trip: who paid what" opens group mode with expenses as step 2, people step 3, balances step 4; the panel shows who pays whom, Download picture, Share, Copy picture, Copy as text, Print.
- [ ] 375px: no sideways scroll.

### Time zone and vCard converters (25 Dec)
- [ ] Time zone: opens on "India and the world"; each zone set lights only itself; clocks in the Live result panel; the day strips (step 4) drag the time; no sideways scroll at 375px (the "new day" mark flips to the left near the right edge).
- [ ] vCard: start card with "Try a sample address book"; after reading, Quick start (Contacts for Excel chosen), files with Add another file, Columns, Clean-up; preview, Download Excel, Share, Download CSV and Start again in the panel.

### QR and sharing (25 Dec)
- [ ] QR, Wi-Fi QR, contact QR: Quick start shows the kind of the page chosen; a faded "Sample" code until step 2 is filled; Download PNG and Print are inactive until then (Print explains why); the preview panel is first on a phone.
- [ ] Barcode: opens on "Shelf and stock labels"; each starter lights only itself; switching type clears the value; Label sheet (PDF) in the panel.
- [ ] WhatsApp link: opens on "Just open the chat"; the link and QR appear in the panel after typing a number; Start again empties the number.

### Tools still on their own layout (no right-hand result panel yet, 25 Dec sweep)

Swept every tool page in the sitemap at 1366x768 and 375px. 421 tool pages: 271 have the pinned panel. These 150 do not, and move to the family layout one category at a time (trial tool first):

- **File tools that show the panel only after a file is chosen** (expected; check with a file): the PDF tools (merge, split, rotate, compress, images to PDF, delete pages, page numbers, watermark, crop, sanitize, n-up, protect, flatten, unlock, PDF to images, extract text, organize, sign, fill, make fillable, smart split, Bates, resize page size, booklet, grayscale, extract images, redact, compare, inspect, PDF table to Excel, WhatsApp chat to PDF, digitize documents, master document studio, document scanner), the audio tools, background remover, GIF maker, bulk image tools, remove photo location, QR scanner.
- **Everyday calculators and converters:** all moved to the calculator layout on 25 Dec. JSON viewer and JSON to CSV show their panel once JSON is loaded (like the file tools).
- **Photo and image:** moved 25 Dec. Compressor, converter, resizer and screenshot redactor use `MediaLayout` + `MediaPanel`; passport photo sheet, grid splitter, collage, name and date strip, social image resizer and signature maker use `MakerPreview`. Each has a Quick start (starters in `toolstarters.en.json`), a sample photo on the start card (`photo/PhotoKit.tsx`) and Start again.
- [ ] Photo tools (25 Dec): each page opens on the start card inside the surface card with "Try a sample photo"; after the sample the first starter is chosen, the preview shows the real result, and the panel ends above the window at 1440x900 and 1366x768. Image resizer: "Any photo, under 100 KB" is chosen at first; Passport photo (35 × 45 mm) lights only that starter; Resize shows a tick per result. Signature maker: Exam form makes a 140 × 60 px PNG on white. Start again returns to the start card with the first starter. 375px: no sideways scroll.
- **QR and sharing:** moved 25 Dec (QR, Wi-Fi QR and contact QR use `MakerPreview`; barcode `MakerPreview`; WhatsApp link `DevLayout`). Bulk QR keeps its own layout.
- **Sports and fitness:** moved 25 Dec. One rep max, running pace and run rate use `DevLayout`; court guide and court pages, tournament fixtures (and its 13 preset pages), exercise library, weekly plans, workout log, cricket scorer, match score keeper and quick scoreboard use the printables grid with `MakerPreview`; workout planner uses `ScreenLayout`. The player auction board keeps its own tabbed board.
- [ ] Sports and fitness (25 Dec): every page opens with one starter chosen (workout planner: Mix day, also after Clear exercises and a reload); the panel ends above the window at 1440x900 and 1366x768; 375px has no sideways scroll. Exercise library: tapping a card shows it in the panel with the moving picture and steps, and no card has a fold. Weekly plans: tapping a day shows it in the panel; Show this day on a screen opens the planner with that day. Workout log: Save to my log adds to History and the progress list; Clear my whole log needs two taps. Scorers: +1 buttons in the panel, Undo, New match/New game keeps names, Start again clears everything. Court pages: picking another sport opens its page and Back returns. Fixtures: a starter keeps typed team names.
- **Kids lessons** (own lesson layout by design): learn the clock, money shop, shadow explorer, carrying, borrowing, long multiplication, long division, solar system explorer.
- **Others:** display studio, POS invoice studio and MyDailyUtils desk are workspaces with their own full-page layout by design; password-protected document maker and lock a file keep their custom grid (the document maker's toolbars wrap since 25 Dec). Secret santa, random name picker and random team generator moved to `DevLayout` on 25 Dec with a Quick start of sample names (`namepicker`, `teammaker`, `santa` in `toolstarters.en.json`).
- [ ] Name picker, team generator, secret santa (25 Dec): each opens with sample names and the first starter chosen; the team generator shows teams at once; Pick now / Draw the names are in the panel; changing the secret santa names drops the old draw; Start again returns to the first starter; 375px no sideways scroll.
- [x] Pages that scrolled sideways (fixed 25 Dec): time zone converter (the "new day" mark), player auction board (the step tabs share the width on a phone), password-protected document maker (the toolbars wrap).
- [ ] WhatsApp Chat to PDF, Legal or office record (29 Dec), with a real export: the cover page SHA-256 equals `Get-FileHash` on the same file; message numbers have a gap when a person is hidden and the cover says who was left out; seconds show for an iPhone export; edited and deleted messages are marked; searching the saved PDF finds an English word, a Hindi word and an amount in Chrome, Adobe Reader and on a phone; Save as Excel opens in Excel with Hindi intact; photos show in the plain style; the start card shows three sample pages.
- [ ] WhatsApp Chat to PDF options (29 Dec): the upload box, sample link and note look like Merge PDF; all five sections are open on a laptop and only the first on a phone; two words with a comma keep messages with either, and Keep all marks them yellow; Photos at the end puts them on their own pages with a note in the chat; Hide names changes names in the pages, cover, file list and Excel; One PDF for each month saves a zip whose PDFs match the preview; Change, then a new chat, keeps the look you chose; after a visit no name from the chat is in the browser's local storage; WhatsApp Web text exports open.
- [ ] Sections open on a computer (29 Dec): in invoice Excel, EMI, income tax, QR code, meal planner and the video makers with a syntax guide, every numbered section starts open at 1440 px and closed (except the first) at 375 px, and the result panel still fits the window.
- [ ] WhatsApp Chat to PDF, second round (29 Dec): changing an option keeps the look chosen and shows "1 change on top"; tapping the look again undoes it; File names only shows a box with an icon for photo, voice, video and file; the title is filled in with the chat's name, can be changed, and comes back when emptied; Add my own page shows first in the preview, or last with After the chat, with its picture, and is gone after Convert another chat; with the internet off after the page has loaded, a PDF still saves; Arabic, Tamil and Chinese messages draw right and can be found in the PDF; the video thumbnail opens the wide video on a computer and the tall one on a phone, with sound, and Close stops it.

- **Saved video colours (29 Dec):** in App Demo Video Maker (or any video maker) use a picture with light grey and cream areas, save the video and play it next to the preview. The light areas must not turn white. Check on a computer with a graphics card, not only in a test browser.
- **Start screen and how-to video (29 Dec):** on /whatsapp-chat-to-pdf the videos stand in their own tile above the upload box (30 Dec). Before play, the Network tab shows no request to YouTube. Play on a computer opens the wide video, on a phone the Short; both fill the window without scrolling, and Close stops the sound.
- **Pages open to Google (29 Dec):** after `pnpm run build` the log says how many pages are in the sitemap and how many are kept out. `dist/merge-pdf.html` has `noindex, follow` and no canonical link; `dist/player-auction-board.html` has `index, follow` and its canonical. In the app, going from a hidden page to an open one changes the robots tag to `index, follow`, and back again. A wrong address in `src/config/googlePages.ts` stops the build. After the deploy, URL Inspection in Search Console says "Excluded by 'noindex' tag" for a hidden page; this is expected and not an error.

- **Menu and footer (30 Dec):** Explore tools opens at once, search finds a tool and Enter opens it, a topic opens and closes, and Back closes nothing by mistake. The footer shows the company links, All tools and 17 topics, and no list of tools; nothing scrolls sideways at 375px. A topic page such as /qr-and-sharing-tools shows "1 more page for one special use" with Lock a File; on /printables-and-templates the same box is closed and holds about 110.
- **Who made this page (30 Dec):** under the questions of every tool; /kabaddi-court-size, /lock-a-file-with-password and /whatsapp-chat-to-pdf list sources that open; /key-register-printable shows the maker and the date only. The same words are in the page source. `node scripts/check-sources.mjs` says 0 gone.

- **TV boards (30 Dec), /menu-board-display, /queue-token-display, /notice-board-display:**
  - [ ] Pick a starter: items, design and preview change together; the design grid shows your own words.
  - [ ] Menu: paste a WhatsApp price list; a line without a price becomes a section title; old price is crossed out; Sold out greys the item; sections with hours change on the live screen and all are in the file.
  - [ ] Make the TV file: play the MP4 on a real TV from a pen drive, one round and 5 minutes. No blink at the repeat. Standing, turned right and left stand straight on an upright TV. Pictures come as one JPG or a ZIP with numbered names.
  - [ ] Menu, All on one screen: every section is a coloured block, columns end on one line, a long menu goes on to a second screen. One to four items: percent off is right and rounded down.
  - [ ] All file buttons are in the right panel: Video MP4, length, Images JPG, Save a copy, Open a copy. The finished one has an orange border; a change marks the file as old. Save a copy, change something, Open a saved copy: everything is back, also a video in a notice. A wrong ZIP gives a clear message.
  - [ ] Menu, Compact: 80 dishes stand on one screen, a section that goes on in the next column shows its heading again, and more than 90 items go to a second screen.
  - [ ] Change the time beside Video MP4, tap it: the video of that length downloads by itself; Save again gives the same file.
  - [ ] Menu, styles: each of the 18 Quick start tiles has another structure. Type an item, pick another style: your item stays. The other kinds (Food and drinks, Shops and rates and so on) hold 112 ready boards, each in a style and look that suit it. With your own item typed, a ready board changes only the style; Use its items instead needs two taps. A list with one section fills both halves of Light and dark and Photos in paint splashes. Fill with a ready list asks first when you have typed items. Step 2 opens on All 50 looks.
  - [ ] Menu, one or two items: Two items, split screen shows a star with the saving when an old price is typed and none without; a third item goes to a second screen; the sign between the two (+, or, vs) can be emptied. Sale poster works out UP TO … % OFF from the old prices.
  - [ ] Office TV Display (`/office-tv-display`): Our numbers counts up on the live screen, and in an MP4 with two or more screens (with a single screen the video shows the finished numbers, so they do not restart every few seconds), and ends on exactly what was typed (500+, 98.5%, 2,50,000+, 24/7); no currency is added; a goal shows a bar. Wall of clients shows a logo whole, and a name large without one. What clients say shows 1 to 5 stars. Step 2 (colours, look, festivals) stands right below; own colours and letters show at once and Back to the colours of the design undoes them.
  - [ ] Menu, long lists: fill in Restaurant, 80 dishes. Step 5 lists the screens with their items and seconds; tap one to see it. Automatic, Each section on its own, Fewest screens (a note says when words are small) and I choose, which starts from the breaks in use; New screen above an item adds or removes one; --- in a typed list does the same. Each screen row: own seconds (orange border; empty it to go back), own way of coming in, the eye leaves a screen out and page numbers count again; All screens the same again. More items, more time with its speed; Slide and At once; page number off. The same in the preview, on the live screen and in the MP4.
  - [ ] Photo editor: choosing a photo opens it on the full screen with the shape of its place and the board beside it. Drag, pinch, wheel, slider, arrow keys, Fill, Whole photo, Turn, Mirror, Cut out the background, Reset. Use this photo keeps it, Close puts the old picture back. The photo looks the same in the preview, the MP4, the JPG and after Save a copy and Open a copy. Also for the logo, the photo behind the board, and the photos of the notice board.
  - [ ] The design step names the picked board and its tiles are smaller than the Quick start tiles. Find a drawing: bus, shoe, star.
  - [ ] Token: Call next rings and speaks in one and two languages; a missing voice shows a note; Not here, the missed list and Go back; TV window on a second screen follows at once; slips PDF has the right numbers.
  - [ ] Row at the top, What do you want to show on the TV?: four cards on the four pages, the open one marked; Back returns. Menu, notice and office boards are saved apart; a ZIP of one kind opened in another gives a clear message.
  - [ ] Office TV Display: 34 ready boards, wide and upright. Jan, Feb, Mar with numbers become columns; a goal becomes a bar; a long note becomes a quotation; logos become a wall; mixed endings (20 lakh, 5 crore) stay a plain list.
  - [ ] Notice layouts: each of the nine with a photo, without one, with a very long heading, in Hindi and in Arabic. A cutting and Only a picture show the whole photo. A countdown counts down on the live screen, says Today on the day, leaves after it, and shows the date in the MP4 and the JPG.
  - [ ] Picking a ready notice board after typing asks: Add to mine, Replace mine, Cancel.
  - [ ] Notice: a last day of yesterday takes a notice off the board with a note; a video plays in the preview, on the live screen and in the MP4; Fill the whole screen.
  - [ ] 375 px: preview first, sections closed after step 2, no sideways scroll. 1366 x 768: the panel ends inside the window, also with the saved file and an upright board.

- **Four display tools (1 Jan 2027), /tv-display-maker, /big-screen-timer, /class-and-event-games, /online-scoreboard:** these took in 23 pages; use the older lists above for each screen, opened as an option.
  - [ ] The cards at the top open each option; the address gets # and the option; Back and Forward go through them; a reload opens the same option.
  - [ ] Every old address in `DISPLAY_REDIRECTS` opens its option, for example /queue-token-display opens Token numbers and /yoga-class-display opens Steps with pictures.
  - [ ] Something saved in an old page is still there in the option. Start again clears only the open option and stays on it.
  - [ ] Token numbers: TV window opens the tokens, not the menu. Copy link in the ⋯ menu keeps the option.
  - [ ] The sections and questions about the open option stand first. The page source has all of them.
  - [ ] Weekly Workout Plans, Show this day on a screen, opens Full workout with that day.
  - [ ] With the internet off, after the page was open for about ten seconds, the other options open too.
  - [ ] 375 px: cards two in a row, no sideways scroll.
  - [ ] Header: go from the home page to a topic page, a tool, Guides and About at 1366, 1920 and 375 px: the logo and the menu do not move.
  - [ ] Timings: ten boards; Hide what is over and the line at the bottom show on the big screen.
  - [ ] Exam clock: 1 minute reading, 1 minute writing and 1 minute extra go through Reading time, Time left, Pens down with the extra countdown.
  - [ ] Wheel: spin time and colours; a choice on two lines gets two slices. Lucky draw: 5 together gives five different tickets and the next five prizes; Copy winners pastes the list.
  - [ ] Make teams: Keep together and Keep apart are obeyed every time; an impossible rule gives a message; a name that is not in the list is named; Big screen shows the teams.
  - [ ] Seating: six layouts with walking spaces, Teacher's view, and Make the PDF with one A4 page (try Hindi and Arabic names).
  - [ ] Videos (2 Jan 2027): all four display tools show Quick look and Full guide above the option cards on every option; Full guide is wide on a computer and tall on a phone, with the right length on the card. In TV Display Maker the Quick look changes on Token numbers and Office numbers and comes back on the others.
  - [ ] Real scoreboards (1 Jan 2027): Show on a big screen in cricket, badminton and football fills the screen in black with a large score, nothing cut off at 1366x768 and 1920x1080. Keys there: cricket 0 to 6, W, D, N, U; badminton left and right arrow, U. The same keys do nothing on the normal page.
  - [ ] Lucky draw with several prizes: the name above the winner is the prize just won, also on the big screen.
  - [ ] My own slides: Start show, then no message stays over the slide.
  - [ ] Scoreboard: a ready board keeps the points already scored; the winning score marks the winner. Football: the countdown stops and rings at 0, and a new period sets it back.
  - [ ] Badminton to 15: 15-13 wins, 21-20 wins. Cricket six a side with the last batter alone: the innings ends at 6 wickets.
  - [ ] Tambola: by itself every 5 seconds, no number twice, Stop for a claim stops it. Class quiz: six ready quizzes, Undo brings the old quiz back.
