/* Project REWIND · live classroom activity · Machines, Out of Control */
const CONFIG = { ENDPOINT: "" };   // paste the Apps Script /exec URL here to sync cards between laptops and the board
const INVEST_MIN = 7, DECIDE_MIN = 6;

const GUIDE = {
 1:{name:"Maya",role:"The Researcher",img:"img/p_maya.webp",gc:"#18bfe8",gcl:"#e6f7fe"},
 2:{name:"Omer",role:"The Investigator",img:"img/p_omer.webp",gc:"#8e5cf2",gcl:"#f1edff"},
 3:{name:"The Developer",role:"Information systems",img:"img/p_s1.webp",gc:"#ef5b93",gcl:"#fdebf2"},
 4:{name:"Lexi",role:"The Guardian",img:"img/p_lexi.webp",gc:"#14a58a",gcl:"#e3f8f1"}
};
const LINES = {
 1:{arrive:"Welcome to May 2026. I study how AI works, so I’ll walk you through what this lab knows right now. Nobody here knows yet how this ends.",
    ex:["First, why labs run tests like this at all, and what they have promised.","This is the part nobody planned. Look at how the agents started talking.","Now, what other labs have found when they tested AI agents.","And this just came from management. Read it carefully."]},
 2:{arrive:"It’s 16 July 2026. I investigate incidents, and this one has been building for weeks. Here is what our dashboard shows.",
    ex:["The dashboard. Read it in order.","Is this even unusual? Here’s what we know about AI agents in real attacks.","This went public this morning. And here is what the law expects after a breach.","Now the map. Follow the path from our servers to theirs."]},
 3:{arrive:"It’s the end of August 2026. The investigation is out, and now it’s our job, the information systems people, to rebuild.",
    ex:["What the investigation found. Notice that there’s no villain.","The theory behind it: why AI is hard to manage.","Safeguards that already exist around the world.","Your turn. Switch safeguards on and watch the attack path."]},
 4:{arrive:"It’s 2030. This is a hypothetical future: it happened again. I keep the rulebook, and today we decide what the rules should be.",
    ex:["The news that started this hearing. Remember: this part is fictional.","The company’s answer.","What the independent investigation found.","And what countries actually do today, in 2026."]}
};
const DATES = {1:"May 2026",2:"July 2026",3:"August 2026",4:"2030"};
if (typeof LINES_OVERRIDE!=="undefined") for (const k in LINES_OVERRIDE) LINES[k].arrive = LINES_OVERRIDE[k];

const KEY = "rewind_v1";
let S = {}; try{ S = JSON.parse(localStorage.getItem(KEY)||"{}"); }catch(e){}
S.cards = S.cards || {};
const save = () => { try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} };
const $ = s => document.querySelector(s);
const esc = s => String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fmt = d => `${d.getDate()}.${d.getMonth()+1}.${d.getFullYear()}`;
const ARR = '<span aria-hidden="true">→</span>';

/* ---------------- router ---------------- */
function route(){
  const h = location.hash.slice(1) || "home";
  const m = h.match(/^team(\d)$/);
  if (m && TEAMS[m[1]]){ if (S.team!==m[1]){ S.team=m[1]; S.scene=0; S.alertDone=false; S.timerEnd=null; S.decideEnd=null; save(); } render("team"); }
  else render(["home","machine","timelines","board"].includes(h)?h:"home");
}
window.addEventListener("hashchange", route);
function go(h){ location.hash = h; }

function header(){
  $("#top").innerHTML = `<div class="top-in"><a class="brand" href="#home"><img src="img/logo.png" alt=""><span>Project REWIND</span></a>
   <nav class="nav-links"><button onclick="go('timelines')">Timelines</button><button onclick="go('board')">The wall</button></nav></div>`;
}

