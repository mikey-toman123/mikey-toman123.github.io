// Sthapatya extras: 3D viewer, temple viewer, interior planner, reviews, help
const $ = id => document.getElementById(id);
const PHI = 1.618034;
for (const l in TEXT) TEXT[l].evReview = "Review given";

/* ---------- small 3D engine ---------- */
// Cuts a flat face into small tiles so near and far parts are drawn in the right order
function quad(out, a, b, c, d, color, step) {
  const len = (p, q) => Math.hypot(p[0]-q[0], p[1]-q[1], p[2]-q[2]);
  const nu = Math.min(24, Math.max(1, Math.ceil(len(a,b)/step))), nv = Math.min(24, Math.max(1, Math.ceil(len(a,d)/step)));
  const mix = (p, q, f) => p.map((v, i) => v + (q[i]-v)*f);
  const at = (u, v) => mix(mix(a,b,u), mix(d,c,u), v);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++)
    out.push({ p:[at(i/nu,j/nv), at((i+1)/nu,j/nv), at((i+1)/nu,(j+1)/nv), at(i/nu,(j+1)/nv)], color });
}
// x,z is the corner on the ground; y is the height of the bottom
function box(out, x, y, z, w, h, d, color, step = 2) {
  const v = (i,j,k) => [x+i*w, y+j*h, z+k*d];
  [[v(0,0,0),v(1,0,0),v(1,1,0),v(0,1,0),.8], [v(0,0,1),v(1,0,1),v(1,1,1),v(0,1,1),.9],
   [v(0,0,0),v(0,0,1),v(0,1,1),v(0,1,0),.7], [v(1,0,0),v(1,0,1),v(1,1,1),v(1,1,0),.75],
   [v(0,1,0),v(1,1,0),v(1,1,1),v(0,1,1),1]].forEach(([a,b,c,e,s]) => quad(out,a,b,c,e,shade(color,s),step));
}
const shade = (hex, s) => "rgb(" + [1,3,5].map(i => Math.round(parseInt(hex.slice(i,i+2),16)*s)).join(",") + ")";

function viewer(holder, faces, size, start, lift = 0) {
  holder.innerHTML = `<canvas width="760" height="460" tabindex="0" style="width:100%;touch-action:none;background:#cfe0f0;border:1px solid #b8923a" aria-label="3D view"></canvas>
    <div>${[["mode","Walk inside"],["fwd","▲ Forward"],["bwd","▼ Back"],["lt","◀ Turn"],["rt","Turn ▶"],["zi","Zoom +"],["zo","Zoom −"]].map(([k,n]) => `<button type="button" class="alt" data-v="${k}">${n}</button>`).join("")}</div>
    <p class="note">Drag to rotate or look around. In walk mode use the buttons or arrow keys. You can pass through walls.</p>`;
  const cv = holder.querySelector("canvas"), g = cv.getContext("2d");
  const c = { walk:false, yaw:0.6, pitch:0.6, dist:size*1.4, pos:[...start] };
  function draw() {
    const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
    const f = [sy*cp, -sp, cy*cp];
    const eye = c.walk ? c.pos : f.map((v,n) => (n === 1 ? lift : 0) - v*c.dist);
    const turn = p => {
      const x = p[0]-eye[0], y = p[1]-eye[1], z = p[2]-eye[2];
      const x1 = x*cy - z*sy, z1 = x*sy + z*cy;
      return [x1, y*cp + z1*sp, z1*cp - y*sp];
    };
    g.clearRect(0,0,760,460);
    const list = [];
    for (const face of faces) {
      const q = face.p.map(turn), cut = [];
      // clip away anything behind the camera
      q.forEach((a, i) => {
        const b = q[(i+1)%q.length];
        if (a[2] > .15) cut.push(a);
        if ((a[2] > .15) !== (b[2] > .15)) { const k = (.15-a[2])/(b[2]-a[2]); cut.push(a.map((v,n) => v+(b[n]-v)*k)); }
      });
      if (cut.length < 3) continue;
      const m = [0,1,2].map(n => q.reduce((s,a) => s+a[n], 0)/q.length);
      list.push({ cut, color:face.color, d:Math.hypot(...m), ground:face.ground });
    }
    list.sort((a,b) => (b.ground||0)-(a.ground||0) || b.d-a.d);
    for (const s of list) {
      g.beginPath();
      s.cut.forEach((a,i) => g[i?"lineTo":"moveTo"](380 + a[0]/a[2]*520, 230 - a[1]/a[2]*520));
      g.closePath(); g.fillStyle = g.strokeStyle = s.color; g.fill(); g.stroke();
    }
  }
  function act(k) {
    const step = k === "bwd" ? -0.6 : 0.6;
    if (k === "mode") {
      c.walk = !c.walk; c.yaw = 0; c.pitch = c.walk ? 0 : 0.6; c.pos = [...start];
      holder.querySelector('[data-v="mode"]').textContent = c.walk ? "View from outside" : "Walk inside";
    }
    if (k === "fwd" || k === "bwd") { if (c.walk) { c.pos[0] += Math.sin(c.yaw)*step; c.pos[2] += Math.cos(c.yaw)*step; } else c.dist *= k === "fwd" ? .85 : 1.18; }
    if (k === "lt") c.yaw -= .26;
    if (k === "rt") c.yaw += .26;
    if (k === "zi") c.dist *= .85;
    if (k === "zo") c.dist *= 1.18;
    draw();
  }
  holder.querySelectorAll("[data-v]").forEach(b => b.onclick = () => act(b.dataset.v));
  cv.onkeydown = e => { const k = { ArrowUp:"fwd", ArrowDown:"bwd", ArrowLeft:"lt", ArrowRight:"rt" }[e.key]; if (k) { e.preventDefault(); act(k); } };
  let last = null;
  cv.onpointerdown = e => { last = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); cv.focus(); };
  cv.onpointerup = cv.onpointercancel = () => last = null;
  cv.onpointermove = e => {
    if (!last) return;
    c.yaw += (e.clientX-last[0])*.008; c.pitch = Math.max(-1.2, Math.min(1.4, c.pitch+(e.clientY-last[1])*.006));
    last = [e.clientX, e.clientY]; draw();
  };
  draw();
  return draw;
}
function ground(out, w, d, color) {
  const tmp = []; quad(tmp, [-w/2,0,-d/2], [w/2,0,-d/2], [w/2,0,d/2], [-w/2,0,d/2], color, Math.max(w,d)/12);
  tmp.forEach(f => { f.ground = 2; out.push(f); });
}
function back(fn) { screen.insertAdjacentHTML("beforeend", '<button type="button" class="alt" id="xBack">Back</button>'); $("xBack").onclick = () => { fn(); scrollTo(0,0); }; }

