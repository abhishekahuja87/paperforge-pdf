# Repository guidance

Read [README.md](./README.md) for the application architecture, shared UI patterns, localization status, and privacy boundaries before making changes.

- Keep tool behavior and presentation consistent with the shared layouts, guide, and file picker; preserve accessibility and explicit error reporting.
- Keep processing logic separate from route and UI composition. Maintain catalog, search, metadata, and legal disclosures when affected.
- Store new user-facing copy in the localization resources and account for all supported languages. Localization is incomplete; do not describe it as complete without migrating and reviewing the remaining text.
- Update the architecture documentation when a change affects structure, behavior boundaries, or localization coverage.

## Product principle: the everyday tool, one level better

MyDailyUtils started with one aim: build the ordinary utilities that already exist all over the internet, but make each one a level better and give people a little extra compared with what other sites offer. Apply this to every new tool and every change, and when reading test results from the owner or from other reviewers.

- Start from what the common version of the tool does, then decide what makes this one better. Improve one or more of: **usability** (fewer steps, better defaults, works well on a phone, clear errors), **information** (explain the result, show the working, add the context people usually have to look up elsewhere), and **capability** (handle the cases other tools get wrong or ignore, such as extra payments, other currencies, edge dates, limits and eligibility rules).
- Decide the "little extra" per tool, not by a template. Examples already in the product: the EMI calculator's month-wise table, extra payments and ways to pay less interest; the time zone converter's draggable day strips with date changes; the rent receipt's PAN reminder for HRA; the price tag maker's barcodes.
- Where a tool has rules or eligibility (tax limits, HRA, file size limits, what a lender allows), show them and flag when the input crosses one, with a plain caution that the result is an estimate.
- When test findings come back, treat them as a prompt to ask whether the tool is also missing its "extra", not only whether it is broken, and say what could be better.
- Put every new tool in a named topic (COLLECTIONS in `src/config/homeSections.ts`) and, if it is a new topic, give it a hero tile, a topic page in `src/content/hubs.ts` and `hubExtras.ts`, a sitemap entry and its colours in `src/lib/homePageVariants.ts`. The catch-all "More tools" section is only a safety net and must stay empty, because topic names and addresses should not change once they are indexed.
- Any tool that saves its state in the browser (a score, a list, a log, a form) must have a visible way to start again, such as New match, New game, Clear the list or Start a new one, placed with the other main buttons and not hidden in an options box. Use `ConfirmButton` (`components/tools/shared/ConfirmButton.tsx`), which needs a second tap, instead of a browser pop-up. Disable it when there is nothing to clear.
- **A new display idea is an option, not a page (owner, 1 Jan 2027).** Anything shown on a TV, projector or big screen goes into one of the four tools in `src/config/displayTools.ts` (TV Display Maker, Big Screen Timer, Class and Event Games, Online Scoreboard): tool, then option, then ready template, then look. Many small pages that do similar things look thin to Google. Think the same way before adding a page to any other family: can it be an option or a template of a tool we have? A page that is merged gets a redirect, and its saved data keeps its key.
- Keep the other rules: browser-only processing, no forged-document tools, and update README, TESTING.md and the page copy (guide steps, FAQ, article) with every change.

## Tell people what got better

Every user-visible improvement needs an entry at the top of the list in `src/config/updateEntries.ts` (date, route, short title, one-line benefit). This covers design and layout changes too, on the home page, topic pages or the whole site, not only tools: use `/` for the home page and site-wide changes. Add it in the same branch, before the push, never afterwards. `check-hub-coverage.mjs` prints a reminder when a branch changes pages or components and has no new entry. The date is today's real date (run `date`, India time); never a later day. `check-hub-coverage.mjs` fails on a future date. It appears on `/whats-new`, as a note above the tool for 45 days and in the home page "What's new" strip. Also describe the new feature in the tool's own page copy (article, steps, FAQ), not only in the code.

## Rules that stop repeat mistakes