function render(v){
  document.querySelectorAll(".alrt,.qpop,.sendov").forEach(x=>x.remove());
  header(); const app = $("#app"); app.className = "view-"+(v==="home"?"welcome":v);
  document.body.style.setProperty("--gc", v==="team"?GUIDE[S.team].gc:"#18bfe8");
  document.body.style.setProperty("--gcl", v==="team"?GUIDE[S.team].gcl:"#eaf7fd");
  clearInterval(window._tick); clearInterval(window._poll);
  ({home:viewHome, machine:viewMachine, timelines:viewTimelines, team:viewTeam, board:viewBoard})[v](app);
  window.scrollTo({top:0});
}

/* ---------------- home ---------------- */
function ticker(){
  const t = "OpenAI’s AI agents under test ⚠️ Hugging Face reports an attack by unknown AI agents ⚠️ Who could have stopped it? ⚠️ ";
  return `<div class="bn-head"><span class="bn-live"><i></i>Breaking news</span><div class="bn-tick"><span>${t+t}</span></div></div>`;
}
function viewHome(app){
  app.innerHTML = `<section class="w-hero rw"><div class="w-hero-in"><div class="w-hero-txt">
    <div class="w-kick">Machines, Out of Control · Live activity · 2 December 2026</div>
    <h1>Project REWIND</h1>
    <p class="rw-lead">Four teams. Four timelines. One decision. The unit ended in the control room in July 2026. Today we go back even further.</p>
    <div class="row"><button class="btn big" onclick="go('machine')">Start the time machine ${ARR}</button>
      <button class="btn big glass" onclick="go('board')">The wall</button></div>
  </div></div></section>
  <div class="wrapc" style="padding:0 22px 40px">${ticker()}</div>`;
}

/* ---------------- time machine ---------------- */
function tmHTML(id, img, label, h2, p, splitHTML=""){
  return `<div class="tm" id="${id}"><img src="${img}" alt=""><div class="tt-scan"></div>
    <div class="tt-clock"><span class="tt-ic">⏪</span><span class="tt-lbl">${label}</span><bdi dir="ltr" class="tt-date"></bdi></div>
    <div class="tm-txt"><h2>${h2}</h2><p>${p}</p>${splitHTML}</div></div>`;
}
function runTM(id, from, to, land, after){
  const box = document.getElementById(id); if (!box) return; const out = box.querySelector(".tt-date");
  const ic = box.querySelector(".tt-ic"); if (ic) ic.textContent = to>from ? "⏩" : "⏪";
  out.textContent = fmt(from);
  const done = () => { out.textContent = land; box.classList.remove("warp"); box.classList.add("arrived"); after && setTimeout(after, 1600); };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches){ done(); return; }
  setTimeout(()=>{ box.classList.add("warp"); const t0 = performance.now(), D = 2400;
    const step = n => { const k = Math.min(1,(n-t0)/D), e = 1-Math.pow(1-k,3); out.textContent = fmt(new Date(from-(from-to)*e));
      if (k<1) requestAnimationFrame(step); else done(); };
    requestAnimationFrame(step); }, 500);
}
function viewMachine(app){
  const split = `<div class="split">${[1,2,3,4].map(k=>`<span><b>Timeline 0${k}</b>${DATES[k]} · ${esc(TEAMS[k].who)}</span>`).join("")}</div>`;
  app.innerHTML = `<div class="wrapc">${tmHTML("tm0","img/home.webp","Travelling back in time","May 2026. Something is about to go wrong …","… and the time machine splits into four timelines.",split)}
    <div class="row center" style="margin-top:22px"><button class="btn big" id="toT" style="opacity:.4" onclick="go('timelines')">Choose your timeline ${ARR}</button></div></div>`;
  runTM("tm0", new Date(), new Date(2026,4,1), "May 2026", ()=>{ $("#toT").style.opacity=1; });
}

