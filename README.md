# GI Decision Making Tools: setup guide

Five tabs on one website: polyp surveillance, endoscopy at 75 and over, IBD decision tools, dysphagia decision tools, and the iron deficiency anaemia (IDA) fast track. The SIBO breath test calculator is now its own site, GI Breath Test.
No coding knowledge needed. Do the steps in order.

## 1. Open it on your Mac

1. Double-click the downloaded zip. You get a folder called `gi-calculators`. Move it to Documents.
2. Open the folder and double-click `index.html`. The site opens in your browser. Nothing is online yet.

## 2. Open it in Visual Studio Code

1. Install VS Code from https://code.visualstudio.com and open it.
2. Choose **File > Open Folder** and pick `gi-calculators`.
3. If it asks whether you trust the authors, choose **Yes**.

The list of files is on the left. Click one to see its code. Save with **Cmd + S**, then refresh the browser to see a change.

## 3. Put the code on GitHub

1. Create a free account at https://github.com.
2. In VS Code, choose **Terminal > New Terminal**. Type `git --version` and press Return. If the Mac offers to install developer tools, accept and wait for it to finish.
3. In the same terminal, run these two lines one at a time, with your own name and GitHub email:

       git config --global user.name "Your Name"
       git config --global user.email "you@example.com"

   The name and email are attached to the code, which will be public. GitHub can give you a private address to use instead, under **Settings > Emails**.
4. Click the **Source Control** icon on the left (a branching line).
5. Click **Publish to GitHub**. Sign in through the browser when asked. (If you only see **Initialize Repository**, click that, type `First version` in the message box, click **Commit**, then **Publish Branch**.)
6. Name it `gi-calculators` and choose **public repository**. GitHub's free plan needs a public repository to host a website.

## 4. Switch the website on

1. Go to your `gi-calculators` repository on github.com.
2. Choose **Settings > Pages**.
3. Under **Build and deployment**, set Source to **Deploy from a branch**, Branch to **main**, folder to **/ (root)**. Click **Save**.
4. Wait a few minutes and refresh. Your address appears at the top:
   `https://YOUR-USERNAME.github.io/gi-calculators/`

That address works on any device.

## 5. Add it to your iPhone and Mac

- **iPhone:** open the address in Safari, tap **Share**, then **Add to Home Screen**.
- **MacBook:** open it in Safari, then **File > Add to Dock**.

After one visit it also opens without a connection.

## 6. Make changes later

1. Ask Claude for the change. Say which calculator, what you entered, what it showed and what it should show.
2. Replace the file Claude gives you: click it in VS Code, **Cmd + A**, paste, **Cmd + S**.
3. Open `index.html` in the browser and check it.
4. In **Source Control**, type a short message, click **Commit**, then **Sync Changes**. If it asks to stage all changes, choose **Yes**.
5. The live site updates in a few minutes.

**Connecting Claude to VS Code:** open **Extensions** on the left, search for **Claude Code** (publisher: Anthropic), install it and sign in. It can then edit these files directly, and you approve the changes. `CLAUDE.md` tells it the rules of this project. Check that your Claude plan includes it: https://docs.claude.com/en/docs/claude-code/overview

**If Claude gives you a whole new zip:** unzip it, open the new folder, select everything inside (**Cmd + A**), copy it, and paste into your existing `gi-calculators` folder. Choose **Replace** for each item. Keep your existing folder itself, because it holds the link to GitHub.

## What each file does

| File | Purpose |
|---|---|
| `index.html` | The page frame and the tabs |
| `css/styles.css` | Colours and layout |
| `js/polyp-logic.js` | Polyp guideline rules |
| `js/polyp-page.js` | Polyp form and results |
| `js/elder-logic.js` | Endoscopy 75+ rules, matrix and scoring |
| `js/elder-page.js` | Endoscopy 75+ form and results |
| `js/ibd-logic.js` | IBD rules: escalation, treat to target, non-response timing, starting a biologic, CRC surveillance, and the reference tables |
| `js/dysphagia-logic.js` | Dysphagia rules: the nine workbook tabs T1 to T9 |
| `js/ida-logic.js` | IDA fast track rules: every Calc formula, the routes, frailty matrix, iron status, risk factors, haematology and thresholds |
| `js/tools-page.js` | Shared page builder for the IBD, Dysphagia and IDA tabs, which are made of several small tools |
| `js/ibd-page.js`, `js/dysphagia-page.js`, `js/ida-page.js` | The questions and results for each small tool |
| `js/report-logic.js` | Report wording, and the rules for what patients are told |
| `js/report-page.js` | Report window and template |
| `js/app.js` | Tabs and the copy button |
| `sw.js`, `manifest.webmanifest`, `icons/` | Home screen icon and offline use |
| `tests/run-tests.js` | Checks of the rules (optional) |

