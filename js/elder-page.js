/* ENDOSCOPY AT 75 AND OVER: what you see on the page. The rules are in elder-logic.js */
(function () {
  "use strict";
  const L = window.ElderLogic, page = document.getElementById("page-elder");
  const opt = (v, t) => `<option value="${v}">${t}</option>`;
  const tick = (name, o, pts) => `<label class="tick"><input type="checkbox" name="${name}"><span>${o.label}${o.hint ? `<small>${o.hint}</small>` : ""}</span>${pts ? `<span class="pts">${pts}</span>` : ""}</label>`;
  const VIEWS = [["decide", "Make a decision"], ["matrix", "Matrix"], ["guide", "Scoring guide"]];

  page.innerHTML = `
  <div class="subtabs" role="tablist" aria-label="Endoscopy at 75 and over">${VIEWS.map(([id, t], n) => `<button type="button" role="tab" id="et-${id}" aria-controls="ev-${id}" data-view="${id}" aria-selected="${!n}">${t}</button>`).join("")}</div>
  <div id="ev-decide" role="tabpanel" aria-labelledby="et-decide">
    <div class="head"><div><h2>Endoscopy at 75 and over</h2></div><div class="acts"><button class="btn" type="button" id="e-reset">Start again</button><button class="btn" type="button" id="e-audit" disabled>Copy audit row</button><button class="btn main" type="button" id="e-report" disabled>Create report</button></div></div>
    <div class="cols"><form class="form" id="e-form" autocomplete="off" onsubmit="return false"><div class="fcol">
      <section class="sec"><h3>Indication and wishes</h3>
        <label class="field"><span>Indication</span><select name="tier">${opt("", "Choose")}${[1, 2, 3, 4].map((n) => opt(n, L.TIERS[n].label)).join("")}</select></label><p class="hint" id="e-tier" style="margin:6px 0 0"></p>
        <label class="field" style="margin-top:12px"><span>Capacity and wishes</span><select name="wishes">${opt("", "Choose")}${Object.keys(L.WISHES).map((k) => opt(k, L.WISHES[k])).join("")}</select></label></section>
      <section class="sec"><h3>Frailty</h3>
        <label class="field"><span>Clinical Frailty Scale, usual state 2 weeks before this illness</span><select name="cfs">${opt("", "Choose")}${L.CFS.map((t, n) => opt(n + 1, n + 1 + ", " + t)).join("")}</select></label>
        <label class="field"><span>Age (recorded only, never changes the result)</span><input type="number" name="age" inputmode="numeric" min="18" max="120"></label></section>
      <section class="sec"><h3>Comorbidity flags</h3><p class="hint">Two or more move the class one worse.</p>${L.FLAGS.map((f) => tick("fl_" + f.id, f)).join("")}</section>
      </div><div class="fcol"><section class="sec"><details><summary><h3>Charlson score</h3><span class="sumval" id="e-ch">Optional, 0</span></summary><p class="hint">Comorbidity only, with no age points. A score of 3 or more also moves the class one worse, but the shift is applied once.</p>${L.CHARLSON.map((c) => tick("ch_" + c.id, c, c.points)).join("")}</details></section>
      <section class="sec"><h3>Planned procedure</h3>
        <label class="field"><span>Procedure</span><select name="procedure">${opt("", "Choose")}${Object.keys(L.PROCEDURES).map((k) => opt(k, L.PROCEDURES[k].label)).join("")}</select></label>
        <div id="e-poly" hidden>${tick("polypectomy", { label: "Polypectomy of a known polyp" })}<div id="e-smsa" hidden><p class="hint" style="margin-top:6px">SMSA: complete all four.</p><div class="grid2">${Object.keys(L.SMSA).map((k) => `<label class="field"><span>${L.SMSA[k].label}</span><select name="sm_${k}">${opt("", "Choose")}${L.SMSA[k].options.map((o) => opt(o[0], `${o[1]} (${o[2]})`)).join("")}</select></label>`).join("")}</div><p class="hint" id="e-score" style="margin:10px 0 0"></p></div></div>
        <label class="field" id="e-ercp" hidden><span>ASGE complexity grade</span><select name="ercp">${opt("", "Not graded")}${[1, 2, 3, 4].map((n) => opt(n, "Grade " + n)).join("")}</select></label></section>
      <section class="sec"><h3>Other factors</h3><p class="hint">These change how and when to scope, not whether.</p>${L.OVERLAYS.map((o) => tick("ov_" + o.id, o)).join("")}</section>
    </div></form><div class="results" id="e-results" aria-live="polite"></div></div></div>
  <div id="ev-matrix" role="tabpanel" aria-labelledby="et-matrix" hidden></div>
  <div id="ev-guide" role="tabpanel" aria-labelledby="et-guide" hidden></div>`;

  const $ = (id) => document.getElementById(id), form = $("e-form"), out = $("e-results");
  let last = null, view = "decide";

  function read() {
    const f = form.elements, n = (k) => (f[k].value === "" ? null : Number(f[k].value)), set = (list, pre) => list.reduce((o, x) => ((o[x.id] = f[pre + x.id].checked), o), {});
    return { tier: n("tier"), wishes: f.wishes.value, cfs: n("cfs"), age: n("age"), flags: set(L.FLAGS, "fl_"), charlson: set(L.CHARLSON, "ch_"), procedure: f.procedure.value, polypectomy: f.polypectomy.checked,
      smsa: Object.keys(L.SMSA).reduce((o, k) => ((o[k] = f["sm_" + k].value), o), {}), ercp: n("ercp"), overlays: set(L.OVERLAYS, "ov_") };
  }
  /* The matrix with this patient's path from base class to final class */
  function grid(i, r) {
    const tiers = ["Urgent", "Major symptom", "No alarm", "Surveillance"], on = r && r.complete;
    return `<table class="mx"><thead><tr><th scope="col">Class</th>${tiers.map((t, n) => `<th scope="col"${on && i.tier === n + 1 ? ' class="col"' : ""}>${t}</th>`).join("")}</tr></thead><tbody>${L.MATRIX.map((row, a) => `<tr${on && a === r.final ? ' class="row"' : ""}><th scope="row">${L.CLASS[a]}${on && r.base !== r.final && a === r.base ? "<small>start</small>" : on && a === r.final ? `<small>${r.base === r.final ? "patient" : "final"}</small>` : ""}</th>${row.map((k, n) => `<td class="t-${L.OUTCOMES[k].tone}${on && a === r.final && i.tier === n + 1 ? " hit" : ""}">${L.OUTCOMES[k].short}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  }
  const classOf = (n) => `Class ${L.CLASS[n]}`;

  function render() {
    const i = read(), r = L.evaluate(i), p = L.PROCEDURES[i.procedure];
    $("e-tier").textContent = i.tier ? L.TIERS[i.tier].hint : ""; $("e-ch").textContent = (L.charlson(i.charlson) ? "Score " : "Optional, ") + L.charlson(i.charlson);
    $("e-poly").hidden = !(p && p.poly); $("e-smsa").hidden = !i.polypectomy; $("e-ercp").hidden = !(p && p.ercp);
    const sm = L.smsa(i.smsa); $("e-score").textContent = sm.complete ? `Score ${sm.score}, level ${sm.level}.` : "";
    $("e-report").disabled = $("e-audit").disabled = !r.ready; last = r.ready ? { i, r } : null;
    if (!r.ready) { out.innerHTML = `<div class="wait"><ul>${r.errors.map((e) => `<li>${e}</li>`).join("")}</ul></div>`; peek(r.errors[0]); return; }
    const step = (t, v, w) => `<tr><td>${t}<small>${w}</small></td><td>${v}</td></tr>`;
    out.innerHTML = `
      <section class="verdict"><h3>${r.outcome.label}</h3><p>${r.outcome.text}</p>${r.complete && !r.stop ? `<div class="mxwrap">${grid(i, r)}</div>` : ""}</section>
      ${r.notes.map((n) => `<section class="flag amber"><h4>${n.title}</h4><p>${n.text}</p></section>`).join("")}
      ${r.complete && !r.stop ? `<section class="box"><h3>How this was reached</h3><table class="crit"><tbody>
        ${step("Frailty", classOf(r.base), `Clinical Frailty Scale ${i.cfs}, ${L.CFS[i.cfs - 1].toLowerCase()}`)}
        ${step("Comorbidity", r.comorbidShift ? (r.afterComorbid > r.base ? "1 worse" : "Already E") : "No change", r.comorbidWhy || `${r.flagList.length} flag${r.flagList.length === 1 ? "" : "s"}, Charlson ${r.charlson}`)}
        ${step("Complexity", r.bandShift ? (r.final > r.afterComorbid ? `${r.final - r.afterComorbid} worse` : "Already E") : "No change", `${L.BANDS[r.band]}: ${r.bandWhy}`)}
        ${step("Final class", classOf(r.final), `Read against tier ${i.tier}, ${L.TIERS[i.tier].label.slice(3).toLowerCase()}`)}</tbody></table></section>` : ""}
      ${r.prompts.length ? `<section class="box"><h3>Prompts</h3><ul class="plist">${r.prompts.map((t) => `<li>${t}</li>`).join("")}</ul></section>` : ""}
      <section class="box notes"><h3>Limits</h3><p>A proposed local framework, not a validated score. It needs local governance approval before routine use. Age alone is never a reason to refuse endoscopy.</p><p>The class thresholds, flags, shifts and matrix are author proposals.</p></section>`;
    peek(r.outcome.label);
  }
  const peek = (t) => window.App && App.peek("elder", view === "decide" ? t : "");
  const table = (head, rows) => `<div class="wide" tabindex="0"><table style="min-width:640px"><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, n) => (n ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join("")}</tr>`).join("")}</tbody></table></div>`;

  function renderRef() {
    $("ev-matrix").innerHTML = `<div class="head"><h2>Decision matrix</h2></div><div class="box narrow" style="margin:0 0 24px">${grid(last ? last.i : {}, last && !last.r.stop ? last.r : null)}</div>
      <div class="narrow"><h3>Classes</h3>${table(["Class", "Starting point"], L.CLASS.map((c, n) => [c, L.CLASS_TEXT[n]]))}</div><h3>What each outcome means</h3>${table(["Outcome", "Meaning"], Object.keys(L.OUTCOMES).map((k) => [L.OUTCOMES[k].label, L.OUTCOMES[k].text]))}`;
    $("ev-guide").innerHTML = `<div class="head"><h2>Scoring guide</h2></div>
      <h3>Complexity bands</h3><p class="hint">The highest of the procedure, the SMSA level and the ERCP grade counts.</p>${table(["Band", "Examples", "Effect on class"], [["Low", "Diagnostic or unsedated OGD, flexible sigmoidoscopy with enema, SMSA level 1", "None"], ["Moderate", "Colonoscopy with prep, therapeutic OGD, dilation, EUS, SMSA level 2", "None"], ["High", "ERCP (ASGE grade 1 to 3), enteroscopy, SMSA level 3", "One worse"], ["Very high", "SMSA level 4, ERCP at ASGE grade 4, colorectal ESD", "Two worse. Expert centre or MDT"]])}
      <h3>SMSA for polypectomy</h3>${table(["Item", "Points"], Object.keys(L.SMSA).map((k) => [L.SMSA[k].label, L.SMSA[k].options.map((o) => `${o[1]} ${o[2]}`).join(", ")]))}
      ${table(["Level", "Score", "Who should resect"], [["1", "4 to 5", "Any endoscopist"], ["2", "6 to 9", "All colonoscopists"], ["3", "10 to 12", "Experienced polypectomist"], ["4", "13 to 17", "Regional or supraregional polypectomist, polyp MDT"]])}
      <div class="box notes narrow"><h3>Check before relying on this</h3><p>SMSA points and levels follow the original 2013 paper (Gupta). Some secondary papers print difficult access as 2 points and level 2 as 6 to 8. Observers often disagree, so have borderline lesions scored at the polyp MDT.</p><p>ASGE grade predicts ERCP success better than harm.</p><p>Charlson is the original 1987 index, comorbidity only. The cut-off of 3 is a proposed local rule.</p></div>`;
  }
  function show(v) {
    view = v; VIEWS.forEach(([id]) => { $("ev-" + id).hidden = id !== v; $("et-" + id).setAttribute("aria-selected", id === v); });
    if (v !== "decide") renderRef(); render();
  }
  page.querySelector(".subtabs").addEventListener("click", (e) => { const b = e.target.closest("[data-view]"); if (b) show(b.dataset.view); });
  form.addEventListener("input", render);
  $("e-reset").addEventListener("click", () => { form.reset(); render(); window.scrollTo(0, 0); });
  $("e-report").addEventListener("click", () => last && ReportPage.open("elder", last));
  $("e-audit").addEventListener("click", () => { if (!last) return; const d = new Date(), m = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getMonth()]; App.copy(L.auditRow(last.i, last.r, `${String(d.getDate()).padStart(2, "0")}-${m}-${d.getFullYear()}`), null, "Copied. Paste into column B of the Audit Log"); });
  window.ElderPage = { render };
})();
