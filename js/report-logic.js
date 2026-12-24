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
    (x.after || []).forEach((s) => b.push({ type: "facts", title: s.title, rows: s.rows }));
    if (o.next) b.push({ type: "next", title: "Clinician's decision and plan", text: o.next });
    b.push({ type: "small", text: "Proposed local framework, not a validated score. Supports shared decision-making and does not replace it. Age alone is not an exclusion." });
    return { title: "Endoscopy decision report", audience: "doctor", dateLabel: "Date of decision", blocks: b };
  }

  /* IBD and Dysphagia tools: one doctor report shape for every small tool. d comes from tools-page.js */
  function toolDoctor(d, o) {
    const r = d.r, x = r.report || {}, b = [];
    b.push({ type: "headline", text: r.headline, sub: r.sub || "" });
    (r.flags || []).forEach((f) => b.push({ type: "alert", title: f.title, text: [f.text] }));
    if (d.inputs.length) b.push({ type: "facts", title: "Findings entered", rows: d.inputs });
    if (x.table) b.push({ type: "table", title: "Each timepoint", head: ["Timepoint", "Target", "Status"], rows: x.table });
    if (r.rows && r.rows.length) b.push({ type: "facts", title: r.rowsTitle || "Result", rows: r.rows });
    (x.sections || []).forEach((s) => s.rows.length && b.push({ type: "facts", title: s.title, rows: s.rows }));
    (x.tables || []).forEach((t) => t.rows.length && b.push({ type: "table", title: t.title, head: t.head, rows: t.rows }));
    (r.lists || []).forEach((l) => b.push({ type: "list", title: l.title, items: l.items }));
    (x.after || []).forEach((s) => b.push({ type: "facts", title: s.title, rows: s.rows }));
    if (o.next) b.push({ type: "next", title: "Clinician's decision and plan", text: o.next });
    b.push({ type: "small", text: d.footnote });
    return { title: d.title, audience: "doctor", dateLabel: d.date, blocks: b };
  }

  /* Ready-made sentences for "What happens next" */
  const PHRASES = {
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
      if (b.type === "table") b.rows.forEach((a) => L.push("- " + a[0] + ": " + (rep.title === "Treat-to-target alerts (STRIDE-II) report" ? a[2] : rep.title === "Breath test report" ? a[2] + " (" + a[1] + ")" + (a[3] ? ". Post-test probability " + a[3] : "") : a[1] + ". " + a[2])));
    });
    return L.join("\n");
  }

  const api = { PHRASES, due, polypChecks, polypPatient, polypDoctor, ELDER_OUTCOMES, elderOutcome, elderChecks, elderPatient, elderDoctor, toolDoctor, toText };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.ReportLogic = api;
})(typeof window !== "undefined" ? window : globalThis);
