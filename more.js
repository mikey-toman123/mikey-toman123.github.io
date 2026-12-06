// Home with bin and archive, more building templates, sacred architecture, realistic interiors, suggestions

/* ---------- more building templates ---------- */
// [English, Hindi, Kannada, [length, width, min side, min area], rooms with their share of space]
[["Apartment block","अपार्टमेंट","ಅಪಾರ್ಟ್‌ಮೆಂಟ್",[30,18,6,150],{ "Flat 1":4,"Flat 2":4,"Flat 3":4,"Flat 4":4,"Lift and stairs":2,Lobby:2 }],
 ["Shopping complex","शॉपिंग कॉम्प्लेक्स","ಶಾಪಿಂಗ್ ಸಂಕೀರ್ಣ",[40,25,6,150],{ "Anchor store":6,"Shop 1":2,"Shop 2":2,"Shop 3":2,"Food court":4,Toilets:1 }],
 ["Hotel","होटल","ಹೋಟೆಲ್",[36,20,6,150],{ "Guest rooms":8,Reception:2,Restaurant:3,Kitchen:2,"Service area":1,Toilets:1 }],
 ["Library","पुस्तकालय","ಗ್ರಂಥಾಲಯ",[24,16,5,80],{ "Book stacks":5,"Reading hall":5,"Digital room":2,"Issue desk":1,Toilets:1 }],
 ["Restaurant","रेस्तराँ","ಉಪಾಹಾರ ಗೃಹ",[16,10,4,40],{ Dining:6,Kitchen:3,Store:1,"Wash area":1,Toilets:1 }],
 ["Community hall","सामुदायिक भवन","ಸಮುದಾಯ ಭವನ",[30,18,6,150],{ "Main hall":8,Stage:2,"Green room":1,Kitchen:2,Toilets:1 }],
 ["College","कॉलेज","ಕಾಲೇಜು",[50,30,10,400],{ "Lecture halls":6,Laboratories:4,Library:3,"Staff rooms":2,Office:1,Toilets:1 }]
].forEach(([en,hi,kn,size,rooms]) => {
  TEXT.en.types.push(en); TEXT.hi.types.push(hi); TEXT.kn.types.push(kn);
  SIZES.push(size); ROOMS.push(rooms); DEFAULTS.push(BASIC);
});

/* ---------- home, bin and archive ---------- */
function show(fn) { fn(); scrollTo(0, 0); }
let notice = "";
dashboard = function (view = "") {
  const count = s => data.projects.filter(p => (p.state || "") === s).length;
  const cards = data.projects.map((p, i) => {
    if ((p.state || "") !== view) return "";
    const act = view === "" ? `<button type="button" data-do="open" data-i="${i}">✏️ Edit project</button><button type="button" class="alt" data-do="archive" data-i="${i}">📦 Archive</button>`
      : `<button type="button" data-do="restore" data-i="${i}">↩ Restore</button>${view === "bin" ? `<button type="button" class="alt" data-do="forever" data-i="${i}">Delete forever</button>` : ""}`;
    return `<div class="project"><div class="row" style="border:0"><span><b style="font-size:20px">${safe(p.name)}</b></span>
      ${view === "bin" ? "" : `<button type="button" data-do="bin" data-i="${i}" aria-label="Move ${safe(p.name)} to bin" title="Move to bin">🗑️</button>`}</div>
      <div>${t().types[p.type]}: ${p.length} × ${p.width} m (${(p.length*p.width).toFixed(1)} m², ${t().diagonal}: ${Math.hypot(p.length,p.width).toFixed(2)} m)</div>
      ${p.confirmed && p.confirmed.length ? `<details><summary>${t().final} (${p.confirmed.length})</summary><ul>${p.confirmed.map(([m,q]) => `<li>${safe(m)}: ${q} ${unitFor(m)}</li>`).join("")}</ul></details>` : ""}${act}</div>`;
  }).join("");
  const me = data.profile;
  screen.innerHTML = `${me ? `<div class="row" style="border:0"><button type="button" id="me" style="border-radius:50%;width:52px;height:52px;padding:0">${safe(Array.from(me.name)[0].toUpperCase())}</button><span><b>${safe(me.name)}</b></span></div>` : ""}
    <p><button type="button" class="${view ? "alt" : ""}" data-tab="">🏠 ${t().dash} (${count("")})</button><button type="button" class="${view === "archive" ? "" : "alt"}" data-tab="archive">📦 Archive (${count("archive")})</button><button type="button" class="${view === "bin" ? "" : "alt"}" data-tab="bin">🗑️ Bin (${count("bin")})</button></p>
    <p role="status"><b>${safe(notice)}</b></p>${cards || "<p>Nothing here.</p>"}
    <hr><button type="button" id="new">${t().create}</button><button type="button" class="alt" id="tv">Sacred architecture</button>${data.projects.length ? '<button type="button" class="alt" id="rv">Rate and suggest</button>' : ""}`;
  notice = "";
  if ($("me")) $("me").onclick = () => show(viewProfile);
  $("new").onclick = () => show(newProject);
  $("tv").onclick = () => show(temple);
  if ($("rv")) $("rv").onclick = () => show(review);
  screen.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => dashboard(b.dataset.tab));
  screen.querySelectorAll("[data-do]").forEach(b => b.onclick = () => {
    const i = +b.dataset.i, p = data.projects[i], what = b.dataset.do;
    if (what === "open") return show(() => project(i));
    if (what === "forever") { if (!confirm(`Delete "${p.name}" forever? This cannot be undone.`)) return; log("evDelete", p.name); data.projects.splice(i, 1); }
    else if (what === "restore") delete p.state;
    else p.state = what;
    save(); dashboard(view);
  });
};
const oldViewProfile = viewProfile;
viewProfile = function () {
  oldViewProfile();
  screen.querySelectorAll("[data-open]").forEach(b => { if (data.projects[+b.dataset.open].state) b.closest(".row").remove(); });
};
const projectPage = project;
project = function (i) {
  projectPage(i);
  const ok = $("ok"), confirmList = ok.onclick;
  ok.onclick = () => {
    confirmList();
    if (data.projects[i].confirmed.length) { notice = "Materials saved to your project."; show(dashboard); }
  };
};
document.querySelector(".brand").style.cursor = "pointer";
document.querySelector(".brand").onclick = () => { if (data.profile) show(dashboard); };

