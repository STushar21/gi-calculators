/* ============================================================
   SHARED PAGE BUILDER for tabs made of several small tools (IBD, Dysphagia, IDA fast track).
   Each tool is described in ibd-page.js or dysphagia-page.js as a list of
   fields and a view() that turns the answers into a result.
   Nothing entered is saved or sent anywhere.
   ============================================================ */
window.ToolPage = (function () {
  "use strict";
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const opt = (v, t, on) => `<option value="${esc(v)}"${on ? " selected" : ""}>${esc(t)}</option>`;

  /* ---- one field ---- */
  function field(f, uid) {
    const id = uid + "-" + (f.name || f.title || "").replace(/\W/g, "");
    const hint = f.hint ? `<small class="fhint">${esc(f.hint)}</small>` : "";
    const wrap = (inner) => `<div class="fld" data-f="${esc(f.name || "")}">${inner}</div>`;
    if (f.type === "sec") return `</section><section class="sec${f.split ? " split" : ""}">${f.title ? `<h3>${esc(f.title)}</h3>` : ""}${f.hint ? `<p class="hint">${esc(f.hint)}</p>` : ""}`;
    if (f.type === "html") return wrap(f.html);
    if (f.type === "select") return wrap(`<label class="field"><span>${esc(f.label)}${hint}</span><select name="${f.name}">${opt("", f.placeholder || "Choose")}${f.options.map((o) => (Array.isArray(o) ? opt(o[0], o[1]) : opt(o, o))).join("")}</select></label>`);
    if (f.type === "number") return wrap(`<label class="field"><span>${esc(f.label)}${hint}</span><input type="number" name="${f.name}" inputmode="decimal" min="${f.min ?? ""}" max="${f.max ?? ""}" step="${f.step || "any"}"></label>`);
    if (f.type === "choice") return wrap(`<div class="field" role="radiogroup" aria-labelledby="${id}"><span id="${id}">${esc(f.label)}${hint}</span><div class="seg${f.options.length > 3 || f.stack ? " stack" : ""}">${f.options.map((o) => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<label><input type="radio" name="${f.name}" value="${esc(v)}"><span>${esc(t)}</span></label>`; }).join("")}</div></div>`);
    if (f.type === "ticks") return wrap(f.items.map((it) => `<label class="tick"><input type="checkbox" name="${f.name}.${it[0]}"><span>${esc(it[1])}${it[2] && f.showMeaning ? `<small>${esc(it[2])}</small>` : ""}</span></label>`).join(""));
    if (f.type === "custom") return wrap(f.html());
    return "";
  }

  /* ---- reading the form: same shape every time ---- */
  function read(form) {
    const v = {};
    Array.from(form.elements).forEach((el) => {
      if (!el.name) return;
      const path = el.name.split("."), put = (val) => { if (path.length === 2) { v[path[0]] = v[path[0]] || {}; v[path[0]][path[1]] = val; } else v[path[0]] = val; };
      if (el.type === "checkbox") put(el.checked);
      else if (el.type === "radio") { if (el.checked) put(el.value); else if (!(path.length === 2 ? (v[path[0]] || {})[path[1]] : v[path[0]])) put(""); }
      else if (el.type === "number") put(el.value === "" ? null : Number(el.value));
      else put(el.value);
    });
    return v;
  }

  /* The inputs as label and answer pairs, for the report */
  function answers(tool, v) {
    const out = [];
    tool.fields.forEach((f) => {
      if (f.when && !f.when(v)) return;
      if (f.type === "select" || f.type === "choice") { if (v[f.name]) { const o = f.options.find((x) => (Array.isArray(x) ? x[0] : x) === v[f.name]); out.push([f.short || f.label, Array.isArray(o) ? o[1] : v[f.name]]); } }
      else if (f.type === "number") { if (v[f.name] !== null && v[f.name] !== undefined) out.push([f.short || f.label, v[f.name] + (f.unit ? " " + f.unit : "")]); }
      else if (f.type === "ticks") { const on = f.items.filter((it) => v[f.name] && v[f.name][it[0]]).map((it) => it[1]); if (on.length || f.always) out.push([f.short || "Ticked", on.length ? on.join("; ") : "None"]); }
      else if (f.type === "custom" && f.answers) out.push.apply(out, f.answers(v));
    });
    return out;
  }

  const TONES = { red: "Act", amber: "Review", green: "On target", teal: "" };
  function results(r) {
    if (!r.ready) return `<div class="wait"><ul>${r.errors.map((e) => `<li>${esc(e)}</li>`).join("")}</ul></div>`;
    return `<section class="verdict tone-${r.tone || "teal"}"><h3>${esc(r.headline)}</h3>${r.sub ? `<p>${esc(r.sub)}</p>` : ""}${r.extra || ""}</section>
      ${(r.flags || []).map((f) => `<section class="flag ${f.tone || "amber"}"><h4>${esc(f.title)}</h4><p>${esc(f.text)}</p></section>`).join("")}
      ${r.rows && r.rows.length ? `<section class="box"><h3>${esc(r.rowsTitle || "Result")}</h3><dl class="out">${r.rows.map((x) => `<dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd>`).join("")}</dl></section>` : ""}
      ${(r.lists || []).map((l) => `<section class="box"><h3>${esc(l.title)}</h3><ul class="plist">${l.items.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></section>`).join("")}
      ${r.html || ""}`;
  }
  const table = (head, rows, min) => `<div class="wide" tabindex="0"><table style="min-width:${min || 640}px"><thead><tr>${head.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, n) => (n ? `<td>${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`)).join("")}</tr>`).join("")}</tbody></table></div>`;

  /* ---- a whole tab ---- */
  function mount(cfg) {
    const page = document.getElementById("page-" + cfg.id);
    const views = cfg.tools.map((t) => [t.id, t.tab]);
    page.innerHTML = `<div class="subtabs" role="tablist" aria-label="${esc(cfg.title)}">${views.map(([id, t], n) => `<button type="button" role="tab" id="${cfg.id}-t-${id}" aria-controls="${cfg.id}-v-${id}" data-view="${id}" aria-selected="${!n}">${esc(t)}</button>`).join("")}</div>
      ${cfg.tools.map((t, n) => `<div id="${cfg.id}-v-${t.id}" role="tabpanel" aria-labelledby="${cfg.id}-t-${t.id}"${n ? " hidden" : ""}>${t.reference ? `<div class="head"><div><h2>${esc(t.title)}</h2>${t.intro ? `<p class="lede">${esc(t.intro)}</p>` : ""}</div></div><div class="refbody">${t.reference(table)}</div>` : `
        <div class="head"><div><h2>${esc(t.title)}</h2>${t.intro ? `<p class="lede">${esc(t.intro)}</p>` : ""}</div><div class="acts">${t.examples ? `<div class="exmenu"><button class="btn" type="button" data-act="example" aria-expanded="false" aria-controls="${cfg.id}-ex-${t.id}">Load example</button><div class="exlist" id="${cfg.id}-ex-${t.id}" hidden>${t.examples.map((x, n) => `<button type="button" data-ex="${n}"><b>${esc(x.label)}</b><small>${esc(x.what)}</small></button>`).join("")}</div></div>` : ""}<button class="btn" type="button" data-act="reset">Start again</button><button class="btn main" type="button" data-act="report" disabled>Create report</button></div></div>
        <div class="cols"><form class="form" autocomplete="off" onsubmit="return false"><section class="sec">${t.fields.map((f) => field(f, cfg.id + "-" + t.id)).join("")}</section></form><div class="results" aria-live="polite"></div></div>
`}</div>`).join("")}`;
    page.querySelectorAll(".sec").forEach((s) => { if (!s.textContent.trim() && !s.querySelector("input,select")) s.remove(); });
    /* Two form panels on a wide screen: split the sections so the two columns are about the same length */
    page.querySelectorAll(".cols > .form").forEach((f) => {
      const secs = Array.from(f.children).filter((x) => x.matches("section"));
      const a = document.createElement("div"), b = document.createElement("div"); a.className = b.className = "fcol";
      if (secs.length < 2) { secs.forEach((s) => a.appendChild(s)); f.appendChild(a); f.parentNode.classList.add("one"); return; }
      const w = secs.map((s) => s.querySelectorAll(".field, .tick, tr").length + 1), total = w.reduce((x, y) => x + y, 0);
      const at = secs.findIndex((s) => s.classList.contains("split"));   /* a section marked split: true starts the second panel */
      let run = 0; secs.forEach((s, k) => { (at > 0 ? k >= at : run >= total / 2 - w[k] / 3) ? b.appendChild(s) : a.appendChild(s); run += w[k]; });
      if (!b.children.length) b.appendChild(a.lastElementChild);
      f.appendChild(a); f.appendChild(b);
    });

    let view = cfg.tools[0].id;
    const last = {};
    function render(t) {
      const box = document.getElementById(cfg.id + "-v-" + t.id); if (t.reference) return;
      const form = box.querySelector("form"), v = read(form);
      t.fields.forEach((f) => { if (f.when && f.name !== undefined) { const el = form.querySelector(`.fld[data-f="${f.name}"]`); if (el) el.hidden = !f.when(v); } });
      form.querySelectorAll(".sec").forEach((s) => (s.hidden = !Array.from(s.querySelectorAll(".fld")).some((x) => !x.hidden) && !!s.querySelector(".fld")));
      /* On a wide screen, a form panel with nothing left to show is hidden and the result takes its space */
      const fc = Array.from(form.querySelectorAll(".fcol"));
      if (fc.length === 2) { fc.forEach((c) => (c.hidden = !c.querySelector(".sec:not([hidden])"))); form.parentNode.classList.toggle("one", fc.some((c) => c.hidden)); }
      const r = t.view(v);
      box.querySelector(".results").innerHTML = results(r) + (t.limits ? `<section class="box notes limits"><h3>Limits</h3>${t.limits.map((p) => `<p>${esc(p)}</p>`).join("")}</section>` : "");
      box.querySelector("[data-act=report]").disabled = !r.ready;
      last[t.id] = r.ready ? { v, r } : null;
      if (view === t.id && window.App) App.peek(cfg.id, r.ready ? r.headline : r.errors[0]);
    }
    function show(id) {
      view = id;
      cfg.tools.forEach((t) => { document.getElementById(cfg.id + "-v-" + t.id).hidden = t.id !== id; document.getElementById(cfg.id + "-t-" + t.id).setAttribute("aria-selected", t.id === id); });
      const t = cfg.tools.find((x) => x.id === id);
      if (t.reference) { if (window.App) App.peek(cfg.id, ""); } else render(t);
    }
    page.querySelector(".subtabs").addEventListener("click", (e) => { const b = e.target.closest("[data-view]"); if (b) { show(b.dataset.view); b.scrollIntoView({ block: "nearest", inline: "nearest" }); } });
    cfg.tools.forEach((t) => {
      if (t.reference) return;
      const box = document.getElementById(cfg.id + "-v-" + t.id);
      box.querySelector("form").addEventListener("input", () => render(t));
      box.querySelector("[data-act=reset]").addEventListener("click", () => { box.querySelector("form").reset(); render(t); window.scrollTo(0, 0); });
      if (t.examples) {
        const btn = box.querySelector("[data-act=example]"), list = btn.nextElementSibling, form = box.querySelector("form");
        const menu = (open) => { list.hidden = !open; btn.setAttribute("aria-expanded", open); if (open) list.querySelector("button").focus(); };
        btn.addEventListener("click", () => menu(list.hidden));
        list.addEventListener("click", (e) => {
          const b = e.target.closest("[data-ex]"); if (!b) return;
          const x = t.examples[Number(b.dataset.ex)], kept = (t.keep || []).map((k) => [k, form.elements[k] && form.elements[k].value]); form.reset(); kept.forEach((k) => { if (k[1]) form.elements[k[0]].value = k[1]; });   /* t.keep: answers a loaded example leaves alone */
          Object.keys(x.values).forEach((k) => { const el = form.elements[k]; if (!el) return; if (el.type === "checkbox") el.checked = !!x.values[k]; else el.value = x.values[k]; });
          menu(false); btn.focus(); render(t); if (window.App) App.toast(x.label + " example loaded. Not a real patient.");
        });
        document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !list.hidden) { menu(false); btn.focus(); } });
        document.addEventListener("click", (e) => { if (!list.hidden && !e.target.closest(".exmenu")) menu(false); });
      }
      box.querySelector("[data-act=report]").addEventListener("click", () => {
        const x = last[t.id]; if (!x) return;
        ReportPage.open("tool", { file: cfg.file + " " + t.tab.toLowerCase(), title: (x.r.report && x.r.report.title) || t.reportTitle || t.title + " report", date: t.dateLabel || "Date", inputs: answers(t, x.v), r: x.r, footnote: cfg.footnote });
      });
      render(t);
    });
    show(view);
    /* Redraw the reference tabs, for when their content depends on settings */
    const refresh = () => cfg.tools.forEach((t) => { if (t.reference && !t.keep) document.getElementById(cfg.id + "-v-" + t.id).querySelector(".refbody").innerHTML = t.reference(table); });
    const api = { render: () => cfg.tools.forEach(render), refresh };
    if (cfg.after) cfg.after(page, api);
    return api;
  }
  return { mount, read, answers, esc, table };
})();
