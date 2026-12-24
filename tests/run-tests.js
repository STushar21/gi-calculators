/* Safety checks. In the VS Code terminal run:  node tests/run-tests.js  (needs Node.js, optional) */
const P = require("../js/polyp-logic.js");
let pass = 0, fail = 0;
const is = (name, got, want) => { if (got === want) pass++; else { fail++; console.log("FAILED: " + name + "\n   expected " + want + "\n   got      " + got); } };
const zero = { aSmall: 0, aVillous: 0, aLarge: 0, aHgd: 0, sSmall: 0, sLarge: 0, sDys: 0, tsa: 0, hpSmall: 0, hpLarge: 0 };
const run = (polyps, o) => P.evaluate(Object.assign({ age: 62, cfs: null, comorbid: {}, stage: "baseline", prior: "", prep: true, caecum: true, complete: true, polyps: Object.assign({}, zero, polyps), lifetime: null, large: "none", unclear: false, cancer: "none", family: "none", syn: {} }, o));
const three = (name, r, b, e, u) => { is(name + " / BSG", r.cards.bsg.headline, b); is(name + " / ESGE", r.cards.esge.headline, e); is(name + " / USMSTF", r.cards.usmstf.headline, u); };
const flagged = (r, t) => r.flags.some((f) => f.title.includes(t));
const N = "No surveillance", G = "Generally stop", Y3 = "3 years";

three("no polyps", run({}), N, N, "10 years");
three("2 small adenomas", run({ aSmall: 2 }), N, N, "7 to 10 years");
three("4 small adenomas", run({ aSmall: 4 }), N, N, "3 to 5 years");
three("5 small adenomas", run({ aSmall: 5 }), Y3, Y3, Y3);
three("11 small adenomas", run({ aSmall: 11 }), Y3, Y3, "1 year");
three("single 10 mm adenoma", run({ aLarge: 1 }), N, Y3, Y3);
three("single high-grade", run({ aHgd: 1 }), N, Y3, Y3);
three("10 mm adenoma + 1 small", run({ aLarge: 1, aSmall: 1 }), Y3, Y3, Y3);
three("1 small villous", run({ aVillous: 1 }), N, N, Y3);
three("1 small SSL", run({ sSmall: 1 }), N, N, "5 to 10 years");
three("3 small SSL", run({ sSmall: 3 }), N, N, "3 to 5 years");
three("5 small SSL", run({ sSmall: 5 }), Y3, N, Y3);
three("large hyperplastic", run({ hpLarge: 1 }), N, Y3, "3 to 5 years");
three("1 TSA", run({ tsa: 1 }), N, Y3, Y3);
three("small hyperplastic x2", run({ hpSmall: 2 }), N, N, "10 years");
three("age 35, 2 small adenomas", run({ aSmall: 2 }, { age: 35 }), "Consider 5 or 10 years", N, "7 to 10 years");
three("piecemeal", run({ aLarge: 1 }, { large: "piecemeal" }), "Site check at 2 to 6 months", "Early repeat at 3 to 6 months", "Site check at 6 months");
three("large en bloc R0", run({ aLarge: 1 }, { large: "enBloc" }), Y3, Y3, Y3);
three("first surveillance clear", run({}, { stage: "first" }), "Stop surveillance", "5 years", "10 years");
three("first surveillance clear, high-risk baseline", run({}, { stage: "first", prior: "high" }), "Stop surveillance", "5 years", "5 years");
three("later surveillance clear", run({}, { stage: "later" }), "Stop surveillance", "Stop surveillance", "10 years");
three("age 74 high risk", run({ aSmall: 5 }, { age: 74 }), Y3, Y3, Y3);
three("age 75 high risk", run({ aSmall: 5 }, { age: 75 }), G, Y3, Y3);
three("age 76 high risk", run({ aSmall: 5 }, { age: 76 }), G, Y3, "Individual decision");
three("age 80 high risk", run({ aSmall: 5 }, { age: 80 }), G, G, G);          // Charlson 4 from age alone
three("age 86 high risk", run({ aSmall: 5 }, { age: 86 }), G, G, G);
three("frail 62", run({ aSmall: 5 }, { cfs: 7 }), G, G, G);
three("Charlson 4 at 62", run({ aSmall: 5 }, { comorbid: { ckd: true } }), G, G, G);
three("poor prep", run({ aSmall: 1 }, { prep: false }), "Repeat the examination first", "Repeat the examination first", "Repeat the examination first");
three("resected cancer, pre 1 year", run({}, { cancer: "resectedPre" }), "Within 1 year", "1 year", "1 year");
three("resected cancer, 1 year done", run({}, { cancer: "resectedYear1" }), Y3, Y3, Y3);
three("polyp cancer R0", run({}, { cancer: "polypR0" }), Y3, "1 year", "Polyp MDT decides");
is("frail + piecemeal keeps site check", run({ aLarge: 1 }, { large: "piecemeal", cfs: 8 }).cards.bsg.headline, "Site check at 2 to 6 months");
is("frail + piecemeal drops 3-year step", run({ aLarge: 1 }, { large: "piecemeal", cfs: 8 }).cards.bsg.steps.some((s) => s.includes("3 years")), false);
is("unclear excision, single HGD", run({ aHgd: 1 }, { unclear: true }).cards.bsg.headline, "Consider a site check");
is("unclear excision, high risk", run({ aHgd: 1, aSmall: 1 }, { unclear: true }).cards.bsg.headline, "Site check, then 3 years");
is("large polyp not counted is blocked", run({}, { large: "piecemeal" }).ready, false);
is("lifetime below current is blocked", run({ aSmall: 3 }, { lifetime: 2 }).ready, false);
is("9 lifetime: no genetics flag", flagged(run({ aSmall: 1 }, { lifetime: 9 }), "genetics"), false);
is("10 lifetime: genetics flag", flagged(run({ aSmall: 1 }, { lifetime: 10 }), "genetics"), true);
is("10 today: genetics flag", flagged(run({ aSmall: 10 }), "genetics"), true);
is("Lynch flag", run({}, { syn: { lynch: true } }).hereditary, true);
is("cancer at 45 flag", flagged(run({}, { age: 45, cancer: "resectedPre" }), "under 50"), true);
is("possible serrated polyposis", flagged(run({ sLarge: 2, sSmall: 3 }), "serrated polyposis"), true);
is("Charlson: 72, COPD, diabetes twice", P.charlson(72, { copd: true, dm: true, dmEnd: true }).total, 6);
is("summary has three guidelines", ["BSG", "ESGE 2020", "USMSTF 2020"].every((g) => { const r = run({ aLarge: 1 }); return P.summary({ age: 62, comorbid: {}, stage: "baseline", prep: true, caecum: true, complete: true, lifetime: null, large: "none", cancer: "none", family: "none" }, r).includes(g); }), true);