- **Instructions are arrows, not paragraphs (29 Dec).** People do not read long help. Show what to tap with `ArrowSteps` (`components/common/ArrowSteps.tsx`), for example Open the chat > More > Export chat, one row for Android and one for iPhone, and at most one short line below. Hints are one short sentence; never repeat the same help in the start card, a step and Good to know. Longer explanation belongs in the article at the end of the page.
- A tool id in `WORKSPACES` (`src/config/homeSections.ts`) must also have featured copy (`isFeaturedId`, `en.json` `featured`) and a colour entry in `homePageVariants.ts`; without them the home page throws and does not open. `check-hub-coverage.mjs` does not catch this, so after touching `homeSections.ts` run the home page (or call `getWorkspaceTools()` and `getCollections()`) before opening the PR.
- A tool's small print (what is saved in this browser, how to print, what the tool leaves out such as holidays or tax rules) goes in one `ToolNotes` box ("Good to know", `components/common/ToolNotes.tsx`) at the end of the tool, never as loose grey lines or several Note boxes between the options. Warnings about what the person just chose (a margin too small, a limit crossed) stay next to that field.
- In a result area the order is always: main button, then the green `SaveResult` banner, then start over. Never put `SaveResult` above the main button, even when the button hides after saving: it comes back as "Re-… with new settings" when a setting changes.
- **One upload section for every file tool (29 Dec).** The start screen always looks like Merge PDF, from top to bottom: the shared `FileDropZone` (orange dashed box, "Choose a file or drop it here"), the sample as its underlined link (`onSample`, `sampleLabel`), then one `UploadNote` line, but only when there is no `StartGuide` box about getting the file: then the tips go in that box (`steps.notes`), never above it. Say which files it takes in the box (`formatsLabel` when the automatic list is not clear, for example "Text file (.txt) or zip (.zip) from WhatsApp"). Help on getting the file and pictures of the result go below that in the shared `StartGuide`; the videos stand above the box in `VideoTile` (30 Dec). Never write your own Choose file button, sample button or upload box.
- **Fields must not remember anything from a private file.** `ChoiceButtons`, `DateField` and the other shared fields save their value in this browser and in share links (`shareState.tsx`). Wrap a tool in `PrivateFields` when it saves its own choices or when a choice comes from the person's file (the people in a chat, the columns of a sheet).
- A tool's start screen (before a file is chosen) sits inside the big surface card (`calcCard` in `CalcKit.tsx`, `MediaStartCard`, or the same `rounded-[1.75rem] … bg-[var(--theme-surface)]` classes), never a bare `FileDropZone` on the page background. When you fix one tool for either rule, check the rest of its category too.
- **Saving in the browser is always an extra (29 Dec).** Storage can be full, broken or blocked. Never let a failed save (service worker cache, `localStorage`, IndexedDB) stop a page from opening or a tool from working: in `public/sw.js` answer first and save afterwards, and catch the error. `scripts/check-page-opens.mjs` tests this; run it for every tool and after any change to `public/sw.js`.
- Never write `new Blob([bytes as BlobPart], ...)` by hand. Use `pdfBlob(bytes)` or `bytesToBlob(bytes, type)` from `src/lib/pdf/toBlob.ts`.
- `usePersisted` reloads when its key changes, so a key must contain everything that makes the saved data different (for example the team count).
- Every page that reuses one tool component for several routes must pass `key={page.path}`.
- A text box's `onChange` must store exactly what the person typed. Cutting, trimming or rewriting the text while typing makes the cursor jump to the end, so nobody can edit in the middle. Limit with `maxLength`, and shorten or trim only where the value is used (when drawing or building the output).
- Anything that lists tool groups for people to browse (home sections, the "Explore tools" menu, new pages) must use `getListedTopics()` from `src/config/topics.ts`, never its own grouping code. Only the pre-rendered link lists and the "more pages" box on a topic page use `getTopics()`, which also includes variant pages so people and search engines can reach them.
- **No list of every tool on every page (30 Dec).** The footer has the company links and one link for each topic; the Explore tools menu builds its list only when somebody opens it, and a topic's tools only when that topic is opened. Until then every page carried about 5,600 repeated words and 700 links, more than its own text. Never put a full tool list back into the header, the footer or a tool page.
- **Sources are opened, never remembered (30 Dec).** Name a source only after opening it and finding the fact in it; never link a page that could not be read. In December seven of the sixteen court links were dead and the WhatsApp status limit had moved from 30 to 90 seconds. `node scripts/check-sources.mjs` tries every link.
- A tool that gives a file to the person builds it in one function (`makePdf`, `build`) used by both Save and Share, saves with `saveBlob` (never its own copy of the create-a-link code) and shows `ShareFileButton` next to the Save button. Tools that show the shared `SaveResult` banner get Share automatically.
- New print buttons use `printAs()` from `src/lib/pdf/printName.ts`, never a bare `window.print()`. Put `<PrintCreditToggle />` next to every print or download button (the "Made with" tick box). PDFs built with `buildPdfFromSheets`/`buildPaperPdf` add the line themselves; do not pass a credit. A Word file adds `pdfCredit()` as a last small paragraph. `scripts/check-print-credit.mjs` (run by `check-hub-coverage.mjs`) fails when a tool prints or downloads without the toggle; tools meant to stay clean go in its `NO_CREDIT` list with a reason.

## Which pages Google may show (29 Dec)

- `src/config/googlePages.ts` is the one list of pages open to Google. **Every page that is not in it is hidden from Google**: it works for visitors and stays linked, but carries `noindex` and is left out of the sitemap. A new tool therefore starts hidden.
- Open a tool only on what the rivals offer, looked at for real: **paid** (they charge, need an account, add a mark or stop at a small limit), **rare** (no online tool found that does the same job), **better** (ours is a clear step ahead and one line says how) or **next** (being improved now). A few views in Search Console are never a reason, and Google, AI or the phone answering it is a reason to stay out. One exception, only with the owner's yes: **shown**, a page Google already puts on its first page to many people (100 views or more).
- When a tool is finished: add its line with the reason and the month, open its topic page if it is the first, then after the deploy ask Google to index the address.
- Look through the hidden pages again when a tool is finished and with every new Search Console export; note it in `research/PLAN.md`. Take a page out of the list when a rival gives the same for free and ours has no step ahead.
- Never block a hidden page in `robots.txt`; Google must read the page to see the tag. The build stops when the list names a page that does not exist or a topic page does not match its tools.

## The finished tool: what every tool gets from now on (29 Dec)

WhatsApp Chat to PDF (`/whatsapp-chat-to-pdf`, `components/tools/whatsapp/`) is the model. Every new tool, and every old tool we improve, goes through this list in this order. The details of each point are in the sections below; this is the list to tick off.

**A. Before building**
1. Open several real rival pages. Note what they charge for, limit or upload, with the link and the month. No guessing.
2. Name the people who need the tool for real work (lawyer, landlord, shop, teacher) and what each of them must get out of it.
3. Decide the extra: what ours does that the others do not.

