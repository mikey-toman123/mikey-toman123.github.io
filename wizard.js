// Guided steps: one task on each screen, with Back and Next. Also the cleaner look.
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
      if (step === 1) tidyMaterials(p);
    } else if (step === 2) {
      screen.innerHTML = `<h2>${safe(p.name)}</h2><h2>${t().final}</h2>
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
      if (step === 1) { $("ok").click(); if (!p.confirmed.length) { $("final").hidden = false; return; } }
      go(step + 1);
    };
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
