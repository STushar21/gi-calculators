/* ============================================================
   DYSPHAGIA DECISION TOOLS: THE RULES
   Mirrors Dysphagia_Decision_Tool.xlsx, tabs T1 to T9.
   Three deliberate differences from the workbook, all marked FIX below:
   1. Foreign body retrieval is low risk, so it gets the low-risk advice
      (the workbook let it fall through to the high-risk wording).
   2. Low-risk procedures on a DOAC: omit the morning dose, as the handbook
      (9.5, 11.3) and BSG/ESGE 2021 say. The workbook said no interruption.
   3. HRM with a normal IRP and no pattern chosen asks for the pattern
      (the workbook showed a blank).
   4. Achalasia treatment uses the type from the manometry result when no
      type is chosen (the workbook needed it typed in again).
   For clinicians. Not patient-facing. Thresholds need local sign-off.
   ============================================================ */
(function (root) {
  "use strict";
  const num = (x) => typeof x === "number" && isFinite(x);
  const YES = (x) => x === "Yes";

  /* ---------- T1 Triage ---------- */
  const ALARMS = [["wl", "Weight loss over 5% in 3-6 months"], ["ida", "Iron-deficiency anaemia"], ["bleed", "Haematemesis or melaena"], ["mass", "Palpable mass or lymphadenopathy"], ["rapid", "Rapidly progressive dysphagia (weeks)"], ["odyno", "Odynophagia"]];
  const OGD_T1 = ["Tumour / malignant-looking stricture", "Benign stricture, ring or web", "EoE features or normal mucosa (biopsy taken)", "Normal OGD, dysphagia persists"];
  const WORKUP = ["FBC, ferritin, U&E, LFT, CRP", "MUST nutritional screen", "WHO performance status / Clinical Frailty Scale", "Drug history: NSAIDs, bisphosphonates, potassium chloride, anticholinergics", "Antithrombotic status (see Antithrombotics)"];
  function triage(i) {
    const emergency = YES(i.safety), oro = YES(i.oro);
    const step1 = emergency ? "EMERGENCY — go to Fig. 8 pathway now. Airway protection; endoscopy within 2-6 h." : "Proceed to Step 2";
    const step2 = oro ? "OROPHARYNGEAL PATHWAY — go to T9 / Fig. 7 (swallow screen, SLT, VFSS/FEES)." : "Proceed to Step 3";
    const step3 = num(i.age) && (i.age >= 1 || YES(i.wl)) ? "Dysphagia at any age qualifies for urgent direct-access OGD under NICE NG12 (2-week-wait). Age 55+ with weight loss plus reflux/dyspepsia/upper abdominal pain is an additional independent trigger." : "Enter age";
    const alarms = ALARMS.filter((a) => YES(i.alarms && i.alarms[a[0]]));
    const step5 = alarms.length ? "EXPEDITE: bring OGD forward; nutrition screen/support; CT chest/abdomen if OGD delayed; confirm antithrombotic plan (T8)." : "Routine 2-week-wait OGD pathway (no alarm feature ticked). Reassess if new symptoms develop.";
    const step6 = { "Tumour / malignant-looking stricture": "Staging and MDT — go to T7 / Fig. 6.", "Benign stricture, ring or web": "Dilation, PPI, find and treat cause — go to T7 / Fig. 6.", "EoE features or normal mucosa (biopsy taken)": "EoE biopsy/treatment protocol — go to T6 / Fig. 5.", "Normal OGD, dysphagia persists": "Timed barium swallow + high-resolution manometry — go to T5 / Fig. 4." }[i.ogd] || "Select an OGD finding above";
    const errors = [];
    if (!i.safety) errors.push("Answer the safety screen");
    if (!emergency && !i.oro) errors.push("Answer the oropharyngeal screen");
    if (!emergency && !oro && !num(i.age)) errors.push("Enter the patient's age");
    const headline = emergency ? "Emergency pathway" : oro ? "Oropharyngeal pathway" : alarms.length ? "Expedite OGD" : "Urgent direct-access OGD";
    const tone = emergency || alarms.length ? "red" : oro ? "amber" : "teal";
    return { ready: !errors.length, errors, step1, step2, step3, step5, step6, alarms, headline, tone, emergency, oro };
  }

  /* ---------- T2 Phenotype ---------- */
  const PATTERNS = ["Solids only", "Solids and liquids from the start"];
  const FEATURES = [
    ["prog", "Progressive over weeks-months with weight loss", "Cancer (adeno/SCC) or peptic stricture"],
    ["reflux", "Long-standing reflux then dysphagia", "Peptic stricture, Barrett's, adenocarcinoma"],
    ["eoe", "Intermittent, non-progressive, food impaction, atopic, young male", "Eosinophilic oesophagitis, Schatzki ring"],
    ["ida", "Iron-deficiency anaemia present", "Oesophageal web (Paterson-Brown-Kelly)"],
    ["regurg", "Regurgitation of undigested food, nocturnal cough, weight loss", "Achalasia (confirm type), Chagas disease if relevant travel history"],
    ["pain", "Intermittent with chest pain, normal OGD", "Diffuse oesophageal spasm, hypercontractile (jackhammer) oesophagus"],
    ["ssc", "Raynaud's, sclerodactyly, severe reflux", "Systemic sclerosis (absent contractility, hypotensive LOS)"],
    ["pseudo", "Short history (under 1 year), age over 55, marked weight loss, achalasia-like", "Pseudoachalasia: image before treating as achalasia (CT/EUS)"],
    ["zenker", "Neck gurgling, halitosis, regurgitation of old food", "Zenker's diverticulum: go to T9 / Fig. 7"]
  ];
  function phenotype(i) {
    const a = i.initiation, b = i.sticks;
    const where = a === "Yes" && b === "No" ? "OROPHARYNGEAL — go to T9 / Fig. 7." : a === "No" && b === "Yes" ? "OESOPHAGEAL — continue below." : a === "Yes" && b === "Yes" ? "Mixed picture — assess both pathways; oropharyngeal features take priority for safety (aspiration)." : "Answer both questions above";
    const implication = i.pattern === "Solids only" ? "Mechanical obstruction until proven otherwise (stricture, ring/web, EoE, cancer)." : i.pattern === "Solids and liquids from the start" ? "Motility disorder likely (achalasia, spasm, hypercontractile, scleroderma-pattern, absent contractility)." : "Select a pattern";
    const shortlist = FEATURES.filter((f) => i.features && i.features[f[0]]);
    const errors = !a || !b ? ["Answer both localisation questions"] : [];
    if (b === "Yes" && !i.pattern) errors.push("Choose the pattern");
    const headline = a === "Yes" && b === "No" ? "Oropharyngeal" : a === "No" && b === "Yes" ? "Oesophageal" : a === "Yes" && b === "Yes" ? "Mixed picture" : "Neither localising";
    return { ready: !errors.length, errors, where, implication, shortlist, headline, tone: a === "Yes" ? "amber" : "teal" };
  }

  /* ---------- T3 Scoring ---------- */
  function eckardt(s) {
    const items = ["dysphagia", "regurgitation", "pain", "weight"], filled = items.every((k) => num(s[k]));
    const total = items.reduce((t, k) => t + (num(s[k]) ? s[k] : 0), 0);   // SUM treats blanks as 0
    const stage = total <= 1 ? "Stage 0 (remission)" : total <= 3 ? "Stage I" : total <= 6 ? "Stage II" : "Stage III";
    const text = total <= 3 ? "Treatment success (target ≤3 post-intervention)." : "Treatment failure / relapse — consider repeat PD, myotomy or POEM; re-image.";
    return { ready: filled, total, stage, text, tone: total <= 3 ? "green" : "red" };
  }
  function eat10(total) {
    if (!num(total)) return { ready: false, text: "Enter total score" };
    return { ready: true, text: total >= 3 ? "Abnormal (≥3) — warrants further swallow assessment (SLT referral)." : "Normal (<3)", tone: total >= 3 ? "amber" : "green" };
  }
  function must(s) {
    const filled = ["bmi", "loss", "acute"].every((k) => num(s[k])), total = (s.bmi || 0) + (s.loss || 0) + (s.acute || 0);
    const text = total === 0 ? "Low risk — routine clinical care" : total === 1 ? "Medium risk — observe intake, repeat screening" : "High risk — refer dietitian, nutrition support plan";
    return { ready: filled, total, text, tone: total === 0 ? "green" : total === 1 ? "amber" : "red" };
  }
  const PAS = ["Material does not enter the airway", "Enters airway, above vocal folds, ejected", "Enters airway, above vocal folds, not ejected", "Contacts vocal folds, ejected", "Contacts vocal folds, not ejected", "Passes glottis, ejected into larynx/airway", "Passes glottis, not ejected, no effort (silent)", "Passes glottis, no effort to eject (silent aspiration)"];

  /* ---------- T4 Investigation router ---------- */
  const OGD_T4 = ["Mass or malignant-looking stricture", "Benign-looking stricture, ring or web", "EoE features (rings, furrows, exudate, oedema)", "Retained fluid/food, tight GOJ, or suspected extrinsic bulge", "Normal OGD"];
  const ROUTE = {
    "Mass or malignant-looking stricture": "Biopsy (min. 6). CT chest/abdomen/pelvis with IV and oral contrast. PET-CT and EUS if radical treatment intended. Refer upper GI cancer MDT. (T7/Fig.6)",
    "Benign-looking stricture, ring or web": "Biopsy and brush to exclude malignancy. Dilate (Savary/balloon). Start/optimise PPI. Barium swallow if complex or tortuous. Identify and treat the cause. (T7/Fig.6)",
    "EoE features (rings, furrows, exudate, oedema)": "Biopsy 6 or more, from 2 levels (proximal and distal), even if mucosa looks normal. Treat via EoE pathway. (T6/Fig.5)",
    "Retained fluid/food, tight GOJ, or suspected extrinsic bulge": "Timed barium swallow; high-resolution manometry; CT chest if extrinsic compression or pseudoachalasia suspected. (T5/Fig.4)",
    "Normal OGD": "Still biopsy for EoE even with normal mucosa. Then timed barium swallow and HRM (Chicago 4.0). (T5/Fig.4)"
  };
  const RADIOLOGY = [["Barium swallow/meal", "Ring, web, Zenker's diverticulum, tight or complex stricture, hiatus hernia, extrinsic indentation"], ["Timed barium oesophagram", "Achalasia assessment: column height and width at 1 and 5 min after 200-250 mL low-density barium; bird's-beak sign"], ["CT chest/abdomen/pelvis (IV + oral contrast)", "Staging of malignancy; extrinsic mass; pseudoachalasia work-up"], ["CT angiography", "Suspected dysphagia lusoria (aberrant subclavian artery) or other vascular anomaly"], ["PET-CT", "Radical-intent cancer staging; distant metastases not seen on CT"], ["EUS", "T and N staging; FNA of suspicious nodes; assessment of submucosal/extrinsic lesions"], ["Water-soluble contrast swallow", "First-line when perforation or anastomotic leak is suspected; avoid barium in this setting"], ["CXR / lateral neck", "Radio-opaque foreign body, aspiration, mediastinal widening, surgical emphysema"]];
  function investigate(i) { return { ready: !!ROUTE[i.ogd], errors: ["Choose the OGD finding"], text: ROUTE[i.ogd] || "Select an OGD finding above", tone: i.ogd === OGD_T4[0] ? "red" : "teal" }; }

  /* ---------- T5 HRM Chicago 4.0 ---------- */
  const NORMAL_IRP = ["None (normal study)", "DES (≥20% premature, DL<4.5s)", "Hypercontractile/jackhammer (≥20% DCI>8000)", "Absent contractility (100% failed)", "Ineffective motility (>70% ineffective or ≥50% failed)"];
  const ACH_TYPES = ["Type I", "Type II", "Type III"];
  function hrm(i) {
    let text, key = "";
    if (i.irp === "Yes" && i.failed === "Yes") { key = "Type I"; text = "Achalasia Type I (no pressurisation). Exclude pseudoachalasia before treating (see below). Go to treatment section."; }
    else if (i.irp === "Yes" && i.pressurised === "Yes") { key = "Type II"; text = "Achalasia Type II (panoesophageal pressurisation). Exclude pseudoachalasia. Go to treatment section."; }
    else if (i.irp === "Yes" && i.premature === "Yes") { key = "Type III"; text = "Achalasia Type III / spastic (premature contractions). Exclude pseudoachalasia. POEM preferred. Go to treatment section."; }
    else if (i.irp === "Yes" && i.failed === "No" && i.pressurised === "No" && i.premature === "No") { key = "EGJOO"; text = "EGJ outflow obstruction (some peristalsis preserved). Confirm with timed barium oesophagram and/or FLIP."; }
    else if (i.irp === "No" && i.pattern && i.pattern !== "None (normal study)") { key = "motility"; text = i.pattern; }
    else if (i.irp === "No" && i.pattern === "None (normal study)") { key = "normal"; text = "Normal manometric study. Reconsider reflux (pH-impedance), EoE (re-biopsy), or extra-oesophageal cause."; }
    else text = "Complete Step 1 and the relevant Step 2 question(s)";   // FIX 3: a blank pattern no longer shows a blank answer
    const type = i.type || (ACH_TYPES.indexOf(key) > -1 ? key : "");
    const treat = i.fit === "No — frail/high risk" ? "Botulinum toxin injection (short-lived benefit) or pneumatic dilation if judged acceptable risk."
      : i.fit === "Yes" && type === "Type III" ? "POEM (tailored extended myotomy) preferred for Type III."
      : i.fit === "Yes" && (type === "Type I" || type === "Type II") ? "Pneumatic dilation, laparoscopic Heller myotomy with partial fundoplication, or POEM — shared decision-making."
      : "Complete fitness and type fields";
    return { ready: !!key, errors: ["Complete Step 1 and the relevant Step 2 question(s)"], key, text, achalasia: ACH_TYPES.indexOf(key) > -1, type, treat, treatReady: treat !== "Complete fitness and type fields", tone: ACH_TYPES.indexOf(key) > -1 || key === "EGJOO" ? "amber" : key === "normal" ? "green" : "teal" };
  }
  const PSEUDO = ["Age over 55 with short history (under 1 year) and marked weight loss: image (CT ± EUS) for pseudoachalasia", "High-grade or difficult-to-pass stricture at the GOJ on OGD: re-review endoscopy images", "Exclude opioid effect on the EGJ (opioid-induced oesophageal dysfunction mimics achalasia)", "Exclude post-fundoplication or post-bariatric-surgery outflow obstruction"];
  const MODIFIERS = "Significant hiatus hernia or pre-existing GORD favours LHM + fundoplication over POEM. Men under 40 respond less well to pneumatic dilation. Megaoesophagus (over 6 cm or sigmoid) needs expert-centre LHM/POEM, or oesophagectomy if end-stage. All dilation, POEM and myotomy are high-risk antithrombotic procedures.";

  /* ---------- T6 EoE ---------- */
  function eoe(i) {
    const dx = num(i.eos) && i.eos >= 15 && YES(i.protocol) && YES(i.excluded) ? "EoE CONFIRMED — proceed to treatment selection below."
      : num(i.eos) && i.eos < 15 ? "Below threshold (<15/hpf) — consider PPI-responsive oesophageal eosinophilia or sampling error; correlate clinically."
      : "Incomplete work-up — ensure biopsy protocol followed and other causes excluded before diagnosing EoE.";
    const plan = i.remission === "Yes" ? "Maintenance: lowest effective steroid dose (e.g. budesonide ODT 0.5 mg BD) or continue diet. Review yearly; repeat OGD with biopsies if symptoms return."
      : i.remission === "No" ? "Switch or combine therapy; check adherence/inhaler-type technique for topical steroid; consider dietitian re-review; consider dupilumab in refractory/severe disease (verify current NICE and local funding status); MDT discussion." : "Select Yes/No above";
    const confirmed = dx.indexOf("CONFIRMED") > -1;
    return { ready: num(i.eos) || !!i.remission, errors: ["Enter the peak eosinophil count"], dx, confirmed, plan, planReady: !!i.remission, tone: confirmed ? "amber" : num(i.eos) && i.eos < 15 ? "green" : "teal",
      headline: confirmed ? "EoE confirmed" : num(i.eos) && i.eos < 15 ? "Below the EoE threshold" : num(i.eos) ? "Work-up incomplete" : "Response assessment" };
  }
  const EOE_TREAT = [["Topical steroid", "Budesonide orodispersible tablet 1 mg twice daily (NICE TA708) for 6-12 weeks, or fluticasone/budesonide slurry. Nil by mouth 30 min after dosing. Monitor for oral candidiasis."], ["PPI", "High-dose PPI for 8 weeks, as first-line or add-on. Reassess histology after treatment."], ["Dietary elimination", "Two-food (milk, wheat) or four-food step-up elimination, with dietitian support. Reintroduce sequentially with repeat biopsy after each step."]];
  const EOE_NOTE = "Stricture or narrow-calibre oesophagus: cautious dilation (2-3 mm per session) alongside medical therapy; higher risk of deep mucosal tear than other benign strictures. Food bolus impaction: manage via the emergency pathway (Fig. 8) and always biopsy at index or early repeat OGD.";

  /* ---------- T7 Stricture and cancer ---------- */
  function stricture(i) {
    const path = i.malignant === "Yes" ? "MALIGNANT: biopsy ≥6; record Siewert class and Prague/Paris features. Baseline WHO PS, CFS, MUST, bloods, HER2/PD-L1/MMR per local pathway. Stage with CT chest/abdo/pelvis ± PET-CT ± EUS ± staging laparoscopy (Siewert II/III or gastric, T3+). Refer upper GI cancer MDT for TNM staging and radical vs palliative decision."
      : i.malignant === "No" && i.kind === "Simple" ? "BENIGN, SIMPLE: PPI. Dilate (Savary or balloon), no more than 3 mm above first resistance per session. Identify and treat the underlying cause."
      : i.malignant === "No" && i.kind === "Complex" ? "BENIGN, COMPLEX: define with barium or CT. Fluoroscopic-guided dilation at an expert centre." : "Complete both fields above";
    const plan = i.radical === "Yes" ? "RADICAL INTENT: perioperative chemotherapy (FLOT) or neoadjuvant chemoradiotherapy (CROSS) then surgery; definitive chemoradiotherapy for SCC or if unfit for surgery; EMR/ESD/RFA for T1a disease."
      : i.radical === "No — M1 or unfit" ? "PALLIATIVE: dysphagia relief with SEMS, brachytherapy or radiotherapy, palliative chemotherapy; early nutrition input and palliative care involvement; track dysphagia (e.g. Ogilvie) score." : "Select above";
    const ready = path !== "Complete both fields above";
    return { ready, errors: [i.malignant ? "Choose simple or complex" : "Answer whether it is malignant"], path, plan, planReady: plan !== "Select above", tone: i.malignant === "Yes" ? "red" : "teal",
      headline: i.malignant === "Yes" ? "Malignant stricture" : i.kind === "Simple" ? "Benign, simple stricture" : "Benign, complex stricture" };
  }
  const REFRACTORY = "Target 14 mm not reached in 5 dilation sessions at 2-weekly intervals, or recurs within 4 weeks: steroid injection, incisional therapy, temporary fully covered removable stent, self-bougienage, or surgery. Re-biopsy and CT if features change (exclude evolving malignancy).";
  const PERFORATION = "Nil by mouth; CT with oral water-soluble contrast (avoid barium); IV antibiotics; PPI; urgent surgical/endoscopic (clip, stent) review.";

  /* ---------- T8 Antithrombotics (BSG/ESGE 2021) ---------- */
  const PROCS = ["Diagnostic OGD ± biopsy (low risk)", "Stricture/achalasia dilation (high risk)", "Stent placement (variable — check local policy)", "POEM / myotomy (high risk)", "EMR / ESD (high risk)", "Foreign body / bolus retrieval without dilation (low risk)"];
  const AGENTS = ["None", "Aspirin monotherapy", "P2Y12 inhibitor (clopidogrel/ticagrelor/prasugrel)", "Warfarin", "DOAC (apixaban/rivaroxaban/edoxaban/dabigatran)", "Dual antiplatelet therapy"];
  const LOW = [PROCS[0], PROCS[5]];
  function antithrombotic(i) {
    const errors = [];
    if (!i.procedure) errors.push("Choose the planned procedure");
    if (!i.agent) errors.push("Choose the antithrombotic agent");
    if (i.agent === "Warfarin" && !i.highRisk && LOW.indexOf(i.procedure) < 0) errors.push("Answer the thrombotic risk question");
    const risk = LOW.indexOf(i.procedure) > -1 ? "LOW RISK" : i.procedure === PROCS[2] ? "VARIABLE — confirm against current BSG/ESGE table for this specific device/indication" : "HIGH RISK";
    let text, fixed = "";
    if (LOW.indexOf(i.procedure) > -1) {   // FIX 1 and 2
      text = i.agent === "DOAC (apixaban/rivaroxaban/edoxaban/dabigatran)" ? "Low-risk procedure: omit the DOAC on the morning of the procedure; no other interruption. Continue other antithrombotics as normal."
        : i.agent === "None" ? "No antithrombotic to manage." : "Low-risk procedure: continue antithrombotics as normal, including warfarin. No interruption needed.";
      if (i.agent === "Warfarin") text += " Check the INR in the week before the procedure.";
      if (i.procedure === PROCS[5]) fixed = "The workbook gave high-risk advice for foreign body retrieval, which it lists as low risk. This uses the low-risk advice.";
      if (i.agent && i.agent.indexOf("DOAC") === 0) fixed = (fixed ? fixed + " " : "") + "The workbook said not to interrupt a DOAC. This follows the handbook and BSG/ESGE 2021: omit the morning dose.";
    }
    else if (i.agent === "None") text = "No antithrombotic to manage.";
    else if (i.agent === "Aspirin monotherapy") text = "HIGH-RISK procedure: continue aspirin — it is not interrupted for endoscopic procedures.";
    else if (i.agent === "Warfarin" && i.highRisk === "Yes") text = "HIGH-RISK + high thrombotic risk: stop warfarin 5 days pre-procedure (INR <1.5 before proceeding), bridge with therapeutic LMWH, resume warfarin and LMWH post-procedure per local protocol.";
    else if (i.agent === "Warfarin" && i.highRisk === "No") text = "HIGH-RISK: stop warfarin 5 days pre-procedure, confirm INR <1.5, no bridging required; resume that evening/next day if haemostasis satisfactory.";
    else if (i.agent === AGENTS[4]) text = "HIGH-RISK: omit last dose 48-72 h pre-procedure depending on agent/renal function (commonly last dose 3 days before); no bridging; resume 24-48 h post-procedure once haemostasis confirmed.";
    else if (i.agent === AGENTS[2]) text = "HIGH-RISK: stop P2Y12 inhibitor 5-7 days pre-procedure (discuss with cardiology if recent coronary stent); continue aspirin if on dual therapy; resume P2Y12 inhibitor once haemostasis confirmed.";
    else if (i.agent === AGENTS[5]) text = "HIGH-RISK: discuss with cardiology before stopping either agent — minimum duration of DAPT after coronary stenting must be respected; consider deferring elective procedure or continuing aspirin and stopping P2Y12 inhibitor only, per cardiology advice.";
    else text = "Complete Step 1 and Step 2";
    const checks = [];
    if (risk !== "LOW RISK" && i.agent === AGENTS[2]) checks.push("BSG/ESGE 2021 says stop clopidogrel, prasugrel or ticagrelor 7 days before a high-risk procedure, and restart 1 to 2 days after. The workbook says 5 to 7 days.");
    if (risk !== "LOW RISK" && i.agent === AGENTS[4]) checks.push("Dabigatran needs a longer gap when kidney function is reduced. Use the full BSG/ESGE 2021 table.");
    if (i.agent === "Warfarin" && i.highRisk === "Yes" && risk !== "LOW RISK") checks.push("BSG/ESGE 2021 bridging: start LMWH 2 days after stopping warfarin and give the last dose at least 24 hours before the procedure. Agree the plan with haematology.");
    return { ready: !errors.length, errors, risk, text, fixed, checks, tone: risk === "LOW RISK" ? "green" : risk === "HIGH RISK" ? "red" : "amber" };
  }

  /* ---------- T9 Oropharyngeal and feeding route ---------- */
  const CATEGORIES = ["Neurological (stroke, PD, MND, MS, dementia)", "Structural (Zenker's, H&N tumour, post-RT fibrosis)", "Muscular/systemic (myositis, OPMD, myasthenia)", "Mucosal/drug (candida, xerostomia, sedating drugs)"];
  const CAT_ACTIONS = {
    [CATEGORIES[0]]: "Treat underlying cause; swallow therapy; early nutrition planning. MND and Parkinson's: early gastrostomy discussion; respiratory review (RIG preferred over PEG if FVC low).",
    [CATEGORIES[1]]: "Zenker's/cricopharyngeal bar: endoscopic or open septotomy/myotomy. Tumour: ENT/H&N MDT, CT neck/MRI. Post-RT fibrosis: dilation.",
    [CATEGORIES[2]]: "Specialist immunotherapy as indicated; check CK, relevant antibodies; EMG.",
    [CATEGORIES[3]]: "Treat candida with antifungal; manage xerostomia; review sedative/antipsychotic medication."
  };
  const DURATION = ["Under 4 weeks / acute stroke", "Over 4 weeks or progressive disease", "End of life / advanced dementia"];
  function oropharyngeal(i) {
    const screen = i.failed === "No" ? "PASSED: routine oral care; rescreen if clinical change." : "Proceed to SLT assessment and instrumental work-up as below.";
    const actions = CAT_ACTIONS[i.category] || "Select a category";
    const route = i.unsafe === "No — adequate and safe" ? "Continue modified-texture diet (IDDSI level as assessed); SLT review."
      : i.unsafe === "Yes" && i.duration === DURATION[0] ? "Nasogastric tube; in acute stroke start within 24 h if unable to meet nutritional needs orally. Nasal bridle if the tube keeps dislodging."
      : i.unsafe === "Yes" && i.duration === DURATION[1] ? "Gastrostomy (PEG/RIG) after MDT discussion, capacity and best-interests review if needed, and antithrombotic planning (T8 — this is a high-risk procedure)."
      : i.unsafe === "Yes" && i.duration === DURATION[2] ? "Personalised comfort/risk-feeding agreement and palliative care involvement; PEG feeding does not improve survival in advanced dementia and is not routinely recommended." : "Complete both fields above";
    const routeReady = route !== "Complete both fields above";
    const headline = i.failed === "No" ? "Swallow screen passed" : routeReady ? { "Yes": { [DURATION[0]]: "Nasogastric feeding", [DURATION[1]]: "Gastrostomy after MDT", [DURATION[2]]: "Comfort or risk feeding" }[i.duration], "No — adequate and safe": "Modified-texture oral diet" }[i.unsafe] : "SLT and instrumental assessment";
    return { ready: !!i.failed, errors: ["Answer the swallow screen question"], screen, actions, actionsReady: !!CAT_ACTIONS[i.category], route, routeReady, headline, tone: i.failed === "No" ? "green" : "amber" };
  }
  const ENT_FLAGS = "Urgent ENT/H&N referral: neck mass, unilateral throat pain or otalgia, hoarseness over 3 weeks, haemoptysis, stridor.";

  const api = { ALARMS, OGD_T1, WORKUP, triage, PATTERNS, FEATURES, phenotype, eckardt, eat10, must, PAS, OGD_T4, ROUTE, RADIOLOGY, investigate,
    NORMAL_IRP, ACH_TYPES, hrm, PSEUDO, MODIFIERS, eoe, EOE_TREAT, EOE_NOTE, stricture, REFRACTORY, PERFORATION, PROCS, AGENTS, antithrombotic,
    CATEGORIES, DURATION, oropharyngeal, ENT_FLAGS };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.DysphagiaLogic = api;
})(typeof window !== "undefined" ? window : globalThis);
