/* ============================================================
   IRON DEFICIENCY ANAEMIA FAST TRACK: THE RULES
   Mirrors IDA_Fast_Track_Decision_Tool.xlsx (Calc, Decision, Routes, Frailty matrix,
   Iron status, Risk factors, Haematology and Thresholds sheets) formula for formula.
   One deliberate change, on the owner's instruction (December 2026): ferritin for absolute
   deficiency is below 30 (workbook 45), and absolute deficiency is unlikely above 148
   (workbook 150). Both are editable on the Thresholds tab.
   Draft local proposal: not validated and not yet approved through governance.
   ============================================================ */
(function (root) {
  "use strict";
  const num = (x) => typeof x === "number" && isFinite(x);
  const Y = (x) => x === "Yes";

  /* Thresholds sheet */
  const THRESHOLDS = [
    ["ferAbs", "Ferritin: absolute iron deficiency below", 30, "µg/L", "Set locally, December 2026 (workbook 45). BSG 2021: <15 absent stores, <30 low stores, 45 best trade-off"],
    ["ferMix", "Ferritin: iron deficiency still possible with inflammation, up to", 100, "µg/L", "BSG IBD 2025; BSG IDA 2021 (CKD definition)"],
    ["ferHD", "Ferritin: same upper limit on haemodialysis", 200, "µg/L", "BSG 2021 (CKD section)"],
    ["ferUnl", "Ferritin: absolute deficiency unlikely above", 148, "µg/L", "Set locally, December 2026 (workbook 150, from BSG 2021)"],
    ["tsat", "Transferrin saturation: low below", 20, "%", "NICE NG106; BSG 2021 (BSH uses <16% where inflammation is absent)"],
    ["tsatHi", "Transferrin saturation: high above", 45, "%", "Local / clinical convention: prompts overload or sideroblastic review"],
    ["crp", "CRP: treat as inflamed above", 5, "mg/L", "Local laboratory limit"],
    ["hrc", "Hypochromic red cells: iron-restricted above", 6, "%", "NICE NG203 (sample processed within 6 hours)"],
    ["ret", "Reticulocyte Hb: iron-restricted below", 29, "pg", "NICE NG203; BSH 2021"],
    ["fit", "FIT: positive at or above", 10, "µg Hb/g", "NICE NG12 / DG56; BSG/ACPGBI 2025"],
    ["hbDay", "Hb: same-day assessment below", 70, "g/L", "Local proposal, based on the usual transfusion threshold"],
    ["mcvLo", "MCV: microcytic below", 80, "fL", "Local laboratory limit"],
    ["mcvHi", "MCV: macrocytic above", 100, "fL", "Local laboratory limit"],
    ["neutU", "Neutrophils: urgent haematology below", 1, "×10⁹/L", "Local proposal: agree with haematology"],
    ["neutD", "Neutrophils: same-day haematology below", 0.5, "×10⁹/L", "Local proposal: agree with haematology"],
    ["neutL", "Neutrophils: low (counts towards pancytopenia) below", 1.5, "×10⁹/L", "Local proposal: agree with haematology"],
    ["pltU", "Platelets: urgent haematology below", 100, "×10⁹/L", "Local proposal: agree with haematology"],
    ["pltL", "Platelets: low (counts towards pancytopenia) below", 150, "×10⁹/L", "Local laboratory limit"],
    ["pltH", "Platelets: raised above", 450, "×10⁹/L", "Local laboratory limit"],
    ["ageOld", "Age: older-person prompts apply from", 75, "years", "Local choice for this tool"]
  ];
  const defaults = () => THRESHOLDS.reduce((o, t) => ((o[t[0]] = t[2]), o), {});

  /* Routes sheet: code → [route, urgency, action, basis] */
  const ROUTES = {
    INC: ["Enter age, sex and haemoglobin", "Incomplete", "Complete the patient details.", ""],
    AGE: ["Outside scope: under 18", "Not applicable", "This tool is for adults. Use the paediatric pathway.", ""],
    DAY: ["Same-day acute assessment", "Same day", "Send to acute medical or GI bleed service today. Resuscitate, group and save, transfuse restrictively. Do not wait for FIT or complete this tool first. If it is iron deficiency anaemia, re-enter the pathway once stable.", "BSG IDA 2021: transfusion only for severe symptoms or circulatory compromise"],
    USC: ["Fast track: suspected cancer referral", "Urgent suspected cancer (28-day Faster Diagnosis Standard)", "Refer on the suspected cancer pathway. In iron deficiency anaemia with FIT at or above threshold, investigate both upper and lower GI tract, on the same day where possible. Attach bloods, FIT, coeliac serology, eGFR, CFS and antithrombotics.", "NICE NG12; BSG/ACPGBI 2025 recs 2 and 3"],
    PREG: ["Pregnancy: obstetric anaemia pathway", "Per maternity service", "Start iron and manage with the maternity team. Do coeliac serology. Endoscopy only for a strong indication, preferably after the first trimester. A FIT at or above threshold or a red flag needs direct discussion with GI.", "BSG IDA 2021 rec 26"],
    FER: ["Confirm iron deficiency first", "Within days", "Anaemia is present but ferritin is missing. Request ferritin, CRP and transferrin saturation before routing. Request FIT now if any NG12 criterion is met.", "BSG IDA 2021 rec 4"],
    IND: ["Iron status uncertain: request transferrin saturation", "Within days", "Ferritin cannot settle iron status here. Request transferrin saturation (add reticulocyte Hb or % hypochromic cells in CKD), then re-enter. A rise in Hb of 10 g/L or more after 2 weeks of oral iron also supports absolute deficiency.", "BSG IDA 2021 recs 4 and 5; BSH 2021"],
    FITREQ: ["Do FIT now, before referral", "FIT this week, result decides urgency", "Iron deficiency anaemia is confirmed but there is no FIT result. Do FIT and coeliac serology in primary care, start iron, and enter the FIT result here.", "BSG/ACPGBI 2025 rec 1; NICE NG12"],
    FITNR: ["FIT not returned: chase, then consider urgent referral", "Chase within 1 to 2 weeks", "Encourage return and offer a replacement kit. If the patient still declines, explain that the evaluation is incomplete. If no kit can be returned, consider urgent referral to secondary care.", "BSG/ACPGBI 2025 rec 5"],
    SB: ["Recurrent or refractory IDA: small bowel next", "Urgent, non-cancer", "Recent bidirectional endoscopy was adequate and normal, and iron has failed or IDA has recurred. Confirm adherence, then investigate the small bowel (capsule first) and the renal tract. Review haematological causes.", "BSG IDA 2021 recs 13 to 15"],
    PNR: ["Recent normal endoscopy: treat and monitor", "Routine", "Bidirectional endoscopy within 2 years was adequate and normal. Replace iron and monitor. Go to small bowel tests only if the response is inadequate or IDA recurs.", "BSG IDA 2021 recs 13 and 23"],
    PREM: ["Menstruating, no extra features: treat first", "Routine", "FIT is below threshold and there are no features that call for endoscopy. Do coeliac serology, assess menstrual loss and diet, start iron. Endoscopy only if serology is positive, or IDA persists, recurs or is out of proportion to menstrual loss.", "BSG IDA 2021 recs 24 and 25"],
    UNC: ["Urgent, non-cancer GI assessment", "Urgent, non-cancer", "FIT is below threshold, so a suspected cancer referral is not needed unless other features suggest malignancy. Refer for urgent clinical assessment. Upper GI endoscopy is still warranted. Lower GI timing depends on age, Hb, comorbidity and frailty.", "BSG/ACPGBI 2025 rec 4; BSG IDA 2021 rec 11"],
    FID: ["Functional iron deficiency: treat the driver", "Routine or specialty-led", "Iron is present but not available to the marrow. Find and treat the driver (heart failure, CKD, inflammation, infection, cancer). Consider IV iron under specialty guidance. This pattern alone does not mandate endoscopy, but FIT still applies at 60 and over or with symptoms.", "NICE NG203; NICE NG106; BSG IDA 2021 recs 30 to 35"],
    OTH: ["Anaemia without iron deficiency", "Routine unless a haematology trigger is met", "Do not refer as IDA. Work through B12, folate, renal, liver, thyroid, inflammation, haemolysis and paraprotein, then follow the haematology result. FIT still applies at 60 and over.", "NICE NG12; local haematology guidance"],
    NAID: ["Iron deficiency without anaemia", "Routine", "Do coeliac serology, treat if symptomatic, and check the full blood count periodically. Invasive tests are not recommended without another indication.", "BSG IDA 2021 rec 22"],
    FIDNA: ["Low available iron without anaemia", "Specialty-led", "No anaemia. If heart failure with reduced ejection fraction, consider IV iron under NICE NG106. Otherwise treat the driver and repeat.", "NICE NG106 rec 1.4.6"],
    NIL: ["No anaemia or iron deficiency on these results", "None", "No IDA pathway needed. Act on any symptoms in their own right.", ""]
  };

  /* Iron status sheet. Pattern wording follows the thresholds. */
  function ironStatus(T) {
    T = T || defaults();
    return {
      ABS: ["Absolute iron deficiency", `Ferritin below ${T.ferAbs}, or an adequate Hb response to oral iron when ferritin is ${T.ferUnl} or lower`, "Investigate as iron deficiency (IDA if anaemic). Below 15 = absent stores; below 30 = low stores."],
      MIX: ["Iron deficiency with inflammation", `Ferritin ${T.ferAbs} to ${T.ferMix} (up to ${T.ferHD} on haemodialysis) with TSAT below ${T.tsat}%, or with low reticulocyte Hb or high % hypochromic cells`, "Treat as iron deficiency for the fast track. Inflammation is hiding a low ferritin."],
      FID: ["Functional iron deficiency", `Ferritin above ${T.ferMix} with TSAT below ${T.tsat}%, or with low reticulocyte Hb or high % hypochromic cells`, `Find the driver: heart failure, CKD, inflammation, infection, cancer. At ferritin ${T.ferMix + 1} to ${T.ferUnl}, absolute deficiency can coexist.`],
      IND: ["Uncertain: TSAT needed", `Ferritin ${T.ferAbs} to ${T.ferUnl} without TSAT, or above ${T.ferUnl} with inflammation and no TSAT`, "Request TSAT, then re-enter."],
      NONE: ["Iron deficiency unlikely", `Ferritin ${T.ferAbs} or above with TSAT ${T.tsat}% or above, or ferritin above ${T.ferUnl} without inflammation`, "Look for another cause of anaemia. If MCV is low, do a haemoglobinopathy screen."],
      "?": ["Not assessed", "Ferritin missing", "Request ferritin, CRP and TSAT."]
    };
  }

  /* Frailty matrix sheet: key → [outcome, lower GI or small bowel, upper GI] */
  const MATRIX = {
    "USC-A": ["GO", "Colonoscopy (CT colonography if colonoscopy is unsuitable)", "OGD, same session as colonoscopy"],
    "USC-B": ["GO, OPTIMISED", "Colonoscopy with senior vetting and renal-safe bowel prep; CT colonography if prep or sedation risk is high", "OGD, same session, low or no sedation"],
    "USC-C": ["MODIFIED", "CT colonography or minimal-prep CT preferred; colonoscopy only if it would lead to treatment", "OGD with throat spray, or transnasal, if tolerated"],
    "USC-D": ["MDT / SHARED DECISION", "No routine colonoscopy; plain or contrast CT only if the result would change care", "OGD only for a treatable target such as bleeding or dysphagia"],
    "USC-E": ["NOT RECOMMENDED", "No bowel investigation; symptom-led care", "No OGD unless for symptom relief"],
    "UNC-A": ["GO", "Colonoscopy (CT colonography is an alternative)", "OGD, with duodenal biopsies if coeliac serology is positive or not done"],
    "UNC-B": ["GO, OPTIMISED", "CT colonography or colonoscopy after discussing yield and burden", "OGD with low or no sedation"],
    "UNC-C": ["INDIVIDUALISE", "Iron first is reasonable; CT colonography or minimal-prep CT if IDA persists and the result would change care", "OGD if tolerated and the result would change care"],
    "UNC-D": ["TREAT AND MONITOR", "No routine bowel investigation; reconsider if symptoms change", "No routine OGD; coeliac serology and medication review instead"],
    "UNC-E": ["NOT RECOMMENDED", "No bowel investigation; symptom-led care", "No OGD; symptom-led care"],
    "SB-A": ["GO", "Small bowel capsule (CT or MR enterography if unsuitable)", "Review quality of previous OGD; repeat only if in doubt"],
    "SB-B": ["GO, OPTIMISED", "Small bowel capsule; check swallow, pacemaker policy and obstruction risk", "Review quality of previous OGD; repeat only if in doubt"],
    "SB-C": ["INDIVIDUALISE", "Capsule if enteroscopy or treatment would be accepted; otherwise maintenance iron", "No repeat OGD unless a treatable target"],
    "SB-D": ["TREAT AND MONITOR", "Maintenance oral or IV iron; no routine capsule", "No repeat OGD"],
    "SB-E": ["NOT RECOMMENDED", "Symptom-led care; transfusion only for symptom relief", "No repeat OGD"]
  };
  const CLASSES = [["A", "CFS 1 to 4: fit to living with very mild frailty"], ["B", "CFS 5: living with mild frailty"], ["C", "CFS 6: living with moderate frailty"], ["D", "CFS 7: living with severe frailty"], ["E", "CFS 8 to 9: very severe frailty or terminally ill"]];
  const GROUP_NAMES = { USC: "Fast track: suspected cancer", UNC: "Urgent, non-cancer IDA", SB: "Recurrent or refractory IDA" };

  /* Red flags (Input G7:G23) */
  const RED_FLAGS = [
    ["bleed", "Haematemesis, melaena or heavy active bleeding", "Same-day route"], ["sev", "Chest pain, syncope or breathless at rest from anaemia", "Same-day route"],
    ["rect", "Rectal mass", "Refer without FIT"], ["anal", "Unexplained anal mass or anal ulcer", "Refer without FIT"], ["abd", "Abdominal mass", ""], ["cibh", "Change in bowel habit", ""],
    ["rb", "Rectal bleeding", ""], ["pain", "Abdominal pain (lower or general)", ""], ["wl", "Unexplained weight loss", ""], ["dys", "Dysphagia", "Suspected cancer route (upper GI)"],
    ["upper", "Upper abdominal pain, reflux or dyspepsia", ""], ["conc", "Strong clinical concern for cancer despite FIT below 10", "NG12: FIT below 10 does not exclude referral"],
    ["pmb", "Postmenopausal bleeding", "Gynaecology suspected cancer"], ["node", "Lymphadenopathy or splenomegaly", "Haematology"], ["b", "Fever, drenching night sweats or itch", "Haematology"],
    ["bone", "Persistent bone pain or unexplained fracture", "Myeloma screen"], ["bruise", "Unexplained bruising, petechiae or recurrent infection", "Full blood count within 48 hours"]
  ];
  /* Risk factors sheet (Input G25:G53): id, condition, mechanism group, why it matters, what to do */
  const CONDITIONS = [
    ["polypcrc", "Previous colorectal cancer or adenomas", "GI blood loss", "Metachronous or recurrent neoplasia", "Lower threshold for colonoscopy; check surveillance is up to date"],
    ["fhcrc", "Family history: 2 first-degree relatives with CRC, or 1 diagnosed under 50", "GI blood loss", "Major genetic risk", "Endoscopy is appropriate even if menstruating; consider genetics referral"],
    ["pud", "Peptic ulcer, erosive oesophagitis or large hiatus hernia", "GI blood loss", "Ulcer, erosions or Cameron lesions", "OGD; H. pylori test; review NSAID and PPI"],
    ["angio", "Angiodysplasia or hereditary haemorrhagic telangiectasia", "GI blood loss", "Recurrent occult bleeding", "Early capsule if endoscopy is negative; maintenance iron"],
    ["as", "Aortic stenosis or mechanical heart valve", "GI blood loss", "Angiodysplasia (Heyde) or mechanical haemolysis", "Look for angiodysplasia; add LDH, reticulocytes and haptoglobin"],
    ["cirrh", "Cirrhosis or portal hypertension", "GI blood loss", "Varices, portal gastropathy, low platelets from spleen", "OGD for varices; interpret platelets with care"],
    ["nsaid", "Aspirin or NSAID use", "GI blood loss", "Upper and small bowel erosions", "Review need; do not assume the drug explains IDA"],
    ["ac", "Anticoagulant or P2Y12 inhibitor", "GI blood loss", "Unmasks a lesion; raises procedure risk", "Do not assume the drug explains IDA; apply the BSG/ESGE antithrombotic plan"],
    ["coel", "Known coeliac disease", "Malabsorption", "Poor adherence or refractory disease", "Dietitian review and serology; investigate if IDA persists on a strict diet"],
    ["ibd", "Inflammatory bowel disease", "Malabsorption", "Blood loss, malabsorption and inflammation together", "Check disease activity; ferritin up to 100 may still be deficient; IV iron if active"],
    ["bari", "Gastrectomy or bariatric surgery", "Malabsorption", "Low acid and bypassed duodenum", "Do not assume surgery is the cause; check B12; long-term or IV iron may be needed"],
    ["ppi", "Long-term proton pump inhibitor", "Malabsorption", "Reduced iron absorption", "Review need; consider atrophic gastritis"],
    ["aig", "Autoimmune (atrophic) gastritis, pernicious anaemia or H. pylori", "Malabsorption", "Low acid, B12 and iron deficiency together", "Gastric biopsies; B12; test and treat H. pylori"],
    ["autoi", "Type 1 diabetes or autoimmune thyroid disease", "Malabsorption", "Higher risk of coeliac disease and atrophic gastritis", "Make sure tTG-IgA with total IgA has been done"],
    ["diet", "Vegan or poor diet, or malnutrition", "Malabsorption", "Low intake, often contributory in older people", "Dietary advice; do not accept as sole cause in men or after menopause"],
    ["hf", "Heart failure", "Functional / inflammatory", "Functional and absolute deficiency both common", "TSAT and ferritin; IV iron if reduced EF, Hb below 150 and iron deficient; still look for a GI cause"],
    ["ckd", "Chronic kidney disease (known)", "Functional / inflammatory", "Low erythropoietin and functional deficiency", "% hypochromic cells or reticulocyte Hb; renal advice on iron and ESA"],
    ["hd", "Haemodialysis", "Functional / inflammatory", "Circuit losses and inflammation", "Renal unit leads iron and ESA treatment"],
    ["infl", "Rheumatoid arthritis or other chronic inflammatory disease", "Functional / inflammatory", "Hepcidin-driven iron restriction", "CRP and TSAT; treat disease activity; NSAID review"],
    ["canc", "Active non-haematological cancer", "Functional / inflammatory", "Inflammation, blood loss or marrow involvement", "Discuss with oncology; blood film"],
    ["infec", "Chronic infection (e.g. osteomyelitis, TB, HIV)", "Functional / inflammatory", "Iron restriction or marrow suppression", "Treat infection; avoid IV iron while infection is active"],
    ["hbpathy", "Thalassaemia or sickle trait or disease, or family origin at risk", "Haematological", "Microcytosis without iron deficiency", "Haemoglobinopathy screen; do not give iron unless ferritin is low"],
    ["haemhx", "MGUS, myelodysplasia or other blood cancer", "Haematological", "Progression or marrow failure", "Haematology review; paraprotein and light chains"],
    ["chemo", "Previous chemotherapy or radiotherapy", "Haematological", "Therapy-related myelodysplasia", "Blood film; low threshold for haematology"],
    ["marrow", "Marrow-suppressing drug (methotrexate, azathioprine, hydroxycarbamide)", "Haematological", "Drug cytopenia or macrocytosis", "Medication review with full blood count trend"],
    ["alc", "Alcohol excess", "Haematological", "Macrocytosis, folate deficiency, marrow toxicity, varices", "LFTs, folate; support to reduce intake"],
    ["hmb", "Heavy menstrual bleeding", "Other loss", "Commonest cause in menstruating women", "Gynaecology assessment (NICE NG88); still do coeliac serology and FIT"],
    ["gu", "Urological cancer or recurrent haematuria", "Other loss", "Renal tract loss", "Urinalysis and renal tract imaging"],
    ["donor", "Regular blood donor or frequent blood tests", "Other loss", "Iron loss of about 200 to 250 mg per donation", "Pause donation; do not accept as sole cause without assessment"]
  ];
  const GROUPS = ["GI blood loss", "Malabsorption", "Functional / inflammatory", "Haematological", "Other loss"];
  /* Comorbidity flags (Input C43:C50); eGFR under 30 also counts */
  const FLAGS = [["hf", "Severe heart failure (breathless on minimal exertion)"], ["lung", "Severe lung disease (e.g. home oxygen)"], ["liver", "Advanced liver disease"], ["prog", "Limited prognosis (about 12 months or less)"],
    ["dem", "Dementia, or delirium in the past 3 months"], ["adm", "Two or more emergency admissions in 12 months"], ["mal", "Malnutrition or marked weight loss from frailty"], ["cv", "Unstable angina, recent MI or stroke, or arrhythmia"]];

  const HAEM_TRIGGERS = [
    ["Same day", "Blasts on film", "Acute leukaemia", "On-call haematologist now"], ["Same day", "Red cell fragments with low platelets", "TTP or other microangiopathy", "On-call haematologist now; do not wait for GI tests"],
    ["Same day", "Haemolysis screen positive (raised LDH, bilirubin and reticulocytes, low haptoglobin, DAT)", "Haemolytic anaemia", "On-call haematologist; route depends on severity"],
    ["Same day", "Neutrophils below 0.5", "Marrow failure or drug effect", "On-call haematologist; neutropenic sepsis pathway if febrile"],
    ["Urgent", "Pancytopenia, or neutrophils below 1.0, or platelets below 100", "MDS, leukaemia, aplasia, infiltration, B12 deficiency, cirrhosis", "Film, B12, folate, LFTs; urgent haematology if unexplained"],
    ["Urgent", "Dysplastic or leucoerythroblastic film", "MDS, myelofibrosis, marrow metastases", "Urgent haematology"],
    ["Urgent", "Paraprotein or abnormal light chains with unexplained anaemia, raised calcium, renal failure or bone pain", "Myeloma, lymphoplasmacytic lymphoma", "Calcium, electrophoresis, light chains; suspected cancer referral"],
    ["Urgent", "Lymphadenopathy or splenomegaly", "Lymphoma, CLL, myeloproliferative disease", "Suspected cancer referral"],
    ["Routine or advice", "Low MCV with ferritin at or above the absolute threshold and TSAT at or above the low threshold", "Thalassaemia trait, sideroblastic anaemia", "Haemoglobinopathy screen before any iron"],
    ["Routine or advice", "MCV above 100 with normal B12 and folate", "MDS, alcohol, liver disease, hypothyroidism, drugs", "Film, reticulocytes, LFTs, TSH; then haematology"],
    ["Routine or advice", "No response to iron with good adherence and normal GI tests", "Malabsorption, haemolysis, mixed deficiency, MDS, inherited refractory IDA", "IV iron trial; reticulocytes, film, paraprotein; haematology advice"],
    ["Routine or advice", "Iron-replete anaemia, normal CRP and renal function", "MDS, myeloma, unexplained anaemia of older age", "Full second-line screen; haematology if persistent"],
    ["Routine or advice", "Platelets above 450 once iron replete", "Myeloproliferative disease (reactive while iron deficient)", "Repeat after iron; JAK2 through haematology"]
  ];

  const join = (a) => a.filter(Boolean).join("; ");

  /* i: the answers. Numbers or null; choices are strings ("" if unanswered); i.r, i.c and i.f hold "Yes"/"No" by id. */
  function calc(i, T) {
    T = T || defaults();
    const r = {}, rf = i.r || {}, c = i.c || {}, f = i.f || {}, age = num(i.age) ? i.age : null;
    const RF = (k) => Y(rf[k]), C = (k) => Y(c[k]);
    r.lln = num(i.lln) ? i.lln : i.sex === "Male" ? 130 : i.meno === "Pregnant" ? 110 : 120;
    r.an = num(i.hb) && i.hb < r.lln;
    r.ckd = C("ckd") || C("hd") || (num(i.egfr) && i.egfr < 60);
    r.inf = (num(i.crp) && i.crp > T.crp) || r.ckd || C("hf") || C("ibd") || C("infl") || C("canc") || C("infec");
    r.ts = num(i.tsat) && (i.tsat < T.tsat || (r.ckd && i.tsat <= T.tsat));
    r.cell = i.thal !== "Yes" && ((num(i.hrc) && i.hrc > T.hrc) || (num(i.rethb) && i.rethb < T.ret));
    r.fmax = C("hd") ? T.ferHD : T.ferMix;
    r.cat = !num(i.fer) ? "?" : i.fer < T.ferAbs || (i.resp === "Adequate" && i.fer <= T.ferUnl) ? "ABS" : r.ts || r.cell ? (i.fer <= r.fmax ? "MIX" : "FID") : num(i.tsat) ? "NONE" : i.fer <= T.ferUnl || r.inf ? "IND" : "NONE";
    const IS = ironStatus(T); r.ironName = IS[r.cat][0]; r.ironDo = IS[r.cat][2];
    r.id = r.cat === "ABS" || r.cat === "MIX";
    r.ida = r.an && r.id;
    r.fitPos = num(i.fit) && i.fit >= T.fit;
    r.fitInd = age !== null && age >= 18 && (r.ida || (age >= 60 && r.an) || RF("abd") || RF("cibh") || (age >= 40 && RF("wl") && RF("pain")) || (age < 50 && RF("rb") && (RF("pain") || RF("wl"))) || (age >= 50 && (RF("rb") || RF("pain") || RF("wl"))));
    r.ugic = RF("dys") || (age !== null && age >= 55 && RF("wl") && RF("upper"));
    r.usc = r.fitPos || RF("rect") || RF("anal") || r.ugic || RF("conc");
    r.day = RF("bleed") || RF("sev") || (num(i.hb) && i.hb < T.hbDay);
    r.refr = i.resp === "Inadequate" || i.resp === "Recurred after treatment";
    r.prem = i.sex === "Female" && i.meno === "Menstruating" && (age === null || age < 50) && !r.refr && !C("fhcrc") && !C("polypcrc") && i.ttg !== "Positive" && !RF("wl") && !RF("cibh") && !RF("rb") && !RF("pain") && !RF("abd") && !RF("upper");
    r.route = age === null || i.sex === "" || !num(i.hb) ? "INC" : age < 18 ? "AGE" : r.day ? "DAY" : i.sex === "Female" && i.meno === "Pregnant" && r.an ? "PREG" : r.usc ? "USC"
      : !r.an ? (r.id ? "NAID" : r.cat === "FID" ? "FIDNA" : "NIL") : r.cat === "?" ? "FER" : r.cat === "IND" ? "IND" : r.cat === "NONE" ? "OTH" : r.cat === "FID" ? "FID"
      : i.prior === "Yes" && r.refr ? "SB" : !num(i.fit) ? (i.fitst === "Not returned" ? "FITNR" : "FITREQ") : i.prior === "Yes" ? "PNR" : r.prem ? "PREM" : "UNC";
    [r.routeName, r.urgency, r.action, r.basis] = ROUTES[r.route];
    /* Frailty */
    r.flags = FLAGS.filter((x) => Y(f[x[0]])).length + (num(i.egfr) && i.egfr < 30 ? 1 : 0);
    r.cls0 = num(i.cfs) ? (i.cfs <= 4 ? 1 : i.cfs === 5 ? 2 : i.cfs === 6 ? 3 : i.cfs === 7 ? 4 : 5) : age !== null && age < 65 ? 1 : 0;
    r.cls = r.cls0 === 0 ? "?" : "ABCDE".charAt(Math.min(5, r.cls0 + (r.flags >= 2 ? 1 : 0)) - 1);
    r.grp = ["USC", "UNC", "SB"].indexOf(r.route) > -1 ? r.route : "";
    r.key = r.grp + "-" + r.cls;
    r.stop = i.wish === "Declines" || i.bene === "No";
    const M = MATRIX[r.key];
    r.out = r.grp === "" ? "No endoscopy decision needed on this route" : i.wish === "Declines" ? "STOP: patient declines" : i.bene === "No" ? "NO TEST: result would not change care" : r.cls === "?" ? "Enter the Clinical Frailty Scale" : M[0];
    r.lgn = r.ida || r.fitPos || RF("rect") || RF("anal") || RF("conc");
    r.ugn = r.ida || r.ugic || (r.fitPos && r.an) || i.ttg === "Positive";
    const sub = (need, k) => (r.grp === "" ? "Not indicated on this route at present" : r.stop ? "None. Treat, monitor and record the decision" : r.cls === "?" ? "Enter the Clinical Frailty Scale" : !need ? "Not indicated by this entry" : M[k]);
    r.low = sub(r.lgn, 1) + (r.grp !== "" && !r.stop && r.cls !== "?" && r.lgn && i.prep === "No" && r.grp !== "SB" && "ABC".indexOf(r.cls) > -1 ? ". Full bowel prep not suitable: use minimal-prep CT" : "");
    r.up = sub(r.ugn, 2);
    /* Based on */
    r.why = join([r.fitPos ? "FIT " + i.fit + " (threshold " + T.fit + ")" : "", num(i.fit) && !r.fitPos ? "FIT " + i.fit + ", below threshold" : "", r.an ? "Hb " + i.hb + " (limit " + r.lln + ")" : "",
      num(i.fer) ? "ferritin " + i.fer : "", num(i.tsat) ? "TSAT " + i.tsat + "%" : "", RF("rect") ? "rectal mass" : "", RF("anal") ? "anal mass or ulcer" : "", r.ugic ? "upper GI cancer criteria" : "",
      RF("conc") ? "clinical concern despite FIT" : "", RF("bleed") ? "active bleeding" : "", RF("sev") ? "severe symptoms" : "", num(i.hb) && i.hb < T.hbDay ? "Hb below same-day limit" : ""]);
    /* Haematology */
    r.hd = join([i.film === "Blasts" ? "blasts on film: possible acute leukaemia" : "", i.film === "Red cell fragments" ? "red cell fragments: possible TTP or other microangiopathy" : "",
      i.haemol === "Positive" ? "haemolysis screen positive: discuss with on-call haematologist" : "", num(i.neut) && i.neut < T.neutD ? "severe neutropenia" : ""]);
    r.hu = join([r.an && num(i.neut) && num(i.plt) && i.neut < T.neutL && i.plt < T.pltL ? "pancytopenia" : "", num(i.neut) && i.neut < T.neutU && i.neut >= T.neutD ? "neutropenia" : "",
      num(i.plt) && i.plt < T.pltU ? "thrombocytopenia (check for cirrhosis, platelet clumping)" : "", i.film === "Dysplastic (MDS)" ? "film suggests myelodysplasia" : "",
      i.film === "Leucoerythroblastic" ? "leucoerythroblastic film: marrow infiltration" : "", i.para === "Abnormal" && ((r.an && !r.ida) || i.ca === "Raised") ? "paraprotein or light chains with unexplained anaemia or raised calcium" : "",
      RF("node") ? "lymphadenopathy or splenomegaly" : "", age !== null && age >= 60 && i.ca === "Raised" && (RF("bone") || r.an) ? "raised calcium with bone pain or anaemia: myeloma screen" : "",
      RF("bruise") ? "bruising, petechiae or recurrent infection: full blood count within 48 hours" : ""]);
    const mac = r.an && num(i.mcv) && i.mcv > T.mcvHi && i.b12 === "Normal" && i.fol === "Normal";
    r.hr = join([r.an && r.cat === "NONE" && num(i.mcv) && i.mcv < T.mcvLo ? "low MCV without iron deficiency: haemoglobinopathy screen, then sideroblastic causes" : "", mac ? "macrocytic anaemia with normal B12 and folate" : "",
      r.an && num(i.tsat) && i.tsat > T.tsatHi ? "TSAT high with anaemia: overload, sideroblastic or marrow cause" : "",
      r.an && r.cat === "NONE" && num(i.mcv) && i.mcv >= T.mcvLo && !mac && i.b12 !== "Low" && i.fol !== "Low" && !r.inf ? "unexplained anaemia, iron replete, no inflammation or CKD" : "",
      r.ida && r.refr ? "poor response or recurrence: exclude haemolysis, myelodysplasia, paraprotein and refractory iron deficiency" : "",
      i.para === "Abnormal" && !((r.an && !r.ida) || i.ca === "Raised") ? "paraprotein found: MGUS pathway or advice" : "", num(i.plt) && i.plt > T.pltH && !r.id && !r.inf ? "raised platelets without iron deficiency or inflammation" : "",
      r.an && (C("haemhx") || C("chemo")) ? "previous blood cancer, MGUS or chemotherapy" : "", RF("bone") ? "bone pain or fracture: calcium, electrophoresis and light chains" : "",
      RF("b") ? "fever, sweats or itch: examine for nodes and spleen, LDH, film" : "", r.an && i.retic === "Raised" && i.haemol !== "Positive" ? "raised reticulocytes: haemolysis screen, or recent bleed or iron response" : ""]);
    r.haem = r.route === "INC" && r.hd === "" && r.hu === "" ? "Not assessed" : r.hd ? "SAME DAY" : r.hu ? "URGENT" : r.hr ? "ADVICE OR ROUTINE" : "No trigger";
    r.haemWhy = r.haem === "Not assessed" ? "Enter blood results" : r.haem === "No trigger" ? "No haematology trigger in the results entered" : r.hd + (r.hd && r.hu ? "; " : "") + r.hu + (r.hd + r.hu && r.hr ? "; " : "") + r.hr;
    /* Iron treatment */
    r.iv = join([i.resp === "Inadequate" ? "inadequate response to oral iron" : "", i.resp === "Cannot tolerate oral iron" ? "oral iron not tolerated" : "", C("ibd") && num(i.crp) && i.crp > T.crp ? "active IBD or inflammation" : "",
      C("bari") ? "bariatric or gastric surgery, if oral iron fails" : "", C("hf") && num(i.hb) && i.hb < 150 && ((num(i.tsat) && i.tsat < 20) || (num(i.fer) && i.fer < 100)) ? "heart failure, if ejection fraction is reduced (NICE NG106)" : "",
      r.ckd && r.cat === "FID" ? "functional deficiency in CKD, with renal advice" : ""]);
    r.iron = (C("infec") && (r.id || r.cat === "FID") ? "Active or chronic infection recorded: avoid IV iron while infection is active. " : "")
      + (r.ckd && num(i.fer) && i.fer > 800 ? "Ferritin above 800: do not give iron without renal advice."
        : r.id ? "Oral: one tablet of ferrous sulphate, fumarate or gluconate once daily, or alternate days if not tolerated. " + (r.iv ? "Consider IV iron: " + r.iv + "." : "IV iron only if oral fails, is not tolerated or correction is urgent.")
          : r.cat === "FID" ? "Oral iron is often ineffective. " + (r.iv ? "Consider IV iron: " + r.iv + "." : "Take specialty advice on IV iron.") : r.cat === "NONE" ? "Do not give iron." : "Decide once iron status is known.");
    /* Missing information and entries to check */
    const blanks = (o, list) => list.filter((x) => !o[x[0]]).length;
    const nrf = blanks(rf, RED_FLAGS), nc = blanks(c, CONDITIONS);
    r.missing = join([!num(i.cfs) && age !== null && age >= 65 ? "Clinical Frailty Scale" : "", !num(i.fer) ? "ferritin" : "", !num(i.tsat) ? "TSAT" : "", !num(i.crp) ? "CRP" : "", !num(i.egfr) ? "eGFR" : "",
      !num(i.mcv) ? "MCV" : "", r.fitInd && !num(i.fit) ? "FIT" : "", !i.ttg || i.ttg === "Not done" ? "coeliac serology" : "", !i.urine || i.urine === "Not done" ? "urinalysis" : "",
      i.sex === "Female" && !i.meno ? "menstrual status" : "", nrf ? "red flags (" + nrf + " unanswered, read as No)" : "", nc ? "conditions (" + nc + " unanswered, read as No)" : ""]);
    r.checks = join([num(i.fit) && (i.fitst === "Not done" || i.fitst === "Not returned") ? "FIT has a result but status says otherwise" : "", i.fitst === "Result available" && !num(i.fit) ? "FIT status says available but no result entered" : "",
      i.sex === "Male" && i.meno ? "menstrual status entered for a man" : "", r.fitPos && i.prior === "Yes" ? "FIT positive despite adequate normal endoscopy within 2 years: senior review before repeating colonoscopy" : "",
      num(i.cfs) && age !== null && age < 65 ? "CFS is not validated under 65: use judgement" : "", age !== null && age >= 55 && i.meno === "Menstruating" ? "aged 55 or over and menstruating: check bleeding pattern" : ""]);
    /* Decision sheet */
    const band = age === null ? "" : age < 18 ? "Under 18" : age < 50 ? "18 to 49" : age < 65 ? "50 to 64" : age < 75 ? "65 to 74" : age < 80 ? "75 to 79" : age < 85 ? "80 to 84" : age < 90 ? "85 to 89" : age < 95 ? "90 to 94" : "95 and over";
    r.patient = r.route === "INC" ? "" : age + "-year-old " + (i.sex === "Male" ? "man" : "woman") + " (band " + band + ")" + (num(i.cfs) ? ", CFS " + i.cfs : "") + ", " + r.flags + " comorbidity flag" + (r.flags === 1 ? "" : "s");
    r.whatToDo = r.action + (r.grp !== "" && (r.stop || "CDE".indexOf(r.cls) > -1 && r.cls !== "?") ? " NOTE: frailty or patient choice changes this plan. Follow the endoscopy decision below." : "");
    r.classText = r.cls === "?" ? "Enter the Clinical Frailty Scale (required at 65 and over)" : "Class " + r.cls + (num(i.cfs) ? " (CFS " + i.cfs + ", " : " (CFS not entered, under 65, ") + r.flags + " flags" + (r.flags >= 2 ? ", moved one class worse" : "") + ")";
    r.tests = investigations(i, r, T);
    r.present = CONDITIONS.filter((x) => C(x[0]));
    r.counts = GROUPS.map((g) => g + ": " + CONDITIONS.filter((x) => x[2] === g && C(x[0])).length).join("; ") + (r.present.length > 8 ? ". More than 8 present: see Risk factors sheet" : "");
    r.monitoring = r.id || r.cat === "FID" ? "Check Hb at 2 to 4 weeks: a rise of 10 g/L or more by 2 weeks is a good response. Continue about 3 months after Hb is normal. Then full blood count every 3 months for 12 months, then every 6 months for 2 to 3 years." : "Repeat full blood count as clinically needed.";
    r.beforeScope = r.grp === "" ? "Not applicable on this route." : "Stop oral iron 7 days before colonoscopy. " + (C("ac") ? "ANTITHROMBOTIC: apply the BSG/ESGE plan and weigh thrombotic risk. " : "")
      + (num(i.egfr) && i.egfr < 30 ? "eGFR under 30: PEG-based prep only. " : num(i.egfr) && i.egfr < 60 ? "eGFR 30 to 59: prefer PEG-based prep; review diuretics and ACE inhibitors. " : "") + (C("hf") ? "Heart failure: plan fluid volume with prep. " : "");
    r.older = age !== null && age >= T.ageOld ? "Age alone is not a reason to refuse. Record CFS, goals and capacity. Review NSAIDs, antithrombotics and PPIs. More than one cause is common. Use low or no sedation, a falls and delirium plan, and a carer for prep." : "Prompts apply at 75 and over.";
    r.safety = "FIT below 10 does not exclude cancer. Re-refer if symptoms are new, persist or worsen, if Hb falls again, or if iron fails.";
    return r;
  }

  /* Decision sheet rows 20 to 36: [test, status, why] */
  function investigations(i, r, T) {
    const rf = i.r || {}, c = i.c || {}, RF = (k) => Y(rf[k]), C = (k) => Y(c[k]), age = num(i.age) ? i.age : null, nd = (x) => !x || x === "Not done";
    const scope = (cond) => (r.grp === "" || !cond ? "NOT NEEDED NOW" : r.stop ? "NOT ADVISED" : r.cls === "?" ? "ENTER CFS" : r.out.slice(0, 2) === "GO" ? "REFER" : r.out === "NOT RECOMMENDED" || r.out === "TREAT AND MONITOR" ? "NOT ADVISED" : "DISCUSS");
    return [
      ["FBC, film, reticulocytes", num(i.hb) && !nd(i.film) && !nd(i.retic) ? "DONE" : r.an ? (r.cat === "ABS" ? "CONSIDER" : "REQUEST") : "NOT NEEDED NOW", "Film whenever the cause is uncertain or a second cell line is abnormal"],
      ["Ferritin and CRP", num(i.fer) && num(i.crp) ? "DONE" : r.an || !num(i.fer) ? "REQUEST" : "CONSIDER", "Ferritin is the best single test. CRP shows whether it can be trusted"],
      ["Transferrin saturation", num(i.tsat) ? "DONE" : r.cat === "IND" || C("hf") ? "REQUEST" : r.an && r.cat !== "ABS" ? "REQUEST" : "NOT NEEDED NOW", "Separates absolute, mixed and functional deficiency"],
      ["FIT", num(i.fit) ? "DONE" : RF("rect") || RF("anal") ? "NOT NEEDED NOW" : i.fitst === "Not returned" ? "CHASE" : r.fitInd ? "REQUEST" : "NOT NEEDED NOW", "Before referral. Not needed with a rectal mass, anal mass or anal ulcer"],
      ["Coeliac serology (tTG-IgA, total IgA)", nd(i.ttg) ? (r.id || r.an ? "REQUEST" : "NOT NEEDED NOW") : i.ttg === "Positive" ? "POSITIVE" : "DONE", i.ttg === "Positive" ? "Confirm: OGD with duodenal biopsies. In men and after menopause, still consider the colon" : "Coeliac disease explains 3 to 5% of IDA"],
      ["Urinalysis for blood", nd(i.urine) ? (r.an ? "REQUEST" : "NOT NEEDED NOW") : i.urine === "Negative" ? "DONE" : "POSITIVE",
        i.urine === "Visible blood" && age !== null && age >= 45 ? "Suspected cancer referral to urology" : i.urine === "Non-visible blood" && age !== null && age >= 60 ? "Suspected cancer referral to urology if dysuria or raised white cell count; otherwise non-urgent assessment" : (i.urine || "").slice(0, 3) !== "Neg" ? "Renal tract blood loss is uncommon but recognised" : "No renal tract blood loss seen"],
      ["B12, folate, LFT, TSH, calcium", i.b12 === "Normal" && i.fol === "Normal" && i.ca === "Normal" ? "DONE" : i.b12 === "Low" || i.fol === "Low" || i.ca === "Raised" ? "ABNORMAL" : r.an ? "REQUEST" : "NOT NEEDED NOW",
        i.b12 === "Low" ? "Low B12: treat B12 before or with folate; check intrinsic factor antibodies" : i.fol === "Low" ? "Low folate: check B12 first; think coeliac, diet, alcohol" : i.ca === "Raised" ? "Raised calcium: PTH, electrophoresis and light chains" : "Mixed deficiency is common in older people"],
      ["Electrophoresis and serum light chains", !nd(i.para) ? (i.para === "Abnormal" ? "ABNORMAL" : "DONE") : RF("bone") || i.ca === "Raised" || (r.an && r.cat === "NONE") || (r.ida && r.refr) ? "REQUEST" : r.an && age !== null && age >= 60 && r.cat === "FID" ? "CONSIDER" : "NOT NEEDED NOW", "Unexplained anaemia, bone pain, raised calcium, renal impairment"],
      ["Haemolysis screen", !nd(i.haemol) ? (i.haemol === "Positive" ? "POSITIVE" : "DONE") : i.retic === "Raised" || (r.an && C("as")) ? "REQUEST" : (r.an && r.cat === "NONE") || (r.ida && r.refr) ? "CONSIDER" : "NOT NEEDED NOW", "LDH, bilirubin, haptoglobin, DAT. Include with a mechanical valve"],
      ["Haemoglobinopathy screen", i.thal === "Yes" ? "KNOWN" : num(i.mcv) && i.mcv < T.mcvLo && r.cat === "NONE" ? "REQUEST" : C("hbpathy") && num(i.mcv) && i.mcv < T.mcvLo ? "CONSIDER" : "NOT NEEDED NOW", "Low MCV without iron deficiency. HbA2 can be falsely low while iron deficient"],
      ["% hypochromic cells or reticulocyte Hb", num(i.hrc) || num(i.rethb) ? "DONE" : r.ckd && r.an ? (r.cat === "ABS" ? "CONSIDER" : "REQUEST") : "NOT NEEDED NOW", "Preferred iron test in CKD (NICE NG203)"],
      ["OGD", scope(r.ugn), r.up],
      ["Colonoscopy or CT colonography", r.grp === "SB" ? "NOT NEEDED NOW" : scope(r.lgn), r.grp === "SB" ? "Recent adequate colonoscopy. Repeat only if quality is in doubt" : r.low],
      ["Small bowel capsule", r.grp === "SB" ? scope(r.lgn) : "NOT NEEDED NOW", r.grp === "SB" ? r.low : "Only after adequate negative OGD and colonoscopy, if iron fails or IDA recurs"],
      ["Renal tract imaging", r.grp === "SB" || i.urine === "Visible blood" || i.urine === "Non-visible blood" || C("gu") ? "CONSIDER" : "NOT NEEDED NOW", "Haematuria, or unexplained recurrent IDA after negative endoscopy"],
      ["Gynaecology", RF("pmb") ? "URGENT" : C("hmb") ? "REFER OR TREAT" : "NOT NEEDED NOW", RF("pmb") ? "Suspected cancer referral at 55 and over; consider under 55 (NG12)" : C("hmb") ? "Heavy menstrual bleeding: NICE NG88" : "No gynaecological trigger entered"],
      ["CT chest, abdomen and pelvis or non-site-specific clinic", RF("conc") || (RF("wl") && !r.fitPos) ? "CONSIDER" : "NOT NEEDED NOW", "Weight loss or strong concern with FIT below threshold"]
    ];
  }

  /* The guide's 14 worked cases (section 12). None is a real patient. */
  const no = (list) => list.reduce((o, x) => ((o[x[0]] = "No"), o), {});
  const base = () => ({ age: null, sex: "", meno: "", hb: null, lln: null, mcv: null, wbc: null, neut: null, plt: null, film: "", retic: "", fer: null, crp: null, tsat: null, hrc: null, rethb: null,
    egfr: null, ca: "", b12: "", fol: "", para: "", haemol: "", thal: "No", fit: null, fitst: "", ttg: "", urine: "", prior: "No", resp: "Not yet treated", cfs: null, bene: "Yes", wish: "Accepts", prep: "Yes",
    r: no(RED_FLAGS), c: no(CONDITIONS), f: no(FLAGS) });
  const ex = (o, rf, cs, fl) => { const b = Object.assign(base(), o); (rf || []).forEach((k) => (b.r[k] = "Yes")); (cs || []).forEach((k) => (b.c[k] = "Yes")); (fl || []).forEach((k) => (b.f[k] = "Yes")); return b; };
  const CASES = [
    { id: "1", label: "58M, FIT 85", what: "Fast track, frailty class A", i: ex({ age: 58, sex: "Male", hb: 108, fer: 12, fit: 85, fitst: "Result available" }) },
    { id: "2", label: "82F, FIT 46, heart failure", what: "Fast track, class B, optimised", i: ex({ age: 82, sex: "Female", meno: "Postmenopausal", hb: 94, mcv: 76, wbc: 7.2, neut: 4.6, plt: 410, film: "Normal or microcytic only", retic: "Not done", fer: 38, crp: 14, tsat: 9, egfr: 48, ca: "Normal", b12: "Normal", fol: "Normal", para: "Not done", haemol: "Not done", fit: 46, fitst: "Result available", ttg: "Negative", urine: "Negative", cfs: 5 }, [], ["ac", "hf"]) },
    { id: "3", label: "34F, heavy periods, FIT 3", what: "Menstruating: treat first", i: ex({ age: 34, sex: "Female", meno: "Menstruating", hb: 104, fer: 8, fit: 3, fitst: "Result available" }, [], ["hmb"]) },
    { id: "4", label: "71M, FIT 4", what: "Urgent non-cancer, class A", i: ex({ age: 71, sex: "Male", hb: 112, fer: 20, fit: 4, fitst: "Result available", cfs: 3 }) },
    { id: "5", label: "88F, CFS 6, dementia", what: "Two flags move her to class D", i: ex({ age: 88, sex: "Female", meno: "Postmenopausal", hb: 96, fer: 18, fit: 5, fitst: "Result available", cfs: 6 }, [], [], ["dem", "adm"]) },
    { id: "6", label: "79M, heart failure and CKD", what: "Ferritin 240, TSAT 13: functional", i: ex({ age: 79, sex: "Male", hb: 102, fer: 240, tsat: 13, crp: 22, egfr: 34, fit: 2, fitst: "Result available", cfs: 5 }, [], ["hf", "ckd"]) },
    { id: "7", label: "66F, rheumatoid, FIT 24", what: "Ferritin 78 with inflammation: fast track", i: ex({ age: 66, sex: "Female", meno: "Postmenopausal", hb: 101, fer: 78, tsat: 11, crp: 38, fit: 24, fitst: "Result available", cfs: 4 }, [], ["infl"]) },
    { id: "8", label: "77M, macrocytic, low counts", what: "Not iron deficiency: haematology", i: ex({ age: 77, sex: "Male", hb: 92, mcv: 104, fer: 210, tsat: 34, neut: 1.2, plt: 88, film: "Dysplastic (MDS)", b12: "Normal", fol: "Normal", cfs: 3 }) },
    { id: "9", label: "45F, MCV 66, ferritin 95", what: "Low MCV without iron deficiency", i: ex({ age: 45, sex: "Female", meno: "Postmenopausal", hb: 109, mcv: 66, fer: 95, tsat: 30 }, [], ["hbpathy"]) },
    { id: "10", label: "69F, recurred after normal scopes", what: "Small bowel next", i: ex({ age: 69, sex: "Female", meno: "Postmenopausal", hb: 98, fer: 11, fit: 6, fitst: "Result available", cfs: 3, prior: "Yes", resp: "Recurred after treatment" }) },
    { id: "11", label: "93F, FIT 120, CFS 8", what: "Fast track, class E: not recommended", i: ex({ age: 93, sex: "Female", meno: "Postmenopausal", hb: 88, fer: 14, fit: 120, fitst: "Result available", cfs: 8 }) },
    { id: "12", label: "91M, FIT 60, CFS 3", what: "Age doesn't exclude: class A, GO", i: ex({ age: 91, sex: "Male", hb: 105, fer: 16, fit: 60, fitst: "Result available", cfs: 3 }) },
    { id: "13", label: "62M, no FIT yet", what: "Do FIT now, before referral", i: ex({ age: 62, sex: "Male", hb: 110, fer: 15, fitst: "Not done" }) },
    { id: "14", label: "74M, Hb 64, melaena", what: "Same-day acute assessment", i: ex({ age: 74, sex: "Male", hb: 64, fer: 9, cfs: 3 }, ["bleed"]) }
  ];

  const api = { THRESHOLDS, defaults, ROUTES, ironStatus, MATRIX, CLASSES, GROUP_NAMES, RED_FLAGS, CONDITIONS, GROUPS, FLAGS, HAEM_TRIGGERS, calc, investigations, CASES };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.IdaLogic = api;
})(typeof window !== "undefined" ? window : globalThis);