**B. The start screen of a file tool, top to bottom, nothing else**
1. `VideoTile` when the tool has videos, then `FileDropZone` (the box itself says "Stays on your device"), the sample link. One `UploadNote` line follows only when the tool has no "How to get the file" box; otherwise every tip about the file goes in the notes at the bottom of that box, and no line stands between the sample link and the boxes.
2. `StartGuide` (`components/common/StartGuide.tsx`): on the left how to get the file, with arrows, only when it comes out of another app; on the right "What you will get" with up to three pictures of real results. **The videos stand at the very top**, above the upload box, in the shared `VideoTile` ("New here? Watch how it works"; owner, 30 Dec), on every tool that has them.
3. **No row of tick marks or promises** (free, no upload, any language). The green badge at the top, the box and the subtitle already say it, and the article explains it. Never write a tool's own copy of these cards.

**C. The tool**
1. The Quick start leads; every other option is an extra on top of it, and no choice is offered twice.
2. Related options are grouped, not cut. All sections open on a computer, only the first on a phone, each closed one with a summary.
3. Fill in what the file already says (title, names, dates) as text people can change.
4. The preview is the real result and scrolls through all pages. Main button, then `SaveResult`, then start over.
5. What the output leaves out or replaces (a photo shown by name only) must stand out in the output, not look like normal content.
6. Test any language, one right-to-left one included, a very long file, an empty one and a wrong one.

**D. The words on the page (this is what Google reads)**
1. Title: the words people search for, then what is different, about 60 characters. Subtitle: 155 characters or fewer, because it is also the Google description and a longer one is cut off with "…".
2. Four short How to use steps.
3. Article sections in this order, tables where things are compared: what to pick for your job, how it is different, the results compared with our own measured numbers, what it cannot do, the special use (law, tax, school) with its caution, when something does not work, privacy.
4. About 8 questions people really ask, each answered in three short sentences at most.
5. Every number and limit in the text is checked against the code. A trademark line when another company's name is used.
6. **Who made it, the checked date and the sources (30 Dec).** Add the page to `src/config/toolSources.ts`: the day it was checked and, when it uses facts from outside, each source with what it was used for. `PageCredits` shows it under the questions of every tool, and the ready-made HTML and the Google details follow. The maker is MyDailyUtils, Bangalore, never a person's name. No outside facts means no sources; never invent one. Every page open to Google needs an entry (`check-hub-coverage.mjs` fails).
7. All of it is visible on the page. Never put text only in the HTML for search engines: Google calls that hidden text and treats it as spam.

**E. The video** (see "Say what makes us different")
0. **No video before the owner has approved the look and feel of the tool** (1 Jan 2027). Nine films had to be made again because the tool still changed.
1. One wide and one phone-size video of the real website being used, about a minute, with voice and captions. **It opens by saying what it is about** (the owner, 29 Dec: "it starts suddenly"): a title picture of about 7 seconds with the job in large words, a real result and the steps, while the voice names the problem and what the video shows. Only then comes the website. **Nothing is drawn in the bottom part of the picture**: YouTube puts its subtitles there, and two lines of text confuse people. Only one short title sits above the website ("1 Print answer sheets"), never the spoken words. The website stands in a dark frame, and while filming only the thin borders are made a little stronger, so cards and boxes can be seen; the page colours stay close to the real page (a grey page was refused). Show every job the tool does. The model is `research/video/omr/film.mjs`. **The phone-size video shows the page inside a drawn phone** (`research/video/phone.mjs`), with a short heading above it that changes at each step (30 Dec). **A second, 25-second phone film** (`research/video/omr/short.mjs`) is made for YouTube and stands on the tool page beside the how-to video as an equal, "Quick look" and "Full guide", each with its own picture, play sign and length (`quick` in `toolVideos.ts`; a small button under the big picture was refused, because it looks like the play button of the other video): a problem, three numbered steps, the result close up, "Nothing is uploaded", our site.
2. The YouTube text and pictures are made with the kit in `research/youtube/` (not in git). No angle brackets in YouTube text.
3. The owner uploads both as Unlisted and sends the links. Add one entry in `src/config/toolVideos.ts` and the pictures in `public/videos`. Every tool shows its videos in a tile of their own at the very top, above the upload box, and above the `JobSwitch` when it has two jobs (`VideoTile`, "New here? Watch how it works"; owner, 30 Dec), on light cards, each with a picture at least 110px wide, a title and one line of text (`card` in `toolVideos.ts`); hide it once files are added. A shrunken YouTube thumbnail and black cards were refused: draw a picture with three or four very large words that make people curious ("40 tests to check tonight?") and a few large shapes (`<name>-card.jpg`, `<name>-quick-card.jpg`). Never the same video twice on a page. The page, the Google details and the shared-link picture follow from it.

**F. Before the push**
1. What's new, README, TESTING.md, search phrases, topic page row, and its line in `src/config/googlePages.ts` (this opens it to Google and puts it in the sitemap).
2. The full `pnpm run build`, `check-hub-coverage`, `check-page-text`, then the page itself at 1440x900, 1366x768 and 375px, and once with the internet off.
3. After the build, `node scripts/check-page-opens.mjs <tool>` (names without a slash, about 25 seconds, needs Chrome). It opens the page on a second visit, with full storage, with broken storage and offline, and fails when a page shows an error or the home page instead of itself. For a tool that saves something, also try it with storage full: the tool must still work, and only the saving may fail, with a plain message.
4. The owner tests on localhost with a real file and says "push". After the merge: check the live page, set the videos to Public, ask Google to index the address.

## Mistakes that must not come back (29 Dec)

The owner corrected these on WhatsApp Chat to PDF and then had to report them again on the next tool. **Before showing any tool, open it beside `/whatsapp-chat-to-pdf` at 1440x900 and compare the start screen, the panel, the buttons and the words. Do not say "ready" before that.** `node scripts/check-tool-consistency.mjs` (run by `check-hub-coverage.mjs`) fails on the points marked (checked). When the owner reports something that could happen on another tool, add it here and to that script in the same change.