const R = require("../js/report-logic.js");
const pi = (polyps, o) => { const i = Object.assign({ age: 62, cfs: null, comorbid: {}, stage: "baseline", prior: "", prep: true, caecum: true, complete: true, polyps: Object.assign({}, zero, polyps), lifetime: null, large: "none", unclear: false, cancer: "none", family: "none", syn: {} }, o); return { i, r: P.evaluate(i) }; };
const ph = (x, o) => R.polypPatient(x.i, x.r, Object.assign({ next: "x", date: "2026-12-18" }, o)), top = (rep) => rep.blocks[0].text;
is("patient: none", top(ph(pi({ aSmall: 1 }))), "You do not need a follow-up colonoscopy");
is("patient: 3 years", top(ph(pi({ aSmall: 5 }))), "Your next colonoscopy is due in 3 years");
is("patient: due date", R.due("2026-12-18", { lo: 3, hi: 3 }), "around December 2029"); is("patient: due range", R.due("2026-12-18", { lo: 2 / 12, hi: 0.5 }), "between February 2027 and June 2027");
is("patient: site check", top(ph(pi({ aLarge: 1 }, { large: "piecemeal" }))), "We need to check the area in 2 to 6 months");
is("patient: relative under 50 is not told no follow-up", top(ph(pi({ aSmall: 1 }, { family: "fdrUnder50" }))), "Your follow-up will be planned individually");
is("patient: Lynch planned individually", top(ph(pi({}, { syn: { lynch: true } }))), "Your follow-up will be planned individually");
is("patient: poor prep", top(ph(pi({}, { prep: false }))), "You need another examination");
is("patient: cancer blocked", !!R.polypChecks(pi({}, { cancer: "polypR0" }).i, pi({}, { cancer: "polypR0" }).r).blocked, true);
const frail = pi({ aSmall: 5 }, { cfs: 8, comorbid: { chf: true } }), ft = R.toText(ph(frail), {});
is("patient: stopping needs a discussion", !!R.polypChecks(frail.i, frail.r).confirm, true);
is("patient: no frailty or life expectancy wording", /frail|life expectancy|charlson/i.test(ft), false);
const gen = pi({ aSmall: 1 }, { lifetime: 12 });
is("patient: genetics hidden until discussed", /genetic/i.test(R.toText(ph(gen), {})), false); is("patient: genetics shown once discussed", /genetics team/.test(R.toText(ph(gen, { genetics: true }), {})), true);

