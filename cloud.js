// Google sign-in, cloud saving, host dashboard, typed room requests and typed help
(async () => {
  const el = id => document.getElementById(id);

  /* ---------- rooms from a typed request (simple word matching, not AI) ---------- */
  // word to look for, room name, typical area in square metres
  const KINDS = [["bed ?room","Bedroom",12],["bath ?room|toilet|washroom","Toilet",4],["kitchen","Kitchen",9],["living|hall","Living",18],["dining","Dining",10],["pooja|puja|prayer","Pooja room",4],["study","Study",8],["store","Store",5],["balcony","Balcony",5],
    ["class ?room","Classroom",50],["library","Library",50],["staff ?room","Staff room",25],["lab","Laboratory",60],["ward","Ward",60],["consult","Consulting room",12],["operation","Operation theatre",36],["pharmacy","Pharmacy",15],["reception","Reception",15],["meeting","Meeting room",20],["office|cabin","Office",12],["pantry","Pantry",8]];
  const NUM = { one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10 };
  function readRooms(text) {
    const rooms = {};
    for (const [word, name, area] of KINDS) {
      const m = text.toLowerCase().match(new RegExp("(?:(\\d+|" + Object.keys(NUM).join("|") + ")\\s+)?\\b(?:" + word + ")"));
      if (!m) continue;
      const count = Math.min(20, m[1] ? NUM[m[1]] || +m[1] : 1);
      for (let k = 1; k <= count; k++) rooms[count > 1 ? name + " " + k : name] = area;
    }
    return rooms;
  }
  const oldProject = project;
  project = i => {
    const p = data.projects[i];
    // the layout and the 3D preview both read the room list for this project's type
    oldProject(i);
    screen.querySelector("h2").insertAdjacentHTML("afterend", `<label for="ask">Describe the rooms you want</label>
      <input id="ask" placeholder="Example: 3 bedrooms, 2 toilets, kitchen, living, pooja room">
      <button type="button" id="make">Make layout</button><button type="button" class="alt" id="std">Standard layout</button><p class="error" id="askMsg" role="status"></p>
      <p class="note">This matches room names and numbers only. It does not understand directions, exact sizes or Vastu requests.</p>`);
    el("make").onclick = () => {
      const rooms = readRooms(el("ask").value), need = Object.values(rooms).reduce((a, b) => a + b, 0);
      if (!need) return el("askMsg").textContent = "I could not find any room names. Try: 2 bedrooms, kitchen, toilet.";
      if (need > p.length * p.width) return el("askMsg").textContent = `These rooms need about ${need} m², but your plot is ${(p.length * p.width).toFixed(2)} m².`;
      p.rooms = rooms; save(); project(i);
    };
    el("std").onclick = () => { delete p.rooms; save(); project(i); };
  };
  // use the custom room list wherever a project is drawn
  const standard = ROOMS.slice();
  const useRooms = fn => i => { const p = data.projects[i]; ROOMS[p.type] = p.rooms || standard[p.type]; fn(i); };
  project = useRooms(project);

  /* ---------- Google sign-in, AI help and cloud saving ---------- */
  if (!window.FIREBASE_CONFIG) return;
  const base = "https://www.gstatic.com/firebasejs/13.4.0/firebase-";
  let A, F, auth, db;
  try {
    const [app, a, f] = await Promise.all(["app","auth","firestore"].map(n => import(base + n + ".js")));
    A = a; F = f;
    const fire = app.initializeApp(window.FIREBASE_CONFIG);
    // AI help (Gemini through Firebase AI Logic), only when a reCAPTCHA key is set
    if (window.RECAPTCHA_KEY) try {
      const [check, ai] = await Promise.all(["app-check","ai"].map(n => import(base + n + ".js")));
      check.initializeAppCheck(fire, { provider:new check.ReCaptchaEnterpriseProvider(window.RECAPTCHA_KEY), isTokenAutoRefreshEnabled:true });
      const model = ai.getGenerativeModel(ai.getAI(fire, { backend:new ai.GoogleAIBackend() }), { model:window.AI_MODEL || "gemini-4-hydrogen",
        systemInstruction:"You are the help assistant of Sthapatya, a free pre-construction planning website. Answer briefly and simply, in the user's language. Pages: Home (projects, Archive, Bin), project page (layout, materials with + and -, Confirm materials, 3D preview, Interior planner, 3D Studio), Sacred architecture, Rate and suggest, Google sign-in at the top. You may explain building and geometry basics. For structural safety, loads, quantities or legal rules, say a qualified engineer must verify. Never invent website features." });
      window.askAI = async q => (await model.generateContent(q)).response.text();
    } catch (e) { console.error(e); }
    auth = A.getAuth(fire); db = F.getFirestore(fire);
  } catch (e) { console.error(e); return; }

  document.querySelector("header").insertAdjacentHTML("beforeend", '<button type="button" id="login">Sign in with Google</button><button type="button" id="host" hidden>Host</button><button type="button" id="wipe" hidden>Delete my data</button>');
  document.querySelector("header").style.flexWrap = "wrap";
  let user = null, ready = false, sent = "";

  const record = () => ({ email:user.email, name:user.displayName || "", profile:data.profile, projects:JSON.stringify(data.projects), history:(data.history || []).slice(0, 200), review:data.review || null, feedback:data.feedback || [] });
  async function upload() {
    if (!user || !ready) return;
    const now = JSON.stringify(record());
    if (now === sent) return;
    try { await F.setDoc(F.doc(db, "users", user.uid), JSON.parse(now)); sent = now; } catch (e) { console.error(e); }
  }
  setInterval(upload, 3000);
  const clearLocal = () => { data = { lang:data.lang, profile:null, projects:[], history:[] }; save(); };

  el("login").onclick = async () => {
    try {
      if (user) { await upload(); await A.signOut(auth); clearLocal(); location.reload(); return; }
      if (!confirm("If you sign in, your name, email, profile, projects, activity and review are saved online, and the owner of this website and their team can see them. Continue?")) return;
      await A.signInWithPopup(auth, new A.GoogleAuthProvider());
    } catch (e) { alert("Sign-in did not work: " + e.message); }
  };

  A.onAuthStateChanged(auth, async u => {
    user = u; ready = false;
    el("login").textContent = u ? "Sign out" : "Sign in with Google";
    el("wipe").hidden = !u;
    if (window.onCloud) window.onCloud({ F, db, user:u });
    if (!u) return;
    try {
      if (data.owner !== u.uid) {
        if (data.owner) clearLocal();   // another person's data stays out of this account
        const snap = await F.getDoc(F.doc(db, "users", u.uid));
        if (snap.exists()) {
          const old = snap.data(), key = p => JSON.stringify([p.name, p.type, p.length, p.width]);
          const have = new Set(data.projects.map(key));
          data.projects.push(...JSON.parse(old.projects || "[]").filter(p => !have.has(key(p))));
          data.profile = data.profile || old.profile;
          data.history = [...(data.history || []), ...(old.history || [])].slice(0, 500);
          data.review = data.review || old.review;
          data.feedback = [...(data.feedback || []), ...(old.feedback || [])].slice(0, 50);
        }
        data.owner = u.uid; data.lang = data.lang || "en"; save();
      }
      ready = true; showAvatar();
      data.profile ? dashboard() : profile();
      upload();
    } catch (e) { alert("Could not load your saved data: " + e.message); }
  });

  el("wipe").onclick = async () => {
    if (!confirm("Delete your saved data online and in this browser?")) return;
    try { ready = false; await F.deleteDoc(F.doc(db, "users", user.uid)); await A.signOut(auth); clearLocal(); location.reload(); }
    catch (e) { alert("Could not delete: " + e.message); }
  };

})();