## Reports

**Create report** makes a doctor or patient report for polyps and 75+. The IBD, Dysphagia and IDA tools make a doctor report only, because they are for MDT and clinician use. They all use one template: `sheet()` in `js/report-page.js`, styled under "THE REPORT TEMPLATE" in `css/styles.css`. The wording is in `js/report-logic.js`.

- BSG decides the polyp plan. The doctor report still shows every guideline.
- A patient report can't be printed until a clinician adds what happens next and ticks the review box. Any change after that clears the tick.
- No patient report is offered when cancer is recorded. Frailty, life expectancy and flags are left out. The window lists what was left out.
- A patient with a family history that needs its own colonoscopy plan is told that follow-up will be planned individually.
- The hospital heading and contact are remembered on the device. Nothing else typed in the window is saved.
- For endoscopy 75+, the clinician chooses what the patient is told: recommended, to be discussed, not planned, or declined. "Not planned" also needs a tick that it has been discussed.
- Have the patient wording checked by your patient information team before use.

## Clinical points to review

**Polyp: judgement calls in the rules**

- Charlson 3 is borderline: it warns but does not change the interval. A fit person of 70 to 79 scores 3 on age alone. Charlson 4 or more counts as limited.
- Clinical Frailty Scale 7 to 9 counts as limited life expectancy.
- A non-pedunculated polyp of 20 mm or more gets 3-year BSG surveillance even when it is the only polyp.
- 10 or more lifetime adenomas always raises the genetics flag. The UK testing threshold from age 60 is 20, or 10 with a family history, and the flag says which applies.
- En bloc removal of 20 mm or more without confirmed R0 is managed as piecemeal. For ESGE and USMSTF this is a cautious reading, not guideline text.

**Polyp: check against the primary source**

- USMSTF second surveillance after a high-risk baseline (5 years if clear). The table could not be opened.
- USMSTF 2016 intervals after cancer resection.
- ESGE stopping age of 80 and its genetics advice from 10 adenomas. The ESGE 2020 full text could not be opened; only the abstract was read.
- USMSTF age bands 76 to 85 and over 85, taken from your description.
- Charlson weights and age points (original 1987 and 1994 papers).
- WHO 2019 serrated polyposis criteria.

**Endoscopy 75+: differences from the workbook**

1. A half-completed SMSA holds the result back. The workbook ignores it, which can under-call complexity.
2. The advance decision prompt says to check whether the decision refuses the procedure, because a valid refusal is binding. The workbook says only that DNACPR/ADRT is not a contraindication.
3. Extra prompts for the comorbidity flags come from Table 6 of the document.
4. The 10-year survival estimate is left out, because the workbook itself warns it overstates survival in frail people.
5. The matrix can't be edited on the page, so a governed rule can't change by accident. It is `MATRIX` in `js/elder-logic.js`.
6. There is no case log on the site. **Copy audit row** copies one case to paste into the workbook's Audit Log sheet at column B. Add the reference, decision and complication there. Its formulas for that row are replaced by the site's values.

**Endoscopy 75+: to review**

- ERCP always counts as high complexity. A patient with cholangitis and CFS 7 therefore moves from class D to E, and the result becomes "only if it changes comfort-focused care".
- The workbook's Audit Log has no column for ERCP grade, so typing a grade 4 case in by hand gives a class one better than the Decision Tool. Pasting a copied row avoids this.

**IBD: from NHS_IBD_Decision_Tool.xlsx v1.3**

All five decision tools match the recalculated workbook on 80 random cases, every output. The logic is the workbook's, which it says was not updated for NICE and BSG 2025:
- No NICE restriction of infliximab in acute severe UC. The matching NICE and BSG rows are shown beside each result as reference only.
- CRC surveillance uses the older 1, 3 and 5-yearly tiers (NICE CG118), with a note pointing to BSG 2025.
- Low trough with antibodies gives "switch within class", which the workbook's own TDM and sequencing tabs qualify. A note says so.
- One difference: for "Switch to JAK inhibitor" the workbook shows the JAK-failure explanation, because of a text search. The site shows the mechanistic-failure explanation.
- Not included yet: the 5-ASA and steroids, immunomodulators, comparative efficacy charts and trial library tabs.

**Dysphagia: from Dysphagia_Decision_Tool.xlsx**

Matches the recalculated workbook on 80 random cases, every tab, except these deliberate differences:
1. Foreign body retrieval is low risk, so it gets low-risk antithrombotic advice. The workbook gave the high-risk wording.
2. Low-risk procedure on a DOAC: omit the morning dose, as the handbook and BSG/ESGE 2021 say. The workbook said no interruption.
3. Manometry with a normal IRP and no pattern chosen asks for the pattern. The workbook showed a blank.
4. Achalasia treatment uses the type from the manometry result unless you choose one.
5. Some workbook dropdowns split options at commas (T1, T4, T5, T9). The site uses the full options the formulas expect.