/* ---------- 3D building preview ---------- */
function building3d(i) {
  const p = data.projects[i], L = p.length, W = p.width, out = [], H = 3, T = 0.15;
  const rooms = split(Object.entries(ROOMS[p.type]), 0, 0, L, W);
  const step = Math.max(1.5, Math.max(L,W)/20);
  ground(out, L*1.3, W*1.3, "#a9b782");
  const colors = ["#d8c7a3","#c9d3df","#e3c4b0","#cdd9c0","#ded3e0","#e8ddb5"];
  rooms.forEach((r, n) => {
    const x = r.x-L/2, z = r.y-W/2;
    const tmp = []; quad(tmp, [x,.01,z], [x+r.w,.01,z], [x+r.w,.01,z+r.h], [x,.01,z+r.h], colors[n%6], step);
    tmp.forEach(f => { f.ground = 1; out.push(f); });
    // every wall has a doorway in the middle
    const wall = (wx, wz, len, alongX) => {
      const door = Math.min(1.2, len*.5), side = (len-door)/2;
      for (const s of [0, side+door]) alongX ? box(out, wx+s, 0, wz, side, H, T, "#cbb894", step) : box(out, wx, 0, wz+s, T, H, side, "#cbb894", step);
    };
    wall(x, z, r.w, true); wall(x, z, r.h, false);
    if (r.x+r.w > L-.01) wall(x+r.w-T, z, r.h, false);
    if (r.y+r.h > W-.01) wall(x, z+r.h-T, r.w, true);
  });
  screen.innerHTML = `<h2>${safe(p.name)}: 3D preview</h2><div id="v"></div><p class="note">Concept only: one floor, ${H} m walls, no roof so you can see inside. Not a construction drawing.</p>
    <ul>${rooms.map(r => `<li>${r.name}: ${r.w.toFixed(2)} × ${r.h.toFixed(2)} m</li>`).join("")}</ul>`;
  viewer($("v"), out, Math.max(L,W), [0, 1.6, -W/2-2]);
  back(() => project(i));
}

