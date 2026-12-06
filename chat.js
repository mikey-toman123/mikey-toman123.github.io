// Help chat: ready answers with advice. Uses real AI when it has been set up (see config.js).
(() => {
  const ENGINEER = " This is general advice; a qualified engineer must confirm it for your building.";
  // [keywords, question, answer]
  const QA = [
    // using the website
    ["start begin use how website","How do I start?","Press Create new project, enter a name, building type and size, then follow Next through each step."],
    ["create new project make","How do I create a project?","On Home, press Create new project, fill the form and press Next."],
    ["edit continue change old project resume","How do I edit an old project?","On Home, press Continue / edit. You return to the step where you stopped."],
    ["delete remove bin trash","How do I delete a project?","Press the bin icon beside its name. It moves to Bin, where you can restore it."],
    ["restore recover deleted back","How do I restore a deleted project?","Open Bin on Home and press Restore. 'Delete forever' cannot be undone."],
    ["archive hide finished","What is Archive?","It puts finished or paused projects aside without deleting them."],
    ["size dimension rejected error minimum wrong","Why is my size rejected?","Each building type has a minimum side and area. Read the red message and increase that value."],
    ["blueprint layout rooms generate describe","How do I change the rooms?","In step 1, type for example '3 bedrooms, kitchen, 2 toilets' and press Make layout."],
    ["material add quantity plus minus list","How do I pick materials?","In step 2, use + and − or type a quantity, then press Next to see your list."],
    ["find search material missing","I can't find a material.","Use the search box, open Show more materials, or add your own."],
    ["download export save list print","How do I download my list?","In step 3, press Download list. The file opens in a spreadsheet app."],
    ["3d view rotate zoom walk inside","How do I use the 3D view?","Drag to rotate, use Zoom, and press Walk inside. 'With roof' shows the outside."],
    ["studio wall jali arch drag","How do I use 3D Studio?","Press Open 3D Studio in step 4. Tap Make room, add pieces, then drag them on the grid."],
    ["furniture interior sofa bed move turn","How do I arrange furniture?","In step 5, tap an item, drag it, and use Turn 90° or Remove."],
    ["temple church mosque stupa gurudwara sacred","Where are the temples and monuments?","On Home, press Sacred architecture and choose from the list."],
    ["language hindi kannada","How do I change language?","Press A / अ / ಅ at the top. Some newer screens are still in English."],
    ["login sign google account","How do I sign in?","Press Sign in with Google at the top and allow pop-ups. If there is no button, sign-in is not set up yet."],
    ["data saved lost safe privacy see","Is my data safe and who sees it?","As a guest it stays in your browser. If you sign in, it is saved online and the site owner and team can view it."],
    ["review rate feedback suggestion complain","How do I give feedback?","On Home, press Rate and suggest."],
    ["slow stuck blank not working bug problem","Something is not working.","Reload with Ctrl + Shift + R. If it still fails, note the step and send it through Rate and suggest."],
    ["free cost price pay","Is this website free?","Yes, using Sthapatya is free."],
    // building advice
    ["plan before construction first steps","What should I plan before building?","Confirm land documents and boundaries, test the soil, set a budget, hire a qualified professional, and get approvals before work starts." ],
    ["approval permit permission sanction","Do I need approval?","Usually yes. Check with your local municipal or panchayat authority before starting."],
    ["soil test ground foundation type","Why test the soil?","It shows how much load the ground can carry and helps the engineer choose the foundation."+ENGINEER],
    ["foundation footing depth","How deep should the foundation be?","It depends on soil, load and water level. Do not use a fixed number without a site study."+ENGINEER],
    ["cement type opc ppc grade","Which cement should I use?","PPC is common for general work; OPC is used where early strength matters. Buy fresh, dry, certified bags."+ENGINEER],
    ["concrete mix ratio m20","What concrete mix is common?","M20 is the usual minimum for reinforced concrete in India, but structural work needs a designed or approved mix."+ENGINEER],
    ["water cement ratio","Why does water matter in concrete?","Too much water weakens concrete. Use clean water and only as much as the approved mix needs."],
    ["curing cure cured water days long","How long should concrete be cured?","Keep it moist for at least 7 days for OPC, and at least 10 days for blended cement or in hot, dry conditions."],
    ["steel rebar reinforcement rod","What should I check in steel?","Buy certified bars of the specified grade, avoid heavy rust, and keep the concrete cover shown on drawings."+ENGINEER],
    ["brick block aac quality","How do I choose bricks or blocks?","Bricks should be uniform, ring when struck and absorb little water. AAC blocks are lighter and need suitable adhesive."],
    ["sand quality m-sand","How do I check sand?","It should be clean, with little silt or clay. Good manufactured sand is a common alternative."],
    ["waterproof leak damp seepage","How do I prevent leaks?","Plan waterproofing for roof, toilets and basement early, give proper slopes and test by ponding water."],
    ["crack cracks wall","What if I see cracks?","Fine plaster cracks are common, but wide, growing, diagonal or structural cracks need an engineer urgently."],
    ["stair stairs riser tread","What are comfortable stair sizes?","For homes, a rise of about 150 to 175 mm and a tread of 250 to 300 mm is comfortable. Follow local rules."],
    ["room size minimum bedroom kitchen","How big should rooms be?","The National Building Code gives about 9.5 m² for a main habitable room and about 5 m² for a kitchen. Check your local by-laws."],
    ["ventilation light window sunlight","How do I get light and air?","Place windows on two sides where possible to allow cross-ventilation, and shade west-facing openings."],
    ["vastu direction facing","What about Vastu?","Vastu is a traditional system. Many people place the entrance or kitchen by it, but it does not replace safety or building rules."],
    ["golden ratio mathematics ancient mandala","What is the golden ratio?","About 1.618. Designers use it for proportion. Claims that old buildings used it should be checked case by case."],
    ["earthquake seismic safe","How do I build for earthquakes?","Use a regular, symmetrical plan, continuous load paths and proper reinforcement detailing under the seismic codes."+ENGINEER],
    ["fire safety exit","What about fire safety?","Provide clear exits, extinguishers and safe wiring. Public buildings have specific legal requirements."],
    ["budget cost estimate money","How do I control the budget?","Get item-wise quotes, keep a contingency of about 10%, and avoid changing the design after work starts."],
    ["monsoon rain season","Can I build in the rainy season?","Yes with care: cover materials, drain the site and protect fresh concrete."],
    ["green eco sustainable solar rainwater","How can I build greener?","Consider rainwater harvesting, solar panels, fly ash products, good shading and natural ventilation."],
    ["worker safety helmet site accident","How do I keep workers safe?","Use helmets, footwear, harnesses at height, safe scaffolding and covered electrical connections."] ];

  const box = document.getElementById("helpBox");
  box.style.width = "min(370px,92vw)";
  box.innerHTML = `<b>Sthapatya help</b><div id="log" aria-live="polite" style="height:260px;overflow:auto;margin:8px 0"></div><div id="chips"></div>
    <form id="helpForm"><input id="helpQ" required maxlength="500" placeholder="Type your question" aria-label="Your question"><button>Send</button></form>`;
  const logBox = document.getElementById("log"), chips = document.getElementById("chips");
  function say(text, mine) {
    const m = document.createElement("div");
    m.textContent = text;
    m.style.cssText = `white-space:pre-wrap;margin:6px 0;padding:8px 10px;border-radius:10px;font-size:14px;background:${mine ? "#dfe6f1" : "#f3ecdc"};margin-left:${mine ? "30px" : "0"}`;
    logBox.appendChild(m); logBox.scrollTop = logBox.scrollHeight;
    return m;
  }
  const words = s => s.toLowerCase().match(/[a-z0-9]+/g) || [];
  const SKIP = ["how","do","i","the","a","an","is","what","my","to","can","it","in","of","me","for","should","are","and"];
  function matches(q) {
    const asked = words(q).filter(w => !SKIP.includes(w));
    return QA.map(item => {
      const keys = words(item[0]), title = words(item[1]);
      const score = asked.reduce((n, w) => n + (keys.some(k => w === k || (k.length > 3 && w.startsWith(k))) ? 2 : title.includes(w) ? 1 : 0), 0);
      return { item, score };
    }).filter(m => m.score > 1).sort((a, b) => b.score - a.score);
  }
  function suggest(list) {
    chips.innerHTML = "";
    list.forEach(([, q, a]) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "alt"; b.textContent = q; b.style.cssText = "font-size:12px;padding:5px 8px;margin:3px";
      b.onclick = () => { say(q, true); say(a); };
      chips.appendChild(b);
    });
  }
  say("Hello! Ask me about this website or about planning a building.");
  suggest([QA[0], QA[7], QA[21], QA[31]]);
  document.getElementById("helpForm").onsubmit = async e => {
    e.preventDefault();
    const input = document.getElementById("helpQ"), q = input.value.trim();
    if (!q) return;
    input.value = ""; say(q, true);
    if (window.askAI) {
      const wait = say("Thinking...");
      try { wait.textContent = await window.askAI(q) + "\n\nAI answers can be wrong."; return; }
      catch (err) { console.error(err); wait.remove(); }
    }
    const found = matches(q);
    say(found.length ? found[0].item[2] : "I don't have a ready answer for that. Try other words or tap a question below. For safety questions, ask a qualified engineer.");
    suggest(found.length > 1 ? found.slice(1, 4).map(m => m.item) : [QA[0], QA[21], QA[32], QA[19]]);
  };
})();