- **One job at a time.** When a tool does two jobs (print the sheet, mark the sheet), put the shared `JobSwitch` (`components/common/JobSwitch.tsx`) at the top (only the video tile stands above it): it asks "What do you want to do?", says when each part is used, and marks one card "Open now" and the other "Tap to open". Never save which part was open: the tool always opens on the first one, so nobody lands in the second part without seeing that there are two (30 Dec). Three or more jobs, or jobs on pages of their own (`to`), use the same part with small cards (`TvJobs` joins the four TV board pages). Show only the steps of the chosen job. Never one long list of steps that mixes both. A person in a hurry must know what to do from the first screen.
- **Choosing a file is the start screen, never a numbered step** (checked). It has the shared upload box, the sample link and `StartGuide` (checked), and nothing else. After the file: `PdfFileBar` on top, then the steps.
- **Every panel has Full screen** beside its green label (checked): `large` on `MediaPanel`, `OfficePanel` and `ResultPanel`, `fullView` on `MakerPreview`. The preview fills the width of the panel and scrolls inside its box, as in the WhatsApp tool.
- **One set of button words** (checked): "Make the PDF", then "Your PDF is ready", then "Save PDF". The same for other files: "Make the Excel file", "Your Excel file is ready", "Save Excel file". Never "Save the sheet as a PDF". After the file is ready the main button goes away until something changes.
- **Looking at something large always uses `LargeView`** (checked): it covers the window, with Close in the bar at the top that never scrolls away, and Esc also closes it. Never let a picture grow inside the page with its own close button.
- **No empty strip and no needless scroll bar.** The preview uses the free height of the window (it ends about 12px above the bottom), and in Focus mode the page ends 8px below the longer column (`PinnedPanel`). Check Focus mode at 1366x768 and 1440x900 before showing a tool.
- **Sizes come from the shared parts** (checked): `MainActionButton`, `SaveResult` and `ShareFileButton` are 40px tall with 8px corners on every tool. Change the shared part, never one tool.

## Before you open a PR for a tool page (the checklist that keeps being missed)