/* ---------------- timelines ---------------- */
function viewTimelines(app){
  app.innerHTML = `<div class="wrapc"><div class="kicker">Project REWIND</div><h2>Four timelines. Choose yours.</h2>
   <p class="hint" style="font-size:17px">Each team lands at a different moment, with different evidence and its own dilemma. Everything ends up on one wall.</p>
   <div class="tlmap"><div class="tlmap-in">${[1,2,3,4].map(k=>`<div class="tlnode" style="--gc:${GUIDE[k].gc}"><i></i><b>${DATES[k]}</b><small>${["Before","During","After","Hypothetical future"][k-1]}</small></div>`).join("")}</div></div>
   <div class="portals">${[1,2,3,4].map(k=>{const t=TEAMS[k],g=GUIDE[k];return `<button class="portal" style="--gc:${g.gc}" onclick="go('team${k}')">
     <div class="ph"><img src="${t.img}" alt=""><span class="pt"><img src="${g.img}" alt=""></span></div>
     <div class="pb"><span class="grole">Timeline 0${k} · ${DATES[k]}</span><h3>${esc(t.who)}</h3>${t.hypo?'<span class="hypo">Hypothetical future</span>':''}
     <p>${esc(t.mission)}</p><span class="go">Enter with ${esc(g.name)} ${ARR}</span></div></button>`;}).join("")}</div></div>`;
}