/* ---- Endoscopy at 75 and over ---- */
const E = require("../js/elder-logic.js");
const el = (o) => { const i = Object.assign({ tier: 2, wishes: "wants", cfs: 4, age: 82, flags: {}, charlson: {}, procedure: "colon", polypectomy: false, smsa: {}, ercp: null, overlays: {} }, o); return { i, r: E.evaluate(i) }; };
const ek = (o) => el(o).r.key, lesion = (size, morph, site, access) => ({ polypectomy: true, smsa: { size, morph, site, access } });
/* The worked examples in the document */
is("75+: 82F IDA, CFS 4, CKD 4", ek({ flags: { ckd: true } }), "go");
is("75+: 88M bleeding, CFS 6, 2 flags", ek({ cfs: 6, flags: { hf: true, admissions: true } }), "mdt");
is("75+: 92F melaena, CFS 7", ek({ tier: 1, cfs: 7, procedure: "ogdTx" }), "goals");
is("75+: 78M surveillance, CFS 3", ek({ tier: 4, cfs: 3 }), "life");
const big = el(Object.assign({ cfs: 5 }, lesion("s30", "flat", "right", "diff"))); is("75+: 35 mm flat lesion score", big.r.smsa.score + "/" + big.r.smsa.level, "15/4"); is("75+: 35 mm flat lesion outcome", big.r.key, "mdt");
const small = el(Object.assign({ cfs: 3 }, lesion("s10", "ses", "left", "easy"))); is("75+: 12 mm sessile", small.r.smsa.score + small.r.key, "7go");
/* Table 13: SMSA level by class, tier 2 */
const LV = [lesion("lt10", "ses", "left", "easy"), lesion("s10", "ses", "left", "easy"), lesion("s20", "flat", "right", "easy"), lesion("s40", "flat", "right", "easy")];
is("75+: Table 13", [4, 5, 6, 7, 8].map((c) => LV.map((l) => ek(Object.assign({ cfs: c }, l))).join(" ")).join(" | "), "go go go mod | go go mod mdt | mod mod mdt no | mdt mdt no no | no no no no");
is("75+: flags and Charlson shift once", el({ flags: { hf: true, ckd: true }, charlson: { mets: true } }).r.final, 1);
is("75+: Charlson 2 no shift, 3 shifts", el({ charlson: { ckd: true } }).r.final + "," + el({ charlson: { ckd: true, mi: true } }).r.final, "0,1");
is("75+: declining always stops", ek({ wishes: "declines" }) + ek({ wishes: "declines", cfs: null, procedure: "" }), "stopstop");
is("75+: half-filled SMSA is held back", el({ polypectomy: true, smsa: { size: "s40" } }).r.ready, false);
is("75+: age never matters", [76, 99].map((a) => ek({ age: a, cfs: 6, tier: 3 })).join(), "mdt,mdt");
is("75+: ERCP grade 4", el({ procedure: "ercp", ercp: 4, tier: 1 }).r.final, 2);
is("75+: audit row has 15 columns", E.auditRow(big.i, big.r, "18-Dec-2026").split("\t").length, 15);
["go", "discuss", "no", "declined"].forEach((k) => { const x = el({ cfs: 8, flags: { hf: true, dementia: true } }), t = R.toText(R.elderPatient(x.i, x.r, { next: "x", outcome: k }), {}); is("75+: patient report wording, " + k, /frail|dementia|charlson|life expectancy|cancer|class|MDT/i.test(t), false); });
is("75+: not planned needs a discussion", !!R.elderChecks(big.i, { outcome: "no" }).confirm, true);

