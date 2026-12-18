/* ============================================================
   ENDOSCOPY AT 75 AND OVER: THE RULES
   Mirrors Endoscopy_Elderly_Decision_Tool.xlsx. A proposed local
   framework, not a validated score. Age never changes the outcome.
   ============================================================ */
(function (root) {
  "use strict";

  const TIERS = {
    1: { label: "1. Urgent or life-saving", hint: "GI bleeding, obstruction, cholangitis, food bolus, volvulus" },
    2: { label: "2. Suspected cancer or major symptom", hint: "FIT 10 or more, iron deficiency anaemia, dysphagia, alarm symptoms" },
    3: { label: "3. Persistent symptoms, no alarm features", hint: "Dyspepsia, chronic diarrhoea, change in bowel habit with low FIT" },
    4: { label: "4. Screening or surveillance", hint: "Screening request, post-polypectomy or Barrett's surveillance, family history" }
  };
  const WISHES = { wants: "Wants investigation", lacks: "Lacks capacity: best-interests decision", declines: "Has capacity and does not want it" };
  const CFS = ["Very fit", "Well", "Managing well", "Very mild frailty", "Mild frailty", "Moderate frailty", "Severe frailty", "Very severe frailty", "Terminally ill"];
  const CLASS = ["A", "B", "C", "D", "E"];
  const CLASS_TEXT = ["Fit (CFS 1 to 4)", "Mild frailty (CFS 5)", "Moderate (CFS 6)", "Severe (CFS 7)", "Very severe (CFS 8 to 9)"];
  const BANDS = ["", "Low", "Moderate", "High", "Very high"];

  const FLAGS = [
    { id: "hf", label: "Heart failure NYHA III to IV, or decompensation in the last 3 months", prompt: "Heart failure: take care with sedation and bowel-prep fluid shifts." },
    { id: "lung", label: "Severe chronic lung disease", hint: "Home oxygen, FEV1 below 50%, or recent exacerbation admission", prompt: "Severe lung disease: sedation and airway risk, use capnography." },
    { id: "ckd", label: "CKD stage 4 to 5 (eGFR below 30) or dialysis", prompt: "CKD 4 to 5: avoid sodium phosphate preps, and manage fluids and electrolytes." },
    { id: "liver", label: "Advanced liver disease (Child-Pugh B or C)", prompt: "Advanced liver disease: do not exclude variceal bleeding, where benefit is high." },
    { id: "cancer", label: "Metastatic or progressive non-GI cancer, or other prognosis under 1 year" },
    { id: "dementia", label: "Moderate to severe dementia or recurrent delirium", prompt: "Dementia or delirium: check capacity and consent, and plan for delirium afterwards." },
    { id: "admissions", label: "Two or more unplanned admissions in 12 months, or any within 3 months" },
    { id: "nutrition", label: "Malnutrition, or unintentional weight loss over 10%", hint: "Not explained by the target lesion", prompt: "Malnutrition: expect poor healing and sensitivity to sedation." },
    { id: "cardiac", label: "ASA IV, MI or stroke within 3 months, or severe aortic stenosis", prompt: "ASA IV or recent cardiovascular event: risk of instability under sedation." }
  ];

  /* Comorbidity-only Charlson, original 1987 weights. Age points are not used. */
  const CHARLSON = [
    { id: "mi", points: 1, label: "Myocardial infarction" }, { id: "chf", points: 1, label: "Congestive heart failure" },
    { id: "pvd", points: 1, label: "Peripheral vascular disease", hint: "Including aortic aneurysm of 6 cm or more" }, { id: "cva", points: 1, label: "Stroke or TIA" },
    { id: "dementia", points: 1, label: "Dementia" }, { id: "copd", points: 1, label: "Chronic pulmonary disease" }, { id: "ctd", points: 1, label: "Connective tissue disease" },
    { id: "pud", points: 1, label: "Peptic ulcer disease (treated)" }, { id: "liverMild", points: 1, group: "liver", label: "Mild liver disease", hint: "Cirrhosis without portal hypertension, chronic hepatitis" },
    { id: "dm", points: 1, group: "diabetes", label: "Diabetes without end-organ damage" }, { id: "hemi", points: 2, label: "Hemiplegia" },
    { id: "ckd", points: 2, label: "Moderate or severe renal disease", hint: "Creatinine over 265, dialysis or transplant" }, { id: "dmEnd", points: 2, group: "diabetes", label: "Diabetes with end-organ damage" },
    { id: "tumour", points: 2, group: "tumour", label: "Any tumour without metastasis (within 5 years)" }, { id: "leuk", points: 2, label: "Leukaemia" }, { id: "lymph", points: 2, label: "Lymphoma" },
    { id: "liverSevere", points: 3, group: "liver", label: "Moderate or severe liver disease", hint: "Portal hypertension, varices" }, { id: "mets", points: 6, group: "tumour", label: "Metastatic solid tumour" }, { id: "aids", points: 6, label: "AIDS" }
  ];

  /* poly: a polypectomy can be added. patient: plain-English name for the patient report. */
  const PROCEDURES = {
    ogd: { label: "Diagnostic OGD (including unsedated or TNE)", band: 1, patient: "a gastroscopy (a camera test of your food pipe and stomach)" },
    flexi: { label: "Flexible sigmoidoscopy with enema", band: 1, poly: true, patient: "a flexible sigmoidoscopy (a camera test of the lower part of your bowel)" },
    colon: { label: "Colonoscopy with bowel prep", band: 2, poly: true, patient: "a colonoscopy (a camera test of your large bowel)" },
    ogdTx: { label: "Therapeutic OGD or dilation", band: 2, patient: "a gastroscopy with treatment (a camera test of your food pipe and stomach)" },
    eus: { label: "EUS", band: 2, patient: "an endoscopic ultrasound (a camera test with an ultrasound scan)" },
    ercp: { label: "ERCP", band: 3, ercp: true, patient: "an ERCP (a camera test and treatment for your bile ducts)" },
    entero: { label: "Enteroscopy", band: 3, patient: "an enteroscopy (a camera test of your small bowel)" },
    esd: { label: "Colorectal ESD", band: 4, poly: true, patient: "a specialist procedure to remove a growth from your bowel" },
    other1: { label: "Other, low burden", band: 1, poly: true }, other2: { label: "Other, moderate burden (ASGE grade 1 to 2)", band: 2, poly: true },
    other3: { label: "Other, high burden (ASGE grade 3)", band: 3, poly: true }, other4: { label: "Other, very high burden (ASGE grade 4)", band: 4, poly: true }
  };
  const SMSA = {
    size: { label: "Size", options: [["lt10", "Under 10 mm", 1], ["s10", "10 to 19 mm", 3], ["s20", "20 to 29 mm", 5], ["s30", "30 to 39 mm", 7], ["s40", "40 mm or more", 9]] },
    morph: { label: "Morphology", options: [["ped", "Pedunculated", 1], ["ses", "Sessile", 2], ["flat", "Flat", 3]] },
    site: { label: "Site", options: [["left", "Left colon", 1], ["right", "Right colon", 2]] },
    access: { label: "Access", options: [["easy", "Easy", 1], ["diff", "Difficult", 3]] }
  };
  const OVERLAYS = [
    { id: "anticoag", label: "Takes an anticoagulant or antiplatelet", prompt: "Anticoagulant or antiplatelet: apply the local BSG/ESGE (PAUSE-type) plan and consider thrombotic risk. Bleeding risk rises with large polyps and dual antithrombotics." },
    { id: "prep", label: "Poor bowel-prep tolerance expected", hint: "Heart failure, CKD, frailty", prompt: "Poor prep tolerance: consider CT colonography or sigmoidoscopy with enema. Use low-volume, non-phosphate prep." },
    { id: "reversible", label: "Uncorrected reversible problem", hint: "Sepsis, decompensated heart failure, severe anaemia", prompt: "Reversible problem not corrected: optimise first unless the procedure is life-saving." },
    { id: "dnacpr", label: "DNACPR or advance decision (ADRT) in place", hint: "DNACPR is not a contraindication", prompt: "DNACPR is not a contraindication: agree a peri-procedure plan. Check whether any advance decision refuses this procedure." }
  ];

  /* raw = exact wording in the workbook, needed for the audit log */
  const OUTCOMES = {
    go: { raw: "GO", label: "Go", short: "Go", tone: "go", text: "Proceed as for a younger adult, with age-adjusted (reduced) sedation." },
    mod: { raw: "GO-MODIFIED", label: "Go, modified", short: "Modified", tone: "mod", text: "Proceed with the least invasive adequate test, low sedation, a shorter list and a recovery plan. Consider alternatives such as CT colonography or sigmoidoscopy." },
    mdt: { raw: "MDT / ALTERNATIVE", label: "MDT or alternative", short: "MDT", tone: "mdt", text: "Discuss goals with the patient and family, and seek geriatric (CGA) input and an MDT view. Consider CT, CT colonography or supportive care before endoscopy. For a complex polyp, use the polyp MDT." },
    ind: { raw: "INDIVIDUALISE", label: "Individualise", short: "Individual", tone: "mdt", text: "Benefit is uncertain for screening or surveillance in this class. Make a shared decision. Usually not recommended unless the patient strongly wishes it and understands the trade-offs." },
    no: { raw: "NOT RECOMMENDED", label: "Not recommended", short: "Not advised", tone: "no", text: "Do not proceed by default. Document the reasoning, offer supportive care and safety-net advice, and revisit if status or symptoms change." },
    goals: { raw: "MDT - GO IF CONSISTENT WITH GOALS", label: "MDT, go if consistent with goals", short: "MDT, goals", tone: "mdt", text: "Time-critical but high risk. Have a rapid discussion of goals and ceiling of care. If consistent with wishes, go with minimal sedation and the lowest-burden therapeutic approach." },
    comfort: { raw: "ONLY IF IT CHANGES COMFORT-FOCUSED CARE", label: "Only if it changes comfort-focused care", short: "Comfort only", tone: "no", text: "Endoscopy only if the result would alter comfort-focused management, for example a palliative stent for obstruction. Otherwise supportive care." },
    life: { raw: "GO IF LIFE EXPECTANCY OVER ~5 YEARS, ELSE INDIVIDUALISE", label: "Go if life expectancy is over about 5 years, otherwise individualise", short: "Go if over 5 y", tone: "mod", text: "Benefit of surveillance or screening depends on remaining life expectancy. Discuss and individualise." },
    stop: { raw: "STOP - respect patient's decision; supportive care and safety-net", label: "Stop: respect the patient's decision", short: "Stop", tone: "stop", text: "A patient with capacity does not want investigation. Document the discussion, offer supportive care and safety-net advice, and re-offer if wishes change." }
  };
  /* Rows: class A to E. Columns: tier 1 to 4. */
  const MATRIX = [
    ["go", "go", "go", "life"],
    ["go", "go", "mod", "ind"],
    ["mod", "mod", "mdt", "no"],
    ["goals", "mdt", "no", "no"],
    ["comfort", "no", "no", "no"]
  ];

  function charlson(ticked) {
    let sum = 0; const g = {};
    CHARLSON.forEach((c) => { if (!ticked[c.id]) return; if (c.group) g[c.group] = Math.max(g[c.group] || 0, c.points); else sum += c.points; });
    return sum + Object.keys(g).reduce((n, k) => n + g[k], 0);
  }
  const smsaPoints = (k, v) => (SMSA[k].options.find((o) => o[0] === v) || [0, 0, 0])[2];
  function smsa(s) {
    const keys = Object.keys(SMSA), done = keys.filter((k) => s[k]).length;
    if (done < keys.length) return { complete: false, score: null, level: null };
    const score = keys.reduce((n, k) => n + smsaPoints(k, s[k]), 0);
    return { complete: true, score: score, level: score <= 5 ? 1 : score <= 9 ? 2 : score <= 12 ? 3 : 4 };
  }

  function evaluate(i) {
    const flags = FLAGS.filter((f) => i.flags[f.id]), ch = charlson(i.charlson), p = PROCEDURES[i.procedure];
    const poly = !!(p && p.poly && i.polypectomy), sm = poly ? smsa(i.smsa) : null, grade = p && p.ercp ? i.ercp : null;
    const missing = [];
    if (!i.tier) missing.push("Choose the indication.");
    if (!i.wishes) missing.push("Record capacity and wishes.");
    if (!i.cfs) missing.push("Enter the Clinical Frailty Scale.");
    if (!p) missing.push("Choose the procedure.");
    /* DIFFERS FROM WORKBOOK: a half-completed SMSA holds the result back. The workbook ignores it and can under-call complexity. */
    if (sm && !sm.complete) missing.push("Complete all four polyp (SMSA) items.");
    const stop = i.wishes === "declines";
    if (missing.length && !stop) return { ready: false, errors: missing };

    const r = { ready: true, errors: [], stop: stop, flagList: flags, charlson: ch, smsa: sm, grade: grade, polypectomy: poly, complete: !missing.length };
    const many = flags.length >= 2, highCh = ch >= 3;
    r.comorbidShift = many || highCh ? 1 : 0;
    r.comorbidWhy = r.comorbidShift ? [many && flags.length + " flags", highCh && "Charlson " + ch].filter(Boolean).join(" and ") : "";
    if (r.complete) {
      r.base = i.cfs <= 4 ? 0 : i.cfs === 5 ? 1 : i.cfs === 6 ? 2 : i.cfs === 7 ? 3 : 4;
      r.afterComorbid = Math.min(4, r.base + r.comorbidShift);
      r.band = Math.max(p.band, sm ? sm.level : 0, grade ? (grade === 4 ? 4 : 3) : 0);
      r.bandWhy = [p.label, sm && "SMSA level " + sm.level + " (score " + sm.score + ")", grade && "ASGE grade " + grade].filter(Boolean).join(", ");
      r.bandShift = Math.max(0, r.band - 2);
      r.final = Math.min(4, r.afterComorbid + r.bandShift);
      r.matrix = MATRIX[r.final][i.tier - 1];
    }
    r.key = stop ? "stop" : r.matrix;
    r.outcome = OUTCOMES[r.key];

    const P = [];
    if (!stop) {
      if (sm && sm.level === 3) P.push("SMSA level 3: experienced polypectomist. Agree an antithrombotic plan and expect piecemeal resection or a second session.");
      if (sm && sm.level === 4) P.push("SMSA level 4: refer to the polyp MDT and a regional or supraregional endoscopist. Consider specialist EMR or ESD, surgery or conservative management, and document the benefit rationale.");
      if (grade === 4) P.push("ERCP grade 4: refer to an experienced biliary endoscopist or tertiary centre.");
      OVERLAYS.forEach((o) => { if (i.overlays[o.id]) P.push(o.prompt); });
      if (i.wishes === "lacks") P.push("Lacks capacity: document the MCA 2005 best-interests process and proportionality.");
      flags.forEach((f) => { if (f.prompt) P.push(f.prompt); });
      P.push("Always: reduced sedation with capnography, a delirium and falls discharge plan, and safety-net advice.");
    }
    r.prompts = P;
    const N = [];
    if (i.tier === 1 && !stop) N.push({ title: "Urgent case", text: "Do not delay treatment to complete this tool." });
    if (i.age !== null && i.age < 75) N.push({ title: "Under 75", text: "This framework was written for people aged 75 and over." });
    r.notes = N;
    return r;
  }

  /* One row for the Audit Log sheet, columns B to P. Reference, decision and outcome are left for you to fill in there. */
  function auditRow(i, r, today) {
    const cell = (v) => (v === null || v === undefined ? "" : String(v)), p = PROCEDURES[i.procedure];
    return [today, "", i.age, i.tier, i.cfs, r.flagList.length, p ? BANDS[p.band] : "", r.smsa && r.smsa.level, r.band, r.complete ? CLASS[r.final] : "", r.outcome.raw, "", "", r.grade ? "ERCP grade " + r.grade : "", r.charlson].map(cell).join("\t");
  }

  const api = { TIERS, WISHES, CFS, CLASS, CLASS_TEXT, BANDS, FLAGS, CHARLSON, PROCEDURES, SMSA, OVERLAYS, OUTCOMES, MATRIX, charlson, smsa, evaluate, auditRow };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.ElderLogic = api;
})(typeof window !== "undefined" ? window : globalThis);