/* ---------------- team ---------------- */
function teamScenes(t){ return ["arrive", ...t.ex.map((_,i)=>"ex"+i), "discuss", "decide"]; }
function viewTeam(app){
  const k = S.team, t = TEAMS[k], g = GUIDE[k], sc = teamScenes(t), i = Math.min(S.scene||0, sc.length-1), cur = sc[i];
  const dots = sc.map((_,j)=>`<i class="${j<i?'past':j===i?'now':''}"></i>`).join("");
  let say = "", body = "";
  if (cur==="arrive"){
    say = LINES[k].arrive + ` Your mission: <strong>${esc(t.mission)}</strong>`;
    body = tmHTML("tmT", t.img, t.dir==="fwd"?"Travelling forward in time":"Travelling back in time", esc(t.when+" · "+t.who), esc(t.arrive)) +
      `<div class="blk" style="margin-top:18px"><div class="kicker">You hand in</div><h3 style="margin:0">${esc(t.handin)}</h3>
       ${t.hypo?'<p class="hypo" style="margin-top:10px">Hypothetical future scenario</p>':''}</div>`;
  } else if (cur.startsWith("ex")){
    const n = +cur.slice(2), e = t.ex[n];
    say = LINES[k].ex[n];
    body = `<div class="blk exh"><h3><span class="exn">${n+1}</span>${esc(e.t)}${e.is?'<span class="istag">Information systems</span>':''}${e.fict?'<span class="istag fict">Hypothetical</span>':''}</h3>` +
      (e.arch ? archHTML()+(e.think?`<div class="think"><b>🤔 Think about it</b>${esc(e.think)}</div>`:"") : exHTML(e)) + `</div>`;
  } else if (cur==="discuss"){
    const seen = S.qSeen||0;
    say = `Now talk it through as a team. I’ll pop the questions up one at a time. There are no right answers, but you’ll need to defend yours.`;
    body = `<div class="blk"><div class="row" style="margin-top:0"><button class="btn big" id="qbtn" onclick="popQ()">${seen<t.q.length?`Pop question ${seen+1} of ${t.q.length}`:"All questions are up"}</button>
      <span class="hint">Your alert can arrive at any moment. Post your ideas to your section of the wall as you go.</span></div>
      <ol class="qlist">${t.q.slice(0,seen).map(q=>`<li>${esc(q)}</li>`).join("")}</ol></div>`;
  } else {
    say = `Decision time. Write your team’s card. It gets pinned to the top of your section of the wall, and the class reads all four together at the end.`;
    body = `<div class="blk"><div class="kicker">Your card</div><div class="tmpl">${esc(t.card)}</div>
       <textarea class="cardt" id="cardt" placeholder="Write your team’s decision here …">${esc(S.cards[k]||"")}</textarea>
       <div class="row"><button class="btn big" onclick="sendCard()">Pin it to our wall ${ARR}</button><button class="btn ghost" onclick="go('board')">Look at the wall</button></div>
       <div id="sentBox">${S.sent&&S.sent[k]?`<div class="sent">✓ Pinned to your section of the wall. You can still edit it and pin it again.</div>`:""}</div></div>`;
  }
  app.innerHTML = `<div class="wrapc" style="--gc:${g.gc};--gcl:${g.gcl}">
    <div class="scene-top"><div class="scene-title"><span class="pt"><img src="${g.img}" alt=""></span><b>${esc(t.when)}</b><span>· ${esc(t.who)}</span></div>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="rw-chip" id="clock"><span class="dot"></span><span id="clockT">Ready</span></span><div class="rw-dots">${dots}</div></div></div>
    <div class="say-row"><div class="spk"><span class="pt"><img src="${g.img}" alt=""></span><div class="spk-name">${esc(g.name)}<small>${esc(g.role)}</small></div></div>
      <div class="bubble">${say}</div></div>
    <div class="blocks">${body}</div>
    <div class="nav"><button class="btn ghost" onclick="${i===0?"go('timelines')":"step(-1)"}">← ${i===0?"Timelines":"Back"}</button>
      ${i<sc.length-1?`<button class="btn" onclick="step(1)">${i===0?(S.timerEnd?"Continue":"Enter the timeline · start "+INVEST_MIN+" min"):"Next"} ${ARR}</button>`:`<button class="btn" onclick="go('board')">The wall ${ARR}</button>`}</div></div>`;
  if (i>0){ const fb=document.createElement('button'); fb.className='fab'; fb.innerHTML='＋ Post to our wall'; fb.onclick=()=>composer(k); app.appendChild(fb); }
  if (cur==="arrive") runTM("tmT", new Date(2026,11,2), t.date, t.land);
  if (cur==="ex3" && t.ex[3].arch) archInit();
  startClock();
}
function step(d){
  const t = TEAMS[S.team];
  if (d>0 && (S.scene||0)===0 && !S.timerEnd){ S.timerEnd = Date.now()+INVEST_MIN*60000; }
  S.scene = Math.max(0, Math.min(teamScenes(t).length-1, (S.scene||0)+d)); save(); render("team");
}
/* clock + alert */
function startClock(){
  const tick = () => {
    const el = $("#clockT"), chip = $("#clock"); if (!el) return;
    if (!S.timerEnd){ el.textContent = INVEST_MIN+":00 to investigate"; return; }
    if (!S.alertDone){
      const s = Math.max(0, Math.round((S.timerEnd-Date.now())/1000)); el.textContent = `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")} until your alert`;
      if (s<=0) fireAlert();
    } else {
      const s = Math.max(0, Math.round((S.decideEnd-Date.now())/1000)); chip.classList.add("warn");
      el.textContent = s>0 ? `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")} to decide and send` : "Time to send your card";
    }
  };
  tick(); window._tick = setInterval(tick, 500);
}
function flash(img, lbl, from, to, land, h2, p, after){
  const ov = document.createElement("div"); ov.className = "sendov";
  ov.innerHTML = tmHTML("tmF", img, lbl, h2, p); document.body.appendChild(ov);
  runTM("tmF", from, to, land, ()=>{ ov.remove(); after&&after(); });
}
function fireAlert(){
  if (S.alertDone || !S.team) return; const t = TEAMS[S.team], f = (typeof FLASH!=="undefined") ? FLASH[S.team] : null;
  S.alertDone = true; S.decideEnd = Date.now()+DECIDE_MIN*60000; save();
  if (f && !fireAlert._flashed){ fireAlert._flashed = true; clearInterval(window._tick);
    flash(t.img, f.lbl, t.date, f.to, f.land, esc(f.land), "Something has changed …", ()=>{ fireAlert._flashed=false; showAlert(t); startClock(); }); return; }
  showAlert(t);
}
function showAlert(t){
  const d = document.createElement("div"); d.className = "alrt";
  d.innerHTML = `<div class="box"><div class="bn-head"><span class="bn-live"><i></i>Alert</span><div class="bn-tick"><span>${esc(t.alert.h)} ⚠️ ${esc(t.alert.h)} ⚠️ </span></div></div>
    <div class="in"><div class="kicker" style="color:#c42359">${esc(t.when)}</div><h2>${esc(t.alert.h)}</h2><p style="font-size:20px">${esc(t.alert.b)}</p>
    ${t.alert.s?`<div class="srcl">📚 Source: ${esc(t.alert.s)}</div>`:""}
    <p style="font-weight:800;font-size:19px;margin-top:16px">Does this change your answer? You have ${DECIDE_MIN} minutes to decide and write your card.</p>
    <div class="row"><button class="btn big" id="alOk">Back to work ${ARR}</button></div></div></div>`;
  document.body.appendChild(d);
  d.querySelector("#alOk").onclick = () => { d.remove(); render("team"); };
}
document.addEventListener("keydown", e => { if (e.altKey && (e.key==="a"||e.key==="A") && location.hash.startsWith("#team")){ if(!S.timerEnd){S.timerEnd=Date.now();} fireAlert(); } });
/* question pop-ups */
function popQ(){
  const t = TEAMS[S.team], n = S.qSeen||0; if (n>=t.q.length) return;
  const d = document.createElement("div"); d.className = "qpop";
  d.innerHTML = `<div class="qcard"><div class="qn">Question ${n+1} of ${t.q.length}</div><h2>${esc(t.q[n])}</h2><div class="row"><button class="btn big" id="qOk">Discuss it ${ARR}</button></div></div>`;
  document.body.appendChild(d);
  d.querySelector("#qOk").onclick = () => { d.remove(); S.qSeen = n+1; save(); render("team"); };
}
/* send through time */
function sendCard(){
  const k = +S.team, txt = ($("#cardt").value||"").trim(); if (!txt){ $("#cardt").focus(); return; }
  S.cards[k] = txt; S.sent = S.sent||{}; S.sent[k] = true;
  S.wall = S.wall.filter(p=>!(p.team==k && p.kind==="card" && p.local)); save();
  postWall(k, "card", txt); S.wall[S.wall.length-1].local = true; save();
  flash("img/board.webp", "Back to the present", TEAMS[k].date, new Date(2026,11,2), "2.12.2026", "Pinned to your wall", "Back to 2 December 2026. The class will read all four sections together.", ()=>render("team"));
}
/* exhibit renderer, in the unit's block styles */
function exHTML(e){
  let h = "";
  if (e.img) h += `<img class="scene-img" src="img/${e.img}.webp" alt="">`;
  if (e.lead) h += `<p class="lead2">${esc(e.lead)}</p>`;
  if (e.quote) h += `<blockquote class="q2${e.fict?' fict':''}">“${esc(e.quote)}”<cite>${esc(e.who||"")}</cite></blockquote>`;
  if (e.keys) h += `<div class="stats keys">${e.keys.map(k=>`<div class="stat"><b>${esc(k[0])}</b><span>${esc(k[1])}</span></div>`).join("")}</div>`;
  if (e.tl) h += `<div class="tl2">${e.tl.map(x=>`<div class="tl2-i"><b>${esc(x[0])}</b><span>${esc(x[1])}</span></div>`).join("")}</div>`;
  if (e.path) h += `<div class="apath" style="max-width:640px">${e.path.map((x,i)=>`${i?'<div class="alink">↓</div>':''}<div class="anode ${i===e.path.length-1?'target reached':(i?'reached':'')}">${esc(x[0])}${x[1]?` <small style="font-weight:700;color:var(--muted)">· ${esc(x[1])}</small>`:''}</div>`).join("")}</div>`;
  if (e.bars){ const b=e.bars; h += `<h4 class="bt-t" style="clear:both">📊 ${esc(b.title)}</h4><div class="dbars">${b.items.map(x=>`<div class="dbar"><span class="dl">${esc(x[0])}</span><span class="dt"><i style="width:${(x[1]/b.max*100).toFixed(1)}%"></i></span><span class="dv">${x[1]}${b.unit||""}</span></div>`).join("")}</div>`; }
  if (e.gov) h += `<div class="gov2">${e.gov.map(g=>`<div class="gv"><div><b>${esc(g[0])}</b><span class="st st${['Law in force','Bill, not law','Guidelines','Guidance'].indexOf(g[1])}">${esc(g[1])}</span></div><p>${esc(g[2])}</p></div>`).join("")}</div>`;
  if (e.ladder) h += `<h4 class="bt-t">🇮🇱 Israel’s Cyber Directorate, 8 October 2026: four levels of trust</h4><div class="ladder">${e.ladder.map((x,i)=>`<div class="lv lv${i}"><span>${i+1}</span>${esc(x)}</div>`).join("")}</div>`;
  if (e.list) h += `<div class="slist" style="clear:both">${e.list.map(x=>`<div class="sli"><div><b>${esc(x[0])}</b><p>${esc(x[1])}</p></div></div>`).join("")}</div>`;
  if (e.note) h += `<div class="note" style="clear:both;margin-top:14px">${esc(e.note)}</div>`;
  if (e.src) h += `<div class="srcl">📚 Source: ${esc(e.src)}</div>`;
  if (e.think) h += `<div class="think"><b>🤔 Think about it</b>${esc(e.think)}</div>`;
  return h + `<div style="clear:both"></div>`;
}
/* switchboard */
function archHTML(){
  return `<p style="margin:4px 0 16px">A classroom model of the real attack path. Switch safeguards on and see where the agents get stopped.</p><div class="board-sw" id="arch">
   <div class="rw-swl">${[["priv","Least privilege","Each program gets only the access its task needs"],["net","Network isolation","The test cannot reach shared servers or the internet"],["appr","Human approval","Any action outside the test needs a person’s yes"],["mon","Independent monitoring","A separate system watches and raises alarms"],["off","Independent off switch","One the agents cannot reach or change"]]
     .map(([id,h,s])=>`<label class="rw-sw"><input type="checkbox" data-s="${id}"><span class="rw-tog"></span><span>${h}<small>${s}</small></span></label>`).join("")}</div>
   <div><div class="apath" id="apath"></div><div class="ares" id="ares"></div>
   <p class="hint" style="margin-top:10px">Choosing safeguards here does not prove that a real system is secure.</p></div></div>`;
}
function archInit(){
  const steps = [["Test sandboxes",""],["Shared package server","net"],["Administrator access on the server","priv"],["The internet","net appr"],["Exposed Hugging Face credentials","priv"],["Hugging Face production systems","appr"]];
  const names = {priv:"least privilege",net:"network isolation",appr:"human approval"};
  const draw = () => {
    const on = {}; document.querySelectorAll("#arch input").forEach(x=>on[x.dataset.s]=x.checked);
    let html = "", cut = -1;
    steps.forEach((s,i)=>{
      if (i>0){ const by = s[1].split(" ").filter(x=>on[x]); const c = cut<0 && by.length; if (c) cut = i;
        html += `<div class="alink ${c?'cut':''}">${c?'⛔ stopped by '+by.map(x=>names[x]).join(" + "):'↓'}</div>`; }
      const reached = cut<0 || i<cut;
      html += `<div class="anode ${i===steps.length-1?'target':''} ${reached?(i===0?'':'reached'):'safe'}">${s[0]}</div>`;
    });
    $("#apath").innerHTML = html;
    let r = cut>=0 ? `Path closed before step ${cut+1}.` : "The agents reach Hugging Face.";
    if (on.mon && on.off) r += " Monitoring spots the unusual activity, and the independent off switch stops the run.";
    else if (on.mon) r += " Monitoring raises the alarm, but nobody outside the run can stop it.";
    else if (on.off) r += " There is an off switch, but nothing tells anyone to press it.";
    const a = $("#ares"); a.textContent = r; a.className = "ares " + (cut>=0 || (on.mon&&on.off) ? "good" : "bad");
  };
  document.querySelectorAll("#arch input").forEach(x=>x.onchange=draw); draw();
}

