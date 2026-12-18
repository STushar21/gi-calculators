/* ============================================================
   REPORTS: THE WORDS
   Builds the doctor and patient reports. Every report is a title
   plus a list of blocks, so they all share one template.
   Edit wording here. Layout is in report-page.js and styles.css.
   ============================================================ */
(function (root) {
  "use strict";
  const pos = (v) => v.indexOf("POSITIVE") === 0;
  const many = (n, w) => n + " " + w + (n === 1 ? "" : "s");
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  /* "around December 2029" or "between February 2027 and June 2027" */
  function due(date, mark) {
    if (!date || !mark) return "";
    const d = date.split("-").map(Number);
    const at = (years) => { const m = d[1] - 1 + Math.round(years * 12); return MONTHS[((m % 12) + 12) % 12] + " " + (d[0] + Math.floor(m / 12)); };
    return mark.lo === mark.hi ? "around " + at(mark.lo) : "between " + at(mark.lo) + " and " + at(mark.hi);
  }

  /* ============================================================
     SIBO
     ============================================================ */
  /* BSG/AGIP leads. acceptAlt: the centre accepts a rise of 10 ppm within 60 min. */
  function siboLead(r, S, acceptAlt) {
    if (!r.isSibo) return pos(r.C.carb) ? "positive" : "negative";
    if (r.C.agip === "POSITIVE" || (r.C.agip === "POSITIVE (alt)" && acceptAlt)) return "positive";
    if (r.C.agip === "BORDERLINE" || (r.C.agip === "POSITIVE (alt)" && r.d.agipMain >= S.agipRise)) return "borderline";
    return "negative";
  }
  const flagOn = (r, name) => r.flags.some((f) => f.name === name && f.level === "flag");

  /* What the tool suggests telling the patient. The clinician can change it. */
  function siboOutcome(r, S, acceptAlt) {
    const lead = siboLead(r, S, acceptAlt);
    if (r.invalid) return "repeat";
    if (lead === "positive") return "positive";
    if (r.isSibo && r.C.ch4 === "POSITIVE") return "methane";
    if (lead === "borderline") return "unclear";
    if (flagOn(r, "Test duration")) return "repeat";
    if (flagOn(r, "Flat trace")) return "unclear";
    return "negative";
  }
  const OUTCOMES = { positive: "Positive", methane: "Raised methane", negative: "Negative", unclear: "Unclear", repeat: "Needs repeating" };

  function siboPatient(i, r, S, o) {
    const sugar = i.substrate.toLowerCase(), k = o.outcome, ch4 = r.C.ch4 === "POSITIVE", b = [];
    const headline = { positive: "Your breath test was positive", methane: "Your breath test showed raised methane", negative: "Your breath test was negative", unclear: "Your breath test result was unclear", repeat: "Your breath test needs to be repeated" }[k];
    b.push({ type: "headline", text: headline });
    let mean;
    if (r.isSibo) mean = {
      positive: ["This suggests there may be more bacteria than usual in your small bowel. This is called small intestinal bacterial overgrowth, or SIBO.", "The test can't confirm this on its own. Your doctor will look at it alongside your symptoms and medical history."].concat(ch4 ? ["The test also showed raised methane, a gas made by some gut microbes. This can be linked to constipation."] : []),
      methane: ["Methane is a gas made by some gut microbes. A raised level can be linked to constipation and bloating.", "The test can't show exactly where in the bowel the gas is made. Your doctor will look at it alongside your symptoms."],
      negative: ["The test did not show signs of too many bacteria in your small bowel.", "No breath test is perfect. If your symptoms carry on, your doctor can talk to you about other causes."].concat(r.C.ch4 === "not measured" ? ["Methane was not measured, so this test can't tell you about that gas."] : []),
      unclear: ["The result was not clearly positive or negative. This is common with breath tests and does not mean that something is wrong.", "Your doctor will decide whether another test would help."].concat(ch4 ? ["The test did show raised methane, a gas made by some gut microbes. This can be linked to constipation."] : []),
      repeat: ["We could not get a reliable answer from this test. It does not tell us whether you have too many bacteria in your small bowel."]
    }[k];
    else mean = {
      positive: ["This suggests your body has difficulty absorbing " + sugar + ", a natural sugar found in some foods.", "Other gut conditions can also cause this result. Your doctor will look at it alongside your symptoms."],
      negative: ["The test did not show difficulty absorbing " + sugar + ", a natural sugar found in some foods."],
      unclear: ["The result was not clearly positive or negative. Your doctor will decide whether another test would help."],
      repeat: ["We could not get a reliable answer from this test."]
    }[k] || ["Your doctor will explain this result."];
    if (k === "repeat") {
      const why = [];
      if (Object.keys(i.prep).some((p) => !i.prep[p])) why.push("one or more of the preparation steps was not completed");
      if (flagOn(r, "Baseline gas")) why.push("the gas level was already high before the test drink");
      if (flagOn(r, "CO2 and sample quality")) why.push("some of the breath samples were not clear enough");
      if (flagOn(r, "Device saturation")) why.push("the gas level was too high for the device to measure");
      if (flagOn(r, "Test duration")) why.push("the test stopped earlier than planned");
      if (why.length) mean.push("This can happen when " + why.join(", or when ") + ".");
    }
    b.push({ type: "text", title: "What this means", text: mean });
    b.push({ type: "next", title: "What happens next", text: o.next });
    b.push({ type: "text", title: "About the test", text: ["You had a drink containing " + sugar + " and then breathed into a device several times. Bacteria in the bowel turn the sugar into gas, which can be measured in your breath."] });
    b.push({ type: "list", title: "Until then", items: ["Don't start antibiotics, supplements or a strict diet because of this result unless your doctor advises it.", "See your GP soon if you have bleeding from your bottom, black poo, weight loss you can't explain, or symptoms that are getting worse.", "Call 999 or go to A&E for sudden, severe tummy pain or heavy bleeding."] });
    return { title: "Your breath test result", audience: "patient", dateLabel: "Date of test", blocks: b };
  }

  function siboConclusion(r, S, acceptAlt) {
    const lead = siboLead(r, S, acceptAlt), ch4 = r.C.ch4 === "POSITIVE";
    if (!r.isSibo) return lead === "positive" ? "Findings consistent with carbohydrate malabsorption" : "No carbohydrate malabsorption by this criterion";
    if (lead === "positive") return ch4 ? "Findings consistent with mixed hydrogen and methane overgrowth" : "Findings consistent with hydrogen-predominant SIBO";
    if (lead === "borderline") return ch4 ? "Raised methane, with a borderline hydrogen rise" : "Borderline for SIBO";
    if (ch4) return "Raised methane, consistent with intestinal methanogen overgrowth";
    return r.nPos ? "Negative by BSG/AGIP, positive by another criterion" : "No SIBO criterion met";
  }
  function siboDoctor(i, r, S, o) {
    const L = root.SiboLogic || require("./sibo-logic.js"), b = [], n1 = (v) => v.toFixed(1);
    const lead = siboLead(r, S, o.acceptAlt);
    const sub = !r.isSibo ? (lead === "positive" ? "To be confirmed clinically. Exclude SIBO first, as it inflates this result." : "Interpret with symptoms.")
      : lead === "positive" ? "To be confirmed clinically. Lead criterion: BSG/AGIP" + (r.C.agip === "POSITIVE (alt)" ? ", by the alternative cut-off (" + S.agipAltRise + " ppm within " + S.agipAltWindow + " min)." : ".")
      : lead === "borderline" ? "BSG/AGIP: rise first reached between " + S.agipBorder + " and " + S.agipWindow + " min. Use clinical judgement or MDT, and consider a glucose test."
      : "Does not exclude overgrowth. Interpret with symptoms and pre-test probability.";
    b.push({ type: "headline", text: siboConclusion(r, S, o.acceptAlt), sub: sub });
    if (r.invalid) b.push({ type: "alert", title: "Test quality may make this result unreliable", text: ["Consider repeating the test before acting on it. See test quality below."] });
    if (r.isSibo) b.push({ type: "text", title: "", text: [r.nPos + " of " + r.nApp + " applicable hydrogen criteria are positive." + (r.nPos && r.nPos < r.nApp ? " The criteria disagree, so interpret with symptoms and transit." : "")] });
    const WORD = { POSITIVE: "Positive", "POSITIVE (alt)": "Positive (alternative)", BORDERLINE: "Borderline", negative: "Negative", "not measured": "Not measured" };
    b.push({ type: "table", title: "Results by criterion", head: ["Criterion", "Definition", "Result"], rows: L.criteriaRows(r, S).filter((c) => c[2] !== "n/a").map((c) => [c[0], c[1], WORD[c[2]]]) });
    b.push({ type: "chart" });
    b.push({ type: "facts", pairs: true, title: "Test details", rows: [
      ["Substrate", i.substrate + (i.dose === null ? ", dose not recorded" : " " + i.dose + " g")],
      ["Analyser", L.ANALYSERS[i.analyser]],
      ["CO2 correction", !i.correct ? "Not applied" : i.rows.some((x) => x.co2 !== null) ? "Applied where CO2 was recorded" : "None, no CO2 recorded"],
      ["Baseline", "H2 " + n1(r.d.baseH2) + " ppm, CH4 " + (r.d.baseCH4 === null ? "not recorded" : n1(r.d.baseCH4) + " ppm")],
      ["Peak hydrogen rise", n1(r.d.peak) + " ppm"],
      ["Maximum methane", r.d.maxCH4 && r.C.ch4 !== "not measured" ? n1(r.d.maxCH4) + " ppm" : "Not recorded"],
      ["Duration", r.d.duration + " min"],
      ["Symptoms", r.symptomText]] });
    const q = r.flags.filter((f) => f.level === "flag" && f.name !== "Criteria disagree").map((f) => f.name + ": " + f.text);
    L.PREP.filter((p) => !i.prep[p.id]).forEach((p) => q.push("Not met: " + p.label + "."));
    b.push({ type: "list", title: "Test quality and cautions", items: q.length ? q : ["No problems flagged."] });
    const ref = root.SiboReference, row = ref && r.row ? ref.patterns[r.row - 1] : null;
    const invalidStep = "Correct the fault and repeat the test before acting on the result.";
    const step = r.invalid ? invalidStep : lead === "borderline" ? "Clinical judgement or MDT. Consider a glucose test or longer sampling before treating." : row ? row[6] : "";
    if (step) b.push({ type: "text", title: "Suggested next step", text: [step.replace(/([^.])$/, "$1.") + " This suggestion is author-proposed and unvalidated."] });
    if (o.next) b.push({ type: "next", title: "Clinician's plan", text: o.next });
    b.push({ type: "small", text: "Positive means the trace meets that criterion, not that the patient has SIBO. No validated gold standard exists. [V] means verify against the primary source." });
    return { title: "Breath test report", audience: "doctor", dateLabel: "Date of test", blocks: b };
  }

  /* ============================================================
     POLYP
     ============================================================ */
  /* Things the clinician must know or confirm before a patient report */
  function polypChecks(i, r) {
    const out = { blocked: "", confirm: "", genetics: false, omitted: [] };
    if (i.cancer !== "none" || i.syn.young) out.blocked = "No patient report when cancer is recorded. This needs a conversation and an individual letter.";
    if (r.cards.bsg.kind === "stop" || (r.life.status === "limited" && r.cards.bsg.kind !== "none")) out.confirm = "I have discussed with the patient why routine surveillance is not advised";
    out.genetics = r.flags.some((f) => /genetics|High familial/.test(f.title));
    out.omitted = r.flags.filter((f) => !/^Poor-quality|^Polyps left/.test(f.title)).map((f) => f.title);
    return out;
  }
  function polypPatient(i, r, o) {
    const c = r.cards.bsg, n = r.tally.total, b = [];
    const family = ["fdrUnder50", "twoFdr", "threeFdr"].indexOf(i.family) > -1;
    const when = due(o.date, c.marks[0]), paren = when ? ", " + when : "";
    let head, plan;
    const examBad = !i.prep || !i.caecum;
    if (c.kind === "repeat") {
      head = examBad ? "You need another examination" : "You need another procedure to finish removing polyps";
      plan = examBad ? ["We could not see all of your bowel clearly enough this time" + (!i.prep ? ", because it was not completely empty" : "") + ". We need to look again before we can plan any future checks."] : ["Not all of the polyps could be removed this time. We need to finish this before we can plan any future checks."];
    } else if (r.hereditary || (c.kind === "none" && family) || /^Consider 5/.test(c.headline)) {
      head = "Your follow-up will be planned individually";
      plan = ["Standard follow-up times do not fit everyone. Your team will agree the right plan with you, based on your results, your age and your family history."];
    } else if (c.kind === "site") {
      head = "We need to check the area in 2 to 6 months";
      plan = ["You had " + (i.large === "none" ? "a polyp" : "a large polyp") + " removed" + (i.large === "piecemeal" ? " in several pieces" : "") + ". A short follow-up examination will check that it has all gone" + paren + "."];
    } else if (c.kind === "interval") {
      head = "Your next colonoscopy is due in " + c.headline;
      plan = ["This is a routine check for new polyps" + (when ? ", due " + when : "") + ". People with findings like yours have a higher chance of growing more polyps, and finding them early means they can be removed."];
    } else if (c.kind === "stop") {
      head = "We are not planning another routine colonoscopy";
      plan = ["Colonoscopy has some risks. For you, the risks of more routine checks are likely to outweigh the benefits. You can ask your team to talk this through again at any time."];
    } else {
      head = i.stage === "baseline" ? "You do not need a follow-up colonoscopy" : "You do not need any more routine colonoscopies";
      plan = [(n ? "Your chance of bowel cancer is low after having these polyps removed, so" : "We found nothing that needs follow-up, so") + " a routine check is not needed."];
      if (i.age < 75) plan.push(i.age < 50 ? "Please take part in NHS bowel screening when you reach the age to be invited." : "Please take part in NHS bowel screening whenever you are invited.");
    }
    b.push({ type: "headline", text: head });
    b.push({ type: "text", title: "Why", text: plan });
    const found = n ? [(i.complete ? "We found and removed " : "We found ") + many(n, "polyp") + " that " + (n === 1 ? "matters" : "matter") + " for planning your follow-up.", "Polyps are small growths on the lining of the bowel. Most are harmless, but some can slowly turn into cancer over many years. Removing them lowers that risk."] : ["We found no polyps that need follow-up."];
    b.push({ type: "text", title: "What we found", text: found });
    if (o.genetics) b.push({ type: "text", title: "Genetics referral", text: ["As we discussed, we would like you to see the genetics team. They look at whether polyps or bowel cancer may run in your family."] });
    b.push({ type: "next", title: "What happens next", text: o.next });
    b.push({ type: "list", title: "When to get help sooner", items: ["See your GP soon if you have bleeding from your bottom, blood in your poo, a lasting change in how often you go, weight loss you can't explain, or tummy pain that does not go away.", "Do this even if your next check is years away or your last one was clear.", "Call 999 or go to A&E for heavy bleeding or sudden, severe tummy pain."] });
    return { title: "Your colonoscopy follow-up", audience: "patient", dateLabel: "Date of colonoscopy", blocks: b };
  }

  function polypDoctor(i, r, o) {
    const c = r.cards.bsg, P = root.PolypLogic || require("./polyp-logic.js"), p = i.polyps, b = [];
    const when = due(o.date, c.marks[0]);
    b.push({ type: "headline", text: c.kind === "interval" && /^(Within|\d)/.test(c.headline) ? "Colonoscopy " + (/^\d/.test(c.headline) ? "in " + c.headline : c.headline.toLowerCase()) : c.headline, sub: (r.hereditary ? "For reference only: follow the hereditary schedule below. " : "") + "BSG/ACPGBI/PHE 2020" + (when ? ", due " + when : "") + "." });
    b.push({ type: "list", title: "Plan", numbered: true, items: c.steps });
    b.push({ type: "text", title: "Reason", text: [(c.why + " " + c.note).trim()] });
    if (r.flags.length) b.push({ type: "alerts", title: "Flags", items: r.flags.map((f) => [f.title, f.text]) });
    const NAMES = { aSmall: "tubular adenoma under 10 mm", aVillous: "villous or tubulovillous adenoma under 10 mm", aLarge: "adenoma of 10 mm or more", aHgd: "adenoma with high-grade dysplasia", sSmall: "sessile serrated lesion under 10 mm", sLarge: "sessile serrated lesion of 10 mm or more", sDys: "sessile serrated lesion with dysplasia", tsa: "traditional serrated adenoma", hpSmall: "hyperplastic polyp under 10 mm", hpLarge: "hyperplastic polyp of 10 mm or more" };
    const list = Object.keys(NAMES).filter((k) => p[k]).map((k) => p[k] + " x " + NAMES[k]).join("; ");
    const STAGE = { baseline: "Baseline", first: "First surveillance", later: "Later surveillance" };
    const LARGE = { enBloc: "Removed en bloc, R0 confirmed", piecemeal: "Removed piecemeal", unclear: "Removed en bloc, R0 not confirmed" };
    const CANCER = { polypR0: "Early polyp cancer, en bloc with clear margins", polypUnclear: "Early polyp cancer, piecemeal or margin not clear", resectedPre: "Resected bowel cancer, 1-year colonoscopy not yet done", resectedYear1: "Resected bowel cancer, 1-year colonoscopy done" };
    const rows = [["Examination", STAGE[i.stage] + ". Preparation " + (i.prep ? "adequate" : "INADEQUATE") + ", caecum " + (i.caecum ? "reached" : "NOT REACHED") + ", polyps " + (i.complete ? "all removed" : "NOT ALL REMOVED") + "."], ["Polyps", list || "None recorded"]];
    if (i.large !== "none") rows.push(["Non-pedunculated, 20 mm or more", LARGE[i.large]]);
    if (i.unclear) rows.push(["Excision", "Complete excision not confirmed"]);
    if (i.cancer !== "none") rows.push(["Cancer", CANCER[i.cancer]]);
    if (i.lifetime !== null) rows.push(["Lifetime adenomas", String(i.lifetime)]);
    rows.push(["Patient factors", "Age " + i.age + ". Age-adjusted Charlson " + r.charlson.total + (r.life.years ? ", modelled life expectancy about " + r.life.years + " years" : "") + ". Clinical Frailty Scale " + (i.cfs || "not recorded") + "."]);
    if (i.family !== "none") rows.push(["Family history", r.family.label + ". UK: " + r.family.uk]);
    b.push({ type: "facts", title: "Findings", rows: rows });
    const cell = (g) => [g.headline, (g.why + " " + g.note).trim()];
    b.push({ type: "table", title: "Other guidelines", head: ["Guideline", "Advice", "Reason"], rows: [["ESGE 2020"].concat(cell(r.cards.esge)), ["USMSTF 2020"].concat(cell(r.cards.usmstf))] });
    if (o.next) b.push({ type: "next", title: "Clinician's plan", text: o.next });
    b.push({ type: "small", text: "Assumes final histology. Not for inflammatory bowel disease. [V] means verify against the primary source." });
    return { title: "Polyp surveillance report", audience: "doctor", dateLabel: "Date of colonoscopy", blocks: b };
  }

  /* ============================================================
     ENDOSCOPY AT 75 AND OVER
     ============================================================ */
  const ELDER_OUTCOMES = { go: "Test recommended", discuss: "Options to be discussed", no: "Test not planned", declined: "Patient has declined" };
  function elderOutcome(r) { return { go: "go", mod: "go", mdt: "discuss", goals: "discuss", ind: "discuss", life: "discuss", no: "no", comfort: "no", stop: "declined" }[r.key]; }
  function elderChecks(i, o) {
    const c = [];
    if (o.outcome === "no") c.push("I have discussed with the patient why the test is not planned");
    if (i.wishes === "lacks") c.push("I have decided who should receive this report under the best-interests process");
    return { blocked: "", confirm: c.join(", and "), genetics: false, omitted: ["Frailty score and class", "Comorbidity scores", "The tool's recommendation, if you have changed it"] };
  }
  function elderPatient(i, r, o) {
    const E = root.ElderLogic || require("./elder-logic.js"), p = E.PROCEDURES[i.procedure], name = (p && p.patient) || "a camera test (endoscopy)", k = o.outcome, b = [];
    b.push({ type: "headline", text: { go: "We recommend a camera test", discuss: "We would like to talk about your options", no: "We are not planning a camera test at the moment", declined: "You have decided not to have a camera test" }[k] });
    b.push({ type: "text", title: "What this means", text: {
      go: ["We think " + name + " would help you. We expect the benefits to outweigh the risks.", "We will plan it around you, including your medicines and how to keep you comfortable and safe."],
      discuss: ["We are considering " + name + ". It has possible benefits and risks, and there may be other ways to help.", "Other options can include a scan, treating your symptoms without a test, or waiting to see how things go. We want to understand what matters most to you before we decide together."],
      no: ["We have thought carefully about " + name + ". At the moment, the risks for you are likely to be greater than the benefits.", "This does not mean your care is stopping. We will still treat your symptoms, and we can look at this again if things change."],
      declined: ["We respect your decision about " + name + ".", "This does not mean your care is stopping. We will still help with your symptoms, and you can change your mind at any time."]
    }[k] });
    b.push({ type: "next", title: "What happens next", text: o.next });
    if (k === "go" && i.overlays.anticoag) b.push({ type: "text", title: "Your blood-thinning medicine", text: ["Keep taking your blood-thinning medicine as normal until we tell you what to do. Don't stop it yourself."] });
    if (k === "go" || k === "discuss") b.push({ type: "list", title: "Questions you may want to ask", items: ["What could this test find, and would it change my treatment?", "What are the risks for me?", "What are the other options, including not having the test?", "Can someone come with me?"] });
    b.push({ type: "list", title: "When to get help sooner", items: ["See your GP soon if your symptoms get worse, or you have trouble swallowing, bleeding from your bottom, or weight loss you can't explain.", "Call 999 or go to A&E if you vomit blood, have black, sticky poo, heavy bleeding, or sudden, severe tummy pain."] });
    b.push({ type: "text", title: "", text: ["You can ask for a second opinion, and you can share this with family or carers if you wish."] });
    return { title: "Your camera test", audience: "patient", dateLabel: "Date of decision", blocks: b };
  }
  function elderDoctor(i, r, o) {
    const E = root.ElderLogic || require("./elder-logic.js"), b = [], p = E.PROCEDURES[i.procedure];
    b.push({ type: "headline", text: r.outcome.label, sub: r.outcome.text });
    r.notes.forEach((n) => b.push({ type: "alert", title: n.title, text: [n.text] }));
    const rows = [["Wishes", E.WISHES[i.wishes]]];
    if (i.tier) rows.push(["Indication", "Tier " + i.tier + ": " + E.TIERS[i.tier].label.slice(3) + "."]);
    if (p) rows.push(["Procedure", p.label + (r.polypectomy ? ", polypectomy" : "")]);
    if (i.age !== null) rows.push(["Age", i.age + " (not used in the result)"]);
    if (i.cfs) rows.push(["Frailty", "Clinical Frailty Scale " + i.cfs + ", " + E.CFS[i.cfs - 1].toLowerCase()]);
    rows.push(["Comorbidity flags", r.flagList.length ? r.flagList.length + ": " + r.flagList.map((f) => f.label).join("; ") : "None recorded"], ["Charlson", r.charlson + ", comorbidity only"]);
    b.push({ type: "facts", title: "Assessment", rows: rows });
    if (r.complete && !r.stop) b.push({ type: "table", title: "How the result was reached", head: ["Step", "Finding", "Class"], rows: [
      ["Frailty", "Clinical Frailty Scale " + i.cfs, E.CLASS[r.base]],
      ["Comorbidity", r.comorbidShift ? r.comorbidWhy + ": one worse" + (r.base === 4 ? " (already E)" : "") : "No change", E.CLASS[r.afterComorbid]],
      ["Complexity", E.BANDS[r.band] + ": " + r.bandWhy + (r.bandShift ? ". " + (r.bandShift === 2 ? "Two" : "One") + " worse, maximum E" : ". No change"), E.CLASS[r.final]],
      ["Matrix", "Final class " + E.CLASS[r.final] + ", tier " + i.tier, r.outcome.label]] });
    if (r.prompts.length) b.push({ type: "list", title: "Prompts", items: r.prompts });
    if (o.next) b.push({ type: "next", title: "Clinician's decision and plan", text: o.next });
    b.push({ type: "small", text: "Proposed local framework, not a validated score. Supports shared decision-making and does not replace it. Age alone is not an exclusion." });
    return { title: "Endoscopy decision report", audience: "doctor", dateLabel: "Date of decision", blocks: b };
  }

  /* Ready-made sentences for "What happens next" */
  const PHRASES = {
    sibo: ["We will arrange a clinic appointment to talk about this result.", "Your doctor will talk to you about treatment options.", "We will contact you to arrange another breath test.", "Please see your GP if your symptoms carry on."],
    polyp: ["We will write to you when your next examination is due.", "We will contact you to arrange the next examination.", "We will arrange a clinic appointment to talk about this.", "You do not need to do anything now."],
    elder: ["We will contact you with a date and instructions.", "We will arrange an appointment to talk this through with you, and your family or carer if you wish.", "We will talk to the wider team and contact you with a plan.", "We will write to your GP with a plan for your symptoms."]
  };

  function toText(rep, o) {
    const L = [rep.title.toUpperCase()];
    if (o.org) L.push(o.org);
    if (o.dateText) L.push(rep.dateLabel + ": " + o.dateText);
    L.push(o.reviewed ? "Reviewed by a clinician" : "NOT YET REVIEWED BY A CLINICIAN");
    rep.blocks.forEach(function (b) {
      if (b.type === "chart") return;
      L.push("");
      if (b.type === "headline") { L.push(b.text.toUpperCase()); if (b.sub) L.push(b.sub); return; }
      if (b.title) L.push(b.title.toUpperCase());
      if (b.type === "text" || b.type === "alert") L.push.apply(L, b.text);
      if (b.type === "next" || b.type === "small") L.push(b.text);
      if (b.type === "list") b.items.forEach((t, n) => L.push((b.numbered ? n + 1 + ". " : "- ") + t));
      if (b.type === "alerts") b.items.forEach((a) => L.push("- " + a[0] + ". " + a[1]));
      if (b.type === "facts") b.rows.forEach((a) => L.push(a[0] + ": " + a[1]));
      if (b.type === "table") b.rows.forEach((a) => L.push("- " + a[0] + ": " + (rep.title === "Breath test report" ? a[2] + " (" + a[1] + ")" : a[1] + ". " + a[2])));
    });
    return L.join("\n");
  }

  const api = { OUTCOMES, PHRASES, due, siboLead, siboOutcome, siboPatient, siboDoctor, polypChecks, polypPatient, polypDoctor, ELDER_OUTCOMES, elderOutcome, elderChecks, elderPatient, elderDoctor, toText };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.ReportLogic = api;
})(typeof window !== "undefined" ? window : globalThis);
