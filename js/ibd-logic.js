/* ============================================================
   IBD DECISION TOOLS: THE RULES
   Mirrors NHS_IBD_Decision_Tool.xlsx (version 1.3) formula for formula.
   One deliberate difference: when the result is "Switch to JAK inhibitor"
   (on risankizumab or mirikizumab) the workbook shows the JAK-failure
   rationale, because its text search finds "JAK inhibitor". This shows the
   mechanistic-failure rationale instead.
   The workbook's own caveat stands: the decision logic was NOT updated
   for the NICE and BSG 2025 positions. Those are shown beside the
   result as reference only. Decision support for the Biologics MDT.
   ============================================================ */
(function (root) {
  "use strict";
  const has = (t, s) => String(t).toLowerCase().indexOf(s.toLowerCase()) > -1;  // Excel SEARCH ignores case

  /* ---------- 1. Escalation decision tool ---------- */
  const DISEASES = ["Crohn's Disease", "Ulcerative Colitis"];
  const PHENOTYPES = ["Luminal", "Stricturing", "Penetrating", "Fistulising", "Perianal"];
  const DRUGS = ["Infliximab", "Adalimumab", "Golimumab", "Vedolizumab", "Ustekinumab", "Risankizumab", "Mirikizumab", "Upadacitinib"];
  const LEVELS = ["Low", "Therapeutic", "High", "Not yet tested"];
  const ANTIBODIES = ["Positive", "Negative", "Not applicable"];
  const FC = ["<100", "100-250", ">250"];
  const CRP = ["Normal", "Elevated"];
  const ENDO = ["Healed", "Active", "Not yet performed"];

  /* Drug Reference tab */
  const DRUG_REF = {
    Infliximab: { cls: "Anti-TNF", best: "Fistulising/perianal CD; ASUC rescue; extensive colitis", ind: "5 mg/kg IV wk 0, 2, 6", maint: "5 mg/kg IV q8w", wk: "12-14", rem: "CD ~39% wk 30; UC ~35% wk 8", endo: "~30-45% at 1 yr", next: "IL-23" },
    Adalimumab: { cls: "Anti-TNF", best: "Luminal ileocolonic CD; UC; needle-tolerant", ind: "160/80/40 mg SC", maint: "40 mg SC EOW", wk: "12", rem: "CD ~36% wk 26; UC ~17% wk 8", endo: "~25% at 1 yr", next: "IL-23" },
    Golimumab: { cls: "Anti-TNF", best: "UC only; anti-TNF naive", ind: "200/100 mg SC", maint: "50-100 mg SC q4w", wk: "6", rem: "UC ~18% wk 6", endo: "~30-42% wk 54", next: "IL-23" },
    Vedolizumab: { cls: "Anti-integrin", best: "Favourable safety; elderly/infection risk; slower onset", ind: "300 mg IV wk 0, 2, 6", maint: "300 mg IV q8w / 108 mg SC q2w", wk: "14", rem: "UC ~17-42%; CD ~15-39%", endo: "UC ~40-52% wk 52", next: "IL-23" },
    Ustekinumab: { cls: "IL-12/23", best: "Anti-TNF failure; EIM overlap (psoriasis)", ind: "Weight-based IV single dose", maint: "90 mg SC q8w", wk: "8-16", rem: "CD ~53% wk 44; UC ~44% wk 44", endo: "~29-46% at 1 yr", next: "IL-23" },
    Risankizumab: { cls: "IL-23 (p19)", best: "Anti-TNF/UST-experienced; strong endoscopic data", ind: "600 mg IV (CD) / 1200 mg IV (UC) wk 0, 4, 8", maint: "360 mg SC q8w", wk: "12", rem: "CD ~45% wk 12; FORTIFY ~52% wk 52", endo: "~47% wk 52 (best-in-class)", next: "JAK inhibitor" },
    Mirikizumab: { cls: "IL-23 (p19)", best: "UC; anti-TNF/VDZ/UST-experienced", ind: "300 mg IV wk 0, 4, 8", maint: "200 mg SC q4w", wk: "12", rem: "UC ~24-50%", endo: "~46% wk 40", next: "JAK inhibitor" },
    Upadacitinib: { cls: "JAK1 inhibitor (oral)", best: "Rapid-onset need; needle-averse; multi-biologic failure", ind: "45 mg OD 8-12 wk", maint: "15 mg OD (or 30 mg OD)", wk: "8-12", rem: "CD ~39-46% wk 12; UC ~26-34% wk 8", endo: "Among highest reported", next: "Unused biologic class / MDT" }
  };

  const RATIONALE = {
    surgical: "Stricturing/penetrating phenotype with active endoscopic disease and elevated FC despite medical therapy — medical optimisation unlikely to be sufficient.",
    tdm: "No current trough/antibody data but objective markers suggest active disease — obtain TDM before deciding intensify vs switch.",
    jak: "JAK inhibitor mechanistic failure suspected — small molecule has no TDM target, so escalation is dose- or MDT-based.",
    within: "Low trough with positive antibodies indicates immunogenic (antibody-mediated) clearance.",
    intensify: "Low trough with no antibodies indicates simple under-dosing — pharmacokinetic failure.",
    switch: "Therapeutic drug level with ongoing objective inflammation indicates mechanistic (pharmacodynamic) failure — switching class, not dose, is indicated.",
    repeat: "Mildly elevated FC with normal CRP — recheck before committing to escalation.",
    cont: "Biomarkers and endoscopy support disease control — maintain current regimen.",
    other: "Input pattern spans several categories — review individually with the loss-of-response pathway."
  };

  function decision(i) {
    const need = [["disease", "Choose the disease"], ["phenotype", "Choose the phenotype"], ["drug", "Choose the current drug"], ["level", "Choose the trough level"], ["abs", "Choose the antibody result"], ["fc", "Choose the calprotectin band"], ["crp", "Choose the CRP"], ["endo", "Choose the endoscopy status"]];
    const errors = need.filter((n) => !i[n[0]]).map((n) => n[1]);
    if (errors.length) return { ready: false, errors };
    const fcHigh = i.fc === ">250", active = i.endo === "Active";
    let key, text;
    if ((i.phenotype === "Stricturing" || i.phenotype === "Penetrating") && active && fcHigh) { key = "surgical"; text = "Surgical review"; }
    else if (i.level === "Not yet tested" && i.drug !== "Upadacitinib" && (fcHigh || i.crp === "Elevated" || active)) { key = "tdm"; text = "Perform TDM"; }
    else if (i.drug === "Upadacitinib" && (fcHigh || active)) { key = "jak"; text = "MDT review (JAK inhibitor mechanistic failure — consider dose increase to 30mg OD or switch to an unused biologic class)"; }
    else if (i.level === "Low" && i.abs === "Positive") { key = "within"; text = "Switch within class"; }
    else if (i.level === "Low" && i.abs === "Negative") { key = "intensify"; text = "Intensify dose / Shorten interval"; }
    else if (i.level === "Therapeutic" && (fcHigh || active)) { key = "switch"; text = "Switch to " + DRUG_REF[i.drug].next; }
    else if (i.fc === "100-250" && i.crp === "Normal") { key = "repeat"; text = "Repeat monitoring"; }
    else if (i.fc === "<100" && i.crp === "Normal" && !active) { key = "cont"; text = "Continue therapy"; }
    else { key = "other"; text = "MDT review (pattern not fully classified — discuss individually)"; }
    /* FIX: key decides the rationale; the workbook's text search picks the JAK wording for "Switch to JAK inhibitor" */
    const mdt = has(text, "Switch") || has(text, "Surgical") || has(text, "MDT") ? "Yes" : "Consider case-by-case";
    const tone = { surgical: "red", jak: "red", switch: "red", within: "red", tdm: "amber", intensify: "amber", repeat: "amber", other: "amber", cont: "green" }[key];
    return { ready: true, key, text, mdt, rationale: RATIONALE[key], tone, ref: DRUG_REF[i.drug], nice: niceFor(i.drug, i.disease) };
  }

  /* NICE-BSG Reference tab (verified December 2026 in the workbook). Reference only, never changes the result. */
  const NICE = [
    ["Infliximab", "UC", "TA329 (Feb 2015)", "Moderate-severe UC after conventional failure/intolerance; least expensive suitable option", "Course until failure or 12 months, then review; reassess at least 12-monthly", "Suggested"],
    ["Infliximab (ASUC)", "UC", "TA163 (Dec 2008); NG130 2025", "Only if ciclosporin contraindicated/inappropriate", "MDT-led", "Infliximab OR ciclosporin rescue after 3 or more days of IV steroids"],
    ["Infliximab / adalimumab", "CD", "TA187 (May 2010)", "Severe active CD (CDAI 300 or more / HBI 8-9 or more) failing conventional therapy; IFX also fistulising CD", "12 months then review; consider trial withdrawal in stable remission", "Adalimumab recommended; infliximab suggested; preferably with purine analogue; routine withdrawal after 1 yr not suggested"],
    ["Adalimumab", "UC", "TA329", "As above", "As above", "NOT suggested (conditional, low certainty)"],
    ["Golimumab", "UC", "TA329 (commercial arrangement)", "As above", "As above", "Suggested"],
    ["Vedolizumab", "UC", "TA342 (Jun 2015)", "After conventional or TNF failure (commercial arrangement)", "Reconsider if no benefit by wk 10; 12-month review", "Suggested"],
    ["Vedolizumab", "CD", "TA352 (Aug 2015)", "Only if TNF inhibitor failed/not tolerated/contraindicated", "Stop if no benefit by wk 14; 12-month review", "NOT suggested (conditional, low certainty)"],
    ["Ustekinumab", "CD", "TA456 (Jul 2017)", "After conventional or TNF failure/intolerance/contraindication", "Per TA / local policy", "Suggested"],
    ["Ustekinumab", "UC", "TA633 (Jun 2020)", "Only if TNF inhibitor failed/not tolerated/unsuitable", "Per TA / local policy", "Suggested"],
    ["Tofacitinib / filgotinib / ozanimod / etrasimod", "UC", "TA547 (Nov 2018) / TA792 (Jun 2022) / TA828 (Oct 2022) / TA956 (Mar 2024)", "Defined moderate-severe UC criteria (wording not re-verified)", "Check TA", "Suggested"],
    ["Upadacitinib", "UC", "TA856 (Jan 2023)", "Conventional or biological therapy failed/not tolerated", "Check TA; MHRA risk-factor restrictions", "Recommended (conditional, high certainty)"],
    ["Upadacitinib", "CD", "TA905 (Jun 2023)", "After no/loss of response or intolerance to a biological, or TNF inhibitors unsuitable", "Check TA; MHRA restrictions", "Suggested"],
    ["Risankizumab", "CD", "TA888 (May 2023)", "No/loss of response or intolerance of a biological, or TNF inhibitors unsuitable (wording partly truncated)", "Commercial arrangement", "Suggested"],
    ["Risankizumab", "UC", "TA998 (Aug 2024)", "After conventional/biological failure AND TNF inhibitor failed/not tolerated/unsuitable", "Commercial arrangement", "Suggested"],
    ["Mirikizumab", "UC", "TA925 (Oct 2023)", "Only after TNF failure/not tolerated/unsuitable; least expensive of VDZ/UST/MIRI", "Check TA", "Suggested"],
    ["Mirikizumab", "CD", "TA1080 (Jul 2025)", "No/loss of response or intolerance of a biological, or TNF inhibitors unsuitable", "Check TA", "Not separately itemised in summary read"],
    ["Guselkumab", "UC / CD", "TA1094 / TA1095 (Aug 2025)", "UC: after conventional, biological or JAKi failure AND TNF failure/unsuitable; least expensive of GUS/MIRI/VDZ", "Check TA", "Not covered in summary read"],
    ["Darvadstrocel", "Perianal CD", "TA556 (Jan 2019)", "NOT recommended", "n/a", "Setons, MRI+EUA, infliximab first-line, flap/LIFT"],
    ["TDM (anti-TNF)", "CD", "HTG401 (formerly DG22)", "Evidence insufficient for routine adoption of ELISA kits", "n/a", "Reactive anti-TNF TDM may guide optimisation; no role for non-anti-TNF agents"],
    ["Faecal calprotectin", "IBD", "Diagnostics guidance (DG11)", "Diagnostic use", "n/a", "Under 100 likely remission; 100-200 intermediate; over 200 low likelihood (STRIDE-II uses 100-250)"],
    ["JAKi / S1P pre-conception washout", "IBD", "Not in TAs", "n/a", "n/a", "Stop 3 or more months before conception (SmPC upadacitinib: 4 weeks)"],
    ["Infant live vaccines", "IBD", "n/a", "n/a", "n/a", "Postpone 12 months if mother continued advanced therapy in pregnancy"],
    ["CRC surveillance", "IBD", "CG118 (1/3/5-yearly)", "Colonoscopic surveillance risk tiers", "n/a", "BSG 2025: start 8 yrs from onset or at PSC diagnosis; single risk factor or calculator; population risk reassessed 10-yearly"]
  ];
  function niceFor(drug, disease) {
    const d = disease === "Ulcerative Colitis" ? "UC" : "CD";
    return NICE.filter((r) => r[1].indexOf(d) > -1 && has(r[0], drug));
  }

  const TDM = [
    ["Infliximab", "5 µg/mL or more", "10 µg/mL or more", "Higher threshold (7-10) for aggressive phenotypes"],
    ["Adalimumab", "7.5 µg/mL or more", "7.5-10 µg/mL or more (extrapolated)", "Low threshold to switch class if antibody positive"],
    ["Golimumab", "Not formally validated in UK practice", "Not licensed for fistulising CD", "Emerging data ~2.5-4 µg/mL"],
    ["Vedolizumab", "No firm consensus; cohort data over 12-15 µg/mL maintenance", "Not established", "Shorten interval to q4w IV as first escalation step"],
    ["Ustekinumab", "No hard consensus; cohort data over 1-3 µg/mL", "Emerging data only", "Shorten interval to q4w SC as first escalation step"],
    ["Risankizumab", "Not yet established in routine UK practice", "Not established", ""],
    ["Mirikizumab", "Not yet established in routine UK practice", "Not established", ""],
    ["Upadacitinib", "Not applicable (dose-based, not level-based)", "Not applicable", "Dose increase 15 to 30 mg OD if inadequate response"]
  ];
  const TDM_ALGO = [["Low", "Negative", "Sub-therapeutic dosing", "Intensify dose"], ["Low", "Positive", "Immunogenic clearance", "Switch (within-class only if low titre + optimise immunomodulator)"], ["Therapeutic", "N/A, active disease", "Mechanistic failure", "Switch to alternative mechanism of action"], ["Therapeutic", "N/A, no inflammation", "Non-IBD driver of symptoms", "Do not escalate biologic; investigate alternative cause"]];
  const SEQUENCING = [
    ["Anti-TNF failure (primary non-response)", "Ustekinumab, Vedolizumab, or IL-23 agent", "A second anti-TNF", "Discuss true mechanistic failure vs under-dosing at induction"],
    ["Anti-TNF failure (secondary LOR, antibody+)", "Switch mechanism of action", "2nd anti-TNF only if low-titre + optimised immunomodulator", "TDM result should directly inform choice"],
    ["Anti-TNF failure (secondary LOR, therapeutic level)", "Switch mechanism of action", "N/A", "Confirms need for new mechanism of action"],
    ["Vedolizumab failure", "Ustekinumab, IL-23 agent, or anti-TNF (if naive)", "Upadacitinib if rapid onset prioritised", "Consider extended induction assessment (wk 14) before declaring failure"],
    ["Ustekinumab failure", "IL-23 selective agent (Risankizumab/Mirikizumab) or Upadacitinib", "Vedolizumab or anti-TNF if unused", "IL-23-selective switch has mechanistic rationale"],
    ["Risankizumab failure (IL-23)", "Upadacitinib, or unused biologic class", "Mirikizumab generally not recommended (shared pathway)", "Reserve for genuinely refractory, MDT-discussed cases"],
    ["Upadacitinib failure", "Unused biologic mechanism", "Dose increase 15 to 30 mg if not yet trialled", "Multi-mechanism failure: trial referral + surgical discussion"]
  ];

  /* ---------- 2. Treat-to-target alerts (STRIDE-II) ---------- */
  const T2T_POINTS = [["Week 12", "Clinical response"], ["Week 14", "Biomarkers (CRP/FC) + TDM"], ["Week 26", "FC/CRP + steroid-free status"], ["6-12 months", "Endoscopy/MRE: mucosal/transmural healing"], ["Annual", "Deep remission review"]];
  const T2T_STATUS = ["Active", "Healed", "Not yet performed"];
  const num = (x) => typeof x === "number" && isFinite(x);
  function rag(fc, crp, status) {
    if (status === "Active" || (num(fc) && fc > 250) || (num(crp) && crp > 10)) return { tone: "red", text: "RED — target not met, trigger loss-of-response pathway" };
    if ((num(fc) && fc >= 100 && fc <= 250) || (num(crp) && crp > 5 && crp <= 10)) return { tone: "amber", text: "AMBER — recheck in 4-8 weeks" };
    if (num(fc) && fc < 100 && num(crp) && crp <= 5) return { tone: "green", text: "GREEN — on target" };
    return { tone: "", text: "Awaiting data" };
  }
  function t2t(rows) {
    const out = rows.map((r) => rag(r.fc, r.crp, r.status));
    const done = out.filter((x) => x.tone);
    return { ready: done.length > 0, errors: ["Enter a calprotectin or CRP result at one or more timepoints"], rows: out, latest: done.length ? out[out.map((x) => !!x.tone).lastIndexOf(true)] : null, index: out.map((x) => !!x.tone).lastIndexOf(true) };
  }

  /* ---------- 3. CRC surveillance (older NICE CG118 1/3/5-yearly tiers) ---------- */
  const EXTENT = ["E1 Proctitis", "E2 Left-sided", "E3 Extensive/Pancolitis"];
  const INFLAM = ["None (quiescent)", "Mild", "Moderate-Severe"];
  const FAMHX = ["None", "FDR ≥50 years", "FDR <50 years"];
  function crc(i) {
    const need = [["psc", "Answer the PSC question"], ["extent", "Choose the colitis extent"], ["years", "Enter years since symptom onset"], ["inflam", "Choose the inflammation activity"], ["pip", "Answer the post-inflammatory polyps question"], ["stricture", "Answer the stricture question"], ["dysplasia", "Answer the dysplasia question"], ["famhx", "Choose the family history"]];
    const errors = need.filter((n) => i[n[0]] === "" || i[n[0]] === null || i[n[0]] === undefined).map((n) => n[1]);
    const status = i.psc === "Yes" ? "In surveillance programme — PSC is an independent high-risk driver regardless of extent/duration"
      : i.extent === "E1 Proctitis" ? "Not routinely included — manage as average population risk unless risk factors develop"
      : num(i.years) && i.years < 8 ? "Not yet due — start surveillance at 8 years from symptom onset" : "In surveillance programme";
    const risk = has(status, "Not routinely") || has(status, "Not yet due") ? "N/A"
      : i.psc === "Yes" || i.stricture === "Yes" || i.dysplasia === "Yes" || i.inflam === "Moderate-Severe" || i.famhx === "FDR <50 years" ? "High risk"
      : i.pip === "Yes" || i.famhx === "FDR ≥50 years" || i.inflam === "Mild" ? "Intermediate risk"
      : i.inflam === "None (quiescent)" ? "Low risk" : "Awaiting data";
    const interval = { "High risk": "1 yearly (annual)", "Intermediate risk": "3 yearly", "Low risk": "5 yearly", "N/A": status }[risk] || "Complete all inputs above";
    const mdt = i.dysplasia === "Yes" || has(risk, "High risk") ? "Yes — discuss at IBD/colorectal MDT" : "Not on these findings alone — routine surveillance pathway";
    const tone = risk === "High risk" ? "red" : risk === "Intermediate risk" ? "amber" : risk === "Low risk" ? "green" : "";
    return { ready: !errors.length, errors, status, risk, interval, mdt, tone };
  }

  /* ---------- 4. Conventional-to-biologic switch ---------- */
  const DX = DISEASES;
  const PHENO_HIGH = ["None", "Stricturing", "Penetrating", "Perianal fistulising", "Extensive with deep ulceration"];
  const ASA = ["Not applicable (CD)", "Not yet trialled", "Optimised dose — adequate response", "Optimised dose — inadequate response"];
  const STEROID = ["Steroid-naive", "Responsive — tapering successfully", "Steroid-dependent", "Steroid-refractory"];
  const IMM = ["Not yet indicated", "Not tried", "Trialled — tolerated but ineffective", "Trialled — intolerant", "Contraindicated"];
  function conventional(i) {
    const need = [["dx", "Choose the diagnosis"], ["pheno", "Choose the phenotype feature"], ["asa", "Choose the 5-ASA status"], ["steroid", "Choose the steroid response"], ["courses", "Enter steroid courses in the past 12 months"], ["imm", "Choose the immunomodulator status"]];
    const errors = need.filter((n) => i[n[0]] === "" || i[n[0]] === null || i[n[0]] === undefined).map((n) => n[1]);
    const immFail = ["Trialled — tolerated but ineffective", "Trialled — intolerant", "Contraindicated"].indexOf(i.imm) > -1;
    let text, trigger;
    if (i.pheno !== "None") { text = "Escalate to biologic now (top-down) — complex/high-risk phenotype bypasses conventional step-up"; trigger = "Bypass/top-down criterion"; }
    else if (i.steroid === "Steroid-refractory") { text = "Escalate to biologic now — steroid-refractory disease"; trigger = "Steroid-refractory"; }
    else if (i.steroid === "Steroid-dependent" || (num(i.courses) && i.courses >= 2)) { text = "Escalate to biologic now — steroid-dependent disease"; trigger = "Steroid-dependent / ≥2 courses in 12 months"; }
    else if (immFail) { text = "Escalate to biologic now — immunomodulator failed or not viable as a bridging strategy"; trigger = "Immunomodulator failure/intolerance/contraindication"; }
    else if (i.dx === "Ulcerative Colitis" && i.asa === "Optimised dose — inadequate response") { text = "Add/optimise corticosteroid induction — reassess against steroid-refractory/dependent criteria at next review"; trigger = "5-ASA inadequate — steroid induction indicated first"; }
    else { text = "Continue/optimise conventional therapy — reassess trigger criteria at each flare or scheduled review"; trigger = "None met yet"; }
    const escalate = has(text, "Escalate to biologic");
    return { ready: !errors.length, errors, text, trigger, escalate, tone: escalate ? "red" : trigger === "None met yet" ? "green" : "amber",
      mdt: escalate ? "Yes — confirm trigger criterion and agree first-line agent at Biologics MDT" : "Not yet — continue conventional therapy and reassess" };
  }

  /* ---------- 5. Non-response timing ---------- */
  const TIMING = {
    "Infliximab": [6, 12, 14, "Dose intensification / accelerated induction rather than waiting"],
    "Adalimumab": [4, 12, 14, "Weekly dosing / 80 mg EOW guided by trough"],
    "Golimumab": [3, 6, 14, "None routinely; continue only if response by wk 12-14"],
    "Vedolizumab": [6, 10, 14, "Additional dose at week 10 (CD); judge at wk 10-14"],
    "Ustekinumab": [8, 16, 16, "Week-8 SC dose is the extension; judge at wk 16"],
    "Risankizumab": [6, 12, 24, "Further 12 weeks of induction per SmPC"],
    "Mirikizumab": [6, 12, 24, "Additional IV induction doses per SmPC"],
    "Upadacitinib (UC)": [3, 8, 16, "45 mg continued to wk 16 per SmPC"],
    "Upadacitinib (CD)": [3, 12, 24, "45 mg continued to wk 24 per SmPC"]
  };
  const RESPONSE = ["Responding", "Partial response", "No response"];
  const WORKUP = ["Dose (mg/kg, current weight), schedule, missed doses, adherence, technique", "Infection: C. difficile, stool culture, CMV biopsy in refractory UC", "Objective inflammation: CRP, faecal calprotectin, endoscopy, MRE/IUS as needed", "Trough level + antibodies (sample just before next dose; note assay type)", "Non-IBD causes: bile acid, SIBO, coeliac, IBS overlap, strictures/abscess"];
  function timing(i) {
    if (!i.agent || !num(i.weeks) || !i.status) return { ready: false, errors: ["Complete all three inputs"], text: "Complete all three inputs" };
    const t = TIMING[i.agent], w = i.weeks;
    let text;
    if (w < t[0]) text = "Too early - continue induction; check dose, schedule and adherence only";
    else if (w < t[1]) text = i.status === "No response" ? "Early signal only - bring forward the work-up (dose, adherence, infection, CRP/FC); do NOT declare failure" : "Early signal present - continue to formal assessment";
    else if (i.status === "Responding") text = "Response confirmed at formal assessment - proceed to maintenance; FC/CRP at week 26";
    else if (w < t[2]) text = i.status === "Partial response" ? "Partial response - run work-up and use the extended-induction option below" : "Non-response at formal assessment - run full work-up now; extension only if licensed and partial signal";
    else text = "Primary non-response - declare, complete work-up, MDT and switch mechanism";
    const mdt = has(text, "Primary non-response") ? "Yes - confirm at Biologics MDT before switching" : has(text, "Non-response at formal") ? "Yes - discuss work-up result and next step" : "Not yet";
    const tone = has(text, "Primary non-response") || has(text, "Non-response at formal") ? "red" : has(text, "Response confirmed") ? "green" : "amber";
    return { ready: true, text, mdt, tone, early: t[0], formal: t[1], latest: t[2], extended: t[3], workup: w >= t[0] && i.status !== "Responding" };
  }

  const api = { DISEASES, PHENOTYPES, DRUGS, LEVELS, ANTIBODIES, FC, CRP, ENDO, DRUG_REF, NICE, TDM, TDM_ALGO, SEQUENCING, decision, niceFor,
    T2T_POINTS, T2T_STATUS, rag, t2t, EXTENT, INFLAM, FAMHX, crc, DX, PHENO_HIGH, ASA, STEROID, IMM, conventional, TIMING, RESPONSE, WORKUP, timing };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.IbdLogic = api;
})(typeof window !== "undefined" ? window : globalThis);
