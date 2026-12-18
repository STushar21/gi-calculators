/* ============================================================
   POLYP SURVEILLANCE: THE RULES
   No page layout in here, only medicine. If a guideline changes,
   this is the file to edit. [V] = verify against primary source.
   ============================================================ */
(function (root) {
  "use strict";

  /* ---- Numbers you may want to change ---- */
  const LIMITS = {
    ukScreeningStartAge: 50,   // BSG treats "more than 10 years younger than this" differently
    bsgStopAge: 75,            // in general no surveillance from about 75
    esgeStopAge: 80,
    usIndividualFrom: 76,      // 76-85 individual decision
    usStopAfter: 85,           // over 85 stop
    frailtyLimited: 7          // Clinical Frailty Scale 7-9 = limited life expectancy (AUTHOR ADDITION)
  };

  /* ---- Charlson comorbidity index: original weights ---- */
  const COMORBIDITIES = [
    { id: "mi", label: "Myocardial infarction", points: 1 },
    { id: "chf", label: "Heart failure", points: 1 },
    { id: "pvd", label: "Peripheral vascular disease", points: 1 },
    { id: "cva", label: "Stroke or TIA", points: 1 },
    { id: "dementia", label: "Dementia", points: 1 },
    { id: "copd", label: "Chronic lung disease", points: 1 },
    { id: "ctd", label: "Connective tissue disease", points: 1 },
    { id: "pud", label: "Peptic ulcer disease", points: 1 },
    { id: "liverMild", label: "Mild liver disease", points: 1, group: "liver" },
    { id: "liverSevere", label: "Moderate or severe liver disease", points: 3, group: "liver" },
    { id: "dm", label: "Diabetes, no organ damage", points: 1, group: "diabetes" },
    { id: "dmEnd", label: "Diabetes with organ damage", points: 2, group: "diabetes" },
    { id: "hemi", label: "Hemiplegia or paraplegia", points: 2 },
    { id: "ckd", label: "Moderate or severe kidney disease", points: 2 },
    { id: "tumour", label: "Solid tumour, localised", points: 2, group: "tumour" },
    { id: "mets", label: "Solid tumour, metastatic", points: 6, group: "tumour" },
    { id: "leuk", label: "Leukaemia", points: 2 },
    { id: "lymph", label: "Lymphoma", points: 2 },
    { id: "aids", label: "AIDS", points: 6 }
  ];

  /* Mean life expectancy by age-adjusted Charlson score,
     BSG/ACPGBI 2025 (Gut 74:1551), Table 1. The range is across polyp-size columns. */
  const LIFE_EXPECTANCY = { 3: "8 to 11", 4: "7 to 8", 5: "5 to 6", 6: "4", 7: "3" };

  function agePoints(age) {
    if (age >= 80) return 4;
    if (age >= 70) return 3;
    if (age >= 60) return 2;
    if (age >= 50) return 1;
    return 0;
  }

  function charlson(age, ticked) {
    let comorbid = 0;
    const groups = {};
    COMORBIDITIES.forEach(function (c) {
      if (!ticked[c.id]) return;
      if (c.group) groups[c.group] = Math.max(groups[c.group] || 0, c.points); // count the worse one only
      else comorbid += c.points;
    });
    Object.keys(groups).forEach(function (g) { comorbid += groups[g]; });
    return { agePoints: agePoints(age), comorbidPoints: comorbid, total: agePoints(age) + comorbid };
  }

  /* status: "ok", "borderline" or "limited" */
  function lifeExpectancy(score, cfs) {
    const frail = cfs !== null && cfs >= LIMITS.frailtyLimited;
    const years = score >= 3 ? LIFE_EXPECTANCY[Math.min(score, 7)] : null;
    let status = "ok";
    if (score === 3) status = "borderline";
    if (score >= 4 || frail) status = "limited";
    return { status: status, years: years, frail: frail, byScore: score >= 4 };
  }

  const FAMILY = {
    none: {
      label: "None, or second-degree relatives only",
      uk: "Average risk. National bowel screening.",
      us: "Average-risk screening."
    },
    fdr60: {
      label: "One first-degree relative, bowel cancer at 60 or over",
      uk: "Average risk. National bowel screening.",
      us: "Start screening at 40, with the same tests and intervals as average risk."
    },
    fdr50: {
      label: "One first-degree relative, bowel cancer at 50 to 59",
      uk: "Average risk. National bowel screening.",
      us: "Colonoscopy every 5 years from age 40, or 10 years before the relative's age at diagnosis if earlier."
    },
    fdrUnder50: {
      label: "One first-degree relative, bowel cancer under 50",
      uk: "Moderate risk. One colonoscopy at 55, then surveillance by findings or national screening.",
      us: "Colonoscopy every 5 years from age 40, or 10 years before the relative's age at diagnosis if earlier."
    },
    twoFdr: {
      label: "Two first-degree relatives, bowel cancer at any age",
      uk: "Moderate risk. One colonoscopy at 55, then surveillance by findings or national screening.",
      us: "Colonoscopy every 5 years from age 40, or 10 years before the youngest diagnosis if earlier."
    },
    threeFdr: {
      label: "Three or more first-degree relatives, across two generations",
      uk: "High risk. Colonoscopy every 5 years from 40 to 75. Refer to clinical genetics.",
      us: "Colonoscopy every 5 years from age 40, or 10 years before the youngest diagnosis if earlier. Assess for a hereditary syndrome."
    },
    fdrAdenoma: {
      label: "One first-degree relative, advanced adenoma under 60",
      uk: "Average risk. Relatives' adenomas are not part of the UK familial risk categories.",
      us: "Colonoscopy every 5 years from age 40, or 10 years before the relative's age at diagnosis if earlier."
    }
  };

  /* ---------- small helpers ---------- */
  function card(kind, headline, o) {
    return Object.assign({ kind: kind, headline: headline, marks: [], steps: [], why: "", note: "" }, o || {});
  }
  const mark = (lo, hi) => ({ lo: lo, hi: hi === undefined ? lo : hi });
  const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");

  function tally(p) {
    const t = {
      adenomas: p.aSmall + p.aVillous + p.aLarge + p.aHgd,
      ssl: p.sSmall + p.sLarge + p.sDys,
      tsa: p.tsa,
      hp: p.hpSmall + p.hpLarge
    };
    t.serrated = t.ssl + t.tsa + t.hp;
    t.total = t.adenomas + t.serrated;
    t.advanced = p.aLarge + p.aHgd + p.sLarge + p.sDys + p.tsa + p.hpLarge;
    return t;
  }

  /* ============================================================
     BSG / ACPGBI / PHE 2020 (Gut 2020;69:201)
     ============================================================ */
  function bsg(x) {
    const t = x.t, high = t.total >= 5 || (t.total >= 2 && t.advanced >= 1);
    const after = "Next one depends on the findings then. If there are no high-risk findings, stop and return to bowel screening.";
    let c;
    if (x.cancer === "resectedPre") {
      c = card("interval", "Within 1 year", { marks: [mark(1)],
        steps: ["Clearance colonoscopy within 1 year of the cancer diagnosis.", "Then colonoscopy 3 years later.", "After that, apply the high-risk criteria to the findings."],
        why: "Resected colorectal cancer." });
    } else if (x.cancer === "resectedYear1") {
      c = card("interval", "3 years", { marks: [mark(3)],
        steps: ["Surveillance colonoscopy in 3 years.", "After that, apply the high-risk criteria to the findings."],
        why: "Resected colorectal cancer, 1-year clearance colonoscopy done." });
    } else if (x.cancer === "polypUnclear") {
      c = card("site", "Polyp MDT, then site check", { marks: [mark(2 / 12, 6 / 12), mark(1.5)],
        steps: ["Polyp MDT first: decide whether surgical resection is needed.", "If managed endoscopically, site check at 2 to 6 months.", "Second site check 12 months after that.", "Once clear, surveillance colonoscopy in 3 years."],
        why: "Early polyp cancer without confirmed en bloc R0 excision." });
    } else if (x.cancer === "polypR0") {
      c = card("interval", "3 years", { marks: [mark(3)],
        steps: ["Polyp MDT confirms that no further resection is needed.", "No site check needed.", "Surveillance colonoscopy in 3 years."],
        why: "Early polyp cancer removed en bloc with clear margins (R0)." });
    } else if (x.large === "piecemeal" || x.large === "unclear") {
      c = card("site", "Site check at 2 to 6 months", { marks: [mark(2 / 12, 6 / 12), mark(1.5)],
        steps: ["Site check at 2 to 6 months.", "Second site check 12 months after that (about 18 months).", "Once clear, surveillance colonoscopy in 3 years."],
        why: x.large === "piecemeal" ? "Non-pedunculated polyp of 20 mm or more removed piecemeal." : "Non-pedunculated polyp of 20 mm or more without confirmed R0 en bloc excision. Managed as piecemeal." });
    } else if (x.large === "enBloc") {
      c = card("interval", "3 years", { marks: [mark(3)],
        steps: ["No site check needed.", "Surveillance colonoscopy in 3 years.", after],
        why: "Non-pedunculated polyp of 20 mm or more removed en bloc with R0 confirmed. This applies even when it is the only polyp." });
    } else if (high) {
      c = card("interval", "3 years", { marks: [mark(3)], steps: ["Surveillance colonoscopy in 3 years.", after],
        why: t.total >= 5 ? "High risk: " + t.total + " premalignant polyps (5 or more)." : "High risk: " + t.total + " premalignant polyps, " + t.advanced + " advanced." });
    } else if (x.stage === "baseline" && t.total > 0 && x.age < LIMITS.ukScreeningStartAge - 10) {
      c = card("interval", "Consider 5 or 10 years", { marks: [mark(5), mark(10)],
        steps: ["Consider colonoscopy at 5 or 10 years, set by age and other risk factors.", "Review the family history."],
        why: "No high-risk findings, but more than 10 years younger than the bowel screening start age (" + LIMITS.ukScreeningStartAge + ")." });
    } else {
      const reason = t.total === 0 ? "No premalignant polyps." : "No high-risk findings: " + plural(t.total, "premalignant polyp") + ", " + t.advanced + " advanced. High risk needs 5 or more, or 2 or more with at least 1 advanced.";
      c = card("none", x.stage === "baseline" ? "No surveillance" : "Stop surveillance", {
        steps: ["Take part in national bowel screening when invited."], why: reason });
    }
    if (x.unclear && c.kind !== "site") {
      c.siteFirst = true;
      c.marks.unshift(mark(2 / 12, 6 / 12));
      c.steps.unshift("Consider a site check at 2 to 6 months, because complete excision is not confirmed.");
      c.headline = c.kind === "none" ? "Consider a site check" : "Site check, then " + c.headline.charAt(0).toLowerCase() + c.headline.slice(1);
      c.kind = "site";
    }
    const old = x.age >= LIMITS.bsgStopAge, lim = x.le.status === "limited";
    if ((old || lim) && c.kind !== "none") {
      const why = old ? "Age " + x.age + ". BSG advises generally not beyond about " + LIMITS.bsgStopAge + "." : "Life expectancy is likely to be under 10 years.";
      if (c.kind === "site" || x.cancer === "resectedPre") {
        c.steps = c.steps.filter((s) => !/Once clear, surveillance|^Surveillance|^Then colonoscopy|^After that|^Next one|^Consider colonoscopy|^Review the|^Take part/.test(s));
        c.steps.push("No routine surveillance after that. Decide each step with the patient.");
        c.note = why + " Go ahead only if the result would change treatment.";
        if (c.siteFirst) { c.headline = "Consider a site check"; c.marks = [c.marks[0]]; }
      } else {
        c = card("stop", "Generally stop", { steps: ["No routine surveillance.", "If unusually fit and the patient wants it, the standard interval would be: " + lower(c.headline) + "."], why: why + " Findings: " + lower(c.why) });
      }
    }
    return finish(c, x, "BSG");
  }

  /* ============================================================
     ESGE 2020 (Endoscopy 2020;52:687); ESGE/ESDO 2019 after cancer
     ============================================================ */
  function esge(x) {
    const t = x.t, p = x.p, reasons = [];
    if (p.aLarge) reasons.push("adenoma of 10 mm or more");
    if (p.aHgd) reasons.push("high-grade dysplasia");
    if (t.adenomas >= 5) reasons.push(t.adenomas + " adenomas (5 or more)");
    if (p.sLarge || p.hpLarge) reasons.push("serrated polyp of 10 mm or more");
    if (p.sDys || p.tsa) reasons.push("serrated polyp with dysplasia");
    let c;
    if (x.cancer === "resectedPre" || x.cancer === "polypR0") {
      c = card("interval", "1 year", { marks: [mark(1)],
        steps: [x.cancer === "polypR0" ? "Polyp MDT confirms low-risk T1 cancer." : "Full colonoscopy before surgery, or within 6 months after it.", "Colonoscopy 1 year after resection.", "Then 3 years later, then 5 years after that."],
        why: x.cancer === "polypR0" ? "Low-risk T1 cancer with R0 endoscopic resection follows the same schedule as any bowel cancer (ESGE/ESDO 2019)." : "Resected colorectal cancer (ESGE/ESDO 2019)." });
    } else if (x.cancer === "resectedYear1") {
      c = card("interval", "3 years", { marks: [mark(3)], steps: ["Colonoscopy in 3 years.", "Then 5 years after that."], why: "Resected colorectal cancer, 1-year colonoscopy done (ESGE/ESDO 2019)." });
    } else if (x.cancer === "polypUnclear") {
      c = card("site", "Polyp MDT, then early repeat", { marks: [mark(3 / 12, 6 / 12), mark(1.375)],
        steps: ["Polyp MDT first: decide whether surgical resection is needed.", "If managed endoscopically, repeat at 3 to 6 months.", "Then 12 months after that."], why: "Early polyp cancer without confirmed R0 excision. The timing follows the piecemeal rule and is an extrapolation." });
    } else if (x.large === "piecemeal" || x.large === "unclear") {
      c = card("site", "Early repeat at 3 to 6 months", { marks: [mark(3 / 12, 6 / 12), mark(1.375)],
        steps: ["Early repeat colonoscopy at 3 to 6 months.", "First surveillance colonoscopy 12 months after that.", "Then by findings: 3 years if polyps needing surveillance, otherwise 5 years."],
        why: x.large === "piecemeal" ? "Polyp of 20 mm or more removed piecemeal." : "Polyp of 20 mm or more, completeness not confirmed. Managed as piecemeal (cautious reading, not guideline text)." });
    } else if (reasons.length || x.large === "enBloc") {
      c = card("interval", "3 years", { marks: [mark(3)],
        steps: ["Surveillance colonoscopy in 3 years.", "If clear then, a second one 5 years later. If that is clear too, return to screening."],
        why: "Needs surveillance: " + (reasons.join(", ") || "polyp of 20 mm or more") + "." });
    } else if (x.stage === "first") {
      c = card("interval", "5 years", { marks: [mark(5)], steps: ["Second surveillance colonoscopy in 5 years.", "If that is clear, return to screening."], why: "First surveillance with no polyps needing surveillance." });
    } else {
      c = card("none", x.stage === "baseline" ? "No surveillance" : "Stop surveillance", {
        steps: ["Return to screening.", "If there is no organised screening programme, repeat colonoscopy at 10 years."],
        why: t.total === 0 ? "No polyps needing surveillance." : "Fewer than 5 adenomas, all under 10 mm with low-grade dysplasia, and no serrated polyp of 10 mm or more or with dysplasia." });
    }
    if (x.unclear && c.kind !== "site") c.steps.unshift("Complete excision is not confirmed. ESGE intervals assume it is, so settle that first.");
    const old = x.age >= LIMITS.esgeStopAge, lim = x.le.status === "limited";
    if ((old || lim) && c.kind !== "none") {
      const why = old ? "Age " + x.age + ". ESGE suggests stopping at " + LIMITS.esgeStopAge + "." : "Life expectancy is likely to be limited. ESGE suggests stopping earlier than " + LIMITS.esgeStopAge + ".";
      if (c.kind === "site" || x.cancer === "resectedPre") {
        c.steps = c.steps.filter((s) => !/^Then/.test(s) || /12 months/.test(s));
        c.steps.push("No routine surveillance after that. Decide each step with the patient.");
        c.note = why + " Go ahead only if the result would change treatment.";
      } else {
        c = card("stop", "Generally stop", { steps: ["No routine surveillance.", "If unusually fit and the patient wants it, the standard interval would be: " + lower(c.headline) + "."], why: why + " Findings: " + lower(c.why) });
      }
    }
    return finish(c, x, "ESGE");
  }

  /* ============================================================
     USMSTF 2020 (Gastroenterology 2020;158:1131). Shortest interval wins.
     ============================================================ */
  function usmstf(x) {
    const t = x.t, p = x.p, opts = [];
    const add = (lo, hi, why) => opts.push({ lo: lo, hi: hi, why: why });
    if (t.adenomas > 10) add(1, 1, t.adenomas + " adenomas (more than 10)");
    if (t.adenomas >= 5 && t.adenomas <= 10) add(3, 3, t.adenomas + " adenomas (5 to 10)");
    if (p.aLarge) add(3, 3, "adenoma of 10 mm or more");
    if (p.aHgd) add(3, 3, "high-grade dysplasia");
    if (p.aVillous) add(3, 3, "villous or tubulovillous adenoma");
    if (t.adenomas >= 3 && t.adenomas <= 4) add(3, 5, t.adenomas + " adenomas under 10 mm");
    if (t.adenomas >= 1 && t.adenomas <= 2) add(7, 10, plural(t.adenomas, "adenoma") + " under 10 mm");
    if (p.tsa) add(3, 3, "traditional serrated adenoma");
    if (p.sDys) add(3, 3, "sessile serrated lesion with dysplasia");
    if (p.sLarge) add(3, 3, "sessile serrated lesion of 10 mm or more");
    if (t.ssl >= 5) add(3, 3, t.ssl + " sessile serrated lesions (5 or more)");
    if (t.ssl >= 3 && t.ssl <= 4) add(3, 5, t.ssl + " sessile serrated lesions under 10 mm");
    if (t.ssl >= 1 && t.ssl <= 2) add(5, 10, plural(t.ssl, "sessile serrated lesion") + " under 10 mm");
    if (p.hpLarge) add(3, 5, "hyperplastic polyp of 10 mm or more");
    if (x.large === "enBloc" && !opts.some((o) => o.hi <= 3)) add(3, 3, "polyp of 20 mm or more");
    add(10, 10, t.total ? "hyperplastic polyps under 10 mm only" : "normal colonoscopy");
    opts.sort((a, b) => a.lo - b.lo || a.hi - b.hi);
    const best = opts[0];
    let why = opts.filter((o) => o.lo === best.lo && o.hi === best.hi).map((o) => o.why).join(", ");
    let lo = best.lo, hi = best.hi, extra = "";
    if (x.stage !== "baseline" && x.prior === "high" && lo >= 5) {
      lo = hi = 5; why += "; high-risk findings at baseline shorten this to 5 years [V]";
    }
    if (x.stage !== "baseline") extra = x.prior === "high"
      ? "Second surveillance uses the baseline finding you entered [V]."
      : "Simplified: uses the current findings only. A high-risk baseline can shorten the interval to 5 years.";
    const text = lo === hi ? plural(lo, "year") : lo + " to " + hi + " years";
    let c;
    if (x.cancer === "resectedPre") {
      c = card("interval", "1 year", { marks: [mark(1)], steps: ["Colonoscopy 1 year after surgery, or 1 year after the clearing colonoscopy.", "Then 3 years later, then every 5 years."], why: "Resected colorectal cancer (USMSTF 2016 [V])." });
    } else if (x.cancer === "resectedYear1") {
      c = card("interval", "3 years", { marks: [mark(3)], steps: ["Colonoscopy in 3 years.", "Then every 5 years."], why: "Resected colorectal cancer, 1-year colonoscopy done (USMSTF 2016 [V])." });
    } else if (x.cancer === "polypR0" || x.cancer === "polypUnclear") {
      c = card("mdt", "Polyp MDT decides", { steps: ["Discuss at the polyp MDT.", "Follow the plan set there. This table gives no interval for malignant polyps."], why: "The USMSTF 2020 intervals exclude malignant polyps." });
    } else if (x.large === "piecemeal" || x.large === "unclear") {
      c = card("site", "Site check at 6 months", { marks: [mark(0.5), mark(1.5)],
        steps: ["Colonoscopy at 6 months.", "Second one 1 year after that.", "Third one 3 years after the second."],
        why: x.large === "piecemeal" ? "Adenoma or serrated lesion of 20 mm or more removed piecemeal." : "Polyp of 20 mm or more, completeness not confirmed. Managed as piecemeal (cautious reading, not guideline text)." });
    } else {
      c = card("interval", text, { marks: [mark(lo, hi)], steps: ["Colonoscopy in " + text + "."].concat(lo === 10 ? ["Any average-risk screening test may be used instead."] : []),
        why: why.charAt(0).toUpperCase() + why.slice(1) + "." });
      if (extra) c.note = extra;
    }
    if (x.unclear && c.kind !== "site" && c.kind !== "mdt") c.steps.unshift("Complete excision is not confirmed. These intervals assume it is, so settle that first.");
    const over = x.age > LIMITS.usStopAfter, mid = x.age >= LIMITS.usIndividualFrom && !over, lim = x.le.status === "limited";
    if (over && c.kind === "interval") {
      c = card("stop", "Generally stop", { steps: ["No routine surveillance over " + LIMITS.usStopAfter + "."], why: "Age " + x.age + ". Findings: " + lower(c.why) });
    } else if ((over || mid || lim) && c.kind !== "mdt") {
      const r = over ? "Age " + x.age + ", over " + LIMITS.usStopAfter + "." : mid ? "Age " + x.age + ". From " + LIMITS.usIndividualFrom + " to " + LIMITS.usStopAfter + " this is an individual decision." : "Life expectancy is likely to be limited.";
      if (c.kind === "interval") {
        c.steps = [lim ? "Surveillance is unlikely to help. Decide with the patient." : "Decide with the patient, weighing fitness, previous findings and wishes.", "Standard interval if you go ahead: " + lower(c.headline) + "."];
        c.headline = lim ? "Generally stop" : "Individual decision";
        c.kind = lim ? "stop" : "individual";
        if (lim) c.marks = [];
      }
      c.note = (r + " " + c.note).trim();
    }
    return finish(c, x, "USMSTF");
  }

  function lower(s) { return /^(BSG|ESGE|USMSTF|T1|MDT|R0)/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1); }

  /* Quality problems outrank any interval, except where surveillance has stopped anyway */
  function finish(c, x) {
    if (c.kind === "stop") return c;
    if (!x.prep || !x.caecum || !x.complete) {
      const std = c.headline, first = [];
      if (!x.prep || !x.caecum) first.push("Repeat the colonoscopy early, or use another full colonic examination, because " + [!x.prep && "bowel preparation was inadequate", !x.caecum && "the caecum was not reached"].filter(Boolean).join(" and ") + ".");
      if (!x.complete) first.push("Bring back to finish removing the remaining polyps.");
      c.steps = first.concat(["Then re-enter the combined findings. On the current findings the plan would be: " + lower(std) + "."]);
      c.headline = !x.prep || !x.caecum ? "Repeat the examination first" : "Finish polyp removal first";
      c.kind = "repeat"; c.marks = []; c.standard = std;
      return c;
    }
    if (x.le.status === "borderline" && c.kind !== "none") c.note = (c.note + " Life expectancy is borderline on the Charlson score: confirm it is likely to exceed 10 years.").trim();
    return c;
  }

  /* ============================================================
     FLAGS
     ============================================================ */
  function buildFlags(x) {
    const f = [], t = x.t, life = Math.max(x.lifetime || 0, t.adenomas);
    const red = (title, text) => f.push({ level: "red", title: title, text: text });
    const amber = (title, text) => f.push({ level: "amber", title: title, text: text });
    if (x.syn.lynch) red("Lynch syndrome", "Colonoscopy every 2 years until 75, from 25 for MLH1 and MSH2 or 35 for MSH6 and PMS2. The cards below are for reference only.");
    if (x.syn.fap) red("FAP", "Colonoscopy every 1 to 3 years by phenotype, with upper GI surveillance from 25. The cards below are for reference only.");
    if (x.syn.map) red("MUTYH polyposis", "Annual colonoscopy if no surgery, with upper GI surveillance from 35. The cards below are for reference only.");
    if (x.syn.sps) red("Serrated polyposis syndrome", "Colonoscopy every year once cleared of lesions over 5 mm, extending to every 2 years if there are no polyps of 10 mm or more. First-degree relatives need colonoscopy too. The cards below are for reference only.");
    else if (t.serrated >= 5 && (x.p.sLarge + x.p.hpLarge >= 2 || x.p.sLarge + x.p.hpLarge + x.p.sDys + x.p.tsa >= 2) || t.serrated > 20)
      red("Check for serrated polyposis", "WHO 2019: 5 or more serrated polyps proximal to the rectum, all at least 5 mm and 2 or more at least 10 mm; or more than 20 serrated polyps of any size with 5 or more proximal to the rectum. Count polyps from every colonoscopy.");
    if (life >= 10) {
      const meets = x.age < 60 || life >= 20 || (x.family !== "none");
      red("Refer to clinical genetics: " + life + " adenomas over a lifetime", meets
        ? "Meets the UK threshold for considering germline testing: 10 or more under 60; or, from 60, 20 or more, or 10 or more with a family history."
        : "ESGE advises genetic counselling from 10 adenomas. The UK testing threshold from age 60 is 20, or 10 with a family history, so genetics may advise without testing.");
    }
    if (x.syn.young || (x.cancer !== "none" && x.age < 50)) red("Bowel cancer under 50", "Check mismatch repair status and refer to clinical genetics. If no syndrome is found: standard follow-up for 3 years, then colonoscopy every 5 years until screening age.");
    if (x.family === "threeFdr") red("High familial risk", "Refer to clinical genetics.");
    if (!x.prep || !x.caecum) red("Poor-quality baseline", "Surveillance intervals assume good preparation and a complete examination. Repeat the examination before setting one.");
    if (!x.complete) red("Polyps left behind", "Surveillance intervals assume that every polyp was removed.");
    if (x.le.status === "limited") amber("Limited life expectancy", [
      x.le.byScore ? "Age-adjusted Charlson " + x.ch.total + ": modelled mean life expectancy about " + x.le.years + " years (BSG/ACPGBI 2025)." : "",
      x.le.frail ? "Clinical Frailty Scale " + x.cfs + " is treated as limited life expectancy. This is an author-added rule, not guideline text." : "",
      "Routine surveillance is usually unnecessary."].filter(Boolean).join(" "));
    else if (x.le.status === "borderline") amber("Borderline life expectancy", "Age-adjusted Charlson 3: modelled mean about 8 to 11 years (BSG/ACPGBI 2025). A fit person aged 70 to 79 scores 3 on age alone, so judge this individually. The intervals are unchanged.");
    return f;
  }

  /* ============================================================
     MAIN
     ============================================================ */
  function evaluate(i) {
    const errors = [];
    if (i.age === null || isNaN(i.age)) return { ready: false, errors: ["Enter the patient's age to see the plan."] };
    if (i.age < 18 || i.age > 110) return { ready: false, errors: ["Enter an age from 18 to 110. These guidelines are for adults."] };
    const t = tally(i.polyps);
    const p = i.polyps;
    if (i.large !== "none" && i.cancer === "none" && t.advanced === 0)
      errors.push("You recorded a polyp of 20 mm or more. Count it in the polyp table too, in one of the 10 mm or more, dysplasia or traditional serrated rows.");
    if (i.lifetime !== null && i.lifetime < t.adenomas)
      errors.push("The lifetime adenoma total (" + i.lifetime + ") is lower than today's count (" + t.adenomas + "). It should include today's adenomas.");
    if (errors.length) return { ready: false, errors: errors };
    const ch = charlson(i.age, i.comorbid);
    const x = Object.assign({}, i, { t: t, p: p, ch: ch, le: lifeExpectancy(ch.total, i.cfs) });
    const cards = { bsg: bsg(x), esge: esge(x), usmstf: usmstf(x) };
    const flags = buildFlags(x);
    const hereditary = i.syn.lynch || i.syn.fap || i.syn.map || i.syn.sps;
    const group = (c) => (c.kind === "none" || c.kind === "stop" ? "no routine surveillance" : c.headline.toLowerCase());
    const g = [group(cards.bsg), group(cards.esge), group(cards.usmstf)];
    const same = g[0] === g[1] && g[1] === g[2];
    let verdict = same ? "All three agree" : "The guidelines differ";
    let verdictText = same ? cards.bsg.headline + "." : "";
    if (!same && t.total === 1 && t.advanced === 1 && i.large === "none" && i.cancer === "none" && cards.bsg.kind === "none")
      verdictText = "A single advanced polyp is high risk under ESGE and USMSTF, but not under BSG.";
    if (hereditary) { verdict = "Follow the hereditary schedule"; verdictText = "The guideline cards are for reference only."; }
    return { ready: true, errors: [], cards: cards, flags: flags, tally: t, charlson: ch, life: x.le, hereditary: hereditary,
      verdict: verdict, verdictText: verdictText, same: same, family: FAMILY[i.family] };
  }

  /* Plain-text version for a report or letter */
  function summary(i, r) {
    const L = [], STAGE = { baseline: "Baseline colonoscopy", first: "First surveillance", later: "Later surveillance" };
    const LARGE = { enBloc: "20 mm or more, en bloc R0", piecemeal: "20 mm or more, piecemeal", unclear: "20 mm or more, completeness not confirmed" };
    const CANCER = { polypR0: "early polyp cancer, en bloc R0", polypUnclear: "early polyp cancer, piecemeal or margin not clear", resectedPre: "resected colorectal cancer, 1-year colonoscopy not yet done", resectedYear1: "resected colorectal cancer, 1-year colonoscopy done" };
    L.push("POLYP SURVEILLANCE PLAN");
    L.push("Age " + i.age + (i.cfs ? ", Clinical Frailty Scale " + i.cfs : "") + ", age-adjusted Charlson " + r.charlson.total + (r.life.years ? " (modelled life expectancy about " + r.life.years + " years)" : ""));
    L.push(STAGE[i.stage] + ": " + (i.prep ? "adequate prep" : "INADEQUATE PREP") + ", " + (i.caecum ? "caecum reached" : "CAECUM NOT REACHED") + ", " + (i.complete ? "all polyps removed" : "POLYPS NOT ALL REMOVED"));
    L.push("Findings: " + r.tally.adenomas + " adenoma(s), " + r.tally.serrated + " serrated polyp(s), " + r.tally.advanced + " advanced" + (i.lifetime !== null ? "; lifetime adenomas " + i.lifetime : ""));
    if (i.large !== "none") L.push("Large non-pedunculated polyp: " + LARGE[i.large]);
    if (i.unclear) L.push("Complete excision not confirmed");
    if (i.cancer !== "none") L.push("Cancer: " + CANCER[i.cancer]);
    if (r.flags.length) { L.push("", "FLAGS"); r.flags.forEach((f) => L.push("- " + f.title + ". " + f.text)); }
    [["BSG/ACPGBI/PHE 2020", r.cards.bsg], ["ESGE 2020", r.cards.esge], ["USMSTF 2020", r.cards.usmstf]].forEach(function (a) {
      L.push("", a[0] + ": " + a[1].headline.toUpperCase());
      a[1].steps.forEach((s, n) => L.push("  " + (n + 1) + ". " + s));
      L.push("  Reason: " + a[1].why + (a[1].note ? " " + a[1].note : ""));
    });
    if (i.family !== "none") L.push("", "FAMILY HISTORY: " + r.family.label, "  UK: " + r.family.uk, "  US: " + r.family.us);
    L.push("", "Decision support only. Assumes final histology. [V] = verify against the primary source. Not for inflammatory bowel disease.");
    return L.join("\n");
  }

  const api = { LIMITS, COMORBIDITIES, FAMILY, charlson, lifeExpectancy, evaluate, summary };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.PolypLogic = api;
})(typeof window !== "undefined" ? window : globalThis);
