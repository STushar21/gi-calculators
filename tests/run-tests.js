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


console.log(pass + " checks passed, " + fail + " failed."); process.exit(fail ? 1 : 0);
