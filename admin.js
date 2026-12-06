// Host panel (people, feedback, team, website editing). Only the host and agents can open it.
// The real protection is in the Firebase rules (firestore-rules.txt).
(() => {
  const el = id => document.getElementById(id);
  const original = { hero:TEXT.en.hero, intro:TEXT.en.intro, name:"STHAPATYA" };
  const colour = (v, d) => /^#[0-9a-f]{6}$/i.test(v || "") ? v : d;
  let content = {};
  function apply(c) {
    content = c || {};
    TEXT.en.hero = content.hero || original.hero; TEXT.en.intro = content.intro || original.intro;
    document.querySelector(".brand").textContent = content.name || original.name;
    document.documentElement.style.setProperty("--ink", colour(content.ink, "#14284b"));
    document.documentElement.style.setProperty("--clay", colour(content.clay, "#a84a2a"));
    if (!el("notice")) document.querySelector("header").insertAdjacentHTML("afterend", '<div id="notice" style="text-align:center;padding:8px;background:#f4e3b2" hidden></div>');
    el("notice").textContent = content.notice || ""; el("notice").hidden = !content.notice;
  }

  window.onCloud = async ({ F, db, user }) => {
    try { const s = await F.getDoc(F.doc(db, "site", "content")); apply(s.exists() ? s.data() : {}); } catch (e) { console.error(e); }
    const button = el("host");
    button.hidden = true;
    if (!user) return;
    const isHost = user.email === window.HOST_EMAIL;
    let team = [];
    try { const s = await F.getDoc(F.doc(db, "admin", "team")); if (s.exists()) team = s.data().emails || []; } catch (e) { /* ordinary users cannot read this */ }
    if (!isHost && !team.includes(user.email)) return;
    button.hidden = false;
    button.textContent = isHost ? "Host panel" : "Agent panel";

    async function panel(tab) {
      const tabs = ["People", "Feedback", ...(isHost ? ["Team"] : []), "Edit website"];
      const frame = html => {
        screen.innerHTML = `<h2>${isHost ? "Host" : "Agent"} panel</h2><p>${tabs.map(n => `<button type="button" class="${n === tab ? "" : "alt"}" data-tab="${n}">${n}</button>`).join("")}</p>${html}<p><button type="button" class="alt" id="close">Close panel</button></p>`;
        screen.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => panel(b.dataset.tab));
        el("close").onclick = () => dashboard();
      };
      try {
        if (tab === "People" || tab === "Feedback") {
          const people = (await F.getDocs(F.collection(db, "users"))).docs.map(d => d.data());
          const nameOf = x => (x.profile && x.profile.name) || x.name || x.email;
          if (tab === "Feedback") {
            const all = people.flatMap(x => (x.feedback || []).map(f => ({ ...f, who:nameOf(x), email:x.email }))).sort((a, b) => b.when - a.when);
            const avg = people.filter(x => x.review).map(x => +x.review.stars);
            return frame(`<p>Average rating: <b>${avg.length ? (avg.reduce((a, b) => a + b, 0)/avg.length).toFixed(1) : "none yet"}</b></p>` +
              (all.map(f => `<div class="project"><b>${safe(f.stars)}/5</b> ${safe(f.who)} (${safe(f.email)}), ${safe(new Date(f.when).toLocaleDateString())}<br>Problem: ${safe(f.text || "-")}<br>Suggestion: ${safe(f.suggestion || "-")}</div>`).join("") || "<p>No feedback yet.</p>"));
          }
          frame(`<p>People signed in: <b>${people.length}</b>. View only.</p><input id="who" placeholder="Search by name or email" aria-label="Search people">` +
            people.map(x => `<details class="project" data-person="${safe((nameOf(x) + " " + x.email).toLowerCase())}"><summary><b>${safe(nameOf(x))}</b> (${safe(x.email)})</summary>
              <p>Company: ${safe((x.profile && x.profile.company) || "-")}<br>Role: ${safe((x.profile && (x.profile.roleText || TEXT.en.roles[x.profile.role])) || "-")}</p>
              ${JSON.parse(x.projects || "[]").map(p => `<details><summary>${safe(p.name)}: ${safe(TEXT.en.types[p.type])}, ${safe(p.length)} × ${safe(p.width)} m${p.state ? " (" + safe(p.state) + ")" : ""}</summary>
                <p>Materials: ${safe((p.confirmed || []).map(([m, q]) => m + " " + q).join(", ") || "none confirmed")}<br>Interior items: ${safe(((p.interior && p.interior.items) || []).map(o => o.n).join(", ") || "none")}<br>Studio pieces: ${safe((p.studio || []).length)}</p></details>`).join("") || "<p>No projects.</p>"}
              <details><summary>Activity</summary><ul>${(x.history || []).map(h => `<li>${safe(new Date(h.when).toLocaleString())}: ${safe(TEXT.en[h.key] || h.key)}, ${safe(h.detail)}</li>`).join("")}</ul></details></details>`).join(""));
          el("who").oninput = () => screen.querySelectorAll("[data-person]").forEach(d => d.hidden = !d.dataset.person.includes(el("who").value.trim().toLowerCase()));
        } else if (tab === "Team") {
          const s = await F.getDoc(F.doc(db, "admin", "team"));
          team = s.exists() ? s.data().emails || [] : [];
          frame(`<p>Agents can view people and feedback and edit website text and colours. They cannot add other agents.</p>
            ${team.map((m, k) => `<div class="row"><span>${safe(m)}</span><button type="button" data-drop="${k}">Remove</button></div>`).join("") || "<p>No agents yet.</p>"}
            <form id="addAgent"><label for="agent">Agent's Gmail</label><input id="agent" type="email" required><button>Add agent</button></form>`);
          const put = async list => { await F.setDoc(F.doc(db, "admin", "team"), { emails:list }); panel("Team"); };
          const fail = e => alert("Could not save: " + e.message);
          el("addAgent").onsubmit = e => { e.preventDefault(); const m = el("agent").value.trim().toLowerCase(); put([...new Set([...team, m])]).catch(fail); };
          screen.querySelectorAll("[data-drop]").forEach(b => b.onclick = () => put(team.filter((_, k) => k !== +b.dataset.drop)).catch(fail));
        } else {
          const field = (id, label, v, type = "text") => `<label for="c_${id}">${label}</label><input id="c_${id}" type="${type}" maxlength="200" value="${safe(v || "")}">`;
          const user = location.hostname.endsWith(".github.io") ? location.hostname.split(".")[0] : "";
          frame(`<p>Changes appear for everyone after they reload.</p><form id="site">
            ${field("name", "Website name at the top", content.name || original.name)}
            ${field("hero", "Welcome heading (English)", content.hero || original.hero)}
            ${field("intro", "Welcome text (English)", content.intro || original.intro)}
            ${field("notice", "Announcement bar (leave empty to hide)", content.notice)}
            ${field("ink", "Header and text colour", colour(content.ink, "#14284b"), "color")}
            ${field("clay", "Button colour", colour(content.clay, "#a84a2a"), "color")}
            <button>Publish changes</button></form><p id="saved" role="status"></p>
            <h3>Edit the code</h3><p>Only people added as collaborators on GitHub can save code changes.</p>
            ${user ? `<a href="https://github.com/${safe(user)}/${safe(user)}.github.io" target="_blank" rel="noopener">Open the code on GitHub</a>` : "<p>This link appears on your published website.</p>"}`);
          el("site").onsubmit = async e => {
            e.preventDefault();
            const c = {};
            ["name","hero","intro","notice","ink","clay"].forEach(k => c[k] = el("c_" + k).value.trim());
            try { await F.setDoc(F.doc(db, "site", "content"), c); apply(c); el("saved").textContent = "Published."; }
            catch (err) { el("saved").textContent = "Could not publish: " + err.message; }
          };
        }
      } catch (e) { frame(`<p class="error">Blocked or failed: ${safe(e.message)}. Check that the new Firebase rules are published.</p>`); }
    }
    button.onclick = () => { panel("People"); scrollTo(0, 0); };
  };
})();
