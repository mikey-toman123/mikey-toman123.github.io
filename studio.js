// 3D Studio: drag walls, jalis, arches and more onto a plan and see them in 3D
(() => {
  const el = id => document.getElementById(id);
  // name: [length, thickness, height, height above floor, colour]  (all in metres)
  const PARTS = {
    Wall:[3,.23,3,0,"#c9b28c"], Partition:[2,.1,2.4,0,"#b9c3cf"], Jali:[2,.1,2.4,0,"#b5603c"], Arch:[2,.3,3,0,"#d6bc8a"],
    "Door wall":[2.4,.23,3,0,"#c9b28c"], "Window wall":[2.4,.23,3,0,"#c9b28c"], Column:[.35,.35,3,0,"#a8906a"],
    Beam:[3,.23,.35,2.65,"#8f8a80"], Stairs:[3,1.2,3,0,"#9a9288"], Slab:[3,3,.15,3,"#b8b4ac"] };

  // builds one piece around its own centre, then turns it and moves it into place
  function shape(o, out, W, D) {
    const [, , , up, color] = PARTS[o.type], L = o.l, T = o.t, H = o.h, tmp = [];
    const part = (x, y, l, h, t = T) => box(tmp, x - L/2, y, -t/2, l, h, t, color, 1);
    if (o.type === "Jali") {
      const nx = Math.max(2, Math.round(L/.35)), ny = Math.max(2, Math.round(H/.35)), b = .05;
      for (let i = 0; i <= nx; i++) part(i*(L-b)/nx, 0, b, H);
      for (let j = 0; j <= ny; j++) for (let i = 0; i < nx; i++) part(i*(L-b)/nx + b, j*(H-b)/ny, (L-b)/nx - b, b);
    } else if (o.type === "Arch") {
      const pier = Math.min(.3, L/5), r = L/2 - pier, rise = Math.min(r, H*.45), spring = H - rise - .2;
      part(0, 0, pier, H); part(L-pier, 0, pier, H);
      for (let k = 0; k < 16; k++) {
        const x = -r + k*r/8, y = spring + rise*Math.sqrt(Math.max(0, 1 - ((x + r/16)/r)**2));
        part(L/2 + x, y, r/8, H - y);
      }
    } else if (o.type === "Door wall") {
      const door = Math.min(1, L*.6), side = (L-door)/2, dh = Math.min(2.1, H*.85);
      part(0, 0, side, H); part(L-side, 0, side, H); part(side, dh, door, H-dh);
    } else if (o.type === "Window wall") {
      const win = Math.min(1.2, L*.6), side = (L-win)/2, sill = H*.3, top = H*.7;
      part(0, 0, side, H); part(L-side, 0, side, H); part(side, 0, win, sill); part(side, top, win, H-top);
    } else if (o.type === "Stairs") {
      const n = Math.max(2, Math.ceil(H/.175));
      for (let k = 0; k < n; k++) part(k*L/n, 0, L/n, (k+1)*H/n);
    } else part(0, up, L, H);
    const a = o.a * Math.PI/180, c = Math.cos(a), s = Math.sin(a);
    // plan y runs down the screen, so it is flipped for the 3D view
    tmp.forEach(f => out.push({ color:f.color, p:f.p.map(([x,y,z]) => [o.x - W/2 + x*c + z*s, y, D/2 - o.y - x*s + z*c]) }));
  }

  function studio(i) {
    const p = data.projects[i], W = p.length, D = p.width;
    const parts = p.studio = p.studio || [];
    let sel = -1, undo = [];
    screen.innerHTML = `<h2>${safe(p.name)}: 3D Studio</h2>
      <p class="note">Drag a piece onto the plan (or tap it). Drag it on the plan to move it. Select it to change its size or turn it.</p>
      <div>${Object.keys(PARTS).map(n => `<button type="button" class="alt" draggable="true" data-part="${n}">${n}</button>`).join("")}</div>
      <svg id="plan" style="touch-action:none;max-height:460px" aria-label="Floor plan"></svg>
      <div id="edit" hidden>
        <label for="sl">Length (m)</label><input id="sl" type="number" step="0.1">
        <label for="st2">Thickness or width (m)</label><input id="st2" type="number" step="0.05">
        <label for="sh">Height (m)</label><input id="sh" type="number" step="0.1">
        <button type="button" id="turn">Turn 15°</button><button type="button" id="copy">Copy</button><button type="button" id="del">Remove</button>
      </div>
      <button type="button" class="alt" id="undo">Undo</button><button type="button" class="alt" id="clear">Clear all</button>
      <p id="count"></p><div id="view"></div><p class="note">A design sketch only. It does not check strength or safety.</p>
      <button type="button" class="alt" id="sBack">Back</button>`;
    const svg = el("plan"), faces = [];
    svg.setAttribute("viewBox", `-0.2 -0.2 ${W+.4} ${D+.4}`);
    const redraw3d = viewer(el("view"), faces, Math.max(W, D), [0, 1.6, -D/2 - 2]);
    const remember = () => { undo.push(JSON.stringify(parts)); if (undo.length > 50) undo.shift(); };
    const snap = (v, max) => Math.max(0, Math.min(max, Math.round(v*10)/10));
    const line = Math.max(W, D)/300;

    function drawPlan() {
      let grid = "";
      for (let x = 1; x < W; x += Math.ceil(W/40)) grid += `<line x1="${x}" y1="0" x2="${x}" y2="${D}" stroke="#ddd3bd" stroke-width="${line/2}"/>`;
      for (let y = 1; y < D; y += Math.ceil(D/40)) grid += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#ddd3bd" stroke-width="${line/2}"/>`;
      svg.innerHTML = `<rect width="${W}" height="${D}" fill="#fff" stroke="#14284b" stroke-width="${line}"/>${grid}` + parts.map((o, k) => {
        const grab = Math.max(o.t, Math.max(W, D)/40);
        return `<g data-k="${k}" transform="translate(${o.x} ${o.y}) rotate(${o.a})" style="cursor:move">
          <rect x="${-o.l/2}" y="${-grab/2}" width="${o.l}" height="${grab}" fill="transparent"/>
          <rect x="${-o.l/2}" y="${-o.t/2}" width="${o.l}" height="${o.t}" fill="${PARTS[o.type][4]}" fill-opacity="${o.type === "Slab" ? .4 : 1}" stroke="${k === sel ? "#c0281c" : "#14284b"}" stroke-width="${k === sel ? line*2 : line/2}"/>
          <title>${o.type}</title></g>`;
      }).join("");
    }
    function update() {
      drawPlan();
      const o = parts[sel];
      el("edit").hidden = !o;
      if (o) { el("sl").value = o.l; el("st2").value = o.t; el("sh").value = o.h; }
      faces.length = 0;
      ground(faces, W, D, "#d9cfb8");
      parts.forEach(q => shape(q, faces, W, D));
      redraw3d();
      el("count").textContent = `Plan: ${W} × ${D} m. Pieces: ${parts.length}.` + (o ? ` Selected: ${o.type}.` : "");
      save();
    }
    function add(type, x = W/2, y = D/2) {
      if (parts.length >= 150) return alert("Limit of 150 pieces reached.");
      remember();
      const [l, t, h] = PARTS[type];
      parts.push({ type, x:snap(x, W), y:snap(y, D), l, t, h, a:0 }); sel = parts.length-1; update();
    }
    const point = e => { const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y]; };

    screen.querySelectorAll("[data-part]").forEach(b => {
      b.onclick = () => add(b.dataset.part);
      b.ondragstart = e => e.dataTransfer.setData("text/plain", b.dataset.part);
    });
    svg.ondragover = e => e.preventDefault();
    svg.ondrop = e => { e.preventDefault(); const type = e.dataTransfer.getData("text/plain"); if (PARTS[type]) add(type, ...point(e)); };

    let drag = null;
    svg.onpointerdown = e => {
      const g = e.target.closest("[data-k]"); sel = g ? +g.dataset.k : -1;
      if (g) { const [x, y] = point(e); drag = { dx:x - parts[sel].x, dy:y - parts[sel].y, moved:false }; svg.setPointerCapture(e.pointerId); }
      update();
    };
    svg.onpointermove = e => {
      if (!drag) return;
      if (!drag.moved) { remember(); drag.moved = true; }
      const [x, y] = point(e);
      parts[sel].x = snap(x - drag.dx, W); parts[sel].y = snap(y - drag.dy, D); drawPlan();
    };
    svg.onpointerup = svg.onpointercancel = () => { if (drag) { drag = null; update(); } };

    for (const [id, key, min, max] of [["sl","l",.2,30], ["st2","t",.05,10], ["sh","h",.1,12]])
      el(id).onchange = () => { remember(); parts[sel][key] = Math.max(min, Math.min(max, +el(id).value || min)); update(); };
    el("turn").onclick = () => { remember(); parts[sel].a = (parts[sel].a + 15) % 360; update(); };
    el("copy").onclick = () => { const o = parts[sel]; add(o.type, o.x + .5, o.y + .5); Object.assign(parts[sel], { l:o.l, t:o.t, h:o.h, a:o.a }); update(); };
    el("del").onclick = () => { remember(); parts.splice(sel, 1); sel = -1; update(); };
    el("undo").onclick = () => { if (undo.length) { parts.splice(0, parts.length, ...JSON.parse(undo.pop())); sel = -1; update(); } };
    el("clear").onclick = () => { if (parts.length && confirm("Remove every piece?")) { remember(); parts.length = 0; sel = -1; update(); } };
    el("sBack").onclick = () => { project(i); scrollTo(0, 0); };
    update();
  }

  const before = project;
  project = i => {
    before(i);
    el("p3d").parentNode.insertAdjacentHTML("beforeend", '<button type="button" id="pStudio">3D Studio</button>');
    el("pStudio").onclick = () => { studio(i); scrollTo(0, 0); };
  };
})();
