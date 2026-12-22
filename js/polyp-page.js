/* POLYP SURVEILLANCE: what you see on the page. The medicine is in polyp-logic.js */
(function () {
  "use strict";
  const L = window.PolypLogic;
  const page = document.getElementById("page-polyp");

  const POLYPS = [
    ["Adenomas", [
      ["aSmall", "Tubular, under 10 mm"],
      ["aVillous", "Villous or tubulovillous, under 10 mm"],
      ["aLarge", "10 mm or more, low-grade dysplasia"],
      ["aHgd", "High-grade dysplasia, any size"]]],
    ["Serrated polyps", [
      ["sSmall", "Sessile serrated, under 10 mm"],
      ["sLarge", "Sessile serrated, 10 mm or more"],
      ["sDys", "Sessile serrated with dysplasia, any size"],
      ["tsa", "Traditional serrated adenoma, any size"],
      ["hpSmall", "Hyperplastic, under 10 mm"],
      ["hpLarge", "Hyperplastic, 10 mm or more"]]]
  ];
  const opt = (v, t) => `<option value="${v}">${t}</option>`;
  const tick = (name, label, on, extra) => `<label class="tick"><input type="checkbox" name="${name}"${on ? " checked" : ""}><span>${label}</span>${extra || ""}</label>`;

  page.innerHTML = `
  <div class="head"><div><h2>Polyp surveillance</h2></div>
    <div class="acts"><button class="btn" type="button" id="p-reset">Start again</button><button class="btn main" type="button" id="p-copy" disabled>Create report</button></div></div>
  <div class="cols">
  <form class="form" id="p-form" autocomplete="off" onsubmit="return false"><div class="fcol">
    <section class="sec"><h3>Patient</h3>
      <div class="grid2">
        <label class="field"><span>Age</span><input type="number" name="age" inputmode="numeric" min="18" max="110"></label>
        <label class="field"><span>Clinical Frailty Scale</span><select name="cfs">${opt("", "Not recorded")}${["Very fit", "Fit", "Managing well", "Very mild frailty", "Mild frailty", "Moderate frailty", "Severe frailty", "Very severe frailty", "Terminally ill"].map((t, i) => opt(i + 1, i + 1 + ", " + t)).join("")}</select></label>
      </div></section>
    <section class="sec"><details><summary><h3>Charlson comorbidities</h3><span class="sumval" id="p-ch">Age needed</span></summary>
      <p class="hint">Age points are added for you.</p>
      ${L.COMORBIDITIES.map((c) => tick("co_" + c.id, c.label, false, `<span class="pts">${c.points}</span>`)).join("")}
    </details></section>
    <section class="sec"><h3>This colonoscopy</h3>
      <div class="seg">${[["baseline", "Baseline"], ["first", "First surveillance"], ["later", "Later surveillance"]].map(([v, t], i) => `<label><input type="radio" name="stage" value="${v}"${i ? "" : " checked"}><span>${t}</span></label>`).join("")}</div>
      <label class="field" id="p-prior" hidden><span>Findings at baseline (changes the US interval only)</span><select name="prior">${opt("", "Not known: use current findings only")}${opt("low", "Normal, or 1 to 4 adenomas under 10 mm")}${opt("high", "High risk: 5 or more, 10 mm or more, villous or high-grade")}</select></label>
      ${tick("prep", "Bowel preparation adequate", true)}${tick("caecum", "Caecum reached", true)}${tick("complete", "All polyps completely removed", true)}
    </section>
    </div><div class="fcol"><section class="sec"><h3>Polyps on final histology</h3>
      <p class="hint">Put each polyp in one row only. A 12 mm adenoma with high-grade dysplasia goes under high-grade dysplasia. Leave out rectal hyperplastic polyps of 5 mm or less.</p>
      ${POLYPS.map(([g, rows]) => `<h4 class="group-t">${g}</h4>` + rows.map(([id, t]) => `<div class="count"><div id="l-${id}">${t}</div><div class="step"><button type="button" data-step="-1" data-for="${id}" aria-label="One fewer: ${t}">&minus;</button><input type="number" inputmode="numeric" min="0" max="200" name="${id}" value="0" aria-labelledby="l-${id}"><button type="button" data-step="1" data-for="${id}" aria-label="One more: ${t}">+</button></div></div>`).join("")).join("")}
      <label class="field" style="margin-top:16px"><span>Lifetime adenoma total, including today (if known)</span><input type="number" name="lifetime" inputmode="numeric" min="0" max="999"></label>
    </section>
    <section class="sec"><h3>Large polyps and cancer</h3>
      <label class="field"><span>Non-pedunculated polyp of 20 mm or more</span><select name="large">${opt("none", "None")}${opt("enBloc", "Removed en bloc, R0 confirmed")}${opt("piecemeal", "Removed piecemeal")}${opt("unclear", "Removed en bloc, R0 not confirmed")}</select></label>
      ${tick("unclear", "<span>Complete excision not confirmed<small>For a non-pedunculated polyp of 10 to 19 mm, high-grade dysplasia, or a serrated polyp with dysplasia</small></span>", false)}
      <label class="field"><span>Cancer</span><select name="cancer">${opt("none", "None")}${opt("polypR0", "Early polyp cancer, en bloc with clear margins")}${opt("polypUnclear", "Early polyp cancer, piecemeal or margin not clear")}${opt("resectedPre", "Resected bowel cancer, 1-year colonoscopy not yet done")}${opt("resectedYear1", "Resected bowel cancer, this is the 1-year colonoscopy")}</select></label>
    </section>
    <section class="sec"><h3>Family history and syndromes</h3>
      <label class="field"><span>Closest match</span><select name="family">${Object.keys(L.FAMILY).map((k) => opt(k, L.FAMILY[k].label)).join("")}</select></label>
      ${tick("sy_lynch", "Lynch syndrome", false)}${tick("sy_fap", "Familial adenomatous polyposis (FAP)", false)}${tick("sy_map", "MUTYH polyposis", false)}${tick("sy_sps", "Serrated polyposis syndrome", false)}${tick("sy_young", "Personal history of bowel cancer under 50", false)}
    </section></div>
  </form>
  <div class="results" id="p-results" aria-live="polite"></div></div>`;

  const form = document.getElementById("p-form"), out = document.getElementById("p-results");
  let last = null;

  function read() {
    const f = form.elements;
    const n = (k) => (f[k].value === "" ? null : Math.max(0, Math.floor(Number(f[k].value))));
    const polyps = {};
    POLYPS.forEach(([, rows]) => rows.forEach(([id]) => (polyps[id] = n(id) || 0)));
    const comorbid = {};
    L.COMORBIDITIES.forEach((c) => (comorbid[c.id] = f["co_" + c.id].checked));
    return { age: n("age"), cfs: n("cfs"), comorbid, stage: f.stage.value, prior: f.prior.value, prep: f.prep.checked, caecum: f.caecum.checked, complete: f.complete.checked,
      polyps, lifetime: n("lifetime"), large: f.large.value, unclear: f.unclear.checked, cancer: f.cancer.value, family: f.family.value,
      syn: { lynch: f.sy_lynch.checked, fap: f.sy_fap.checked, map: f.sy_map.checked, sps: f.sy_sps.checked, young: f.sy_young.checked } };
  }

  /* The ruler uses a stretched scale so that months and years both fit */
  const pos = (years) => Math.sqrt(Math.min(years, 10) / 10) * 100;
  const lane = (name, c) => `<div class="lane"><b>${name}</b><div class="track">${c.marks.length
    ? c.marks.map((m) => `<i style="left:${pos(m.lo)}%;width:calc(${pos(m.hi) - pos(m.lo)}% + 16px)"></i>`).join("")
    : `<em>${c.headline}</em>`}</div></div>`;
  const gcard = (name, c) => `<article class="gcard"><h3>${name}</h3><p class="big">${c.headline}</p><ol>${c.steps.map((s) => `<li>${s}</li>`).join("")}</ol><p class="why">${c.why}</p>${c.note ? `<p class="why">${c.note}</p>` : ""}</article>`;

  function render() {
    const i = read(), r = L.evaluate(i);
    document.getElementById("p-prior").hidden = i.stage === "baseline";
    form.querySelectorAll(".step").forEach((s) => s.classList.toggle("on", Number(s.querySelector("input").value) > 0));
    document.getElementById("p-ch").textContent = i.age ? "Score " + L.charlson(i.age, i.comorbid).total : "Age needed";
    document.getElementById("p-copy").disabled = !r.ready;
    last = r.ready ? { i, r } : null;
    if (!r.ready) {
      out.innerHTML = `<div class="wait"><ul>${r.errors.map((e) => `<li>${e}</li>`).join("")}</ul></div>`;
      window.App && App.peek("polyp", r.errors[0]);
      return;
    }
    const c = r.cards, ticks = [[0, "Now"], [0.5, "6 m"], [1, "1 y"], [3, "3 y"], [5, "5 y"], [10, "10 y"]];
    const life = r.life.years ? "about " + r.life.years + " years" : "not modelled below a score of 3";
    out.innerHTML = `<div class="${r.hereditary ? "ref-only" : ""}">
      <section class="verdict"><h3>${r.verdict}</h3>${r.verdictText ? `<p>${r.verdictText}</p>` : ""}
        <div class="ruler" aria-hidden="true">${lane("BSG", c.bsg)}${lane("ESGE", c.esge)}${lane("USMSTF", c.usmstf)}
        <div class="axis"><span></span><div>${ticks.map(([y, t]) => `<span style="left:${pos(y)}%">${t}</span>`).join("")}</div></div></div></section>
      ${r.flags.map((f) => `<section class="flag ${f.level}"><h4>${f.title}</h4><p>${f.text}</p></section>`).join("")}
      <div class="cards">${gcard("BSG/ACPGBI/PHE 2020", c.bsg)}${gcard("ESGE 2020", c.esge)}${gcard("USMSTF 2020", c.usmstf)}</div>
      <section class="box"><h3>Family history</h3><p class="hint">${r.family.label}</p><dl><dt>UK</dt><dd>${r.family.uk}</dd><dt>US</dt><dd>${r.family.us}</dd></dl></section>
      <section class="box"><h3>Life expectancy</h3><dl><dt>Charlson</dt><dd>${r.charlson.total} (${r.charlson.agePoints} for age, ${r.charlson.comorbidPoints} for comorbidity)</dd><dt>Modelled mean</dt><dd>${life}</dd><dt>Frailty</dt><dd>${i.cfs ? "Clinical Frailty Scale " + i.cfs : "Not recorded"}</dd></dl></section>
      <section class="box notes"><h3>Limits</h3>
        <p>Assumes final histology and a good-quality baseline examination. Does not cover inflammatory bowel disease.</p>
        <p>Author additions, not guideline text: Clinical Frailty Scale 7 to 9 counts as limited life expectancy; a Charlson score of 3 counts as borderline and 4 or more as limited; USMSTF second surveillance is simplified. [V] means verify against the primary source.</p></section></div>`;
    const short = (k) => ({ none: "none", stop: "stop", site: "site check", repeat: "repeat", mdt: "MDT", individual: "individual" }[k.kind] || k.headline.replace("Within ", "").replace("Consider ", "").replace(/ years?/, "y"));
    window.App && App.peek("polyp", `BSG ${short(c.bsg)}, ESGE ${short(c.esge)}, US ${short(c.usmstf)}${r.flags.some((f) => f.level === "red") ? ". Red flag" : ""}`);
  }

  form.addEventListener("input", render);
  form.addEventListener("click", function (e) {
    const b = e.target.closest("[data-step]"); if (!b) return;
    const inp = form.elements[b.dataset.for];
    inp.value = Math.max(0, (Number(inp.value) || 0) + Number(b.dataset.step)); render();
  });
  form.addEventListener("focusin", (e) => { if (e.target.matches(".step input")) e.target.select(); });
  document.getElementById("p-reset").addEventListener("click", function () { form.reset(); render(); window.scrollTo(0, 0); });
  document.getElementById("p-copy").addEventListener("click", () => last && ReportPage.open("polyp", last));
  window.PolypPage = { render };
})();