/* ---------- temple viewer ---------- */
function temple() {
  screen.innerHTML = `<h2>Temple geometry</h2>
    <label for="st">Style</label><select id="st"><option value="n">Nagara (North Indian)</option><option value="d">Dravida (South Indian)</option></select>
    <label for="bw">Sanctum width (m)</label><input id="bw" type="range" min="3" max="12" step="0.5" value="6">
    <label for="ti">Tower tiers</label><input id="ti" type="range" min="3" max="9" value="5">
    <div id="v"></div><div id="math" aria-live="polite"></div>`;
  const make = () => {
    const north = $("st").value === "n", w = +$("bw").value, n = +$("ti").value, out = [], total = w*PHI;
    ground(out, w*5, w*6, "#a9b782");
    box(out, -w*.75, 0, -w*PHI, w*1.5, .5, w*PHI+w*.75, "#9c7a55", 1.5);
    const t = Math.max(.2, w*.06);
    box(out, -w/2, .5, -w/2, t, 3, w, "#c8ac7c", 1); box(out, w/2-t, .5, -w/2, t, 3, w, "#c8ac7c", 1);
    box(out, -w/2, .5, w/2-t, w, 3, t, "#c8ac7c", 1);
    box(out, -w/2, .5, -w/2, w*.32, 3, t, "#c8ac7c", 1); box(out, w*.18, .5, -w/2, w*.32, 3, t, "#c8ac7c", 1);
    box(out, -w*.08, .5, w*.2, w*.16, 1.2, w*.12, "#5d4630", 1);
    for (let k = 0; k < 4; k++) for (const sx of [-w*.5, w*.5-.35]) box(out, sx, .5, -w*PHI+.2+k*(w*PHI-w/2-.7)/3, .35, 3, .35, "#b2925f", 1);
    box(out, -w*.55, 3.5, -w*PHI, w*1.1, .3, w*PHI-w/2, "#8d6a48", 1.5);
    // each tier is 0.8 times the one below; all heights add up to width × golden ratio
    const r = 0.8, h1 = total*(1-r)/(1-Math.pow(r,n)), heights = [];
    let y = 3.5;
    for (let k = 0; k < n; k++) {
      const h = h1*Math.pow(r,k), f = k/n, s = north ? w*(1-.75*f*f) : w*(1-.7*f);
      heights.push(h);
      box(out, -s/2, y, -s/2, s, north ? h*.88 : h*.65, s, "#d2b784", 1);
      box(out, -s*.54, y+(north ? h*.88 : h*.65), -s*.54, s*1.08, north ? h*.12 : h*.35, s*1.08, "#8d6a48", 1);
      y += h;
    }
    const cap = north ? w*.34 : w*.4;
    box(out, -cap/2, y, -cap/2, cap, w*.14, cap, north ? "#8d6a48" : "#b98b4e", 1);
    box(out, -.12, y+w*.14, -.12, .24, w*.18, .24, "#c9a227", 1);
    viewer($("v"), out, total+w*1.8, [0, 2.1, -w*PHI-1], (y+w*.3)/2);
    $("math").innerHTML = `<h2>The mathematics in this model</h2><ul>
      <li>Golden ratio φ = (1 + √5) ÷ 2 ≈ ${PHI}</li>
      <li>Tower height = ${w} × φ = <b>${total.toFixed(2)} m</b></li>
      <li>Hall length from the centre = ${w} × φ = <b>${total.toFixed(2)} m</b></li>
      <li>Tier heights (each 0.8 of the one below): ${heights.map(h => h.toFixed(2)).join(", ")} m</li>
      <li>A 9 × 9 mandala has 81 squares, each ${(w/9).toFixed(3)} m on this sanctum</li></ul>
      <p class="note">This is a simplified teaching model. Mandala grids are described in Vastu texts. Using φ here is a design choice of this website; do not read it as proof that ancient builders used it.</p>`;
  };
  ["st","bw","ti"].forEach(id => $(id).onchange = make);
  make(); back(dashboard);
}

/* ---------- interior planner ---------- */
const ITEMS = { Sofa:["🛋️",2,.9,.8], Chair:["🪑",.6,.6,.9], Table:["▭",1.2,.7,.75], Dining:["🍽️",1.6,.9,.75], Bed:["🛏️",2,1.5,.6], Shelf:["📚",1,.4,1.8], "TV unit":["📺",1.5,.45,.6], Plant:["🪴",.4,.4,1], Lamp:["💡",.35,.35,1.5], Jali:["▦",1.2,.15,2], Mandir:["🛕",.9,.6,1.5], Diya:["🪔",.2,.2,.2], Kalash:["🏺",.3,.3,.4], Partition:["┃",2,.12,2.4] };
const STYLES = { Modern:["#e8e6e1","#516074","#b5bec9"], Traditional:["#f0dfc0","#8a4b2a","#c9985f"], Minimalist:["#fbfaf7","#9a9a94","#dcdbd5"] };