/* ---- IBD (checked against the recalculated workbook: 80 random cases, every output) ---- */
const I = require("../js/ibd-logic.js");
const dec = (o) => I.decision(Object.assign({ disease: "Ulcerative Colitis", phenotype: "Luminal", drug: "Infliximab", level: "Therapeutic", abs: "Negative", fc: "<100", crp: "Normal", endo: "Healed" }, o)).text;
is("IBD: controlled", dec({}), "Continue therapy");
is("IBD: therapeutic + active", dec({ fc: ">250", endo: "Active" }), "Switch to IL-23");
is("IBD: risankizumab failure", dec({ drug: "Risankizumab", fc: ">250" }), "Switch to JAK inhibitor");
is("IBD: JAK rationale fixed", I.decision({ disease: "Crohn's Disease", phenotype: "Luminal", drug: "Risankizumab", level: "Therapeutic", abs: "Negative", fc: ">250", crp: "Normal", endo: "Active" }).rationale.indexOf("Therapeutic drug level"), 0);
is("IBD: low + antibodies", dec({ level: "Low", abs: "Positive", fc: ">250" }), "Switch within class");
is("IBD: low, no antibodies", dec({ level: "Low", fc: ">250" }), "Intensify dose / Shorten interval");
is("IBD: untested + active", dec({ level: "Not yet tested", crp: "Elevated" }), "Perform TDM");
is("IBD: stricturing surgical", dec({ phenotype: "Stricturing", fc: ">250", endo: "Active", level: "Low" }), "Surgical review");
is("IBD: borderline FC", dec({ fc: "100-250" }), "Repeat monitoring");
is("IBD: T2T red", I.rag(260, 3, "").tone + I.rag(50, 11, "").tone + I.rag(50, 3, "Active").tone, "redredred");
is("IBD: T2T amber, green, waiting", I.rag(100, null, "").tone + "/" + I.rag(99, 5, "").tone + "/" + I.rag(99, null, "").text, "amber/green/Awaiting data");
const crc = (o) => I.crc(Object.assign({ psc: "No", extent: "E3 Extensive/Pancolitis", years: 10, inflam: "None (quiescent)", pip: "No", stricture: "No", dysplasia: "No", famhx: "None" }, o)).interval;
is("IBD: CRC low", crc({}), "5 yearly"); is("IBD: CRC mild", crc({ inflam: "Mild" }), "3 yearly"); is("IBD: CRC PSC proctitis", crc({ psc: "Yes", extent: "E1 Proctitis", years: 2 }), "1 yearly (annual)");
is("IBD: CRC too early", crc({ years: 6 }), "Not yet due — start surveillance at 8 years from symptom onset");
const cv = (o) => I.conventional(Object.assign({ dx: "Ulcerative Colitis", pheno: "None", asa: "Optimised dose — adequate response", steroid: "Steroid-naive", courses: 0, imm: "Not tried" }, o)).trigger;
is("IBD: two steroid courses", cv({ courses: 2 }), "Steroid-dependent / ≥2 courses in 12 months"); is("IBD: perianal bypass", cv({ pheno: "Perianal fistulising", steroid: "Steroid-refractory" }), "Bypass/top-down criterion"); is("IBD: 5-ASA inadequate", cv({ asa: "Optimised dose — inadequate response" }), "5-ASA inadequate — steroid induction indicated first");
const nr = (a, w, s) => I.timing({ agent: a, weeks: w, status: s }).text.split(" - ")[0];
is("IBD: ustekinumab wk 6", nr("Ustekinumab", 6, "No response"), "Too early"); is("IBD: vedolizumab wk 12 partial", nr("Vedolizumab", 12, "Partial response"), "Partial response"); is("IBD: infliximab wk 14", nr("Infliximab", 14, "No response"), "Primary non-response");