/* ---------------- the wall (Padlet-style, one section per group) ---------------- */
const KINDS = {idea:["💡","Idea"], question:["❓","Question"], decision:["✅","Decision"], card:["📌","Our card"]};
S.wall = S.wall || [];
function postWall(team, kind, text){
  const p = {team:+team, kind, text, ts:Date.now(), id:"p"+Date.now().toString(36)+Math.random().toString(36).slice(2,6)};
  S.wall.push(p); save();
  if (CONFIG.ENDPOINT) fetch(CONFIG.ENDPOINT, {method:"POST", body: JSON.stringify(p)}).catch(()=>{});
}
function pullWall(cb){
  if (!CONFIG.ENDPOINT){ cb&&cb(); return; }
  fetch(CONFIG.ENDPOINT+"?t="+Date.now()).then(r=>r.json()).then(d=>{
    const have = new Set(S.wall.map(p=>p.id));
    (d.posts||[]).forEach(p=>{ if (p.id && !have.has(p.id)) S.wall.push(p); });
    (d.posts||[]).filter(p=>p.kind==="card").forEach(p=>{ S.cards[p.team] = p.text; });
    save(); cb&&cb(); }).catch(()=>cb&&cb());
}
function pullCards(cb){ pullWall(cb); }
function composer(team){
  const d = document.createElement("div"); d.className = "qpop";
  d.innerHTML = `<div class="qcard" style="--gc:${GUIDE[team].gc}"><div class="qn">Post to your section of the wall · ${esc(TEAMS[team].who)}</div>
    <div class="kinds">${["idea","question","decision"].map((k,i)=>`<button class="kind ${i===0?'on':''}" data-k="${k}">${KINDS[k][0]} ${KINDS[k][1]}</button>`).join("")}</div>
    <textarea class="cardt" id="wtxt" placeholder="One idea per post …"></textarea>
    <div class="row"><button class="btn big" id="wOk">Post it ${ARR}</button><button class="btn ghost" id="wNo">Cancel</button></div></div>`;
  document.body.appendChild(d); let kind = "idea";
  d.querySelectorAll(".kind").forEach(b=>b.onclick=()=>{ d.querySelectorAll(".kind").forEach(x=>x.classList.remove("on")); b.classList.add("on"); kind=b.dataset.k; });
  d.querySelector("#wNo").onclick = () => d.remove();
  d.querySelector("#wOk").onclick = () => { const t = d.querySelector("#wtxt").value.trim(); if (!t) return; postWall(team, kind, t); d.remove(); toast("Posted to the wall"); if(location.hash==="#board") render("board"); };
  setTimeout(()=>d.querySelector("#wtxt").focus(), 50);
}
function toast(msg){ const t=document.createElement("div"); t.className="toast"; t.textContent=msg; document.body.appendChild(t); setTimeout(()=>t.remove(), 2200); }
function postHTML(p, own){
  const k = KINDS[p.kind]||KINDS.idea, tm = new Date(p.ts||Date.now());
  return `<div class="post ${p.kind==='card'?'pin':''}"><div class="pk">${k[0]} ${k[1]}</div><div class="ptx">${esc(p.text)}</div>
    <div class="pf"><span>${String(tm.getHours()).padStart(2,"0")}:${String(tm.getMinutes()).padStart(2,"0")}</span>${own?`<button class="pdel" onclick="delPost('${p.id}')">Remove</button>`:""}</div></div>`;
}
function present(k){
  document.querySelectorAll(".presov").forEach(x=>x.remove());
  const g=GUIDE[k], mine=S.wall.filter(p=>p.team==k), card=mine.filter(p=>p.kind==="card").slice(-1)[0], rest=mine.filter(p=>p.kind!=="card");
  const d=document.createElement("div"); d.className="presov"; d.style.setProperty("--gc",g.gc); d.style.setProperty("--gcl",g.gcl);
  d.innerHTML=`<div class="presbox"><div class="presh"><span class="pt"><img src="${g.img}" alt=""></span><div><div class="kicker">Who is presenting now? · ${DATES[k]}</div><h2>${esc(TEAMS[k].who)}</h2></div>
    <div class="presnav"><button class="btn ghost small" ${k>1?"":"disabled"} onclick="present(${k-1})">← Previous</button><button class="btn ghost small" ${k<4?"":"disabled"} onclick="present(${k+1})">Next →</button><button class="btn small" onclick="this.closest('.presov').remove()">Close</button></div></div>
    <div class="prescard">${card?`<div class="pk">📌 Our card</div><div class="pbig">${esc(card.text)}</div>`:`<div class="empty">No card pinned yet.</div>`}</div>
    <div class="presposts">${rest.map(p=>`<div class="post"><div class="pk">${(KINDS[p.kind]||KINDS.idea).join(" ")}</div><div class="ptx">${esc(p.text)}</div></div>`).join("")}</div></div>`;
  document.body.appendChild(d);
}
function delPost(id){ S.wall = S.wall.filter(p=>p.id!==id); save(); render("board"); }
function viewBoard(app){
  const heads = {1:"When research must stop",2:"The first 30 minutes",3:"The controls we build in",4:"The three requirements"};
  const draw = () => {
    app.innerHTML = `<div class="bhead"><div><div class="kicker">Back to 2 December 2026 · the wall</div><h1>The Human Control Protocol</h1></div></div>
     <div class="chain">${[1,2,3,4].map(k=>`<span class="cl" style="--gc:${GUIDE[k].gc}">${DATES[k]} · ${esc(TEAMS[k].who)}</span>${k<4?'<b class="carr">→</b>':""}`).join("")}</div>
     <div class="rb-cols">${[1,2,3,4].map(k=>{const g=GUIDE[k], mine=S.wall.filter(p=>p.team==k), allc=mine.filter(p=>p.kind==="card"), cards=mine.filter(p=>p.kind==="card").slice(-1), rest=mine.filter(p=>p.kind!=="card").sort((a,b)=>b.ts-a.ts);
       return `<section class="rb-col" style="--gc:${g.gc};--gcl:${g.gcl}">
       <div class="rb-colh"><span class="pt"><img src="${g.img}" alt=""></span><div><b>${esc(TEAMS[k].who)}</b><small>${DATES[k]} · ${heads[k]}</small></div><button class="presbtn" onclick="present(${k})">🎤 Present</button><span class="cnt">${mine.length-Math.max(0,allc.length-1)}</span></div>
       <button class="addbtn" onclick="composer(${k})">＋ Add a post</button>
       ${cards.concat(rest).map(p=>postHTML(p,true)).join("") || `<div class="empty">Nothing here yet. Posts from ${esc(TEAMS[k].who)} appear here.</div>`}</section>`;}).join("")}</div>
     <div class="bfoot"><span>${CONFIG.ENDPOINT?"🟢 Live: posts from the four team laptops appear here every few seconds.":"Offline mode: add posts here by hand, or connect the backend so the team laptops post directly."}</span>
       <button class="btn small ghost" onclick="if(confirm('Clear the whole wall?')){S.wall=[];save();render('board');}">Clear the wall</button></div>`;
  };
  draw(); if (CONFIG.ENDPOINT){ pullWall(draw); window._poll = setInterval(()=>pullWall(draw), 5000); }
}

/* ambient sparkles, as in the unit */
(function(){ if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; const box=document.createElement("div"); box.className="amb"; const cols=["#18bfe8","#8e7cf2","#ef5b93","#ffc83d"];
  for (let i=0;i<16;i++){ const s=document.createElement("i"); s.style.cssText=`left:${Math.random()*100}%;top:${Math.random()*100}%;background:${cols[i%4]};animation-delay:${(Math.random()*8).toFixed(1)}s;animation-duration:${(6+Math.random()*6).toFixed(1)}s`; box.appendChild(s); }
  document.body.appendChild(box); })();
route();
