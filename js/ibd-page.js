/* IBD DECISION TOOLS: what you see on the page. The rules are in ibd-logic.js */
(function () {
  "use strict";
  const L = window.IbdLogic;
  const yn = ["Yes", "No"];
  const NOT_UPDATED = "Mirrors the workbook. Its decision logic has not been updated for NICE and BSG 2025, so check the reference rows shown with the result.";

  const decision = {
    id: "escalate", tab: "Escalation", title: "Escalation and switching",
    intro: "For a patient on a biologic or JAK inhibitor: continue, intensify, switch within or out of class, or refer for surgical review.",
    fields: [
      { type: "sec", title: "Patient" },
      { type: "choice", name: "disease", label: "Disease", options: L.DISEASES },
      { type: "select", name: "phenotype", label: "Phenotype", options: L.PHENOTYPES },
      { type: "sec", title: "Current treatment" },
      { type: "select", name: "drug", label: "Current drug", options: L.DRUGS },
      { type: "select", name: "level", label: "Drug trough level (TDM)", short: "Trough level", options: L.LEVELS },
      { type: "choice", name: "abs", label: "Anti-drug antibodies", short: "Antibodies", options: L.ANTIBODIES },
      { type: "sec", title: "Disease activity" },
      { type: "choice", name: "fc", label: "Faecal calprotectin (µg/g)", short: "Calprotectin", options: [["<100", "Under 100"], ["100-250", "100 to 250"], [">250", "Over 250"]] },
      { type: "choice", name: "crp", label: "CRP", options: L.CRP },
      { type: "choice", name: "endo", label: "Endoscopy", options: L.ENDO }
    ],
    view(v) {
      const r = L.decision(v); if (!r.ready) return r;
      const flags = [];
      if (r.key === "within") flags.push({ title: "Check before switching within class", text: "The TDM tab says a second drug in the same class only if the antibody titre is low and the immunomodulator is optimised. Otherwise the sequencing tab says switch mechanism." });
      if (v.level === "Low" && ["Golimumab", "Vedolizumab", "Ustekinumab", "Risankizumab", "Mirikizumab"].indexOf(v.drug) > -1) flags.push({ title: "No validated trough target", text: (L.TDM.find((t) => t[0] === v.drug) || [])[1] + ". NICE HTG401 sees no role for TDM outside anti-TNF drugs." });
      if (v.drug === "Upadacitinib" && v.level !== "Not yet tested" && v.level !== "") flags.push({ title: "No drug level for upadacitinib", text: "Upadacitinib is dose-based, so the trough level and antibody answers do not apply." });
      if (v.level === "High") flags.push({ title: "High trough level", text: "The workbook has no rule for a high level. The result comes from the biomarkers alone." });
      const nice = r.nice.map((n) => [n[0] + " in " + n[1], "NICE " + n[2] + ": " + n[3] + ". Review: " + n[4] + ". BSG 2025: " + n[5] + "."]);
      return { ready: true, headline: r.text, sub: r.rationale, tone: r.tone, flags,
        rows: [["MDT review required?", r.mdt], ["Drug class", r.ref.cls], ["Assess response at week", r.ref.wk], ["If mechanistic failure", r.ref.next]],
        lists: nice.length ? [{ title: "NICE and BSG for this drug (reference only)", items: nice.map((n) => n[0] + ". " + n[1]) }] : [],
        report: { mdt: r.mdt, nice } };
    },
    limits: [NOT_UPDATED, "Known gaps: no NICE restriction of infliximab in acute severe UC (only if ciclosporin is unsuitable), no BSG position on adalimumab in UC or vedolizumab in Crohn's. Confirm every switch, dose change or surgical referral at the Biologics MDT, and check prescribing against NICE, BNF, SmPC and local policy."]
  };

  const t2tGrid = () => `<div class="wide t2t" tabindex="0"><table><thead><tr><th scope="col">Timepoint</th><th scope="col">FC (µg/g)</th><th scope="col">CRP (mg/L)</th><th scope="col">Endoscopy or clinical</th></tr></thead><tbody>${L.T2T_POINTS.map((p, n) => `<tr><th scope="row">${p[0]}<small>${p[1]}</small></th><td><input type="number" name="fc${n}" inputmode="decimal" min="0" aria-label="${p[0]} calprotectin"></td><td><input type="number" name="crp${n}" inputmode="decimal" min="0" aria-label="${p[0]} CRP"></td><td><select name="st${n}" aria-label="${p[0]} status"><option value="">Not set</option>${L.T2T_STATUS.map((s) => `<option>${s}</option>`).join("")}</select></td></tr>`).join("")}</tbody></table></div>`;
  const rowsOf = (v) => L.T2T_POINTS.map((p, n) => ({ fc: v["fc" + n], crp: v["crp" + n], status: v["st" + n] }));
  const t2t = {
    id: "t2t", tab: "Treat to target", title: "Treat-to-target alerts (STRIDE-II)",
    intro: "Enter results at each timepoint. Each one gets a red, amber or green status against the STRIDE-II biomarker targets.",
    fields: [{ type: "custom", html: t2tGrid, answers: (v) => rowsOf(v).map((x, n) => [L.T2T_POINTS[n][0], [x.fc !== null ? "FC " + x.fc : "", x.crp !== null ? "CRP " + x.crp : "", x.status].filter(Boolean).join(", ") || "Not recorded"]).filter((a) => a[1] !== "Not recorded") }],
    view(v) {
      const r = L.t2t(rowsOf(v)); if (!r.ready) return { ready: false, errors: r.errors };
      const lab = (t) => t.split(" — ")[0], pt = L.T2T_POINTS[r.index][0];
      const html = `<section class="box"><h3>Every timepoint</h3><table class="crit"><tbody>${r.rows.map((x, n) => `<tr><td>${L.T2T_POINTS[n][0]}<small>${L.T2T_POINTS[n][1]}</small></td><td>${x.tone ? `<span class="rag ${x.tone}">${lab(x.text)}</span>` : '<span class="soft">Awaiting data</span>'}</td></tr>`).join("")}</tbody></table></section>
        <section class="box notes"><h3>Thresholds</h3><p>Green: FC under 100 and CRP 5 or less. Amber: FC 100 to 250, or CRP over 5 to 10. Red: FC over 250, CRP over 10, or active disease. Green needs both FC and CRP.</p></section>`;
      return { ready: true, headline: "Latest, " + pt + ": " + lab(r.latest.text), sub: r.latest.text.split(" — ")[1] || "Both FC and CRP are needed for green.", tone: r.latest.tone, html,
        report: { table: r.rows.map((x, n) => [L.T2T_POINTS[n][0], L.T2T_POINTS[n][1], x.text]) } };
    },
    limits: ["Uses the STRIDE-II cut-offs in the workbook: FC 100 and 250 µg/g, CRP 5 and 10 mg/L. Use your laboratory's CRP range. NICE DG11 bands for calprotectin are 100 and 200."]
  };

  const timing = {
    id: "timing", tab: "Non-response timing", title: "Non-response timing",
    intro: "Is it too early to judge, is formal assessment due, or can primary non-response be declared? Defaults only. The current SmPC governs.",
    fields: [{ type: "select", name: "agent", label: "Agent", options: Object.keys(L.TIMING) }, { type: "number", name: "weeks", label: "Weeks since start of induction", short: "Weeks since induction", min: 0, max: 104, step: 1 }, { type: "choice", name: "status", label: "Response status now", short: "Response", options: L.RESPONSE, stack: true }],
    view(v) {
      const r = L.timing(v); if (!r.ready) return r;
      return { ready: true, headline: r.text.split(" - ")[0], sub: r.text.split(" - ").slice(1).join(" - "), tone: r.tone,
        rows: [["MDT review required?", r.mdt], ["Early check", "Week " + r.early], ["Formal assessment", "Week " + r.formal], ["Latest to declare failure", "Week " + r.latest], ["Extended assessment option", r.extended]],
        lists: r.workup ? [{ title: "Work-up once non-response is suspected", items: L.WORKUP }] : [], report: { mdt: r.mdt } };
    },
    limits: ["Timepoints are the workbook's defaults. Check the current SmPC and NICE stopping rules, for example vedolizumab in Crohn's at week 14."]
  };

  const conv = {
    id: "start", tab: "Starting a biologic", title: "Conventional therapy to biologic",
    intro: "Should a patient on 5-ASA, steroids or an immunomodulator move to a biologic or JAK inhibitor, and on which trigger?",
    fields: [
      { type: "choice", name: "dx", label: "Diagnosis", options: L.DX },
      { type: "select", name: "pheno", label: "Complex or high-risk phenotype at diagnosis", short: "High-risk phenotype", options: L.PHENO_HIGH, hint: "Any of these bypasses the usual step-up" },
      { type: "select", name: "asa", label: "5-ASA status (UC only)", short: "5-ASA", options: L.ASA },
      { type: "select", name: "steroid", label: "Corticosteroid response", short: "Steroid response", options: L.STEROID },
      { type: "number", name: "courses", label: "Steroid courses in the past 12 months", short: "Steroid courses, 12 months", min: 0, max: 20, step: 1 },
      { type: "select", name: "imm", label: "Thiopurine or methotrexate trial", short: "Immunomodulator", options: L.IMM }
    ],
    view(v) {
      const r = L.conventional(v); if (!r.ready) return r;
      const [head, why] = r.text.split(" — ");
      return { ready: true, headline: head, sub: why, tone: r.tone, rows: [["Trigger criterion met", r.trigger], ["MDT review required?", r.mdt]], report: { mdt: r.mdt },
        flags: v.dx === "Crohn's Disease" && v.asa && v.asa !== "Not applicable (CD)" ? [{ title: "5-ASA in Crohn's", text: "5-ASA status only counts in ulcerative colitis." }] : [] };
    },
    limits: ["Once a biologic is agreed, use the Escalation tool to choose and sequence the drug. Check NICE access criteria for the chosen drug."]
  };

  const crc = {
    id: "crc", tab: "CRC surveillance", title: "Colorectal cancer surveillance in colitis",
    intro: "Surveillance status, risk tier and colonoscopy interval.",
    fields: [
      { type: "choice", name: "psc", label: "Primary sclerosing cholangitis", short: "PSC", options: yn },
      { type: "select", name: "extent", label: "Colitis extent (Montreal)", short: "Extent", options: L.EXTENT },
      { type: "number", name: "years", label: "Years since symptom onset", short: "Years since onset", min: 0, max: 90, step: 1 },
      { type: "sec", title: "Risk factors" },
      { type: "select", name: "inflam", label: "Inflammation on the most recent endoscopy or histology", short: "Inflammation", options: L.INFLAM },
      { type: "choice", name: "pip", label: "Post-inflammatory polyps", options: yn },
      { type: "choice", name: "stricture", label: "Colonic stricture within the last 5 years", short: "Stricture, 5 years", options: yn },
      { type: "choice", name: "dysplasia", label: "Dysplasia within the last 5 years, surgery declined", short: "Dysplasia, 5 years", options: yn },
      { type: "select", name: "famhx", label: "Colorectal cancer in a first-degree relative", short: "Family history", options: [["None", "None"], ["FDR ≥50 years", "Diagnosed at 50 or over"], ["FDR <50 years", "Diagnosed under 50"]] }
    ],
    view(v) {
      const r = L.crc(v); if (!r.ready) return r;
      const na = r.risk === "N/A", [head, why] = r.status.split(" — ");
      return { ready: true, headline: na ? head : "Colonoscopy " + r.interval.replace(" (annual)", ""), sub: na ? why : r.risk + ". " + r.status.split(" — ")[0] + ".", tone: r.tone,
        rows: [["Surveillance status", r.status], ["Risk category", r.risk], ["Recommended interval", r.interval], ["MDT review required?", r.mdt]], report: { mdt: r.mdt },
        flags: [{ title: "Older interval tiers", text: "These are the NICE CG118 1, 3 and 5-yearly tiers. BSG 2025 starts surveillance 8 years from onset or at PSC diagnosis, uses a single risk factor or a calculator, and reassesses population risk 10-yearly. Check the interval against BSG 2025." }].concat(v.dysplasia === "Yes" ? [{ tone: "red", title: "Dysplasia", text: "Discuss any visible or invisible dysplasia of any grade at MDT before finalising the plan." }] : []) };
    },
    limits: ["The workbook says its surveillance logic was not updated for BSG 2025."]
  };

  const ref = {
    id: "ref", tab: "Reference", title: "Reference",
    reference: (table) => `<h3>Drug comparison</h3>${table(["Drug", "Class", "Best phenotype", "Induction", "Maintenance", "Assess wk", "Remission", "Endoscopic", "If mechanistic failure"], L.DRUGS.map((d) => { const x = L.DRUG_REF[d]; return [d, x.cls, x.best, x.ind, x.maint, x.wk, x.rem, x.endo, x.next]; }), 1100)}
      <h3>TDM targets</h3>${table(["Drug", "Target (luminal)", "Target (fistulising)", "Notes"], L.TDM)}
      <h3>TDM interpretation</h3>${table(["Drug level", "Antibodies", "Interpretation", "Action"], L.TDM_ALGO)}
      <h3>Sequencing after failure</h3>${table(["Failure scenario", "Preferred next", "Alternative", "MDT"], L.SEQUENCING, 900)}
      <h3>NICE and BSG alignment</h3><p class="hint">Verified December 2026 in the workbook. Check the live TA, BNF and SmPC before funding or prescribing. Where NICE and BSG differ, record why in the MDT outcome.</p>${table(["Agent or topic", "Disease", "NICE", "NICE access", "Review or stop", "BSG 2025"], L.NICE, 1100)}
      <h3>Non-response timing</h3>${table(["Agent", "Early check (wk)", "Formal assessment (wk)", "Latest to declare failure (wk)", "Extended option"], Object.keys(L.TIMING).map((k) => [k].concat(L.TIMING[k].map(String))))}
      <div class="box notes narrow"><h3>About these tools</h3><p>Built from NHS_IBD_Decision_Tool.xlsx version 1.3 and its handbook. Decision support for the Biologics MDT, not validated. The 5-ASA and steroid, immunomodulator, comparative efficacy and trial library tabs are not included yet.</p></div>`
  };

  ToolPage.mount({ id: "ibd", title: "IBD decision tools", file: "IBD", tools: [decision, t2t, timing, conv, crc, ref], footnote: "IBD decision support, mirroring NHS_IBD_Decision_Tool.xlsx v1.3. Not validated; logic not updated for NICE and BSG 2025. Confirm at the Biologics MDT and check NICE, BNF, SmPC and local policy." });
})();