/* ---- Dysphagia (same check, tabs T1 to T9) ---- */
const D = require("../js/dysphagia-logic.js");
is("Dys: emergency", D.triage({ safety: "Yes" }).headline, "Emergency pathway");
is("Dys: alarm expedites", D.triage({ safety: "No", oro: "No", age: 60, alarms: { ida: "Yes" } }).headline, "Expedite OGD");
is("Dys: Eckardt 5", D.eckardt({ dysphagia: 2, regurgitation: 1, pain: 1, weight: 1 }).stage, "Stage II"); is("Dys: Eckardt 3 success", D.eckardt({ dysphagia: 1, regurgitation: 1, pain: 1, weight: 0 }).tone, "green");
is("Dys: EAT-10 3", D.eat10(3).tone, "amber"); is("Dys: MUST 2", D.must({ bmi: 0, loss: 2, acute: 0 }).text.split(" — ")[0], "High risk");
is("Dys: achalasia II", D.hrm({ irp: "Yes", failed: "No", pressurised: "Yes" }).key, "Type II"); is("Dys: EGJOO", D.hrm({ irp: "Yes", failed: "No", pressurised: "No", premature: "No" }).key, "EGJOO");
is("Dys: type III treatment from classification", D.hrm({ irp: "Yes", failed: "No", pressurised: "No", premature: "Yes", fit: "Yes" }).treat, "POEM (tailored extended myotomy) preferred for Type III.");
is("Dys: normal IRP, no pattern", D.hrm({ irp: "No" }).ready, false);
is("Dys: EoE 15", D.eoe({ eos: 15, protocol: "Yes", excluded: "Yes" }).confirmed, true); is("Dys: EoE 14", D.eoe({ eos: 14, protocol: "Yes", excluded: "Yes" }).confirmed, false);
const at = (p, a, h) => D.antithrombotic({ procedure: D.PROCS[p], agent: D.AGENTS[a], highRisk: h });
is("Dys: foreign body is low risk", /^Low-risk/.test(at(5, 3).text), true); is("Dys: DOAC low risk omits morning dose", /omit the DOAC on the morning/.test(at(0, 4).text), true);
is("Dys: warfarin high risk bridges", /bridge with therapeutic LMWH/.test(at(1, 3, "Yes").text), true); is("Dys: P2Y12 flags 7 days", at(3, 2).checks.length, 1);
is("Dys: gastrostomy", D.oropharyngeal({ failed: "Yes", unsafe: "Yes", duration: D.DURATION[1] }).headline, "Gastrostomy after MDT");
const td = R.toolDoctor({ title: "X report", date: "Date", inputs: [["A", "B"]], r: { headline: "H", rows: [["MDT", "Yes"]] }, footnote: "F" }, { next: "" });
is("tool report: doctor only", td.audience, "doctor"); is("tool report: text", /MDT: Yes/.test(R.toText(td, {})), true);

