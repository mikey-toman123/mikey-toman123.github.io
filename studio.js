// 3D Studio: arrange structures on a clear plan and see them in 3D
(() => {
  // name: [length, depth, height, height above ground, colour]  (metres)
  const PARTS = {
    "Walls and openings": { Wall:[3,.23,3,0,"#c9b28c"], "Door wall":[2.4,.23,3,0,"#c9b28c"], "Window wall":[2.4,.23,3,0,"#c9b28c"], Partition:[2,.1,2.4,0,"#9fb0c3"], "Glass wall":[3,.08,3,0,"#a9d6ea"], Jali:[2,.1,2.4,0,"#b5603c"], Railing:[3,.1,1,0,"#4b5563"], "Compound wall":[6,.23,1.8,0,"#a8906a"] },
    "Arches and supports": { Arch:[2,.3,3,0,"#d6bc8a"], "Pointed arch":[2,.3,3.4,0,"#d6bc8a"], Column:[.35,.35,3,0,"#a8906a"], "Round pillar":[.45,.45,3,0,"#cbb48e"], Beam:[3,.23,.35,2.65,"#8f8a80"] },
    "Floors, roofs and stairs": { Slab:[3,3,.15,3,"#b8b4ac"], "Floor platform":[4,4,.45,0,"#9c8a72"], "Gable roof":[4,4,1.5,3,"#a8553c"], "Pyramid roof":[4,4,1.8,3,"#8d6a48"], Dome:[3,3,1.5,3,"#c9b28c"], "Onion dome":[2,2,2.4,3,"#d4a72c"], Shikhara:[2.5,2.5,4,3,"#d2b784"], Stairs:[3,1.2,3,0,"#9a9288"], Ramp:[3,1.2,.8,0,"#9a9288"] },
    "Outdoor": { Minaret:[1,1,7,0,"#e9e4d6"], Tree:[2,2,3.5,0,"#3f7d46"], Fountain:[2,2,1,0,"#5d94b5"], "Water tank":[1.5,1.5,1.5,0,"#4b5563"], "Solar panel":[2,1,.4,3.15,"#1e3a6e"] } };
  const ALL_PARTS = Object.assign({}, ...Object.values(PARTS));
  const ROUND = ["Dome","Onion dome","Tree","Fountain","Water tank","Round pillar","Minaret"];

  function shape(o, out, W, D) {
    const [, , , up, color] = ALL_PARTS[o.type], L = o.l, T = o.t, H = o.h, r = Math.min(L,T)/2, tmp = [];
    const part = (x, y, l, h, t = T) => box(tmp, x - L/2, y, -t/2, l, h, t, color, 1);
    const n = o.type;
    if (n === "Jali") {
      const nx = Math.max(2, Math.round(L/.4)), ny = Math.max(2, Math.round(H/.4)), b = .06;
      for (let i = 0; i <= nx; i++) part(i*(L-b)/nx, 0, b, H);
      for (let j = 0; j <= ny; j++) part(0, j*(H-b)/ny, L, b, T*.8);
    } else if (n === "Arch" || n === "Pointed arch") {
      const pier = Math.min(.3, L/5), half = L/2 - pier, rise = Math.min(n === "Arch" ? half : half*1.6, H*.45), spring = H - rise - .2;
      part(0, 0, pier, H); part(L-pier, 0, pier, H);
      for (let k = 0; k < 16; k++) {
        const x = -half + (k+.5)*half/8, f = x/half;
        const y = spring + rise*(n === "Arch" ? Math.sqrt(1 - f*f) : Math.sqrt(Math.max(0, 4 - (Math.abs(f)+1)**2)/3));
        part(L/2 + x - half/16, y, half/8, H - y);
      }
    } else if (n === "Door wall" || n === "Window wall") {
      const win = n === "Window wall", gap = Math.min(win ? 1.2 : 1, L*.6), side = (L-gap)/2, lo = win ? H*.3 : 0, hi = win ? H*.7 : Math.min(2.1, H*.85);
      part(0, 0, side, H); part(L-side, 0, side, H); part(side, hi, gap, H-hi);
      if (win) { part(side, 0, gap, lo); part(L/2-.03, lo, .06, hi-lo, T*.4); }
    } else if (n === "Railing") {
      for (let x = 0; x <= L-.06; x += .3) part(x, 0, .06, H, .06); part(0, H-.08, L, .08);
    } else if (n === "Stairs" || n === "Ramp") {
      const steps = n === "Stairs" ? Math.max(2, Math.ceil(H/.175)) : 20;
      for (let k = 0; k < steps; k++) part(k*L/steps, 0, L/steps, (k+1)*H/steps);
    } else if (n === "Gable roof") gable(tmp, 0, up, 0, L, H, T, color);
    else if (n === "Pyramid roof") lathe(tmp, 0, up, 0, [[1,0],[0,H]], color, 4, Math.PI/4), tmp.forEach(f => f.p = f.p.map(([x,y,z]) => [x*L/1.414, y, z*T/1.414]));
    else if (n === "Dome") dome(tmp, 0, up, 0, r, color, H/r);
    else if (n === "Onion dome") lathe(tmp, 0, up, 0, [[r*.75,0],[r,H*.25],[r*.85,H*.45],[r*.35,H*.7],[0,H]], color);
    else if (n === "Shikhara") { lathe(tmp, 0, up, 0, [[r*1.4,0],[r*1.25,H*.35],[r*.9,H*.65],[r*.45,H*.85]], color, 4, Math.PI/4); lathe(tmp, 0, up+H*.85, 0, [[r*.25,0],[r*.5,H*.04],[r*.2,H*.08],[0,H*.15]], "#a8553c"); }
    else if (n === "Round pillar") { cyl(tmp, 0, 0, 0, r*.75, H, color); cyl(tmp, 0, H-.15, 0, r, .15, color); }
    else if (n === "Minaret") { cyl(tmp, 0, 0, 0, r*.7, H*.82, color); cyl(tmp, 0, H*.65, 0, r, .2, "#8d6a48"); dome(tmp, 0, H*.82, 0, r*.75, "#2f7f73", H*.18/(r*.75)); }
    else if (n === "Tree") { cyl(tmp, 0, 0, 0, r*.15, H*.4, "#7a5235", 8); lathe(tmp, 0, H*.35, 0, [[r*.4,0],[r,H*.2],[r*.8,H*.45],[0,H*.65]], color, 10); }
    else if (n === "Fountain") { cyl(tmp, 0, 0, 0, r, H*.35, "#cfc8b8", 16); cyl(tmp, 0, H*.35, 0, r*.85, .03, color, 16); cyl(tmp, 0, H*.35, 0, r*.1, H*.65, "#cfc8b8", 8); }
    else if (n === "Water tank") cyl(tmp, 0, up, 0, r, H, color);
    else part(0, up, L, H);
    const a = o.a*Math.PI/180, c = Math.cos(a), s = Math.sin(a);
    tmp.forEach(f => out.push({ color:f.color, p:f.p.map(([x,y,z]) => [o.x - W/2 + x*c + z*s, y, D/2 - o.y - x*s + z*c]) }));
  }

  function studio(i) {
    const p = data.projects[i], W = p.length, D = p.width, big = Math.max(W, D);
    const parts = p.studio = p.studio || [];
    let sel = -1, undo = [], zoom = 1;
    screen.innerHTML = `<h2>${safe(p.name)}: 3D Studio</h2>
      <p><b>1.</b> Make a room or add pieces. <b>2.</b> Drag them on the plan. Wall ends snap together. <b>3.</b> See it in 3D below.</p>
      <label for="rw">Quick room: width and depth (m)</label>
      <div class="row" style="border:0"><input id="rw" type="number" value="4" min="1" step="0.5"><input id="rd" type="number" value="3" min="1" step="0.5"><button type="button" id="room">Make room</button></div>
      ${Object.entries(PARTS).map(([g, list], n) => `<details ${n ? "" : "open"}><summary><b>${g}</b></summary>${Object.keys(list).map(k => `<button type="button" class="alt" draggable="true" data-part="${k}">${k}</button>`).join("")}</details>`).join("")}
      <p><button type="button" class="alt" id="zin">Plan zoom +</button><button type="button" class="alt" id="zout">Plan zoom −</button><button type="button" class="alt" id="undo">Undo</button><button type="button" class="alt" id="clear">Clear all</button></p>
      <div style="overflow:auto;max-height:520px;border:1px solid #bbb09a"><svg id="plan" style="touch-action:none;max-height:none;margin:0;display:block" tabindex="0" aria-label="Floor plan"></svg></div>
      <p id="count" role="status"></p>
      <div id="edit" hidden>
        <button type="button" id="left">←</button><button type="button" id="right">→</button><button type="button" id="up">↑</button><button type="button" id="down">↓</button>
        <button type="button" id="turn">Turn 15°</button><button type="button" id="turn90">Turn 90°</button><button type="button" id="copy">Copy</button><button type="button" id="del">Remove</button>
        <label for="sl">Length (m)</label><input id="sl" type="number" step="0.1">
        <label for="st2">Thickness or depth (m)</label><input id="st2" type="number" step="0.05">
        <label for="sh">Height (m)</label><input id="sh" type="number" step="0.1">
      </div>
      <div id="view"></div><p class="note">A design sketch only. It does not check strength or safety.</p>
      <button type="button" class="alt" id="sBack">Back</button>`;
    const svg = $("plan"), faces = [], line = big/300;
    svg.setAttribute("viewBox", `-1 -1 ${W+2} ${D+2}`);
    svg.style.width = "100%";
    const redraw3d = viewer($("view"), faces, big, [0, 1.6, -D/2 - 2]);
    const remember = () => { undo.push(JSON.stringify(parts)); if (undo.length > 50) undo.shift(); };
    const snap = (v, max) => Math.max(0, Math.min(max, Math.round(v*10)/10));
    const ends = o => { const a = o.a*Math.PI/180; return [-1, 1].map(k => [o.x + k*o.l/2*Math.cos(a), o.y + k*o.l/2*Math.sin(a)]); };
    // pull a piece so that its end meets a nearby end
    function magnet(o) {
      for (const mine of ends(o)) for (const other of parts) if (other !== o) for (const e of ends(other))
        if (Math.hypot(mine[0]-e[0], mine[1]-e[1]) < Math.max(.25, big/60)) { o.x += e[0]-mine[0]; o.y += e[1]-mine[1]; return; }
    }
    function drawPlan() {
      const step = Math.max(1, Math.ceil(big/30));
      let grid = "";
      for (let x = 0; x <= W; x += step) grid += `<line x1="${x}" y1="0" x2="${x}" y2="${D}" stroke="#d9cfb8" stroke-width="${line/2}"/><text x="${x}" y="-0.3" font-size="${big/50}" text-anchor="middle">${x}</text>`;
      for (let y = 0; y <= D; y += step) grid += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#d9cfb8" stroke-width="${line/2}"/><text x="-0.3" y="${y}" font-size="${big/50}" text-anchor="end">${y}</text>`;
      svg.innerHTML = `<rect width="${W}" height="${D}" fill="#fffdf7" stroke="#14284b" stroke-width="${line}"/>${grid}` + parts.map((o, k) => {
        const thick = Math.max(o.t, big/70), up = ALL_PARTS[o.type][3] > 0;
        const style = `fill="${ALL_PARTS[o.type][4]}" fill-opacity="${up ? .35 : .95}" stroke="${k === sel ? "#e11d1d" : "#14284b"}" stroke-width="${k === sel ? line*2.5 : line/1.5}" ${up ? `stroke-dasharray="${line*4}"` : ""}`;
        return `<g data-k="${k}" transform="translate(${o.x} ${o.y}) rotate(${o.a})" style="cursor:move">
          <rect x="${-o.l/2}" y="${-Math.max(thick, big/30)/2}" width="${o.l}" height="${Math.max(thick, big/30)}" fill="transparent"/>
          ${ROUND.includes(o.type) ? `<ellipse rx="${o.l/2}" ry="${o.t/2}" ${style}/>` : `<rect x="${-o.l/2}" y="${-thick/2}" width="${o.l}" height="${thick}" ${style}/>`}
          <text y="${-thick/2 - big/200}" font-size="${big/55}" text-anchor="middle" fill="#14284b">${o.type}${k === sel ? ` ${o.l} m` : ""}</text></g>`;
      }).join("");
    }
    function update() {
      drawPlan();
      const o = parts[sel];
      $("edit").hidden = !o;
      if (o) { $("sl").value = o.l; $("st2").value = o.t; $("sh").value = o.h; }
      faces.length = 0;
      ground(faces, W, D, "#d9cfb8");
      parts.forEach(q => shape(q, faces, W, D));
      redraw3d();
      $("count").textContent = `Plot ${W} × ${D} m (numbers are metres). Pieces: ${parts.length}.` + (o ? ` Selected: ${o.type}.` : "");
      save();
    }
    function add(type, x = W/2, y = D/2) {
      if (parts.length >= 200) return alert("Limit of 200 pieces reached.");
      remember();
      const [l, t, h] = ALL_PARTS[type];
      parts.push({ type, x:snap(x, W), y:snap(y, D), l, t, h, a:0 }); sel = parts.length-1; update();
    }
    const point = e => { const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y]; };
    screen.querySelectorAll("[data-part]").forEach(b => { b.onclick = () => add(b.dataset.part); b.ondragstart = e => e.dataTransfer.setData("text/plain", b.dataset.part); });
    svg.ondragover = e => e.preventDefault();
    svg.ondrop = e => { e.preventDefault(); const type = e.dataTransfer.getData("text/plain"); if (ALL_PARTS[type]) add(type, ...point(e)); };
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
    svg.onpointerup = svg.onpointercancel = () => { if (drag) { if (drag.moved) magnet(parts[sel]); drag = null; update(); } };
    const nudge = (dx, dy) => { if (!parts[sel]) return; remember(); parts[sel].x = snap(parts[sel].x+dx, W); parts[sel].y = snap(parts[sel].y+dy, D); update(); };
    const MOVE = { left:[-.1,0], right:[.1,0], up:[0,-.1], down:[0,.1] };
    for (const id in MOVE) $(id).onclick = () => nudge(...MOVE[id]);
    svg.onkeydown = e => { const m = MOVE[e.key.replace("Arrow","").toLowerCase()]; if (m) { e.preventDefault(); nudge(...m); } };
    for (const [id, key, min, max] of [["sl","l",.2,40], ["st2","t",.05,20], ["sh","h",.1,20]])
      $(id).onchange = () => { remember(); parts[sel][key] = Math.max(min, Math.min(max, +$(id).value || min)); update(); };
    $("turn").onclick = () => { remember(); parts[sel].a = (parts[sel].a + 15) % 360; update(); };
    $("turn90").onclick = () => { remember(); parts[sel].a = (parts[sel].a + 90) % 360; update(); };
    $("copy").onclick = () => { const o = parts[sel]; add(o.type, o.x + .5, o.y + .5); Object.assign(parts[sel], { l:o.l, t:o.t, h:o.h, a:o.a }); update(); };
    $("del").onclick = () => { remember(); parts.splice(sel, 1); sel = -1; update(); };
    $("room").onclick = () => {
      const w = Math.min(W, Math.max(1, +$("rw").value || 4)), d = Math.min(D, Math.max(1, +$("rd").value || 3)), x = W/2, y = D/2;
      remember();
      const wall = (type, wx, wy, l, a) => parts.push({ type, x:wx, y:wy, l, t:.23, h:3, a });
      wall("Window wall", x, y-d/2, w, 0); wall("Door wall", x, y+d/2, w, 0); wall("Wall", x-w/2, y, d, 90); wall("Wall", x+w/2, y, d, 90);
      sel = -1; update();
    };
    const resize = f => { zoom = Math.max(1, Math.min(4, zoom*f)); svg.style.width = zoom*100 + "%"; };
    $("zin").onclick = () => resize(1.4); $("zout").onclick = () => resize(1/1.4);
    $("undo").onclick = () => { if (undo.length) { parts.splice(0, parts.length, ...JSON.parse(undo.pop())); sel = -1; update(); } };
    $("clear").onclick = () => { if (parts.length && confirm("Remove every piece?")) { remember(); parts.length = 0; sel = -1; update(); } };
    $("sBack").onclick = () => { project(i); scrollTo(0, 0); };
    update();
  }
  const before = project;
  project = i => {
    before(i);
    $("p3d").parentNode.insertAdjacentHTML("beforeend", '<button type="button" id="pStudio">3D Studio</button>');
    $("pStudio").onclick = () => { studio(i); scrollTo(0, 0); };
  };
})();
