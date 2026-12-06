// Guided steps: one task on each screen, with Back and Next. Also the cleaner look.
// Rough minimum quantities per square metre of floor (lower end of common Indian thumb rules, one floor).
// Change these numbers if your engineer gives different ones.
const PER_M2 = { "Cement":4.3, "Steel reinforcement bars":32, "Sand":0.24, "Coarse aggregate":0.3, "Bricks":54, "Paint":1.6, "Floor tiles":1 };
// other materials that can be used instead, and how much one unit of each counts for
const INSTEAD = { "Sand":{ "M-sand":1 }, "Bricks":{ "Fly ash bricks":1, "AAC blocks":4.2, "Concrete blocks":4.2, "Solid blocks":4.2, "Hollow blocks":4.2 },
  "Floor tiles":{ "Granite":1, "Marble":1, "Kota stone":1, "Wooden flooring":1, "Vinyl flooring":1 } };
function shortages(p) {
  const area = p.length * p.width, temple = p.type === 4, short = [];
  for (const m of DEFAULTS[p.type]) {
    const have = (p.qty[m] || 0) + Object.entries(INSTEAD[m] || {}).reduce((sum, [other, f]) => sum + (p.qty[other] || 0) * f, 0);
    // materials without a thumb rule (and temples) only need to be present
    const need = !temple && PER_M2[m] ? Math.ceil(PER_M2[m] * area) : 0;
    if (need ? have < need : !have) short.push({ m, need, have:Math.round(have * 100) / 100 });
  }
  return short;
}