function planner(i) {
  const p = data.projects[i];
  const s = p.interior = p.interior || { w:6, d:4, style:"Modern", items:[] };
  let sel = -1;
  screen.innerHTML = `<h2>${safe(p.name)}: interior planner</h2>
    <label for="rw">Room width (m): moves the side wall</label><input id="rw" type="number" min="2" max="30" step="0.1">
    <label for="rd">Room depth (m): moves the front wall</label><input id="rd" type="number" min="2" max="30" step="0.1">
    <label for="sy">Style</label><select id="sy">${Object.keys(STYLES).map(k => `<option>${k}</option>`).join("")}</select>
    <div>${Object.entries(ITEMS).map(([n,v]) => `<button type="button" class="alt" data-add="${n}">${v[0]} ${n}</button>`).join("")}</div>
    <p class="note">Tap an item to add it, then drag it. Select an item to turn or remove it.</p>
    <svg id="room" style="touch-action:none;max-height:420px"></svg>
    <button type="button" id="turn">Turn selected</button><button type="button" id="del">Remove selected</button><button type="button" class="alt" id="see">Show in 3D</button>
    <p id="geo" aria-live="polite"></p><div id="v"></div>`;
  const svg = $("room");
  $("rw").value = s.w; $("rd").value = s.d; $("sy").value = s.style;
  const dims = o => o.turned ? [ITEMS[o.n][2], ITEMS[o.n][1]] : [ITEMS[o.n][1], ITEMS[o.n][2]];
  const clamp = o => { const [w,d] = dims(o); o.x = Math.max(0, Math.min(s.w-w, o.x)); o.y = Math.max(0, Math.min(s.d-d, o.y)); };
  const hit = (a,b) => { const [aw,ad] = dims(a), [bw,bd] = dims(b); return a.x < b.x+bw && b.x < a.x+aw && a.y < b.y+bd && b.y < a.y+ad; };
  function draw() {
    s.items.forEach(clamp); save();
    const [floor, main] = STYLES[s.style];
    svg.setAttribute("viewBox", `-0.1 -0.1 ${s.w+.2} ${s.d+.2}`);
    svg.innerHTML = `<rect width="${s.w}" height="${s.d}" fill="${floor}" stroke="#14284b" stroke-width="0.1"/>` + s.items.map((o,k) => {
      const [w,d] = dims(o);
      return `<g data-k="${k}" style="cursor:move"><rect x="${o.x}" y="${o.y}" width="${w}" height="${d}" fill="${main}" fill-opacity=".35" stroke="${k===sel ? "#c0281c" : main}" stroke-width="${k===sel ? .06 : .03}"/>
        <text x="${o.x+w/2}" y="${o.y+d/2}" font-size="${Math.max(.14, Math.min(w,d)*.7)}" text-anchor="middle" dominant-baseline="middle">${ITEMS[o.n][0]}</text></g>`;
    }).join("");
    const used = s.items.reduce((a,o) => a + dims(o)[0]*dims(o)[1], 0), area = s.w*s.d;
    const clash = s.items.some((a,x) => s.items.some((b,y) => y > x && hit(a,b)));
    $("geo").innerHTML = `Area: <b>${area.toFixed(2)} m²</b>. Perimeter: <b>${(2*(s.w+s.d)).toFixed(2)} m</b>. Diagonal: <b>${Math.hypot(s.w,s.d).toFixed(2)} m</b>.<br>
      Item footprints: <b>${used.toFixed(2)} m² (${(used/area*100).toFixed(1)}%)</b>. Side ratio: <b>${(Math.max(s.w,s.d)/Math.min(s.w,s.d)).toFixed(3)}</b> (golden ratio is 1.618).${clash ? '<br><span class="error">Some items overlap.</span>' : ""}`;
  }
  const point = e => { const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y]; };
  let drag = null;
  svg.onpointerdown = e => {
    const g = e.target.closest("[data-k]"); sel = g ? +g.dataset.k : -1;
    if (g) { const [x,y] = point(e); drag = [x-s.items[sel].x, y-s.items[sel].y]; svg.setPointerCapture(e.pointerId); }
    draw();
  };
  svg.onpointermove = e => { if (!drag) return; const [x,y] = point(e); s.items[sel].x = x-drag[0]; s.items[sel].y = y-drag[1]; draw(); };
  svg.onpointerup = svg.onpointercancel = () => drag = null;
  screen.querySelectorAll("[data-add]").forEach(b => b.onclick = () => { s.items.push({ n:b.dataset.add, x:.2, y:.2 }); sel = s.items.length-1; draw(); });
  $("turn").onclick = () => { if (s.items[sel]) { s.items[sel].turned = !s.items[sel].turned; draw(); } };
  $("del").onclick = () => { if (s.items[sel]) { s.items.splice(sel,1); sel = -1; draw(); } };
  for (const [id,k] of [["rw","w"],["rd","d"]]) $(id).onchange = () => { s[k] = Math.max(2, Math.min(30, +$(id).value || 2)); $(id).value = s[k]; draw(); };
  $("sy").onchange = () => { s.style = $("sy").value; draw(); };
  $("see").onclick = () => {
    const out = [], [floor, main, wall] = STYLES[s.style], X = -s.w/2, Z = -s.d/2;
    ground(out, s.w, s.d, floor);
    box(out, X, 0, Z+s.d, s.w, 2.8, .1, wall, 1); box(out, X-.1, 0, Z, .1, 2.8, s.d, wall, 1); box(out, X+s.w, 0, Z, .1, 2.8, s.d, wall, 1);
    s.items.forEach(o => { const [w,d] = dims(o); box(out, X+o.x, 0, Z+(s.d-o.y-d), w, ITEMS[o.n][3], d, main, .6); });
    viewer($("v"), out, Math.max(s.w,s.d), [0, 1.6, Z]);
  };
  draw(); back(() => project(i));
}