/* ---------- round shapes for the 3D engine ---------- */
// profile is a list of [radius, height]; the shape is spun around a vertical line
function lathe(out, x, y, z, profile, color, sides = 16, turn = 0) {
  const at = ([r, h], k) => { const a = turn + k*2*Math.PI/sides; return [x + r*Math.cos(a), y + h, z + r*Math.sin(a)]; };
  for (let n = 0; n < profile.length - 1; n++) for (let k = 0; k < sides; k++)
    out.push({ p:[at(profile[n],k), at(profile[n],k+1), at(profile[n+1],k+1), at(profile[n+1],k)], color:shade(color, .72 + .28*Math.abs(Math.cos(turn + (k+.5)*2*Math.PI/sides - .8))) });
}
const cyl = (out, x, y, z, r, h, color, sides = 12) => lathe(out, x, y, z, [[r,0],[r,h],[0,h]], color, sides);
const dome = (out, x, y, z, r, color, tall = 1) => lathe(out, x, y, z, [0,1,2,3,4,5,6].map(k => [r*Math.cos(k*Math.PI/12), r*tall*Math.sin(k*Math.PI/12)]), color);
const cone = (out, x, y, z, r, h, color, sides = 12) => lathe(out, x, y, z, [[r,0],[0,h]], color, sides);
// square block or square tapering tower, centred on x,z
const cube = (out, x, y, z, w, h, d, color, step = 1.5) => box(out, x - w/2, y, z - d/2, w, h, d, color, step);
const tower = (out, x, y, z, profile, color) => lathe(out, x, y, z, profile.map(([r,h]) => [r*1.414, h]), color, 4, Math.PI/4);
function gable(out, x, y, z, w, h, d, color) {
  const a = [x-w/2,y,z-d/2], b = [x+w/2,y,z-d/2], c = [x+w/2,y,z+d/2], e = [x-w/2,y,z+d/2], f = [x,y+h,z-d/2], g = [x,y+h,z+d/2];
  quad(out,a,f,g,e,shade(color,.85),1.5); quad(out,f,b,c,g,color,1.5);
  out.push({ p:[a,b,f], color:shade(color,.7) }, { p:[e,c,g], color:shade(color,.7) });
}