(() => {
  const css = document.createElement("style");
  css.textContent = `
    [hidden] { display:none !important; }
    body { background:#f5f3ee; background-image:none; }
    header { border-bottom:3px solid var(--gold); position:sticky; top:0; z-index:5; flex-wrap:wrap; }
    main { max-width:900px; margin:24px auto 90px; }
    .card { border:1px solid #e2ddd0; border-radius:14px; box-shadow:0 6px 24px rgba(20,40,75,.08); }
    button { border-radius:8px; }
    .steps { display:flex; gap:6px; margin:0 0 20px; padding:0; list-style:none; }
    .steps li { flex:1; border-top:5px solid #ddd6c5; padding-top:6px; font-size:12px; color:#8a826f; }
    .steps li.done { border-color:var(--gold); color:var(--ink); cursor:pointer; }
    .steps li.now { border-color:var(--clay); color:var(--ink); font-weight:600; }
    .nav { position:sticky; bottom:0; display:flex; justify-content:space-between; gap:10px; background:#fffdf7; border-top:1px solid #e2ddd0; padding:12px 90px 12px 0; margin-top:20px; z-index:4; }
    .nav button { margin:0; }`;
  document.head.appendChild(css);

  const NAMES = { en:["Blueprint","Materials","Material list","3D design","Interiors","Finish"],
    hi:["नक्शा","सामग्री","सामग्री सूची","3D डिज़ाइन","आंतरिक सज्जा","समाप्त"], kn:["ನಕ್ಷೆ","ಸಾಮಗ್ರಿ","ಸಾಮಗ್ರಿ ಪಟ್ಟಿ","3D ವಿನ್ಯಾಸ","ಒಳಾಂಗಣ","ಮುಕ್ತಾಯ"] };
  const NAV = { en:["← Back","Next →","Home","Finish ✓"], hi:["← वापस","आगे →","होम","समाप्त ✓"], kn:["← ಹಿಂದೆ","ಮುಂದೆ →","ಮುಖಪುಟ","ಮುಗಿಸಿ ✓"] };
  const full = project;   // the old long page, used as the source for each step

  function wizard(i) {
    const p = data.projects[i], step = p.step || 0, lang = data.lang || "en", names = NAMES[lang], nav = NAV[lang];
    const go = n => { p.step = n; save(); wizard(i); scrollTo(0, 0); };
    full(i);
    const buttons = $("p3d").parentNode;
    if (step < 2) {
      // keep only the blueprint part or only the materials part
      const all = [...screen.children], start = all.findIndex(x => x.tagName === "H2" && x.textContent === t().allMat);
      all.forEach((x, k) => { if (k && (step === 0 ? k >= start : k < start)) x.hidden = true; });
      buttons.hidden = true; $("back").hidden = true; $("ok").hidden = true;
      if (step === 1) { showMinimums(p); tidyMaterials(p); }
    } else if (step === 2) {
      screen.innerHTML = `<h2>${safe(p.name)}</h2><h2>${t().final}</h2>${p.belowMin ? '<p class="error">⚠️ This list is below the rough minimum quantities.</p>' : ""}
        <table><tr><th>${t().item}</th><th>${t().qty}</th><th>${t().unit}</th></tr>${(p.confirmed || []).map(([m, q]) => `<tr><td>${safe(m)}</td><td>${q}</td><td>${unitFor(m)}</td></tr>`).join("")}</table>
        ${p.confirmed && p.confirmed.length ? '<button type="button" class="alt" id="dl">Download list</button>' : `<p class="error">${t().none}</p>`}`;
      if ($("dl")) $("dl").onclick = () => {
        const cell = v => { v = String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
        const csv = [[t().item, t().qty, t().unit], ...p.confirmed.map(([m, q]) => [m, q, unitFor(m)])].map(r => r.map(cell).join(",")).join("\r\n");
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type:"text/csv" })); a.download = "materials.csv"; a.click();
      };
    } else if (step === 3) {
      $("p3d").click();
      screen.insertAdjacentHTML("beforeend", '<p>Want to design walls, arches or jalis yourself? This is optional.</p><button type="button" class="alt" id="openStudio">Open 3D Studio</button>');
      $("openStudio").onclick = () => {
        full(i); $("pStudio").click(); $("sBack").hidden = true;
        screen.insertAdjacentHTML("beforeend", '<div class="nav"><button type="button" id="done">Done with Studio ✓</button></div>');
        $("done").onclick = () => go(3);
      };
    } else if (step === 4) $("pIn").click();
    else {
      screen.innerHTML = `<h2>🎉 ${safe(p.name)} is saved</h2><p>${t().types[p.type]}: ${p.length} × ${p.width} m, ${(p.length * p.width).toFixed(2)} m²</p>
        <p>Materials in your list: <b>${(p.confirmed || []).length}</b></p><p class="note">${t().outline}</p>
        <button type="button" class="alt" id="rate">Rate and suggest</button>`;
      $("rate").onclick = () => { review(); scrollTo(0, 0); };
    }
    if ($("xBack")) $("xBack").hidden = true;
    screen.insertAdjacentHTML("afterbegin", `<ol class="steps">${names.map((n, k) => `<li class="${k === step ? "now" : k < step ? "done" : ""}" data-step="${k}">${k + 1}. ${n}</li>`).join("")}</ol>`);
    screen.insertAdjacentHTML("beforeend", `<div class="nav"><button type="button" class="alt" id="prev">${step ? nav[0] : nav[2]}</button><button type="button" id="next">${step === 5 ? nav[2] : step === 4 ? nav[3] : nav[1]}</button></div>`);
    screen.querySelectorAll(".steps .done").forEach(li => li.onclick = () => go(+li.dataset.step));
    $("prev").onclick = () => step ? go(step - 1) : show(dashboard);
    $("next").onclick = () => {
      if (step === 5) return show(dashboard);
      if (step === 1) {
        const short = shortages(p);
        if (short.length) {
          delete p.confirmed; save();
          $("final").hidden = false;
          $("final").innerHTML = `<div role="alert" style="border:2px solid #a11212;border-radius:8px;padding:12px;margin-top:14px">
            <p class="error">Not enough materials for ${(p.length * p.width).toFixed(2)} m². Please add:</p>
            <table><tr><th>${t().item}</th><th>Needed</th><th>You have</th><th>Short by</th></tr>${short.map(x => `<tr><td>${safe(x.m)}</td>
            <td>${x.need ? x.need + " " + unitFor(x.m) : "add it"}</td><td>${x.have}</td><td><b>${x.need ? Math.ceil(x.need - x.have) + " " + unitFor(x.m) : "missing"}</b></td></tr>`).join("")}</table>
            <p class="note">Rough planning minimums for one floor, not an exact estimate. An engineer must confirm the real quantities.</p>
            <button type="button" id="anyway">⚠️ Continue with these materials</button><p class="error" id="anywayMsg"></p></div>`;
          $("anyway").onclick = () => {
            const chosen = Object.entries(p.qty).filter(([, q]) => q > 0);
            if (!chosen.length) return $("anywayMsg").textContent = t().none;
            p.confirmed = chosen; p.belowMin = true;
            log("evConfirm", `${p.name} (below minimum): ${chosen.map(([m, q]) => `${m} ${q} ${unitFor(m)}`).join(", ")}`);
            go(2);
          };
          $("final").scrollIntoView();
          return;
        }
        p.belowMin = false;
        $("ok").click();
      }
      go(step + 1);
    };
  }

  function showMinimums(p) {
    const rows = {};
    screen.querySelectorAll(".row").forEach(r => {
      const input = r.querySelector("input"), m = input && input.getAttribute("aria-label").replace(t().qty + " ", "");
      if (!m || !DEFAULTS[p.type].includes(m)) return;
      const need = p.type !== 4 && PER_M2[m] ? Math.ceil(PER_M2[m] * p.length * p.width) : 0;
      r.querySelector("span").insertAdjacentHTML("beforeend", `<br><small>Minimum: ${need ? need + " " + unitFor(m) : "add at least some"}</small> <small class="error"></small>`);
      rows[m] = r.querySelector(".error");
    });
    const refresh = () => {
      const short = shortages(p);
      for (const m in rows) {
        const s = short.find(x => x.m === m);
        rows[m].textContent = s ? (s.need ? `⚠ Short by ${Math.ceil(s.need - s.have)}` : "⚠ Missing") : "✓";
        rows[m].style.color = s ? "" : "#2e7d32";
      }
    };
    screen.querySelectorAll(".row input, .row button").forEach(x => { x.addEventListener("input", refresh); x.addEventListener("change", refresh); x.addEventListener("click", refresh); });
    refresh();
  }

  // suggested materials first, everything else folded away, with a search box
  function tidyMaterials(p) {
    const rows = [...screen.querySelectorAll(".row")];
    const extra = rows.filter(r => !r.querySelector(".tag") && !(+r.querySelector("input").value));
    rows[0].insertAdjacentHTML("beforebegin", '<label for="find">Search materials</label><input id="find" placeholder="Example: tiles">');
    extra[0] && extra[0].insertAdjacentHTML("beforebegin", `<details id="rest"><summary><b>Show more materials (${extra.length})</b></summary></details>`);
    extra.forEach(r => $("rest").appendChild(r));
    $("find").oninput = () => {
      const q = $("find").value.trim().toLowerCase();
      rows.forEach(r => r.hidden = !r.querySelector("span").textContent.toLowerCase().includes(q));
      if ($("rest")) $("rest").open = !!q;
    };
  }
  project = wizard;

  // a new project goes straight to step 1
  const oldNew = newProject;
  newProject = () => {
    oldNew();
    const form = $("f"), submit = form.onsubmit;
    form.querySelector("button").textContent = NAV[data.lang || "en"][1];
    form.onsubmit = e => {
      const before = data.projects.length;
      submit(e);
      if (data.projects.length > before) { wizard(before); scrollTo(0, 0); }
    };
  };
})();