To review:
- The P2Y12 advice says stop 5 to 7 days. BSG/ESGE 2021 says 7 days. A note flags it; the wording is unchanged.
- Triage step 3: any age qualifies, so age and weight loss never change the result.
- The README of the workbook lists GUSS, but there is no GUSS calculator.
- EoE thresholds, achalasia criteria and dupilumab's NICE status need local checking.

## Layout on computers

On a window at least 1100 pixels wide and 640 tall, the site fills the screen and the page itself never scrolls: two form panels and a wider results panel, the same grid on every page, each panel scrolling inside if needed. Smaller windows (for example a 1280 × 720 laptop, or browser zoom at 200%) and phones keep the normal scrolling layout. Checked at 1366 × 768, 1536 × 864, 1440 × 900, 1710 × 1112, 1920 × 1080 and 2560 × 1440.

## Accessibility (WCAG 2.2 AA)

The site was checked on 21 December 2026 against WCAG 2.2 AA, the UK public sector minimum: automated axe-core checks of every tab, tool and report in light and dark mode, keyboard-only use, reflow at 320 px and 200% zoom, text spacing and contrast. No failures were found on screen.
- `accessibility.html` is the accessibility statement, linked from the footer. **Fill in the three highlighted items** (who runs the site, a contact email, and the review date) before sharing the site.
- Built in: a skip link, arrow keys on the sub-tabs, input edges with 3:1 contrast, results announced to screen readers when typing pauses, and focus never hidden behind the top bar or the results bar.
- Known gap: PDFs saved from some browsers (Safari on iPhone) are not tagged. This is stated in the statement.
- Not yet done: testing by people who use assistive technology, and an independent audit.

## Privacy and governance

- Nothing typed about a patient is saved or sent. Only the report heading is remembered, on that device.
- Do not add names or NHS numbers, and do not add patient storage without your Trust's information governance team.
- Software that gives patient-specific recommendations can count as a medical device in the UK, whatever its disclaimer says. Ask your Trust's digital or clinical safety team before colleagues use it for patient care.

**IDA fast track: from IDA_Fast_Track_Decision_Tool.xlsx and IDA_Fast_Track_Guide.pdf**

Matches the recalculated workbook (ferritin limits set to 30 and 148 in the workbook copy) on 388 random cases, about 38,000 values, covering all 18 routes, and reproduces the 14 saved worked cases. Deliberate differences:
1. Ferritin limits, on the owner's instruction (December 2026): absolute deficiency below 30 (workbook 45); absolute deficiency unlikely above 148 (workbook 150). The 100 (inflammation) and 200 (haemodialysis) limits are unchanged. Wording that quotes these limits follows them ("101 to 148"). Both can be changed on the Thresholds tab, saved on that device only.
2. Effect on the saved cases: case 2 (ferritin 38, TSAT 9%) now reads "iron deficiency with inflammation" instead of "absolute iron deficiency". Its route, class and endoscopy decision do not change.
3. Ticks can't be left blank, so an unticked red flag, condition or comorbidity flag is a No, and the "unanswered" counts in Missing information never appear. The workbook reads blanks as No too.
4. With age, sex or Hb missing, the site lists what to enter instead of "complete the yellow cells".
5. Saved cases 8 and 14 needed a CFS (and case 14 a ferritin) to give the class and iron status the workbook saved; the examples add CFS 3 and ferritin 9.

Community and hospital set-ups (added December 2026, not in the workbook): the form starts with who is seeing the patient. `pathway()` in `js/ida-logic.js` sits on top of the workbook result and never changes the route, class or tests.
- Community (GP, ACP, practice nurse or pharmacist): refer or not, and to whom (acute medicine same day, gastroenterology suspected cancer or urgent, haematology, maternity, gynaecology, urology). Frail patients (class D or E) who are not acutely unwell: the clinician decides whether secondary care would change the outcome; if not, iron is started in primary care and the pathway stops. Class E gets Advice and Guidance rather than a referral for tests.
- Hospital (consultant, specialist nurse, other doctor, and their specialty): triage 1 same day, 2 urgent suspected cancer, 3 urgent non-cancer, 4 routine, 5 not for investigation; the lead specialty; and whether the patient is with the right one.
- Who decides follows usual NHS practice, by the owner's instruction, until a local scheme of delegation replaces it: ACPs refer within scope and discuss not referring a frail patient with the GP; practice nurses and pharmacists discuss with a GP; specialist nurses vet straight-to-test for fast track and urgent IDA in classes A and B; decisions not to investigate, to modify tests or to discharge need a consultant.

To review: the frailty matrix, the Hb 70 same-day limit and the cell count limits are local proposals in the workbook, and the tool is not yet approved by a governance group.

