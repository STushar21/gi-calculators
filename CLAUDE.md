# GI Calculators: notes for Claude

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
- Check phone width (390 px) and dark mode after layout changes.
- Wording: British English, sentence case, short.