/* ---------- sacred architecture ---------- */
const STONE = "#d2b784", DARK = "#8d6a48", WHITE = "#e9e4d6", GOLD = "#d4a72c", RED = "#a8553c";
const door = (out, z, w = 1.4, h = 2.4) => cube(out, 0, .5, z, w, h, .15, "#4a3524");
const SACRED = {
  "Nagara temple (North India)": { build(o) {
      cube(o,0,0,-2,9,.8,15,DARK); cube(o,0,.8,1,6,4,6,STONE);
      tower(o,0,4.8,1,[[3,0],[2.85,2],[2.5,4],[1.9,6],[1.15,7.6],[.6,8.4]],STONE);
      for (let k = 1; k < 8; k++) { const s = 6.1*(1-k*k/90); cube(o,0,4.8+k,1,s,.14,s,DARK,3); }
      lathe(o,0,13.2,1,[[.5,0],[1.1,.25],[1.1,.5],[.5,.8],[0,.8]],RED); cone(o,0,14,1,.25,1,GOLD);
      cube(o,0,.8,-4.5,5,3,4.5,STONE); tower(o,0,3.8,-4.5,[[2.7,0],[1.7,1.2],[.8,2.2],[0,2.7]],STONE); cube(o,0,.8,-8,3,2.4,2,STONE); door(o,-9.05,1.4,2); },
    facts:["One tall curved tower (shikhara) over the sanctum","Topped by a ribbed disc (amalaka) and a pot finial (kalasha)","Hall roofs rise towards the main tower"] },
  "Dravida temple (South India)": { build(o) {
      cube(o,0,0,0,18,.4,24,"#9c7a55",4);
      for (const x of [-8.8,8.8]) cube(o,x,.4,0,.4,2.4,24,"#b98b4e"); cube(o,0,.4,11.8,18,2.4,.4,"#b98b4e");
      for (const x of [-5.9,5.9]) cube(o,x,.4,-11.8,6.2,2.4,.4,"#b98b4e");
      cube(o,0,.4,5,7,3.5,7,STONE);
      [6.4,5.2,4,2.9].forEach((s,k) => { const y = 3.9+k*1.7; cube(o,0,y,5,s,1.2,s,k%2 ? "#c98f6b" : STONE); cube(o,0,y+1.2,5,s+.6,.25,s+.6,RED);
        for (const a of [-1,0,1]) for (const b of [-1,1]) { cube(o,a*s*.36,y+1.45,5+b*s*.5,.6,.35,.5,"#5f8f7a"); cube(o,b*s*.5,y+1.45,5+a*s*.36,.5,.35,.6,"#5f8f7a"); } });
      dome(o,0,10.7,5,1.5,"#5f8f7a",.9); cone(o,0,12,5,.2,.9,GOLD);
      cube(o,0,.4,-1,6,3,5,STONE);
      // gopuram gateway
      for (const x of [-1.9,1.9]) cube(o,x,.4,-11.8,2,4,2.6,STONE); cube(o,0,3,-11.8,1.8,1.4,2.6,STONE);
      [[6,2.5],[5,2.1],[4,1.7],[3,1.4]].forEach(([w,d],k) => cube(o,0,4.4+k*1.5,-11.8,w,1.3,d,k%2 ? "#5f8f7a" : "#c98f6b"));
      lathe(o,0,10.4,-11.8,[[1.4,0],[1.1,.8],[0,1.1]],RED,8); },
    facts:["A stepped pyramid tower (vimana) built in storeys","Rows of miniature shrines on each storey","A compound wall with a large gateway tower (gopuram)"] },
  "Vesara temple (Karnataka)": { build(o) {
      for (const turn of [0,Math.PI/8,Math.PI/4]) lathe(o,0,0,2,[[5.5,0],[5.5,.8],[0,.8]],DARK,8,turn);
      for (const turn of [0,Math.PI/4]) lathe(o,0,.8,2,[[3.8,0],[3.8,3.5],[0,3.5]],"#8f9a8c",4,turn);
      [3.4,2.8,2.2,1.6].forEach((r,k) => { for (const turn of [0,Math.PI/4]) lathe(o,0,4.3+k*1.1,2,[[r,0],[r,.9],[0,.9]],"#8f9a8c",4,turn); });
      dome(o,0,8.7,2,1.1,"#6f7d70",.8); cone(o,0,9.5,2,.2,.8,GOLD); cube(o,0,0,-5,8,.8,6,DARK);
      for (const x of [-3,-1,1,3]) for (const z of [-7,-5,-3]) cyl(o,x,.8,z,.25,2.6,"#7c877a"); cube(o,0,3.4,-5,8,.4,6,"#6f7d70"); },
    facts:["Blends northern and southern features","Star-like plan made by rotating squares","Open pillared hall; common in Chalukya and Hoysala traditions"] },
  "Jain temple": { build(o) {
      cube(o,0,0,0,12,.8,12,"#cfc8b8",3);
      for (const [x,z,s] of [[0,2,1],[-4,2,.65],[4,2,.65],[0,5,.55]]) { cube(o,x,.8,z,3.4*s,3*s,3.4*s,WHITE); lathe(o,x,.8+3*s,z,[[2*s,0],[1.8*s,2*s],[1.2*s,3.8*s],[.5*s,5*s]],WHITE,8); cone(o,x,.8+8*s,z,.35*s,1.2*s,GOLD); }
      for (const x of [-3,-1,1,3]) for (const z of [-4,-2]) cyl(o,x,.8,z,.22,2.4,WHITE); dome(o,0,3.2,-3,2.6,WHITE,.6); },
    facts:["Often built in white marble or light stone","Several spires clustered together","Pillared halls with rich carving (not shown here)"] },
  "Buddhist stupa": { build(o) {
      lathe(o,0,0,0,[[7,0],[7,1.4],[6,1.4]],"#c3a578",24); dome(o,0,1.4,0,6,"#c9ab80"); cube(o,0,7.3,0,2.2,1,2.2,DARK); cyl(o,0,8.3,0,.15,2.6,DARK,8);
      [1.4,1.05,.7].forEach((r,k) => cyl(o,0,8.9+k*.7,0,r,.15,DARK));
      for (let k = 0; k < 28; k++) { const a = k*Math.PI/14; if (Math.abs(a - 3*Math.PI/2) > .3) cube(o,9*Math.cos(a),0,9*Math.sin(a),.35,1.5,.35,RED); }
      for (const x of [-1.5,1.5]) cube(o,x,0,-9,.5,4,.5,RED); for (const y of [2.8,3.6]) cube(o,0,y,-9,4.6,.35,.35,RED); },
    facts:["A solid hemisphere (anda) on a circular base","Square harmika and tiered umbrellas on top","A railing and gateway (torana), as seen at Sanchi"] },
  "Pagoda": { build(o) {
      cube(o,0,0,0,9,.6,9,DARK); [5,4.3,3.6,2.9,2.2].forEach((s,k) => { const y = .6+k*2.3; cube(o,0,y,0,s,1.7,s,"#b5452f"); tower(o,0,y+1.7,0,[[s*.85,0],[s*.35,.6]],"#3f4a52"); });
      cyl(o,0,12,0,.15,2.2,GOLD,8); },
    facts:["Repeated storeys that shrink upwards","Wide overhanging roofs","Used across East Asian Buddhist traditions"] },
  "Church (Gothic style)": { build(o) {
      cube(o,0,0,1,7,6,14,"#c9bfae",2); gable(o,0,6,1,7.6,3.5,14.4,RED); cube(o,0,0,2,13,5,4,"#c9bfae",2);
      cube(o,0,0,-7,4,11,4,"#b9ad99"); tower(o,0,11,-7,[[2,0],[0,6]],"#5b6770"); cube(o,0,17,-7,.2,1.6,.2,GOLD); cube(o,0,17.9,-7,1,.2,.2,GOLD);
      door(o,-9.05,1.6,3); cyl(o,0,7.5,-9.1,.7,.2,"#5a7fb5");
      for (const z of [-2,1,4,6]) for (const x of [-3.55,3.55]) cube(o,x,2,z,.12,2.8,.9,"#5a7fb5"); },
    facts:["Long nave with a cross-shaped (cruciform) plan","Pointed roof and tall spire","Pointed arches and stained glass in real Gothic churches"] },
  "Mosque": { build(o) {
      cube(o,0,0,0,16,.6,12,"#cfc4ad",3); cube(o,0,.6,1,10,4.5,7,WHITE,2); cyl(o,0,5.1,1,2.9,1,WHITE,16); dome(o,0,6.1,1,2.9,"#2f7f73",1.2); cone(o,0,9.5,1,.15,1,GOLD);
      for (const x of [-7,7]) for (const z of [-4.8,4.8]) { cyl(o,x,.6,z,.55,9,WHITE); cyl(o,x,7.5,z,.85,.25,DARK); dome(o,x,9.6,z,.65,"#2f7f73",1.3); }
      for (const x of [-3,0,3]) { cube(o,x,.6,-2.55,1.6,2.6,.1,"#3d5a55"); cone(o,x,3.2,-2.55,.8,1,"#3d5a55",8); } },
    facts:["A central dome over the prayer hall","Minarets at the corners","Repeated arches facing the courtyard"] },
  "Gol Gumbaz (Vijayapura)": { build(o) {
      cube(o,0,0,0,10,8,10,"#9d9488",2); cube(o,0,8,0,10.8,.4,10.8,DARK,2); cyl(o,0,8.4,0,4.7,.6,"#9d9488",20); dome(o,0,9,0,4.5,"#aaa195",1); cone(o,0,13.4,0,.2,1,GOLD);
      for (const x of [-5.6,5.6]) for (const z of [-5.6,5.6]) { for (let k = 0; k < 7; k++) { lathe(o,x,k*1.45,z,[[1.2,0],[1.2,1.3]],"#9d9488",8); lathe(o,x,k*1.45+1.3,z,[[1.4,0],[1.4,.15]],DARK,8); } dome(o,x,10.15,z,1.2,"#aaa195",1); }
      for (const x of [-3,0,3]) { cube(o,x,0,-5.05,2,3.6,.1,"#4d463e"); cone(o,x,3.6,-5.05,1,1.2,"#4d463e",8); } },
    facts:["Tomb of Mohammed Adil Shah, 17th century","One of the largest masonry domes, known for its whispering gallery","A cube base with a hemisphere and four seven-storey octagonal towers"] },
  "Gurudwara": { build(o) {
      cube(o,0,0,0,16,.2,16,"#5d94b5",4); cube(o,0,.2,0,10,.5,10,WHITE); cube(o,0,.7,0,7,3.5,7,WHITE); cube(o,0,4.2,0,5,2.5,5,GOLD);
      cyl(o,0,6.7,0,1.8,.7,GOLD); lathe(o,0,7.4,0,[[1.8,0],[2.2,.8],[1.9,1.7],[1,2.4],[.3,2.7],[0,3]],GOLD); cone(o,0,10.3,0,.12,1,GOLD);
      for (const x of [-3,3]) for (const z of [-3,3]) { cube(o,x,4.2,z,1.1,1,1.1,WHITE); dome(o,x,5.2,z,.75,GOLD,1.2); }
      for (const z of [-3.55,3.55]) door(o,z,1.8,2.6); },
    facts:["Entrances on several sides, a sign of welcome to all","A fluted or lotus-like main dome","Often set beside water (sarovar)"] },
  "Synagogue": { build(o) {
      cube(o,0,0,0,10,.5,12,"#b9ad99",3); cube(o,0,.5,1,8,6,9,"#e0d3b8",2); gable(o,0,6.5,1,8.4,2,9.4,"#6b7280");
      for (const x of [-3,-1,1,3]) cyl(o,x,.5,-4.5,.35,5,WHITE); cube(o,0,5.5,-4.5,8,.8,1.2,WHITE); gable(o,0,6.3,-4.5,8,1.6,1.2,WHITE); door(o,-3.55,1.6,3); cyl(o,0,5,-3.6,.6,.1,"#3b5fa0"); },
    facts:["Styles vary widely between countries","The ark holding the Torah scrolls is the focus inside","This model shows one classical style"] },
  "Parsi fire temple": { build(o) {
      cube(o,0,0,0,11,.7,10,"#b9ad99",3); cube(o,0,.7,1,9,4.5,7,"#e8d9bb",2); cube(o,0,5.2,1,9.6,.5,7.6,DARK,2); dome(o,0,5.7,1,2,"#e8d9bb",.8);
      for (const x of [-3.5,-1.2,1.2,3.5]) cyl(o,x,.7,-3.5,.3,3.6,WHITE); cube(o,0,4.3,-3.5,8.4,.6,1,WHITE); door(o,-2.55,1.6,3); },
    facts:["A sacred fire is kept in an inner chamber","Many Indian examples use Persian-style columns","Entry to the inner areas is restricted"] },
  "Lotus-shaped house of worship": { build(o) {
      lathe(o,0,0,0,[[9,0],[9,.3],[0,.3]],"#5d94b5",24); cyl(o,0,.3,0,5,.8,"#cfc8b8",18);
      for (const [r,h,n,off] of [[5,3.5,9,0],[3.3,6,9,Math.PI/9],[1.8,7.5,9,0]]) for (let k = 0; k < n; k++) {
        const a = off + k*2*Math.PI/n, pt = (rr,aa,y) => [rr*Math.cos(aa), y, rr*Math.sin(aa)];
        o.push({ p:[pt(r*.8,a-.3,1.1), pt(r*.8,a+.3,1.1), pt(r,a+.18,h*.65), pt(r*.75,a,h), pt(r,a-.18,h*.65)], color:shade("#f4f1ea", .75+.25*Math.abs(Math.cos(a))) }); } },
    facts:["Inspired by the Lotus Temple in Delhi, a Bahá'í House of Worship","Petals arranged in rings of nine","Open to people of all faiths"] }
};
temple = function () {
  screen.innerHTML = `<h2>Sacred architecture</h2><label for="st">Choose a building</label><select id="st">${Object.keys(SACRED).map(k => `<option>${k}</option>`).join("")}</select>
    <label for="sc">Size</label><input id="sc" type="range" min="0.5" max="2" step="0.1" value="1"><div id="v"></div><div id="math" aria-live="polite"></div>`;
  const make = () => {
    const s = SACRED[$("st").value], k = +$("sc").value, out = [];
    s.build(out);
    out.forEach(f => f.p = f.p.map(p => p.map(v => v*k)));
    const all = out.flatMap(f => f.p), span = n => Math.max(...all.map(p => p[n])) - Math.min(...all.map(p => p[n]));
    const w = span(0), h = span(1), d = span(2);
    ground(out, w*1.7, d*1.7, "#a9b782");
    viewer($("v"), out, Math.max(w,h,d), [0, 1.7, -d/2 - 3], h/2);
    $("math").innerHTML = `<h3>Main features</h3><ul>${s.facts.map(f => `<li>${f}</li>`).join("")}</ul><h3>Geometry of this model</h3>
      <ul><li>Width ${w.toFixed(1)} m, depth ${d.toFixed(1)} m, height ${h.toFixed(1)} m</li><li>Height ÷ width = ${(h/w).toFixed(3)} (golden ratio φ = 1.618)</li></ul>
      <p class="note">Simplified teaching models with illustrative sizes, not measured drawings. Check historical details with a reliable source.</p>`;
  };
  $("st").onchange = $("sc").onchange = make;
  make(); back(dashboard);
};