1. **Quick start is step 1 of every tool.** The page opens already filled in (ready-made starters such as "WhatsApp status", "Letter to family", "Little kids"), so people only change things. Starters are `ChoiceButtons` with a one-line hint; a starter sets every option, and the choice shows as selected only while the settings still match it. Examples: `VideoCompressor` ("Pick a starter"), `PaperMaker`, `WorkoutPlanner`, `quick/*`. A tool that needs a file shows a sample or an empty-but-working preview, never a blank page.
2. **Desktop: every section open, with no exception (owner's rule, 29 Dec).** This includes "More options" and optional extras. It is now the default in `MakerSection`; never pass `openOnDesktop={false}` (the check fails).
3. **Phone: only the first important section open.** Give it `openAlways openOnDesktop` (Quick start; add the step with the main content only when the tool is useless without it, never more than two). Everything else starts closed with its number and summary. Optional extras say "optional" in the title.
4. Every section has a `summary` built from the current choices.
5. Everything runs in the browser; say so in the small print.
6. **Page width:** wide tool pages, the header, footer, home and hub pages share one cap, `max-w-[1600px]`, so a big screen shows more options per row and less scrolling. The right-hand preview/result panel is 26rem, and 32rem from the `xl` breakpoint. Do not add a narrower cap (`max-w-6xl`, `max-w-7xl`) to a page; check at 1440x900 and 1920x1080, as well as 375px.
7. `node scripts/check-section-pattern.mjs` enforces points 1 to 4 on every new or changed tool component (`check-hub-coverage.mjs` runs it). Fix a failure; do not add exceptions.

## One look for every tool page

Every tool page follows the same design. It was settled through the printables, display, PDF, audio and video, developer, sports and kids, students and writing, and Word, Excel and PowerPoint PRs (#356 to #388). Follow it for every new tool and every change. Never invent a new page layout.

**1. Width: the same wide page everywhere.**
- Every tool uses the wide page (`WIDE_PAGE` in `src/lib/ui/pageWidth.ts`: the whole window on a small laptop, then up to 1600px with a 2.5rem gap at each side), and the How to use guide, questions and article use the same width (`ToolLayout wide wideGuide`). The site header, the footer, the home page and the topic pages use the same `WIDE_PAGE` width (1 Jan 2027), so the logo and the menu never move from page to page. Never give the header a width of its own.
- Every tool page is wide by default (25 Dec): `ToolLayout` defaults to `wide` and `wideGuide`, and every pack entry gets them unless it sets `wide: false`. Never pass `wide={false}` or set `wide: false` without a written reason, and never wrap a tool's start screen or card in `mx-auto max-w-3xl` (or any narrower `max-w-*`) on the page.
- Do not leave a `mx-auto max-w-xl`, `max-w-3xl` or `max-w-4xl` wrapper inside the tool that keeps it narrow on the wide page.
- A tool with no output to preview (scorers, lessons, a single card) still gets the wide page and wide guide, and its card spans the full width. No tool in a category may be narrower than the others.

**2. Two columns when there is something to show: options left, output right, sticky.**
- Whenever the tool has a preview, a result, a file to download or a live number, the options go in the left column. The output, the main button, the green `SaveResult` banner and start over go in the right-hand panel.
- **The panel is pinned (25 Dec).** On a computer (1024px and wider) the panel starts at the top of the page, beside the title, and stays in the same place from there to the end of the page, beside the guide and questions too. The title, options, guide and questions use the width to its left. Every shared panel does this by itself through `PinnedPanel` (`components/common/PinnedPanel.tsx`), so a tool that uses the family layout below gets it without any code of its own. Never write `lg:sticky`, a new grid or your own pinning in a tool; a new panel wraps its content in `PinnedPanel`.
- Use the existing layout for the family; never write a new grid:

  | Family | Layout | Panel width |
  |---|---|---|
  | Printables | `MakerPreview` with `optionsColumn` (`common/MakerColumns.tsx`) | 26rem |
  | Display tools | `ScreenLayout` (`tools/screens/ScreenLayout.tsx`) | 26rem |
  | Word, Excel, PowerPoint | `OfficeLayout` + `OfficePanel` (`tools/shared/OfficeLayout.tsx`) | 26rem |
  | Audio, video, PDF | `MediaLayout` + `MediaPanel` (`tools/media/MediaLayout.tsx`) | 28rem; `narrow` (20rem) for PDF tools whose panel only holds the button and the file |
  | Calculators, developer and text tools | `DevLayout` + `ResultPanel` (`tools/devtools/DevLayout.tsx`) | 28rem |

- **Panel label.** The panel starts with a green label: Live preview, Live result or Your result.
- **Panel order.** Then always: the preview or result, the main button, `SaveResult`, start over. Nothing jumps when the file is ready.
- **The preview shows the real result:** the rotated pages, the watermark, the actual sheets or slides. Never show an unchanged page 1 or a decorative picture.
- **The panel must never be taller than the window,** or it scrolls away and hides its own label. Long previews scroll inside a box (`officePreviewBox`, `PREVIEW_HEIGHT`). Check at 1366x768 and 1440x900 after pressing the main button, so the `SaveResult` banner is showing: the panel ends at least 8px above the bottom of the window.
- **Panel look.** 16px inside (`p-4`), 12px between its rows (`space-y-3`), a 36px label row with a still green dot (never pulsing), 36px Full screen and page arrows, 40px main button with 8px corners. A page drawing sits on the white panel itself, centred in a box as tall as the preview area (white like the planner; the grey backdrop was dropped on 25 Dec).
- **Printables' buttons** are one row: the orange Download (with a page count badge when there are several pages) and Print and Share joined in one outlined button beside it (`MakerActions` with `ShareFileButton className={joinedIconButton}`), then `PrintCreditToggle` and `ClearSavedButton compact slim` below.

**3. Numbered steps: all open on a laptop, only the important ones on a phone.**
- Every group of options is a numbered `MakerSection` (`components/common/MakerSection.tsx`), never a loose card with its own heading.
- **On a laptop every section is open.** Give each one `openOnDesktop`.
- **On a phone only the most important step is open**: usually step 1, plus the one step that holds the main content, such as the text to write, the slide outline or Your details. Give those `openAlways openOnDesktop`. Every other section starts closed and shows its number.
- **Every closed section shows a `summary` line** that says what it holds, built from its current choices with `labelOf` and `joinSummary` (`src/lib/ui/summary.ts`), for example `Clean · Automatic · Normal`. When nothing has been added, show "Not added yet" (`notAddedYet` in the tool's text pack). A summary must never be empty or hard-coded English.
- **More options and optional extras** (an invoice's item and customer lists) are open on a laptop like every other section, and closed on a phone (29 Dec; until then they stayed closed everywhere).
- A section with a big page grid or canvas gets `fullScreen`. Small print goes in one `ToolNotes folded` at the end of the options column.

**4. Phone order.**
- Makers whose output is the point (printables, display tools, Word, Excel and PowerPoint, video makers) show the preview panel first on a phone, kept short with an inside scroll. Calculators and file tools show the options first.
- Reorder only the two whole columns with `order-*`. Never use `order` or `contents` to rearrange pieces inside a column, because the keyboard and screen-reader order would no longer match what people see. Use grid rows and columns instead (see `kids/carry/StepLesson.tsx`).
- Nothing may scroll sideways at 375px. A grid holding text that must be cut short with `truncate` needs `grid-cols-[minmax(0,1fr)]`.

**5. How to make a layout change.**
- **One category at a time.** Convert one trial tool first, get it approved on localhost, then do the rest of the category on one branch.
- **Change the layout only.** Labels, starters, limits, saved settings, file names and file contents stay the same unless the owner asks.
- **Check before and after on every page of the category:** the same fields and values, the same buttons, and the same saved file name and size. A docx, xlsx or pptx hash changes on every run because the zip stores the time, so compare the sizes.
- **Check at 375px:** which sections start open, that every closed one has a summary, no sideways scroll, the start card in place, the panel order.
- **Multi-mode tools** (such as the GPA calculator's modes) are written as hooks that return their parts, so the page is drawn once and the cursor stays in the field being typed in.
- **Check the whole category, not just one page.** When the owner asks to fix one tool for one of these rules, fix every tool in the category the same way, so the pages stay symmetrical in look, options and width.

**6. The top of every tool page.**
- A breadcrumb trail on the left: All tools › the topic › the tool (`ToolCrumbs`), and the green "free, in your browser" badge on the right (`PromisePill look="badge"`).
- The title row: the title, then Pin, Focus mode and the ⋯ More menu (`ToolMoreMenu`: Share this tool, Copy link, Report a problem, Suggest an idea), all 36px `toolbarButton`s. Never add a share or report tile of its own.
- Then one line of description. The tool starts below it.
- **What goes at the top and what goes in the panel.** The buttons at the top (Pin, Focus mode, the ⋯ menu with Share this tool and Copy link) are about the tool page itself. The buttons in the Live preview or result panel are about the output: Download, Print, Share the file, Save as picture, Copy a link to these settings, the Made with tick box and Start again. Never move an output button to the top, and never put a page button (Pin, Focus, Report) in the panel. The panel's buttons stay in two rows at most: the main button with the joined icon group, then the tick box with any small icon buttons and Start again (`ClearSavedButton compact slim`).

**7. Sizes, corners and spacing: one scale, no new numbers.**
Every tool page uses the same few sizes, so buttons, fields and gaps line up and the page looks calm and professional. The scale lives in `src/lib/ui/controls.ts`; reuse its classes and the shared pieces (`fieldClass`, `ChoiceButtons`, `MakerActions`, `ClearSavedButton`, `MakerSection`, `toolbarButton`) instead of writing your own.

| What | Size | Tailwind |
|---|---|---|
| Fields, choices and action buttons inside a tool (Download, Print, Start again, Save settings) | 40px tall | `min-h-10` |
| Small tool buttons (Pin, Focus mode, the ⋯ menu, Full screen, page arrows) | 36px tall | `h-9` (`toolbarButton`) |
| Corners of every button, field and chip | 8px | `rounded-lg` |
| Corners of sections and the preview panel | 12px | `rounded-xl` |
| Text on the one main button and in typed fields | 14px | `text-sm` (main button bold) |
| Text on every other button and chip | 12px semibold | `text-xs font-semibold` |
| Labels / hints under a field, section summaries | 12px semibold / 12px | `text-xs font-semibold` / `text-xs text-slate-500` (never `text-[11px]` in new work) |
| Padding inside sections and the preview panel | 16px | `p-4` / `px-4 pb-4` |
| Between sections, and between stacked fields | 12px | `space-y-3` / `gap-y-3` |
| Between two columns of fields | 24px | `gap-x-6` |
| Between buttons in a row | 8px | `gap-2` |
| From a label to its control | 6px | `mb-1.5` / `mt-1.5` |

- Never mix heights in one row: a button next to a field is 40px like the field.
- Orange is for the main button and the chosen option only. Step numbers, icons and other markers are dark grey (`bg-stone-800`) or quiet grey; a chosen option is a dark orange border (`border-orange-700`, the same orange as the main button, sliders and tick boxes) with a light orange fill (`bg-orange-50 text-orange-900`) and no extra ring. Only the main button is solid orange.
- No decoration that moves or shouts: no pulsing dots, no gradients on controls, no emoji in labels. A still dot or plain text says the same thing.
- A preview area keeps one height: centre the sheet in a box as tall as the preview, on the white panel (no grey backdrop), so a landscape page sits in the middle and the panel does not shrink.
- Never use `rounded-md`, `rounded-xl` or `rounded-2xl` on a control, or `py-2.5`, `min-h-11` or `min-h-12` to make one button stand out. The main button stands out by colour (orange, bold), not by size.
- Tiles that hold content, such as the paper-style cards, may be taller than 40px, but use the same corners, border and text sizes.
- On a phone the same sizes apply; 40px is the smallest tap target inside a tool.
- Before a PR, measure on the page: every button, select and input in the tool is 40px or 36px tall with 8px corners (TESTING.md, "Sizes, corners and spacing").
- Status (25 Dec): the scale, the pinned panel and the page top were settled on Printable Paper Maker and then given to every tool through the shared pieces (`MakerPreview`, `ScreenPanel`, `OfficePanel`, `MediaPanel`, `ResultPanel`, `MakerSection`, `ToolLayout`). Tools that still build their own buttons or panel are listed in TESTING.md ("Tools still on their own layout") and move to the shared pieces one category at a time.

**8. Starters and choices that open another address.**
- When a Quick start choice or a kind button opens another address of the same tool (Lined paper to Dot grid, Weekly planner to Daily planner), it must be a new step in the browser history, so Back and Forward go through the choices. Never use `replace` on such a link. Use `useKindStep()` from `src/lib/ui/makerScroll.ts` in the link's `onClick`: it notes the current choices on the current step and then opens the new address (see PlannerMaker, CareSheets, MealPlanner, RecordSheets; PaperMaker does the same by hand and also handles several papers on one address with a `location.key` effect).
- A choice that stays on the same address just changes the tool; it adds no history step.

**9. Every change people can see goes on the What's new page.**
- Add an entry at the top of `src/config/updateEntries.ts` (today's India date, route, short title, one-line benefit) in the same branch, before the push, never afterwards. Layout, colour and size changes count, and a change to many tools at once uses the route `/`. Also say it in the tool's own page copy, README and TESTING.md (see "Tell people what got better" above).

**10. Settled on 24 and 25 Dec: do not undo these.**
- **Good to know** (`ToolNotes folded`) is one closed-looking line at the end of the options column. It opens by itself on a laptop (1024px and wider) and starts closed on a phone; this is the default, so never pass `openOnDesktop={false}`. Its icon is quiet grey, never orange. All small print goes in it, never loose grey lines between options.
- **No fold inside a fold.** A numbered section never holds another `<details>`, "Show more" or accordion. Help text and "how it works" lists go in Good to know; extra options or a reference with buttons (such as a syntax guide with Add buttons) become their own closed section with "optional" in the title. Show margins, colours, photo adjustments and similar settings directly, not behind a second click. The one allowed fold is "Watch the saved video" in a video tool's result panel, because a second player would make the panel taller than the window.
- **Section headings:** step number in a 24px dark grey circle (`bg-stone-800 text-white`), title 14px bold, the summary 12px grey under it when closed; fold icons and Collapse all are grey.
- **Options inside a section:** one row per group (colours on one line, fonts on one line), 12px semibold labels 6px above the control, 12px grey hints, tick boxes with 12px hints. A chosen option is a dark orange border with a light orange fill and no ring.
- **How to use** (`ToolGuide`): four steps in one row on a laptop, each step a separate card; the number is a 24px dark grey circle like the section numbers, the step text starts under the number. **Questions** are separate cards with a bold title and lighter answer text.
- **Related tools:** compact tool cards in a grid. A special link, such as the studio for mixing PDF steps, is a card in the same grid with a light orange tint and a small tag, never a wide banner.
- **Panel:** still green dot and label, 36px Full screen and page arrows, the main button with the page count badge ("PDF 18"), Print and Share joined beside it, then the Made with tick box and Start again in one row. Output buttons only (see point 6).
- **Header and page edges:** on every tool page the site header uses the page width, so the logo and the menu line up with the breadcrumb and the panel.

- **Preview backdrop is white.** A page drawing sits on the white panel, centred in a box as tall as the preview. No grey (`bg-slate-100`) backdrop behind sheets. Video stages may stay dark.
- **The Quick start leads (29 Dec).** What the person picks there is the main choice. Never offer the same choice again further down under another name (a look that means chat bubbles, then a "Style: chat bubbles" row). When the starters are looks, the picked look stays chosen while the person changes other options, which are extras on top; say how many were changed and that tapping the look again undoes them (see `WhatsAppChatPdf`).
- **Fill in what the file already says (29 Dec).** A title or name found in the person's file goes into the field as real text they can change or delete, not as a grey placeholder.
- **One Quick start, no second preset row.** When a tool gets a Quick start, fold any older "Quick presets" or "Ready decks" row into it and delete the old row. Two rows of ready-made choices in one tool is a mistake.
- **Shared parts own their own Quick start.** When many tools share one part (the audio file tools share `FileTool` and `OutputQuickStart`), give the shared part the Quick start so every tool that uses it gets the same step. Starters for small tools live in `locales/packs/toolstarters.en.json`, one key per tool.
- **Quick start is built the same way everywhere.** Use `StarterChoices` and `starterSummary` (`components/common/StarterChoices.tsx`). Starter labels, hints and values go in a text pack (`locales/packs/*.examples.en.json`, or `pdfstarters.en.json` for PDF tools), never inline. A starter sets every main choice; `activeStarter` is worked out from the current settings, so it shows as chosen only while they match, and the tool's default settings must match one starter so the page opens with one chosen. The label above the buttons is "Pick a starter".
- **A ready-made step is the Quick start.** If a tool already has a step of ready designs, templates, occasions or kinds that fills everything in, move it to step 1 and title it "Quick start: …" (for example "Quick start: pick a design") instead of adding a second set.
- **Summary text lives in the text pack.** Closed-section summaries use keys such as `summaryOwn` ("Your own settings") and `notAddedYet` ("Not added yet") in the tool's `*.ui.en.json`, with `{n}` placeholders for counts; hard-coded English only where the whole tool is still hard-coded.
- **No inner width box.** A tool never wraps its options, start screen or studio in `mx-auto max-w-*` (`3xl`, `6xl`, `7xl`); full-screen show content (boards, players) is the only exception.
- **Start again clears everything (25 Dec).** Start again puts the tool back exactly as it first opened: typed text, photos, logos, marked dates, the shared Your name and logo, and everything kept in this browser. `ClearSavedButton` redraws the whole tool after the tool's own `onClear` (`StartAgainBoundary` in `ToolLayout`, `useRestartTool`), so `onClear` only has to clear what is saved; a tool with `useBrand` also calls its clear. Never keep a logo or photo "for convenience" on Start again. Buttons that restart one thing (a draw, a queue, a match) are not Start again and keep their own names.
- **A starter is not a design (25 Dec).** Ready-made setups that change what is made (how many months, a cover, a year page) go in the Pick a starter row, never mixed into a grid of designs or looks. The design row then always shows the design in use, and a setup that leaves the design free stays chosen whichever design is picked. Two rows must never both look chosen for clashing reasons, and picking one never leaves the other row showing nothing.
- **Tools where the work is by hand.** Merge, split, delete, organize, sign, redact, fill, make fillable, extract pictures, digitize and the scanner have no Quick start (listed with reasons in `NO_STARTER` in `scripts/check-section-pattern.mjs`, owner's decision of 25 Dec). Add a tool there only with the owner's agreement.

**11. Before a PR that changes any tool page, check these on the page itself:**
- 1440x900 and 1366x768: the panel starts beside the title, stays in place while scrolling to the end, and ends above the bottom of the window; the header logo and menu line up with the page edges.
- 375px: no sideways scroll; the panel order follows point 4; closed sections show their summary.
- No text under 12px, no pulsing dot, no orange except the main button and chosen options (sliders and tick boxes count as chosen).
- Every button, field and chip is 40px (36px for the small tool buttons) with 8px corners.
- A starter that opens another address: Back returns to the previous choice and Forward comes back.
- The What's new entry is there.
- The preview sits on white, there is one row of starters, and no section holds a fold.

## Tool text is loaded one tool at a time

Guide steps, questions and articles are not one big file. `src/locales/contentIndex.generated.ts` says which text files hold each tool's text, and a tool page loads only those. Never edit that file by hand and never import `locales/content.ts` or `locales/english.ts` from app code. After you add or change a text pack, run `node scripts/build-content-index.mjs` (`pnpm run dev` and `pnpm run build` do it for you). The build runs `scripts/check-content-split.mjs`, which fails when the loader and `content.ts` disagree. Read the text with `useToolContent` or `usePageGuideContent`, which always call React `use()`; do not add an early return that skips it.

## Say what makes us different (29 Dec)

- Say it on every tool page where it is true, in the title or subtitle, in the "How it is different" section and in one question (the badge and the upload box already say it on the start screen, so no row of tick marks there): nothing is uploaded, it works on the person's device, free, no sign-up. Say "works with the internet off" only after testing it on the built site.
- Never name only English and Hindi when a tool handles any language: write "any language" and give a few examples from around the world. Test some scripts first, including a right-to-left one.
- Lead with uses (lawyer, landlord, shop, teacher) and with what the tool does that others do not. State a fact about other sites only when it was checked, with the month.
- Written help is short: about 6 sections and 8 questions, each answer at most three short sentences, no fact written twice. A long page is not a better page.
- A how-to video comes first, at the top of the tool in its own tile (`VideoTile`). It plays from our YouTube channel (`src/config/toolVideos.ts`): the wide video on a computer, the Short on a phone, and nothing is asked from YouTube before someone presses play. Never put video files in the project; `check-hub-coverage.mjs` fails on them. The video shows the real website being used (pointer, clicks, typing, a real file in and a real result out), never still pictures; it reaches the result first, then the features, and ends on www.mydailyutils.in. Voices: Kokoro `am_michael` or `af_heart`, alternated. Use only sound we may publish.

## Pages that say something of their own

**Prefer a table to paragraphs (29 Dec).** When a written section compares things (who uses it and which settings, what each option does, what a file has and lacks, problem and fix), give the section a `table` (`columns`, `rows`) in its `toolArticles` entry with one short line above it. The page shows it as a table (`SectionTable` in `ToolArticle.tsx`; small blocks on a phone) and the pre-rendered page writes the same words as text. Rows must be true for this tool, with the button names people see on the screen. Look up facts about another app (WhatsApp, Google, a law) at its own help page before writing them.

Tools that come in families (Word templates, PowerPoint makers, Excel makers, printables) share their privacy, "is it free" and "do I need Word" answers, and that is fine. But every page must also say something only it can say: the real sections, slides, columns or formulas of that tool, written from its source data (starters, section lists, sheet builders), never invented. When you add a tool to a family, add a section to its `toolArticles` entry that names what it actually produces and gives advice a reader can use. Then run `node scripts/check-page-text.mjs` after `vite build --ssr src/prerender/shellData.ts --outDir dist-ssr`; it fails when a tool page has fewer than 200 words that no other page repeats.

`node scripts/check-page-text.mjs` (via `pnpm run check:text`) also compares every pair of tool pages. Two pages that share 75% or more of their wording fail the check, because Google then indexes one and leaves the other as "Crawled - currently not indexed". Pairs from 60% up are listed as a warning. Fix a failure by adding something only that page can say (a worked example, its own numbers, its own table), or merge the pages.

**Keeping what people type.** Printables and display tools keep their typed text and choices in this browser with `useSavedSettings` (`src/lib/persist/useSavedSettings.ts`), so a refresh does not wipe them. Put the shared `ClearSavedButton` (orange outline, two taps) at the end of the action row so people can clear what was saved, and add a note near the preview that says so. Never use it for passwords, files, photos, ID, bank or health details, or invoices and receipts with customer names.

## When you add or change a tool: keep search and topic pages in step

Every new tool, and every change to what a tool does, must also update the places that people and Google read. Run `node scripts/check-hub-coverage.mjs` before opening the PR; it lists what is missing (it reads source files only).

1. **Search phrases**: add an entry for the tool in `src/config/searchTerms.ts` with 3 to 6 phrases people really type, in lower case (for example `'join pdf files'`). Home search ranks the tool name first, then these phrases and the tool's keywords, and uses the description only when nothing better matched, so a tool with no phrases is hard to find.
2. **Topic page task table**: add a row (task, tool id, name, one-line note) in `src/content/hubExtras.ts` for the tool's topic.
3. **Topic page text**: if the tool does something the page text does not mention, add it to the "What you can do" section in `src/content/hubs.ts`. Keep each topic's `description` at 160 characters or fewer (it is the meta description) and its `subtitle` one clear sentence. Rewrite a description that has become a long list; name the main jobs, not every tool.
4. **Common questions**: if people would search for the job ("how do I ..."), add a question to `src/content/hubFaqs.ts` before the last (privacy) one. Answers must match what the tool really does and contain no tax, salary, medical or legal facts.
5. **Home page**: if the tool opens a new area, add a hero tile with a `blurb` in `src/config/heroTiles.ts`, mention the area in the home headline text (`homeHeadingAccent`, `homeDescription` in `src/locales/en.json`) and in the home meta description (`index.html`, `src/pages/HomePage2.tsx`, `src/config/site.ts`).
6. **Names**: tool titles lead with the words people search for ("Merge PDF", "Invoice Excel Template Maker"); a "Maker" suffix suits tools that build a file, a topic name suits a section.
7. Then the usual: `src/config/updateEntries.ts`, README, TESTING.md and the results template.

**Extra typefaces in printables.** Rounded modern, Elegant serif and Handwriting (`FontId` `rounded`, `elegant`, `hand`) are drawn as vector outlines, not embedded font files, so no font library is needed: `src/lib/paper/outlineFont.ts` loads `public/fonts/outline/<id>.json` the first time a sheet uses one, and `SheetPreview` and `drawItems` both draw the same path. Rebuild the JSON with `scripts/build-outline-fonts.py` (instructions in its header). To add a typeface, add its id to `FontId`, `FONTS` in `src/lib/records/theme.ts` and the lists in `outlineFont.ts`, and keep its licence text beside the JSON. Only open-licence fonts.