/* ---------- review ---------- */
function review() {
  screen.innerHTML = `<h2>Rate Sthapatya</h2><div id="stars">${[1,2,3,4,5].map(n => `<button type="button" class="alt" data-r="${n}" aria-label="${n} stars">☆</button>`).join("")}</div><div id="more" aria-live="polite"></div>`;
  const done = (r, text) => {
    data.review = { stars:r, text }; log("evReview", `${r}/5${text ? ": " + text : ""}`);
    $("more").innerHTML = "<p><b>Thank you!</b></p>";
  };
  screen.querySelectorAll("[data-r]").forEach(b => b.onclick = () => {
    const r = +b.dataset.r;
    screen.querySelectorAll("[data-r]").forEach(x => x.textContent = +x.dataset.r <= r ? "★" : "☆");
    if (r > 2) return done(r, "");
    $("more").innerHTML = `<label for="why">What problem did you face? (optional)</label><input id="why"><button type="button" id="send">Send</button><button type="button" class="alt" id="skip">Skip</button>`;
    $("send").onclick = () => done(r, $("why").value.trim());
    $("skip").onclick = () => done(r, "");
  });
  back(dashboard);
}

/* ---------- help box (ready-made answers, not AI) ---------- */
const FAQ = [
  ["How do I create a project?", "On Your projects, press Create new project, fill in the details and save."],
  ["Why is my size rejected?", "Each building type has a minimum side and area. The red message shows which one you missed."],
  ["How do I choose materials?", "Open a project, use + and −, then press Confirm materials."],
  ["How do I walk inside?", "Open a project, press 3D preview, then Walk inside. Use the buttons or arrow keys."],
  ["Where is my data?", "Only in this browser on this device. Clearing browser data deletes it."] ];
document.body.insertAdjacentHTML("beforeend", `<div id="helpBox" hidden style="position:fixed;right:16px;bottom:80px;width:min(320px,90vw);max-height:60vh;overflow:auto;background:#fffdf7;border:4px double #b8923a;padding:14px">
  <b>Help</b>${FAQ.map(([q,a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</div>
  <button type="button" id="helpBtn" style="position:fixed;right:16px;bottom:16px">Help</button>`);
$("helpBtn").onclick = () => $("helpBox").hidden = !$("helpBox").hidden;

/* ---------- add the new buttons to existing pages ---------- */
const go = fn => () => { fn(); scrollTo(0,0); };
const baseProject = project, baseDashboard = dashboard;
project = i => {
  baseProject(i);
  screen.querySelector("h2").insertAdjacentHTML("afterend", '<p><button type="button" id="p3d">3D preview</button><button type="button" id="pIn">Interior planner</button></p>');
  $("p3d").onclick = go(() => building3d(i)); $("pIn").onclick = go(() => planner(i));
};
dashboard = () => {
  baseDashboard();
  screen.insertAdjacentHTML("beforeend", `<button type="button" id="tv">Temple viewer</button>${data.projects.length ? '<button type="button" class="alt" id="rv">Rate this website</button>' : ""}`);
  $("tv").onclick = go(temple);
  if ($("rv")) $("rv").onclick = go(review);
};
if ($("new")) dashboard();
