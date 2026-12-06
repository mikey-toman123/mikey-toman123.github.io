// A more detailed 3D view of the building: furniture, windows, doors, floors, roof and garden
(() => {
  // item: [name, how many at most]. Large rooms get several, in rows.
  const FILL = [
    [/bed/i, [["Bed",1],["Wardrobe",1],["Side table",1]]], [/living/i, [["Sofa",1],["Coffee table",1],["TV unit",1],["Plant",1]]],
    [/kitchen|pantry/i, [["Kitchen counter",1],["Fridge",1],["Stove",1],["Sink",1]]], [/toilet|wash|bath/i, [["Toilet",1],["Wash basin",1]]],
    [/class|lecture/i, [["Blackboard",1],["School bench",20]]], [/ward|guest|flat/i, [["Hospital bed",8],["Chest of drawers",1]]],
    [/dining|food|restaurant|main hall/i, [["Dining",9]]], [/librar|book|reading|shop|store|pharmacy/i, [["Shelf",12],["Study desk",2]]],
    [/work|office|staff|consult|digital|lab|meeting|study/i, [["Office desk",8],["Office chair",6]]],
    [/reception|lobby|issue|entrance/i, [["Reception desk",1],["Single sofa",2],["Plant",1]]],
    [/garbha|pooja|puja/i, [["Mandir",1],["Diya",2],["Kalash",1]]], [/stage|green/i, [["Chair",6],["Mirror",1]]], [/operation/i, [["Hospital bed",1],["Filing cabinet",2],["Lamp",2]]] ];

  function item(out, name, x, z) {
    const [W, D, H, parts] = FURN[name];
    parts.forEach(([a,b,c,w,h,d,col,round]) => round ? cyl(out, x+(a+w/2)*W, .02+b*H, z+(c+d/2)*D, Math.min(w*W,d*D)/2, h*H, col, 8) : box(out, x+a*W, .02+b*H, z+c*D, w*W, h*H, d*D, col, 1.2));
  }
  // places furniture in rows from the back of the room, only where it fits
  function furnish(out, name, x, z, w, d) {
    const rule = FILL.find(([re]) => re.test(name));
    if (!rule) return;
    let cx = x+.35, cz = z+.35, row = 0, total = 0;
    for (const [n, max] of rule[1]) {
      const [iw, id] = FURN[n];
      for (let k = 0; k < max && total < 24; k++) {
        if (cx+iw > x+w-.3) { cx = x+.35; cz += row+.6; row = 0; }
        if (iw > w-.65 || cz+id > z+d-.3) break;
        item(out, n, cx, cz); cx += iw+.55; row = Math.max(row, id); total++;
      }
    }
  }

  building3d = function (i) {
    const p = data.projects[i], L = p.length, W = p.width, H = 3, T = .18;
    const rooms = split(Object.entries(ROOMS[p.type]), 0, 0, L, W);
    const step = Math.max(1.2, Math.max(L,W)/24);
    const FLOOR = ["#d9bf94","#cfd6dc","#e6c9b5","#d3ddc4","#ddd3e2","#eadfb9"];
    screen.innerHTML = `<h2>${safe(p.name)}: 3D design</h2>
      <p><button type="button" data-look="cut">See inside</button><button type="button" class="alt" data-look="full">Full walls</button><button type="button" class="alt" data-look="roof">With roof</button></p>
      <div id="v"></div><p class="note">A concept picture with sample furniture. One floor, not a construction drawing.</p>
      <ul>${rooms.map(r => `<li>${safe(r.name)}: ${r.w.toFixed(2)} × ${r.h.toFixed(2)} m</li>`).join("")}</ul>`;
    const faces = [];
    let redraw;
    function make(look) {
      const out = faces, h = look === "cut" ? 1.5 : H;
      out.length = 0;
      ground(out, L*1.7, W*1.7, "#8fae6b");
      const flat = (x, z, w, d, color, layer) => { const tmp = []; quad(tmp, [x,.01,z], [x+w,.01,z], [x+w,.01,z+d], [x,.01,z+d], color, step); tmp.forEach(f => { f.ground = layer; out.push(f); }); };
      flat(-.9, -W/2-W*.3, 1.8, W*.3, "#b9aa93", 1.5);   // path to the entrance
      rooms.forEach((r, n) => {
        const x = r.x-L/2, z = r.y-W/2, base = FLOOR[n%6];
        // tiled floor in two shades
        const nx = Math.min(10, Math.ceil(r.w/.9)), nz = Math.min(10, Math.ceil(r.h/.9));
        for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++)
          out.push({ ground:1, color:shade(base, (a+b)%2 ? .93 : 1), p:[[x+a*r.w/nx,.01,z+b*r.h/nz],[x+(a+1)*r.w/nx,.01,z+b*r.h/nz],[x+(a+1)*r.w/nx,.01,z+(b+1)*r.h/nz],[x+a*r.w/nx,.01,z+(b+1)*r.h/nz]] });
        const wall = (wx, wz, len, alongX, outer) => {
          const put = (s, y, l, hh, color, t = T) => { if (hh <= 0 || l <= 0) return; alongX ? box(out, wx+s, y, wz+(T-t)/2, l, hh, t, color, step) : box(out, wx+(T-t)/2, y, wz+s, t, hh, l, color, step); };
          const paint = outer ? "#e7d3ac" : "#f1e9da", door = Math.min(1.1, len*.4), start = (len-door)/2;
          for (const s of [0, start+door]) {
            const side = start, win = Math.min(1.2, side*.6);
            if (outer && side > 1) {
              const gap = (side-win)/2;
              put(s, 0, gap, h, paint); put(s+gap+win, 0, gap, h, paint); put(s+gap, 0, win, Math.min(.9,h), paint);
              put(s+gap, .9, win, Math.min(2.1,h)-.9, "#8ecae6", .05); put(s+gap+win/2-.03, .9, .06, Math.min(2.1,h)-.9, "#5a3d28", .09);
              put(s+gap, 2.1, win, h-2.1, paint);
            } else put(s, 0, side, h, paint);
          }
          put(start, 0, .07, Math.min(2.2,h), "#6b4429"); put(start+door-.07, 0, .07, Math.min(2.2,h), "#6b4429");
          put(start, 2.2, door, h-2.2, paint);
        };
        wall(x, z, r.w, true, r.y < .01); wall(x, z, r.h, false, r.x < .01);
        if (r.x+r.w > L-.01) wall(x+r.w-T, z, r.h, false, true);
        if (r.y+r.h > W-.01) wall(x, z+r.h-T, r.w, true, true);
        if (look !== "roof") furnish(out, r.name, x, z, r.w, r.h);
      });
      if (look === "roof") {
        cube(out, 0, H, 0, L+.6, .25, W+.6, "#c9c2b4", step);
        for (const z of [-W/2-.25, W/2+.25]) cube(out, 0, H+.25, z, L+.6, .8, .12, "#a8553c", step);
        for (const x of [-L/2-.25, L/2+.25]) cube(out, x, H+.25, 0, .12, .8, W+.4, "#a8553c", step);
        cyl(out, L/3, H+.25, W/4, Math.min(1, W/8), 1.3, "#374151", 12);
      }
      for (const x of [-L*.68, L*.68]) for (const z of [-W*.6, 0, W*.6]) { cyl(out, x, 0, z, .18, 1.4, "#7a5235", 6); lathe(out, x, 1.2, z, [[.5,0],[1.1,.7],[.8,1.7],[0,2.3]], "#3f7d46", 9); }
      if (redraw) redraw();
    }
    make("cut");
    redraw = viewer($("v"), faces, Math.max(L,W), [0, 1.6, -W/2-2]);
    screen.querySelectorAll("[data-look]").forEach(b => b.onclick = () => { screen.querySelectorAll("[data-look]").forEach(x => x.className = x === b ? "" : "alt"); make(b.dataset.look); });
    back(() => project(i));
  };
})();