/* ---- IDA fast track: the 14 saved cases, then cases recalculated in the workbook (ferritin limits set to 30 and 148) ---- */
const IDA = require("../js/ida-logic.js"), IT = IDA.defaults();
is("IDA: ferritin limits 30 and 148", IT.ferAbs + "/" + IT.ferUnl, "30/148");
[["USC","ABS","A","GO"],["USC","MIX","B","GO, OPTIMISED"],["PREM","ABS","A",""],["UNC","ABS","A","GO"],["UNC","ABS","D","TREAT AND MONITOR"],["FID","FID","B",""],["USC","MIX","A","GO"],["OTH","NONE","A",""],["OTH","NONE","A",""],["SB","ABS","A","GO"],["USC","ABS","E","NOT RECOMMENDED"],["USC","ABS","A","GO"],["FITREQ","ABS","A",""],["DAY","ABS","A",""]].forEach((e, k) => {
  const r = IDA.calc(IDA.CASES[k].i, IT);
  is("IDA case " + (k + 1), [r.route, r.cat, r.cls, r.grp ? r.out : ""].join(" | "), e.join(" | "));
});
is("IDA: ferritin 29 is absolute", IDA.calc(Object.assign({}, IDA.CASES[0].i, { fer: 29 }), IT).cat, "ABS");
is("IDA: ferritin 30 without TSAT is uncertain", IDA.calc(Object.assign({}, IDA.CASES[0].i, { fer: 30 }), IT).cat, "IND");
is("IDA: ferritin 149, no TSAT, no inflammation: unlikely", IDA.calc(Object.assign({}, IDA.CASES[0].i, { fer: 149 }), IT).cat, "NONE");
is("IDA: workbook thresholds give 45", IDA.calc(Object.assign({}, IDA.CASES[0].i, { fer: 40 }), Object.assign({}, IT, { ferAbs: 45 })).cat, "ABS");
require("./ida-workbook-cases.json").forEach((c, k) => {
  const i = JSON.parse(JSON.stringify(c.i)); ["r", "c", "f"].forEach((g) => Object.keys(i[g]).forEach((x) => { if (i[g][x] === "") delete i[g][x]; }));
  const r = IDA.calc(i, IT);
  ["route", "cat", "cls", "out", "haem", "low", "up", "iron", "missing"].forEach((f) => is("IDA workbook case " + (k + 1) + " " + f, r[f === "cls" ? "cls" : f], c.x[f]));
});

/* ---- IDA: community and hospital set-ups ---- */
const PW = (k, set, extra) => { const i = Object.assign({}, IDA.CASES[k].i, extra || {}); return IDA.pathway(i, IDA.calc(i, IT), set); };
const GP = { setting: "Community", role: "GP" }, ACP = { setting: "Community", role: "ACP" };
is("IDA GP: fast track refers to gastroenterology", PW(0, GP).title, "Refer: Gastroenterology");
is("IDA GP: same day goes to acute medicine", PW(13, GP).title, "Refer: Acute medicine (or GI bleed service)");
is("IDA GP: frail class D with no answer asks", PW(4, GP, { bene: "" }).decision, "decide");
is("IDA GP: frail class D, would not change care: don't refer", PW(4, GP, { bene: "No" }).decision, "none");
is("IDA GP: frail class D, would change care: refer", PW(4, GP, { bene: "Yes" }).decision, "refer");
is("IDA GP: class E gets advice and guidance", PW(10, GP).decision, "advice");
is("IDA GP: declines stops the pathway", PW(0, GP, { wish: "Declines" }).decision, "none");
is("IDA GP: no FIT yet, complete tests", PW(12, GP).decision, "wait");
is("IDA GP: macrocytic with low counts refers to haematology", PW(7, GP).title, "Refer: Haematology");
is("IDA ACP: not referring a frail patient prompts GP discussion", /supervising GP/.test(PW(4, ACP, { bene: "No" }).signoff.join(" ")), true);
is("IDA nurse: fit fast track within straight-to-test", /straight-to-test/.test(PW(0, { setting: "Hospital", role: "Specialist nurse", spec: "Gastroenterology" }).signoff.join(" ")), true);
is("IDA nurse: class D needs consultant", /consultant review/.test(PW(4, { setting: "Hospital", role: "Specialist nurse", spec: "Gastroenterology" }).signoff.join(" ")), true);
is("IDA hospital: same day is triage 1", PW(13, { setting: "Hospital", role: "Consultant", spec: "Acute medicine" }).level, 1);
is("IDA hospital: class E fast track is triage 5", PW(10, { setting: "Hospital", role: "Consultant", spec: "Gastroenterology" }).level, 5);
is("IDA hospital: IDA seen in haematology goes to gastroenterology", /Gastroenterology/.test(PW(0, { setting: "Hospital", role: "Consultant", spec: "Haematology" }).fit), true);
is("IDA hospital: urgent haematology trigger lifts to triage 2", PW(7, { setting: "Hospital", role: "Consultant", spec: "Haematology" }).level, 2);
is("IDA other doctor: not investigating needs consultant", /consultant sign-off/.test(PW(10, { setting: "Hospital", role: "Other doctor", spec: "Gastroenterology" }).signoff.join(" ")), true);

console.log(pass + " checks passed, " + fail + " failed."); process.exit(fail ? 1 : 0);
