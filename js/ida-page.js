/* IRON DEFICIENCY ANAEMIA FAST TRACK: what you see on the page. The rules are in ida-logic.js */
(function () {
  "use strict";
  const L = window.IdaLogic, esc = ToolPage.esc, yn = ["Yes", "No"];
  const STORE = "gi-calculators-ida-thresholds";   // the threshold settings only, never patient data
  let T = L.defaults();
  try { Object.assign(T, JSON.parse(localStorage.getItem(STORE) || "{}")); } catch (e) { /* storage unavailable */ }
  const changed = () => L.THRESHOLDS.filter((t) => T[t[0]] !== t[2]);

  const TONE = { DAY: "red", USC: "red", PREG: "amber", FER: "amber", IND: "amber", FITREQ: "amber", FITNR: "amber", SB: "amber", UNC: "amber", PNR: "green", PREM: "green", NIL: "green" };
  const STATUS = { DONE: "done", KNOWN: "done", REQUEST: "act", REFER: "act", URGENT: "bad", POSITIVE: "bad", ABNORMAL: "bad", CONSIDER: "maybe", DISCUSS: "maybe", CHASE: "maybe", "ENTER CFS": "maybe", "REFER OR TREAT": "act", "NOT ADVISED": "quiet", "NOT NEEDED NOW": "quiet" };
  const cap = (t) => (t.charAt(0) + t.slice(1).toLowerCase()).replace(/\bcfs\b/, "CFS").replace(/\bmdt\b/, "MDT");
  const byGroup = (g) => L.CONDITIONS.filter((c) => c[2] === g).map((c) => [c[0], c[1]]);
  const num = (name, label, min, max, step, hint) => ({ type: "number", name, label, min, max, step, hint, short: label.replace(/ \(.*\)$/, "") });

  const fields = [
    { type: "sec", title: "Who is seeing the patient" },
    { type: "choice", name: "setting", label: "Setting", options: [["Community", "Community (GP surgery)"], ["Hospital", "Hospital (secondary care)"]] },
    { type: "choice", name: "roleC", label: "Your role", short: "Role", options: L.ROLES.Community, stack: true, when: (v) => v.setting === "Community" },
    { type: "choice", name: "roleH", label: "Your role", short: "Role", options: L.ROLES.Hospital, stack: true, when: (v) => v.setting === "Hospital" },
    { type: "select", name: "spec", label: "Your specialty", short: "Specialty", options: L.SPECIALTIES, when: (v) => v.setting === "Hospital" },
    { type: "sec", title: "Patient" },
    num("age", "Age (years)", 0, 120, 1),
    { type: "choice", name: "sex", label: "Sex", options: ["Male", "Female"] },
    { type: "select", name: "meno", label: "Menstrual status", options: ["Menstruating", "Postmenopausal", "Not menstruating (other)", "Pregnant"], when: (v) => v.sex !== "Male" },
    { type: "sec", title: "Blood count" },
    num("hb", "Haemoglobin (g/L)", 20, 220, 1),
    num("lln", "Lab lower limit for Hb (g/L)", 80, 160, 1, "Optional. Blank uses 130 for men, 120 for women, 110 in pregnancy"),
    num("mcv", "MCV (fL)", 40, 140, "any"),
    num("wbc", "White cell count (×10⁹/L)", 0, 200, "any"),
    num("neut", "Neutrophils (×10⁹/L)", 0, 100, "any"),
    num("plt", "Platelets (×10⁹/L)", 0, 2000, 1),
    { type: "select", name: "film", label: "Blood film", hint: "Pick the closest", options: ["Normal or microcytic only", "Dysplastic (MDS)", "Blasts", "Leucoerythroblastic", "Red cell fragments", "Not done"] },
    { type: "choice", name: "retic", label: "Reticulocytes", options: ["Normal", "Raised", "Low", "Not done"] },
    { type: "sec", title: "Iron studies", hint: "Before iron treatment." },
    num("fer", "Ferritin (µg/L)", 0, 20000, "any"),
    num("crp", "CRP (mg/L)", 0, 500, "any"),
    num("tsat", "Transferrin saturation (%)", 0, 100, "any"),
    num("hrc", "Hypochromic red cells (%)", 0, 100, "any", "CKD, optional"),
    num("rethb", "Reticulocyte Hb (pg)", 10, 50, "any", "Optional"),
    { type: "sec", title: "Other bloods" },
    num("egfr", "eGFR (mL/min/1.73 m²)", 0, 200, 1),
    { type: "choice", name: "ca", label: "Calcium", options: ["Normal", "Raised", "Not done"] },
    { type: "choice", name: "b12", label: "Vitamin B12", options: ["Normal", "Low", "Not done"] },
    { type: "choice", name: "fol", label: "Folate", options: ["Normal", "Low", "Not done"] },
    { type: "choice", name: "para", label: "Paraprotein or light chains", options: ["Normal", "Abnormal", "Not done"] },
    { type: "choice", name: "haemol", label: "Haemolysis screen", options: ["Normal", "Positive", "Not done"] },
    { type: "choice", name: "thal", label: "Known thalassaemia trait", options: yn },
    { type: "sec", title: "Fast track tests" },
    num("fit", "FIT result (µg Hb/g)", 0, 10000, "any"),
    { type: "choice", name: "fitst", label: "FIT status", options: ["Result available", "Not done", "Not returned"] },
    { type: "choice", name: "ttg", label: "Coeliac serology (tTG-IgA)", short: "Coeliac serology", options: ["Negative", "Positive", "Not done"] },
    { type: "select", name: "urine", label: "Urinalysis for blood", options: ["Negative", "Non-visible blood", "Visible blood", "Not done"] },
    { type: "choice", name: "prior", label: "Adequate, normal OGD and colonoscopy within 2 years?", short: "Normal OGD and colonoscopy within 2 years", options: yn },
    { type: "select", name: "resp", label: "Response to iron", options: ["Not yet treated", "Adequate", "Inadequate", "Recurred after treatment", "Cannot tolerate oral iron"] },
    { type: "sec", title: "Red flags and symptoms", hint: "Unticked means No.", split: true },
    { type: "ticks", name: "r", items: L.RED_FLAGS.map((x) => [x[0], x[1]]), short: "Red flags", always: true },
    { type: "sec", title: "Frailty and choices" },
    num("cfs", "Clinical Frailty Scale (1 to 9)", 1, 9, 1, "Needed at 65 and over"),
    { type: "html", html: '<p class="fhint ida-sub">Comorbidity flags. Two or more move one class worse; eGFR under 30 counts as one.</p>' },
    { type: "ticks", name: "f", items: L.FLAGS, short: "Comorbidity flags", always: true },
    { type: "choice", name: "bene", label: "Would investigation change care or the outcome?", short: "Investigation would change care", options: yn },
    { type: "choice", name: "wish", label: "Patient's decision", options: ["Accepts", "Undecided", "Declines"] },
    { type: "choice", name: "prep", label: "Can manage bowel prep?", options: yn }
  ];
  L.GROUPS.forEach((g, n) => fields.push({ type: "sec", title: "Conditions: " + g, hint: n ? "" : "Past and current. These shape the search; they do not add to a score." }, { type: "ticks", name: "c", items: byGroup(g), short: g }));

  /* Turn the form's answers into the shape the rules expect */
  function input(v) {
    const i = Object.assign({}, v), yes = (o) => Object.keys(o || {}).reduce((a, k) => ((a[k] = o[k] ? "Yes" : "No"), a), {});
    ["sex", "meno", "film", "retic", "ca", "b12", "fol", "para", "haemol", "thal", "fitst", "ttg", "urine", "prior", "resp", "bene", "wish", "prep"].forEach((k) => (i[k] = v[k] || ""));
    if (i.sex === "Male") i.meno = "";
    i.r = yes(v.r); i.c = yes(v.c); i.f = yes(v.f);
    return i;
  }

  function view(v) {
    const i = input(v), r = L.calc(i, T);
    const who = [!v.setting ? "Choose the setting: community or hospital." : "", v.setting === "Community" && !v.roleC ? "Choose your role." : "", v.setting === "Hospital" && !v.roleH ? "Choose your role." : "", v.setting === "Hospital" && !v.spec ? "Choose your specialty." : ""].filter(Boolean);
    if (r.route === "INC" || who.length) return { ready: false, errors: who.concat([["age", "Enter the age."], ["sex", "Choose the sex."], ["hb", "Enter the haemoglobin."]].filter((x) => !(typeof i[x[0]] === "number" ? isFinite(i[x[0]]) : i[x[0]])).map((x) => x[1])) };
    const hosp = v.setting === "Hospital", role = hosp ? v.roleH : v.roleC;
    const p = L.pathway(i, r, { setting: v.setting, role, spec: v.spec || "" });
    const flags = [];
    if (p.signoff.length) flags.push({ title: (hosp ? "Sign-off" : "Before you decide") + " (" + role.toLowerCase().replace(/^gp$/, "GP").replace(/^acp$/, "ACP") + ")", text: p.signoff.join(" "), tone: p.signoff.some((x) => /^Escalate|Needs consultant|Outside nurse|Discuss a decision/.test(x)) ? "amber" : "teal" });
    if ((r.haem === "SAME DAY" || r.haem === "URGENT") && hosp) flags.push({ title: "Haematology: " + cap(r.haem), text: r.haemWhy, tone: "red" });
    if (hosp && r.grp && (r.stop || "CDE".indexOf(r.cls) > -1)) flags.push({ title: "Frailty or patient choice changes this plan", text: "Follow the endoscopy decision below.", tone: "amber" });
    if (r.checks) flags.push({ title: "Entries to check", text: r.checks, tone: "amber" });
    const IS = L.ironStatus(T)[r.cat];
    const tests = r.tests.filter((t) => t[1] !== "NOT NEEDED NOW"), quiet = r.tests.filter((t) => t[1] === "NOT NEEDED NOW").map((t) => t[0]);
    const scope = r.grp ? `<dl class="out"><dt>Decision</dt><dd><b>${esc(cap(r.out))}</b></dd><dt>Frailty class</dt><dd>${esc(r.classText)}</dd><dt>Lower GI or small bowel</dt><dd>${esc(r.low)}</dd><dt>Upper GI</dt><dd>${esc(r.up)}</dd></dl>`
      : `<p>${esc(r.out)}. ${esc(r.classText)}.</p>`;
    const refs = p.refer.map((x) => `<li><span class="tn">${esc(x.to)}</span><span class="st st-${x.urgent ? "bad" : x.advice || x.soft ? "maybe" : "act"}">${x.urgent ? "Same day" : x.advice ? "Advice" : x.soft ? "Consider" : "Refer"}</span><small>${esc(x.how)}${x.why ? ". " + esc(x.why) : ""}</small></li>`).join("");
    const decision = hosp
      ? `<section class="box"><h3>Your triage as ${esc(role.toLowerCase())}, ${esc(v.spec.toLowerCase())}</h3><dl class="out"><dt>Triage</dt><dd><b>${esc(p.title)}</b></dd><dt>Lead specialty</dt><dd>${esc(p.lead)}</dd>${p.also.length ? `<dt>Also involve</dt><dd>${esc(p.also.join("; "))}</dd>` : ""}${p.fit ? `<dt>Your specialty</dt><dd>${esc(p.fit)}</dd>` : ""}</dl>${p.actions.concat(p.notes).map((x) => `<p class="ida-why">${esc(x)}</p>`).join("")}</section>`
      : `<section class="box"><h3>Your decision as ${esc(role === "GP" || role === "ACP" ? role : role.toLowerCase())}</h3>${refs ? `<ul class="ida-tests">${refs}</ul>` : `<p><b>${esc(p.title)}${/[?.]$/.test(p.title) ? "" : "."}</b> ${esc(p.sub)}</p>`}${p.notes.map((x) => `<p class="ida-why"><b>Note</b> ${esc(x)}</p>`).join("")}<dl class="out">${p.actions.map((x, n) => `<dt>${n === p.actions.length - 1 ? "Safety net" : "Next"}</dt><dd>${esc(x)}</dd>`).join("")}</dl></section>`;
    const html = decision + `
      <section class="box"><h3>${hosp ? "Pathway" : "Pathway in secondary care"}</h3><p>${esc(r.whatToDo)}</p>${r.why ? `<p class="ida-why"><b>Based on</b> ${esc(r.why)}</p>` : ""}${r.basis ? `<p class="ida-why"><b>Guideline</b> ${esc(r.basis)}</p>` : ""}</section>
      ${hosp || p.decision === "refer" ? `<section class="box"><h3>Endoscopy decision</h3>${scope}</section>` : ""}
      <section class="box"><h3>Iron status and haematology</h3><dl class="out"><dt>Iron status</dt><dd><b>${esc(r.ironName)}.</b> ${esc(IS[2])}</dd><dt>Haematology</dt><dd><b>${esc(cap(r.haem))}.</b> ${esc(r.haemWhy)}</dd></dl></section>
      <section class="box"><h3>Investigations</h3><ul class="ida-tests">${tests.map((t) => `<li><span class="tn">${esc(t[0])}</span><span class="st st-${STATUS[t[1]] || "maybe"}">${esc(cap(t[1]))}</span><small>${esc(t[2])}</small></li>`).join("")}</ul>${quiet.length ? `<p class="ida-why"><b>Not needed now</b> ${esc(quiet.join("; "))}</p>` : ""}</section>
      ${r.present.length ? `<section class="box"><h3>Risk factors present</h3><ul class="ida-tests">${r.present.map((c) => `<li><span class="tn">${esc(c[1])}</span><span class="st st-quiet">${esc(c[2])}</span><small>${esc(c[4])}</small></li>`).join("")}</ul></section>` : ""}
      <section class="box"><h3>Treatment and follow-up</h3><dl class="out"><dt>Iron</dt><dd>${esc(r.iron)}</dd><dt>Monitoring</dt><dd>${esc(r.monitoring)}</dd>${r.grp ? `<dt>Before endoscopy</dt><dd>${esc(r.beforeScope.trim())}</dd>` : ""}${typeof i.age === "number" && i.age >= T.ageOld ? `<dt>Aged ${T.ageOld} and over</dt><dd>${esc(r.older)}</dd>` : ""}<dt>Safety net</dt><dd>${esc(r.safety)}</dd></dl></section>
      ${r.missing ? `<section class="box notes"><h3>Missing information</h3><p>${esc(r.missing)}</p></section>` : ""}`;
    const plan = [["Patient", r.patient], ["What to do", r.whatToDo], ["Based on", r.why || "None"], ["Guideline", r.basis || "None"]];
    const dec = [["Setting", v.setting + ", " + role + (hosp ? ", " + v.spec : "")], [hosp ? "Triage" : "Decision", p.title], [hosp ? "Lead specialty" : "Detail", hosp ? p.lead : p.sub]]
      .concat(hosp ? [["Also involve", p.also.join("; ") || "None"], ["Your specialty", p.fit || ""]] : p.refer.map((x) => [x.to, x.how + (x.why ? ". " + x.why : "")]))
      .concat(p.signoff.map((x) => ["Sign-off", x]), p.notes.map((x) => ["Note", x]), p.actions.map((x) => ["Action", x]));
    return { ready: true, headline: p.title, sub: p.sub, tone: p.tone || TONE[r.route] || "teal", flags, html,
      report: {
        title: hosp ? "Iron deficiency anaemia: hospital triage" : "Iron deficiency anaemia: referral decision",
        sections: [{ title: hosp ? "Triage" : "Referral decision", rows: dec }, { title: "Pathway", rows: plan },
          { title: "Iron status, frailty and endoscopy", rows: [["Iron status", r.ironName + ": " + IS[2]], ["Frailty class", r.classText], ["Endoscopy decision", r.out]].concat(r.grp ? [["Lower GI or small bowel", r.low], ["Upper GI", r.up]] : []) },
          { title: "Haematology", rows: [["Urgency", cap(r.haem)], ["Reason", r.haemWhy]] }],
        tables: [{ title: "Investigations", head: ["Test", "Status", "Why"], rows: tests.map((t) => [t[0], cap(t[1]), t[2]]).concat(quiet.length ? [["Not needed now", "", quiet.join("; ")]] : []) },
          { title: "Risk factors present", head: ["Condition", "Mechanism", "What to do"], rows: r.present.map((c) => [c[1], c[2], c[4]]) }],
        after: [{ title: "Treatment and follow-up", rows: [["Iron", r.iron], ["Monitoring", r.monitoring], ["Before endoscopy", r.beforeScope.trim()], ["Aged " + T.ageOld + " and over", r.older], ["Safety net", r.safety], ["Missing information", r.missing || "None"], ["Entries to check", r.checks || "None"]] }]
      } };
  }

  /* The guide's worked cases, in the form's shape */
  const examples = L.CASES.map((c) => {
    const val = {};
    Object.keys(c.i).forEach((k) => { const x = c.i[k]; if (typeof x === "object" && x !== null) Object.keys(x).forEach((s) => (val[k + "." + s] = x[s] === "Yes")); else if (x !== null && x !== "") val[k] = x; });
    ["thal", "prior", "bene", "wish", "prep", "resp"].forEach((k) => { if (val[k] === L.CASES[0].i[k] && k !== "resp") delete val[k]; });
    if (val.resp === "Not yet treated") delete val.resp;
    return { label: "Case " + c.id + ": " + c.label, what: c.what, values: val };
  });

  const note = () => { const ch = changed(); return ch.length ? `<p class="ida-why">${ch.length} threshold${ch.length > 1 ? "s" : ""} changed from this site's defaults: ${ch.map((t) => esc(t[1].toLowerCase()) + " " + T[t[0]]).join("; ")}.</p>` : ""; };
  const assess = {
    id: "assess", tab: "Assess", title: "Iron deficiency anaemia fast track",
    intro: "For adults, including 75 and over. In the community: refer or not, and to whom. In hospital: triage and which specialty leads.",
    examples, fields, view, keep: ["setting", "roleC", "roleH", "spec"],
    reportTitle: "Iron deficiency anaemia: decision and investigation plan", dateLabel: "Date",
    get limits() {
      return ["Local proposal, not validated and not yet approved by a governance group. The routes follow BSG 2021, BSG/ACPGBI 2025 and NICE NG12; the frailty matrix, the Hb 70 limit and the cell count limits are local proposals. The clinician remains responsible for the decision.",
        `Ferritin limits on this site: absolute deficiency below ${T.ferAbs}, unlikely above ${T.ferUnl} (the workbook uses 45 and 150). Change them on the Thresholds tab.`,
        "Unticked red flags, conditions and comorbidity flags are read as No. Leave a question unanswered rather than guess.",
        "Who decides follows usual NHS practice, not a local policy: GPs and ACPs refer; practice nurses and pharmacists discuss with a GP; specialist nurses vet straight-to-test for fast track and urgent IDA in frailty classes A and B; other decisions not to investigate, to modify tests or to discharge need a consultant. Replace with your local scheme of delegation."];
    }
  };

  const tableOf = (head, rows) => ToolPage.table(head, rows, 760);
  const iron = { id: "iron", tab: "Iron status", title: "Iron status: how the tool reads the results", intro: "Rows are tested from the top.",
    reference: () => { const S = L.ironStatus(T); return note() + tableOf(["Iron status", "Pattern", "What to do"], ["ABS", "MIX", "FID", "IND", "NONE", "?"].map((k) => S[k])) +
      `<section class="box notes"><p><b>Heart failure.</b> NICE NG106 defines iron deficiency as TSAT below 20% or ferritin below 100, for offering IV iron in reduced ejection fraction with Hb below 150. This is a treatment definition. It does not replace the search for a cause.</p><p><b>CKD.</b> NICE NG203 advises against using ferritin or TSAT alone. Use % hypochromic red cells (above ${T.hrc}%) or reticulocyte Hb (below ${T.ret} pg). Both are unreliable in thalassaemia trait.</p></section>`; } };
  const frail = { id: "frailty", tab: "Frailty matrix", title: "Frailty matrix: test choice by route and class", intro: "Age never moves a patient between classes. Two or more comorbidity flags move one class worse.",
    reference: () => tableOf(["Class", "Meaning"], L.CLASSES) + ["USC", "UNC", "SB"].map((g) => `<h3 class="ida-h">${esc(L.GROUP_NAMES[g])}</h3>` + tableOf(["Class", "Outcome", "Lower GI or small bowel", "Upper GI"], "ABCDE".split("").map((c) => [c].concat(L.MATRIX[g + "-" + c].map((x, n) => (n ? x : cap(x))))))).join("") };
  const haem = { id: "haem", tab: "Haematology", title: "When to look for a haematological cause", intro: "GI and haematology investigation can run side by side. Cell count limits are local proposals: agree them with haematology.",
    reference: () => tableOf(["Urgency", "Trigger", "Think of", "Action"], L.HAEM_TRIGGERS) };
  const thresholds = { id: "thresholds", tab: "Thresholds", title: "Thresholds", intro: "Saved on this device only. Changes apply straight away.",
    reference: () => `<div class="wide" tabindex="0"><table class="ida-set" style="min-width:640px"><thead><tr><th scope="col">Threshold</th><th scope="col">Value</th><th scope="col">Source</th></tr></thead><tbody>${L.THRESHOLDS.map((t) => `<tr${T[t[0]] !== t[2] ? ' class="hit"' : ""}><th scope="row"><label for="ida-set-${t[0]}">${esc(t[1])}</label></th><td><span class="ida-in"><input type="number" id="ida-set-${t[0]}" name="${t[0]}" inputmode="decimal" step="any" min="0" value="${T[t[0]]}"> <span>${esc(t[3])}</span></span></td><td>${esc(t[4])}</td></tr>`).join("")}</tbody></table></div><p><button class="btn" type="button" id="ida-set-reset">Reset to this site's defaults</button></p>`,
    keep: true };

  ToolPage.mount({ id: "ida", title: "IDA fast track", file: "IDA fast track", tools: [assess, iron, frail, haem, thresholds],
    footnote: "Iron deficiency anaemia fast track decision support, from IDA_Fast_Track_Decision_Tool.xlsx, with ferritin limits set locally. A local proposal that has not been validated or approved. The clinician remains responsible for the decision.",
    after(page, api) {
      const box = document.getElementById("ida-v-thresholds");
      const redraw = () => { api.refresh(); api.render(); };
      box.addEventListener("input", (e) => {
        const v = Number(e.target.value); if (e.target.value === "" || isNaN(v) || v < 0) return;
        T[e.target.name] = v; try { localStorage.setItem(STORE, JSON.stringify(T)); } catch (err) { /* fine */ }
        e.target.closest("tr").classList.toggle("hit", v !== L.defaults()[e.target.name]); redraw();
      });
      box.addEventListener("click", (e) => {
        if (e.target.id !== "ida-set-reset") return;
        T = L.defaults(); try { localStorage.removeItem(STORE); } catch (err) { /* fine */ }
        box.querySelector(".refbody").innerHTML = thresholds.reference(); redraw(); App.toast("Thresholds reset.");
      });
    } });
})();