/* ---------- realistic interior planner ---------- */
// Each part: [x, y(up), z, width, height, depth, colour, round?] as fractions of the whole item
const legs = c => [[0,0,0],[.9,0,0],[0,0,.9],[.9,0,.9]].map(([x,y,z]) => [x,y,z,.1,.9,.1,c]);
const table = c => [...legs("#5a3d28"), [0,.9,0,1,.1,1,c]];
const chair = c => [...[[0,0],[.85,0],[0,.85],[.85,.85]].map(([x,z]) => [x,0,z,.15,.45,.15,"#5a3d28"]), [0,.45,0,1,.08,1,c], [0,.53,0,1,.47,.14,c]];
const sofa = c => [[0,0,0,1,.45,1,c],[0,.45,0,1,.55,.28,c],[0,.45,.28,.1,.2,.72,c],[.9,.45,.28,.1,.2,.72,c],[.12,.45,.32,.37,.1,.64,"#e8dcc8"],[.51,.45,.32,.37,.1,.64,"#e8dcc8"]];
const bed = c => [[0,0,0,1,.4,1,"#7a5235"],[0,0,0,1,1,.07,"#5a3d28"],[.03,.4,.08,.94,.2,.9,"#f1ede4"],[.1,.6,.1,.35,.09,.18,"#ffffff"],[.55,.6,.1,.35,.09,.18,"#ffffff"],[.03,.6,.45,.94,.05,.53,c]];
const cupboard = c => [[0,0,0,1,1,.96,c],[.46,.45,.96,.02,.15,.04,"#222222"],[.53,.45,.96,.02,.15,.04,"#222222"],[.495,.02,.96,.01,.96,.01,"#222222"]];
const shelf = c => [[0,0,0,.05,1,1,c],[.95,0,0,.05,1,1,c],...[0,.25,.5,.75,.96].map(y => [0,y,0,1,.04,1,c]),...[.04,.29,.54,.79].map((y,n) => [.1+n*.08,y,.15,.5,.17,.7,["#a8432f","#2f5f8a","#4e7d4a","#c29a35"][n]])];
const counter = (c, top) => [[0,0,0,1,.9,1,c],[0,.9,0,1,.1,1,top]];
// name: [width, depth, height, parts]
const FURN = {
  Sofa:[2,.9,.85,sofa("#3f6b78")], "Single sofa":[1,.9,.85,sofa("#a8553c")], "L-sofa":[2.4,1.8,.85,[[0,0,0,1,.45,.5,"#5f6b7a"],[0,0,.5,.38,.45,.5,"#5f6b7a"],[0,.45,0,1,.55,.14,"#4b5563"],[0,.45,.14,.1,.55,.86,"#4b5563"]]],
  Chair:[.55,.55,.9,chair("#8a5a38")], "Office chair":[.65,.65,1.1,[[.42,0,.42,.16,.4,.16,"#222222",1],[.15,0,.15,.7,.05,.7,"#333333",1],[.05,.4,.05,.9,.1,.9,"#1f2937"],[.1,.5,.05,.8,.5,.15,"#1f2937"]]],
  Stool:[.4,.4,.45,[[.38,0,.38,.24,.9,.24,"#5a3d28",1],[0,.9,0,1,.1,1,"#8a5a38",1]]], "Bean bag":[.8,.8,.6,[[0,0,0,1,.5,1,"#c0392b",1],[.15,.5,.1,.7,.5,.5,"#c0392b",1]]],
  Table:[1.2,.7,.75,table("#9c6b45")], "Coffee table":[1,.6,.45,table("#6f4a30")], Dining:[2,1.6,.8,[[.18,0,.28,.06,.9,.06,"#5a3d28"],[.76,0,.28,.06,.9,.06,"#5a3d28"],[.18,0,.66,.06,.9,.06,"#5a3d28"],[.76,0,.66,.06,.9,.06,"#5a3d28"],[.15,.9,.25,.7,.1,.5,"#9c6b45"],...[.22,.58].flatMap(x => [[x,0,0,.2,.55,.2,"#7a5235"],[x,.55,0,.2,.55,.04,"#7a5235"],[x,0,.8,.2,.55,.2,"#7a5235"],[x,.55,.96,.2,.55,.04,"#7a5235"]])]],
  "Study desk":[1.3,.65,.75,[...table("#b98b4e"),[.35,1,.1,.3,.45,.06,"#1f2937"]]], "Office desk":[1.6,.8,.75,[[0,0,0,.3,.9,1,"#6b7280"],[.95,0,0,.05,.9,1,"#6b7280"],[0,.9,0,1,.1,1,"#d6c3a1"]]],
  Bed:[1.6,2,.9,bed("#3f6b78")], "Single bed":[1,2,.8,bed("#7a8f5a")], "Bunk bed":[1,2,1.7,[...[[0,0],[.92,0],[0,.96],[.92,.96]].map(([x,z]) => [x,0,z,.08,1,.04,"#5a3d28"]),[0,.2,0,1,.1,1,"#3f6b78"],[0,.72,0,1,.1,1,"#a8553c"]]], "Hospital bed":[1,2.1,.9,[...legs("#9ca3af").map(l => [l[0],0,l[2],.1,.5,.1,"#9ca3af"]),[0,.5,0,1,.2,1,"#e5e7eb"],[0,.5,0,1,.5,.05,"#9ca3af"],[.1,.7,.08,.8,.08,.16,"#ffffff"],[0,.7,.45,1,.04,.55,"#7fb3d5"]]],
  Cradle:[.6,1,.7,[[0,0,.1,1,.1,.08,"#5a3d28"],[0,0,.82,1,.1,.08,"#5a3d28"],[0,.35,0,1,.15,1,"#e0b98a"],[0,.5,0,.08,.5,1,"#b98b4e"],[.92,.5,0,.08,.5,1,"#b98b4e"]]],
  Wardrobe:[1.6,.6,2.1,cupboard("#8a5a38")], "Chest of drawers":[1,.5,.9,[[0,0,0,1,1,.96,"#9c6b45"],...[.2,.5,.8].map(y => [.35,y,.96,.3,.03,.04,"#222222"])]], "Side table":[.5,.5,.55,table("#8a5a38")], "Dressing table":[1,.45,1.6,[[0,0,0,1,.45,1,"#9c6b45"],[.2,.45,0,.6,.55,.08,"#b9dbe8"]]],
  Shelf:[1,.4,1.8,shelf("#7a5235")], "Shoe rack":[.9,.35,.7,shelf("#4b5563")], "TV unit":[1.6,.45,1.3,[[0,0,0,1,.35,1,"#6f4a30"],[.45,.35,.35,.1,.1,.2,"#222222"],[.08,.45,.4,.84,.55,.1,"#111827"]]], "Filing cabinet":[.5,.6,1.3,cupboard("#9ca3af")],
  "Kitchen counter":[2,.65,.9,counter("#b98b4e","#374151")], Stove:[.8,.65,.95,[...counter("#d1d5db","#1f2937"),...[.18,.6].map(x => [x,1,.3,.22,.05,.28,"#9ca3af",1])]], Sink:[.8,.65,1.05,[...counter("#b98b4e","#d1d5db").map(p => [p[0],p[1]*.8,p[2],p[3],p[4]*.8,p[5],p[6]]),[.25,.8,.25,.5,.03,.5,"#6b7280",1],[.46,.8,.05,.08,.2,.08,"#9ca3af",1]]], Fridge:[.75,.7,1.8,[[0,0,0,1,1,.95,"#dfe3e8"],[0,.62,.95,1,.01,.01,"#6b7280"],[.1,.68,.95,.06,.2,.05,"#4b5563"],[.1,.35,.95,.06,.2,.05,"#4b5563"]]],
  "Washing machine":[.65,.65,.9,[[0,0,0,1,1,.95,"#e5e7eb"],[.2,.25,.95,.6,.5,.05,"#334155"]]], Toilet:[.45,.7,.8,[[.1,0,.3,.8,.5,.65,"#f8fafc",1],[0,.4,0,1,.6,.3,"#f1f5f9"]]], "Wash basin":[.6,.45,.9,[[.4,0,.2,.2,.8,.3,"#e5e7eb",1],[0,.8,0,1,.2,1,"#f8fafc",1]]], Bathtub:[1.7,.8,.6,[[0,0,0,1,1,.12,"#f8fafc"],[0,0,.88,1,1,.12,"#f8fafc"],[0,0,.12,.07,1,.76,"#f8fafc"],[.93,0,.12,.07,1,.76,"#f8fafc"],[.07,0,.12,.86,.5,.76,"#a9d6ea"]]], Shower:[.9,.9,2.1,[[0,0,0,1,.05,1,"#cbd5e1"],[0,0,0,.04,1,1,"#b9dbe8"],[.45,.05,0,.06,.9,.06,"#6b7280"],[.35,.9,0,.3,.04,.3,"#6b7280",1]]],
  Plant:[.45,.45,1.1,[[.2,0,.2,.6,.35,.6,"#a8553c",1],[0,.35,0,1,.4,1,"#3f7d46",1],[.2,.75,.2,.6,.25,.6,"#4f9457",1]]], Lamp:[.4,.4,1.5,[[.2,0,.2,.6,.04,.6,"#374151",1],[.45,.04,.45,.1,.75,.1,"#374151",1],[0,.75,0,1,.25,1,"#f4d58d",1]]], Rug:[2,1.4,.03,[[0,0,0,1,.6,1,"#8f3b2e"],[.08,.6,.1,.84,.3,.8,"#d9a85f"],[.2,.9,.25,.6,.1,.5,"#8f3b2e"]]], Fan:[1.2,1.2,2.8,[[.46,.9,.46,.08,.1,.08,"#6b7280",1],[0,.88,.45,1,.015,.1,"#8a5a38"],[.45,.88,0,.1,.015,1,"#8a5a38"]]], "AC unit":[1,.25,2.4,[[0,.85,0,1,.15,1,"#f1f5f9"]]], Curtain:[1.5,.12,2.4,[0,1,2,3,4,5].map(n => [n/6,0,n%2 ? .4 : 0,1/6,1,.6,n%2 ? "#7c3f58" : "#93506b"])], Mirror:[.8,.08,1.9,[[0,.1,0,1,.9,1,"#8a5a38"],[.08,.14,.9,.84,.82,.1,"#b9dbe8"]]],
  Piano:[1.5,.65,1.2,[[0,0,0,1,1,.6,"#111111"],[0,.55,.6,1,.1,.4,"#111111"],[.05,.65,.65,.9,.03,.3,"#f8fafc"]]], Treadmill:[.8,1.7,1.3,[[0,0,0,1,.15,1,"#374151"],[.15,.15,.2,.7,.03,.75,"#111111"],[0,.15,0,.08,.85,.08,"#6b7280"],[.92,.15,0,.08,.85,.08,"#6b7280"],[0,.9,0,1,.1,.12,"#1f2937"]]], Aquarium:[1,.4,1.2,[[0,0,0,1,.55,1,"#5a3d28"],[0,.55,0,1,.45,1,"#4aa3c7"]]], Swing:[1.5,.7,2.2,[[0,0,.45,.05,1,.1,"#5a3d28"],[.95,0,.45,.05,1,.1,"#5a3d28"],[0,.96,.45,1,.04,.1,"#5a3d28"],[.2,.25,.2,.6,.04,.6,"#9c6b45"],[.2,.29,.48,.02,.67,.04,"#222222"],[.78,.29,.48,.02,.67,.04,"#222222"]]],
  Blackboard:[2.4,.1,2,[[0,.4,0,1,.6,1,"#7a5235"],[.03,.43,.9,.94,.54,.1,"#1f4d3a"]]], "School bench":[1.2,.9,.8,[[0,0,0,.06,.9,.35,"#4b5563"],[.94,0,0,.06,.9,.35,"#4b5563"],[0,.9,0,1,.1,.4,"#b98b4e"],[0,.5,.7,1,.08,.3,"#b98b4e"],[0,0,.8,.06,.5,.1,"#4b5563"],[.94,0,.8,.06,.5,.1,"#4b5563"]]], "Reception desk":[2,.8,1.1,[[0,0,0,1,1,.2,"#6f4a30"],[0,0,.2,.15,.75,.8,"#6f4a30"],[0,.7,.2,1,.05,.8,"#d6c3a1"]]],
  Jali:[1.2,.12,2,[...[0,.19,.38,.57,.76,.95].map(x => [x,0,0,.05,1,1,"#a8553c"]),...[0,.16,.32,.48,.64,.8,.97].map(y => [0,y,0,1,.03,1,"#a8553c"])]],
  Mandir:[.9,.6,1.7,[[0,0,0,1,.4,1,"#8a5a38"],[0,.4,0,.1,.35,.2,"#b98b4e"],[.9,.4,0,.1,.35,.2,"#b98b4e"],[0,.4,.8,.1,.35,.2,"#b98b4e"],[.9,.4,.8,.1,.35,.2,"#b98b4e"],[0,.75,0,1,.08,1,"#b98b4e"],[.2,.83,.2,.6,.12,.6,"#d4a72c",1],[.4,.95,.4,.2,.05,.2,"#d4a72c",1]]], Diya:[.2,.2,.15,[[0,0,0,1,.5,1,"#a8553c",1],[.4,.5,.4,.2,.5,.2,"#ffb703",1]]], Kalash:[.3,.3,.45,[[.2,0,.2,.6,.15,.6,"#c9a227",1],[0,.15,0,1,.5,1,"#d4a72c",1],[.3,.65,.3,.4,.2,.4,"#c9a227",1],[.2,.85,.2,.6,.15,.6,"#4f9457",1]]],
  Partition:[2,.12,2.4,[[0,0,0,1,1,1,"#9aa5b1"]]], "Glass partition":[2,.08,2.4,[[0,0,0,.03,1,1,"#4b5563"],[.97,0,0,.03,1,1,"#4b5563"],[0,.97,0,1,.03,1,"#4b5563"],[.03,0,.3,.94,.97,.4,"#b9dbe8"]]], Door:[1,.12,2.1,[[0,0,0,1,1,1,"#7a5235"],[.8,.45,.9,.08,.04,.3,"#d4a72c"]]], Window:[1.2,.12,2.1,[[0,.4,0,1,.6,1,"#7a5235"],[.06,.44,.6,.41,.52,.45,"#b9dbe8"],[.53,.44,.6,.41,.52,.45,"#b9dbe8"]]]
};
planner = function (i) {
  const p = data.projects[i];
  const s = p.interior = p.interior || { w:6, d:4, style:"Modern", items:[] };
  s.items.forEach(o => { if (o.r === undefined) o.r = o.turned ? 1 : 0; });
  let sel = -1;
  screen.innerHTML = `<h2>${safe(p.name)}: interior planner</h2>
    <label for="rw">Room width (m)</label><input id="rw" type="number" min="2" max="30" step="0.1">
    <label for="rd">Room depth (m)</label><input id="rd" type="number" min="2" max="30" step="0.1">
    <label for="sy">Style (floor and walls)</label><select id="sy">${Object.keys(STYLES).map(k => `<option>${k}</option>`).join("")}</select>
    <div style="max-height:170px;overflow:auto">${Object.keys(FURN).map(n => `<button type="button" class="alt" data-add="${n}">${n}</button>`).join("")}</div>
    <p class="note">Tap an item to add it, then drag it.</p><svg id="room" style="touch-action:none;max-height:440px"></svg>
    <button type="button" id="turn">Turn 90°</button><button type="button" id="del">Remove</button><button type="button" class="alt" id="see">Update 3D view</button>
    <p id="geo" aria-live="polite"></p><div id="v"></div>`;
  const svg = $("room");
  $("rw").value = s.w; $("rd").value = s.d; $("sy").value = s.style;
  const dims = o => o.r % 2 ? [FURN[o.n][1], FURN[o.n][0]] : [FURN[o.n][0], FURN[o.n][1]];
  // parts of one item after turning, as fractions of its footprint
  const parts = o => FURN[o.n][3].map(([x,y,z,w,h,d,c,round]) => {
    for (let k = 0; k < o.r; k++) [x,z,w,d] = [1-z-d, x, d, w];
    return [x,y,z,w,h,d,c,round];
  });
  function draw() {
    s.items.forEach(o => { const [w,d] = dims(o); o.x = Math.max(0, Math.min(s.w-w, o.x)); o.y = Math.max(0, Math.min(s.d-d, o.y)); });
    save();
    svg.setAttribute("viewBox", `-0.15 -0.15 ${s.w+.3} ${s.d+.3}`);
    svg.innerHTML = `<rect width="${s.w}" height="${s.d}" fill="${STYLES[s.style][0]}" stroke="#14284b" stroke-width="0.12"/>` + s.items.map((o,k) => {
      const [W,D] = dims(o);
      const shapes = parts(o).sort((a,b) => (a[1]+a[4]) - (b[1]+b[4])).map(([x,y,z,w,h,d,c,round]) => round
        ? `<ellipse cx="${o.x+(x+w/2)*W}" cy="${o.y+(z+d/2)*D}" rx="${w*W/2}" ry="${d*D/2}" fill="${c}" stroke="#0004" stroke-width=".012"/>`
        : `<rect x="${o.x+x*W}" y="${o.y+z*D}" width="${w*W}" height="${d*D}" rx=".03" fill="${c}" stroke="#0004" stroke-width=".012"/>`).join("");
      return `<g data-k="${k}" style="cursor:move"><title>${o.n}</title><rect x="${o.x}" y="${o.y}" width="${W}" height="${D}" fill="transparent" stroke="${k === sel ? "#e11d1d" : "none"}" stroke-width=".05"/>${shapes}</g>`;
    }).join("");
    const used = s.items.filter(o => o.n !== "Rug" && o.n !== "Fan" && o.n !== "AC unit").reduce((a,o) => a + dims(o)[0]*dims(o)[1], 0), area = s.w*s.d;
    $("geo").innerHTML = `${sel >= 0 ? `Selected: <b>${s.items[sel].n}</b><br>` : ""}Area <b>${area.toFixed(2)} m²</b>, diagonal <b>${Math.hypot(s.w,s.d).toFixed(2)} m</b>, side ratio <b>${(Math.max(s.w,s.d)/Math.min(s.w,s.d)).toFixed(3)}</b>.<br>Furniture footprints: <b>${used.toFixed(2)} m² (${(used/area*100).toFixed(1)}%)</b>.`;
  }
  function see() {
    const out = [], [floor, , wall] = STYLES[s.style], X = -s.w/2, Z = -s.d/2;
    ground(out, s.w, s.d, floor);
    box(out, X, 0, Z+s.d, s.w, 2.8, .1, wall, 1); box(out, X-.1, 0, Z, .1, 2.8, s.d, wall, 1); box(out, X+s.w, 0, Z, .1, 2.8, s.d, wall, 1);
    s.items.forEach(o => {
      const [W,D] = dims(o), H = FURN[o.n][2];
      parts(o).forEach(([x,y,z,w,h,d,c,round]) => {
        const px = X + o.x + x*W, pz = Z + s.d - o.y - (z+d)*D;   // plan is flipped front to back
        if (round) cyl(out, px + w*W/2, y*H, pz + d*D/2, Math.min(w*W, d*D)/2, h*H, c, 10);
        else box(out, px, y*H, pz, w*W, h*H, d*D, c, .7);
      });
    });
    viewer($("v"), out, Math.max(s.w,s.d), [0, 1.6, Z]);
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
  screen.querySelectorAll("[data-add]").forEach(b => b.onclick = () => { s.items.push({ n:b.dataset.add, x:(s.w-FURN[b.dataset.add][0])/2, y:(s.d-FURN[b.dataset.add][1])/2, r:0 }); sel = s.items.length-1; draw(); });
  $("turn").onclick = () => { if (s.items[sel]) { s.items[sel].r = (s.items[sel].r+1)%4; draw(); } };
  $("del").onclick = () => { if (s.items[sel]) { s.items.splice(sel,1); sel = -1; draw(); } };
  for (const [id,k] of [["rw","w"],["rd","d"]]) $(id).onchange = () => { s[k] = Math.max(2, Math.min(30, +$(id).value || 2)); $(id).value = s[k]; draw(); };
  $("sy").onchange = () => { s.style = $("sy").value; draw(); };
  $("see").onclick = see;
  draw(); see(); back(() => project(i));
};

/* ---------- rating and suggestions ---------- */
review = function () {
  let stars = 0;
  screen.innerHTML = `<h2>Rate and suggest</h2><div>${[1,2,3,4,5].map(n => `<button type="button" class="alt" data-r="${n}" aria-label="${n} stars">☆</button>`).join("")}</div>
    <label for="why">Problem you faced (optional)</label><input id="why" maxlength="500">
    <label for="idea">Suggestion to make this better (optional)</label><input id="idea" maxlength="500">
    <button type="button" id="send">Send</button><p id="more" role="status"></p>`;
  screen.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { stars = +b.dataset.r; screen.querySelectorAll("[data-r]").forEach(x => x.textContent = +x.dataset.r <= stars ? "★" : "☆"); });
  $("send").onclick = () => {
    if (!stars) return $("more").textContent = "Please choose a star rating first.";
    data.review = { stars, text:$("why").value.trim(), suggestion:$("idea").value.trim() };
    data.feedback = [{ when:Date.now(), ...data.review }, ...(data.feedback || [])].slice(0, 50);
    log("evReview", [`${stars}/5`, data.review.text, data.review.suggestion].filter(Boolean).join(" | "));
    $("more").textContent = "Thank you!";
    $("why").value = $("idea").value = "";
  };
  back(dashboard);
};
