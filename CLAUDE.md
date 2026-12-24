# GI Decision Making Tools: notes for Claude

The owner is a gastroenterology clinician with no coding experience. Explain in plain English and make the edits yourself.

- The SIBO breath test calculator moved to its own site and repository, gi-breath-test. Don't add it back here.
- Plain HTML, CSS and JavaScript. No build step, no frameworks, no packages. `index.html` must open by double-click.
- Hosted on GitHub Pages from the main branch. Keep all paths relative.
- Medical rules live only in `js/*-logic.js`, which must not touch the page. Page code lives in `js/*-page.js`.
- Never change a threshold, interval or guideline rule unless asked. State the source. Mark unverified values [V] and author additions as such.
- After any rule change, update `tests/run-tests.js` and run `node tests/run-tests.js`.
- Never store, send or log patient data. No analytics, no outside scripts or fonts.
- To add a calculator: new tab link and `<main>` in `index.html`, new logic and page files, the name in `PAGES` in `js/app.js`, an entry in `TOOLS` in `js/report-page.js`, and the files in `FILES` in `sw.js`.
- Reports: wording in `js/report-logic.js`, one shared template in `js/report-page.js`. Patient reports must never mention frailty, life expectancy or cancer, and stay locked until a clinician has reviewed them.
- IBD, Dysphagia and IDA tabs are built by `js/tools-page.js` from tool descriptions in `js/ibd-page.js`, `js/dysphagia-page.js` and `js/ida-page.js`. A tool can have `examples` (a Load example menu), a section with `split: true` (starts the second form panel) and `reference` tabs (redrawn by `refresh()`). To add a small tool, add an object to the `tools` list there; its rules go in the matching logic file. Their reports are doctor-only (`tool` in `TOOLS`).
- IBD, Dysphagia and IDA logic mirror the workbooks. IDA ferritin limits are 30 and 148 on purpose (owner's instruction), not the workbook's 45 and 150. The community and hospital set-ups (`pathway()`) are on top of the workbook logic; keep them separate from `calc()`. Deliberate differences are listed at the top of each logic file and in the README. Don't apply the NICE/BSG 2025 updates unless asked.
- Keep WCAG 2.2 AA: label every input, keep input edges on `--field`, 44 px targets, no colour-only meaning. Update the accessibility statement date when you retest.
- Wide windows (1100 px wide and 640 px tall or more) use the fit-to-screen layout at the end of `css/styles.css`: the page never scrolls; two form panels (`<div class="fcol">` inside the form) and a results panel 1.3 times as wide, each scrolling inside. Smaller windows and phones use the normal layout, where `.fcol` does nothing. A new form needs its sections split into two `.fcol` divs (the IBD and Dysphagia builder does this itself).
- Check phone width (390 px) and dark mode after layout changes.
- Wording: British English, sentence case, short.
