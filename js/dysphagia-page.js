/* DYSPHAGIA DECISION TOOLS: what you see on the page. The rules are in dysphagia-logic.js */
(function () {
  "use strict";
  const L = window.DysphagiaLogic, yn = ["Yes", "No"];
  const split = (t) => { const m = t.match(/^([^:—]+?)(?:\s+—\s+|:\s+)(.*)$/); return m ? [m[1].trim(), m[2]] : [t, ""]; };
  const cap = (t) => t.charAt(0) + t.slice(1).toLowerCase();

  const triage = {
    id: "triage", tab: "Triage", title: "Triage of dysphagia",
    fields: [
      { type: "sec", title: "Step 1. Safety screen" },
      { type: "choice", name: "safety", label: "Cannot swallow saliva, airway compromise, or a high-risk foreign body (sharp, button battery, magnet)?", short: "Safety screen", options: yn },
      { type: "sec", title: "Step 2. Oropharyngeal screen" },
      { type: "choice", name: "oro", label: "Cough or choke at swallow initiation, nasal regurgitation, drooling, neurological disease, or previous head and neck cancer or radiotherapy?", short: "Oropharyngeal screen", options: yn, when: (v) => v.safety !== "Yes" },
      { type: "sec", title: "Step 3. Referral (NICE NG12)" },
      { type: "number", name: "age", label: "Age", min: 16, max: 110, step: 1, when: (v) => v.safety !== "Yes" },
      { type: "choice", name: "wl", label: "Weight loss, plus reflux, dyspepsia or upper abdominal pain?", short: "Weight loss with reflux or dyspepsia", options: yn, when: (v) => v.safety !== "Yes" },
      { type: "sec", title: "Step 5. Alarm features", hint: "Any one means expedite." },
      { type: "ticks", name: "alarms", items: L.ALARMS, short: "Alarm features", always: true, when: (v) => v.safety !== "Yes" },
      { type: "sec", title: "Step 6. After OGD with biopsies" },
      { type: "select", name: "ogd", label: "OGD finding", options: L.OGD_T1, placeholder: "Not done yet", when: (v) => v.safety !== "Yes" }
    ],
    view(v) {
      const a = {}; L.ALARMS.forEach((x) => (a[x[0]] = v.alarms && v.alarms[x[0]] ? "Yes" : "No"));
      const r = L.triage(Object.assign({}, v, { alarms: a })); if (!r.ready) return r;
      if (r.emergency) return { ready: true, headline: "Emergency pathway", sub: "Airway protection; endoscopy within 2 to 6 hours. Use the emergency (Figure 8) pathway now.", tone: "red", report: {} };
      const rows = [["Step 1", r.step1], ["Step 2", r.step2]];
      if (!r.oro) rows.push(["Step 3", r.step3], ["Step 5", r.step5]);
      if (v.ogd) rows.push(["Step 6", r.step6]);
      return { ready: true, headline: r.oro ? "Oropharyngeal pathway" : r.alarms.length ? "Expedite OGD" : "Urgent direct-access OGD", tone: r.tone,
        sub: r.oro ? "Go to the Oropharyngeal tool: swallow screen, SLT, VFSS or FEES." : r.alarms.length ? "Alarm feature: " + r.alarms.map((x) => x[1].toLowerCase()).join(", ") + ". Bring OGD forward, screen nutrition, CT if OGD is delayed, and plan antithrombotics." : "Two-week-wait OGD. Reassess if new symptoms develop.",
        rows, rowsTitle: "Each step", lists: [{ title: "Step 4. Baseline work-up", items: L.WORKUP }], report: {} };
    },
    limits: ["Step 3 follows the workbook: any age qualifies for urgent direct-access OGD under NICE NG12, so the age and weight-loss answers do not change the result."]
  };

  const pheno = {
    id: "pheno", tab: "Phenotype", title: "Clinical phenotype",
    fields: [
      { type: "sec", title: "Where does it stick?" },
      { type: "choice", name: "initiation", label: "Difficulty starting a swallow, cough or choke while swallowing, or nasal regurgitation?", short: "Initiation difficulty", options: yn },
      { type: "choice", name: "sticks", label: "Sticks a few seconds after swallowing, behind the sternum or above it?", short: "Sticks after swallowing", options: yn },
      { type: "choice", name: "pattern", label: "Solids only, or solids and liquids from the start?", short: "Pattern", options: L.PATTERNS, when: (v) => v.sticks === "Yes" },
      { type: "sec", title: "Discriminating features", hint: "Tick what applies to see the shortlist. Pattern recognition only." },
      { type: "ticks", name: "features", items: L.FEATURES, short: "Features" }
    ],
    view(v) {
      const r = L.phenotype(v); if (!r.ready) return r;
      const rows = [["Localisation", r.where]];
      if (v.sticks === "Yes") rows.push(["Pattern", r.implication]);
      return { ready: true, headline: r.headline, sub: split(r.where)[1] || (v.sticks === "Yes" ? r.implication : ""), tone: r.tone, rows,
        lists: r.shortlist.length ? [{ title: "Shortlist", items: r.shortlist.map((f) => f[1] + ": " + f[2]) }] : [], report: {} };
    },
    limits: ["Endoscopy stays the first investigation for all oesophageal dysphagia (NICE NG12)."]
  };

  const n03 = [["0", "0, none"], ["1", "1, occasional"], ["2", "2, daily"], ["3", "3, each meal"]];
  const scores = {
    id: "scores", tab: "Scores", title: "Scoring systems",
    fields: [
      { type: "sec", title: "Eckardt score", hint: "Achalasia severity and treatment response." },
      { type: "choice", name: "e_dys", label: "Dysphagia", short: "Eckardt dysphagia", options: n03 },
      { type: "choice", name: "e_reg", label: "Regurgitation", short: "Eckardt regurgitation", options: n03 },
      { type: "choice", name: "e_pain", label: "Retrosternal pain", short: "Eckardt pain", options: n03 },
      { type: "choice", name: "e_wt", label: "Weight loss", short: "Eckardt weight loss", options: [["0", "0, none"], ["1", "1, under 5 kg"], ["2", "2, 5 to 10 kg"], ["3", "3, over 10 kg"]] },
      { type: "sec", title: "EAT-10", hint: "Ten items scored 0 to 4. Enter the patient's total." },
      { type: "number", name: "eat", label: "EAT-10 total", min: 0, max: 40, step: 1 },
      { type: "sec", title: "MUST" },
      { type: "choice", name: "m_bmi", label: "BMI", short: "MUST BMI", options: [["0", "Over 20"], ["1", "18.5 to 20"], ["2", "Under 18.5"]] },
      { type: "choice", name: "m_loss", label: "Unplanned weight loss in 3 to 6 months", short: "MUST weight loss", options: [["0", "Under 5%"], ["1", "5 to 10%"], ["2", "Over 10%"]] },
      { type: "choice", name: "m_acute", label: "Acutely unwell with no intake for over 5 days", short: "MUST acute disease", options: [["0", "No"], ["2", "Yes"]] }
    ],
    view(v) {
      const n = (x) => (x === "" || x === undefined ? null : Number(x));
      const e = L.eckardt({ dysphagia: n(v.e_dys), regurgitation: n(v.e_reg), pain: n(v.e_pain), weight: n(v.e_wt) }), t = L.eat10(v.eat), m = L.must({ bmi: n(v.m_bmi), loss: n(v.m_loss), acute: n(v.m_acute) });
      if (!e.ready && !t.ready && !m.ready) return { ready: false, errors: ["Complete any of the three scores. Each shows once all its items are answered."] };
      const rows = [];
      if (e.ready) rows.push(["Eckardt", e.total + ", " + e.stage + ". " + e.text]);
      if (t.ready) rows.push(["EAT-10", v.eat + ". " + t.text]);
      if (m.ready) rows.push(["MUST", m.total + ". " + m.text]);
      const first = e.ready ? ["Eckardt " + e.total + ", " + e.stage, e.text, e.tone] : t.ready ? ["EAT-10 " + v.eat, t.text, t.tone] : ["MUST " + m.total, m.text, m.tone];
      return { ready: true, headline: first[0], sub: first[1], tone: first[2], rows, rowsTitle: "Scores", report: {},
        html: `<section class="box"><h3>Penetration-Aspiration Scale</h3><table class="crit"><tbody>${L.PAS.map((p, k) => `<tr><td>${p}</td><td>${k + 1}</td></tr>`).join("")}</tbody></table><p class="oks">1 to 2 safe swallow. 3 to 5 penetration. 6 to 8 aspiration; 7 to 8 silent aspiration, the highest risk.</p></section>
          <section class="box notes"><h3>Frailty and performance status</h3><p>Clinical Frailty Scale: 1 to 3 fit, 4 vulnerable, 5 to 6 mild to moderate frailty, 7 to 8 severe, 9 terminally ill.</p><p>WHO performance status: 0 fully active, 1 restricted strenuous activity, 2 up over half the day, 3 in bed over half the day, 4 completely disabled.</p></section>` };
    },
    limits: ["The workbook's README lists GUSS, but it has no GUSS calculator. EAT-10 takes a total only."]
  };

  const route = {
    id: "ogd", tab: "After OGD", title: "Investigation after OGD",
    fields: [{ type: "select", name: "ogd", label: "OGD finding", options: L.OGD_T4 }],
    view(v) {
      const r = L.investigate(v); if (!r.ready) return r;
      const parts = r.text.split(". "), go = r.text.match(/\((T\d)\/Fig\.\d\)/);
      return { ready: true, headline: v.ogd, sub: "", tone: r.tone, lists: [{ title: "Next steps", items: parts.map((p) => p.replace(/\s*\(T\d\/Fig\.\d\)\.?$/, "").replace(/\.$/, "")).filter(Boolean) }], report: {},
        rows: go ? [["Then", { T5: "Manometry tool", T6: "EoE tool", T7: "Stricture and cancer tool" }[go[1]]]] : [], rowsTitle: "Pathway",
        html: `<section class="box"><h3>Radiology quick reference</h3><dl class="out">${L.RADIOLOGY.map((x) => `<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join("")}</dl></section>` };
    }
  };

  const hrm = {
    id: "hrm", tab: "Manometry", title: "High-resolution manometry (Chicago 4.0)",
    fields: [
      { type: "sec", title: "Step 1. EGJ outflow" },
      { type: "choice", name: "irp", label: "Median IRP above the device's upper limit of normal?", short: "IRP raised", options: yn },
      { type: "sec", title: "Step 2. Peristalsis" },
      { type: "choice", name: "failed", label: "100% of swallows show failed peristalsis?", short: "100% failed peristalsis", options: yn, when: (v) => v.irp === "Yes" },
      { type: "choice", name: "pressurised", label: "Panoesophageal pressurisation in 20% or more of swallows?", short: "Pressurisation 20% or more", options: yn, when: (v) => v.irp === "Yes" && v.failed === "No" },
      { type: "choice", name: "premature", label: "Premature (spastic) contractions in 20% or more of swallows?", short: "Premature 20% or more", options: yn, when: (v) => v.irp === "Yes" && v.failed === "No" && v.pressurised === "No" },
      { type: "select", name: "pattern", label: "Which pattern fits best?", short: "Pattern", options: L.NORMAL_IRP, when: (v) => v.irp === "No" },
      { type: "sec", title: "Treatment for confirmed achalasia" },
      { type: "choice", name: "fit", label: "Fit for surgery or POEM?", short: "Fit for surgery or POEM", options: [["Yes", "Yes"], ["No — frail/high risk", "No, frail or high risk"]] },
      { type: "choice", name: "type", label: "Achalasia type", hint: "Filled from the classification when it is achalasia", options: L.ACH_TYPES }
    ],
    view(v) {
      const r = L.hrm(v); if (!r.ready) return r;
      const [head, rest] = r.key === "motility" ? [r.text, ""] : [r.text.split(". ")[0], r.text.split(". ").slice(1).join(". ")];
      const rows = [["Chicago 4.0", r.text]];
      if (r.achalasia || v.fit || v.type) rows.push(["Treatment", r.treat]);
      return { ready: true, headline: head, sub: rest, tone: r.tone, rows, report: {},
        lists: r.achalasia || r.key === "EGJOO" ? [{ title: "Exclude before labelling achalasia", items: L.PSEUDO }] : [],
        flags: r.achalasia ? [{ title: "Treatment modifiers", text: L.MODIFIERS }] : [] };
    },
    limits: ["IRP upper limits depend on the device and position. Achalasia type for treatment is taken from the classification unless you choose one."]
  };

  const eoe = {
    id: "eoe", tab: "EoE", title: "Eosinophilic oesophagitis",
    fields: [
      { type: "sec", title: "Diagnosis" },
      { type: "number", name: "eos", label: "Peak eosinophil count per high-power field", short: "Peak eosinophils/hpf", min: 0, max: 500, step: 1 },
      { type: "choice", name: "protocol", label: "Biopsies from 2 or more levels, 6 or more pieces?", short: "Biopsy protocol met", options: yn },
      { type: "choice", name: "excluded", label: "Other causes of oesophageal eosinophilia excluded?", short: "Other causes excluded", hint: "GORD, drugs, infection, Crohn's, connective tissue disease, HES", options: yn },
      { type: "sec", title: "Response at 8 to 12 weeks" },
      { type: "choice", name: "remission", label: "Histological remission (under 15 per hpf) and symptoms improved?", short: "Remission at 8 to 12 weeks", options: yn }
    ],
    view(v) {
      const r = L.eoe(v); if (!r.ready) return r;
      const rows = []; if (v.eos !== null) rows.push(["Diagnosis", r.dx]); if (r.planReady) rows.push(["Plan", r.plan]);
      const head = r.planReady && v.eos === null ? (v.remission === "Yes" ? "Maintenance" : "Switch or combine therapy") : r.headline;
      return { ready: true, headline: head, sub: v.eos === null ? split(r.plan)[1] : split(r.dx)[1], tone: r.tone, rows, report: {},
        lists: r.confirmed && !r.planReady ? [{ title: "First-line treatment", items: L.EOE_TREAT.map((t) => t[0] + ". " + t[1]) }] : [], flags: [{ title: "Strictures and food bolus", text: L.EOE_NOTE }] };
    },
    limits: ["Check the current NICE and local funding status of dupilumab before suggesting it."]
  };

  const strict = {
    id: "stricture", tab: "Stricture and cancer", title: "Stricture and oesophago-gastric cancer",
    fields: [
      { type: "choice", name: "malignant", label: "Malignant on endoscopy or histology?", short: "Malignant", options: yn },
      { type: "choice", name: "kind", label: "Simple (short, straight, passable) or complex (long, tortuous, tight, after radiotherapy or caustic)?", short: "Benign stricture type", options: ["Simple", "Complex"], when: (v) => v.malignant === "No" },
      { type: "choice", name: "radical", label: "M0 and fit for radical treatment?", short: "M0 and fit for radical treatment", options: [["Yes", "Yes"], ["No — M1 or unfit", "No, M1 or unfit"]], when: (v) => v.malignant === "Yes" }
    ],
    view(v) {
      const r = L.stricture(v); if (!r.ready) return r;
      const rows = [["Pathway", split(r.path)[1]]]; if (v.malignant === "Yes" && r.planReady) rows.push(["Plan", r.plan]);
      return { ready: true, headline: v.malignant === "Yes" && r.planReady ? (v.radical === "Yes" ? "Radical intent" : "Palliative") : r.headline, sub: v.malignant === "Yes" ? "Refer to the upper GI cancer MDT." : "", tone: r.tone, rows, report: {},
        flags: [v.malignant === "No" ? { title: "Refractory benign stricture", text: L.REFRACTORY } : null, { tone: "red", title: "Suspected perforation after dilation", text: L.PERFORATION }].filter(Boolean),
        html: '<section class="box notes"><h3>Antithrombotics</h3><p>Dilation and stenting are high-risk procedures under BSG/ESGE 2021. Use the Antithrombotics tool.</p></section>' };
    }
  };

  const anti = {
    id: "anti", tab: "Antithrombotics", title: "Antithrombotics and endoscopy",
    intro: "BSG/ESGE 2021. Confirm against the current table and with cardiology or haematology in complex cases.",
    fields: [
      { type: "select", name: "procedure", label: "Planned procedure", options: L.PROCS },
      { type: "select", name: "agent", label: "Antithrombotic", options: L.AGENTS },
      { type: "choice", name: "highRisk", label: "High thrombotic risk?", short: "High thrombotic risk", hint: "For example a mechanical mitral valve, AF with a high CHA2DS2-VASc, or recent VTE or stent", options: yn, when: (v) => v.agent === "Warfarin" }
    ],
    view(v) {
      const r = L.antithrombotic(v); if (!r.ready) return r;
      const [head, rest] = split(r.text);
      const flags = r.checks.map((c) => ({ title: "Check against BSG/ESGE 2021", text: c }));
      if (r.fixed) flags.push({ title: "Differs from the workbook", text: r.fixed });
      return { ready: true, headline: cap(r.risk.split(" — ")[0]) + " procedure", sub: rest ? rest.charAt(0).toUpperCase() + rest.slice(1) : head, tone: r.tone, flags,
        rows: [["Risk category", r.risk], ["Recommendation", r.text]], report: {},
        lists: r.risk !== "LOW RISK" ? [{ title: "If perforation is suspected", items: ["Nil by mouth", "CT with oral water-soluble contrast (avoid barium)", "IV antibiotics and PPI", "Urgent surgical or endoscopic (clip, stent) review"] }] : [] };
    },
    limits: ["Summarises common defaults only. Use the full BSG/ESGE 2021 table for agent-specific timings, such as dabigatran and kidney function."]
  };

  const oro = {
    id: "oro", tab: "Oropharyngeal", title: "Oropharyngeal dysphagia and feeding route",
    fields: [
      { type: "sec", title: "Screen" },
      { type: "choice", name: "failed", label: "Bedside swallow screen failed (or EAT-10 3 or more, or GUSS in acute stroke), or aspiration suspected?", short: "Screen failed or aspiration suspected", options: yn },
      { type: "sec", title: "Cause" },
      { type: "select", name: "category", label: "Leading category", short: "Cause", options: L.CATEGORIES, when: (v) => v.failed === "Yes" },
      { type: "sec", title: "Feeding route" },
      { type: "choice", name: "unsafe", label: "Oral intake unsafe or inadequate?", short: "Oral intake unsafe or inadequate", options: [["Yes", "Yes"], ["No — adequate and safe", "No, adequate and safe"]], when: (v) => v.failed === "Yes" },
      { type: "select", name: "duration", label: "Expected duration of feeding need", short: "Duration", options: L.DURATION, when: (v) => v.failed === "Yes" && v.unsafe === "Yes" }
    ],
    view(v) {
      const r = L.oropharyngeal(v); if (!r.ready) return r;
      if (v.failed === "No") return { ready: true, headline: "Swallow screen passed", sub: "Routine oral care. Rescreen if anything changes.", tone: "green", report: {} };
      const rows = [["Screen", r.screen]]; if (r.actionsReady) rows.push(["Actions", r.actions]); if (r.routeReady) rows.push(["Feeding route", r.route]);
      return { ready: true, headline: r.headline, sub: r.routeReady ? r.route.split(";")[0].split(". ")[0] + "." : "SLT assessment and instrumental work-up (VFSS or FEES).", tone: r.tone, rows, report: {},
        lists: [{ title: "Nutrition and red flags", items: ["MUST on admission; refeeding risk per NICE CG32; involve a dietitian", L.ENT_FLAGS] }] };
    }
  };

  ToolPage.mount({ id: "dysphagia", title: "Dysphagia decision tools", file: "dysphagia", tools: [triage, pheno, scores, route, hrm, eoe, strict, anti, oro], footnote: "Dysphagia decision support, from Dysphagia_Decision_Tool.xlsx. For clinicians, not patient-facing. Thresholds need local sign-off." });
})();
