/* Project REWIND · live classroom activity · Machines, Out of Control · English and Hebrew */
const CONFIG = { ENDPOINT: "https://script.google.com/macros/s/AKfycby6XE4l2r18v4_kGtslvNa9VO93D7NJcHmkz8N2eseje2CH8ZYXOMOWB_xwxQ0Dpva8/exec" };   // paste the Apps Script /exec URL here so the four team laptops and the wall share posts
const WORK_MIN = 10;                // the group work
const ALERT_MIN = 5;                // the flash-forward arrives when a team posts its first answer, or at minute 5 if it has not yet

const KEY = "rewind_v4";
let S = {}; try { S = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) {}
S.draft = S.draft || {}; S.start = S.start || {}; S.rows = S.rows || []; S.lang = S.lang || "en"; S.ff = S.ff || {};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const tr = x => x && typeof x === "object" && !Array.isArray(x) ? (x[S.lang] || x.en) : x;
const T = (en, he) => S.lang === "he" ? he : en;
const ARR = () => `<span aria-hidden="true">${S.lang === "he" ? "←" : "→"}</span>`;
const ORDER = [1, 2, 3, 4];

/* decisions are stored as keys and shown in the current language */
const DECS = { resume: {en:"Resume", he:"לחדש"}, cond: {en:"Resume only if …", he:"לחדש רק אם …"}, pause: {en:"Pause", he:"לעצור"} };
const WHO = { dev: {en:"Developers", he:"המפתחים"}, sec: {en:"Security team", he:"צוות האבטחה"}, mgmt: {en:"Management", he:"ההנהלה"},
              aud: {en:"An independent auditor", he:"מבקר חיצוני ועצמאי"}, all: {en:"Shared", he:"אחריות משותפת"} };
const decTxt = (d, c) => !d ? "" : d === "cond" ? T("Resume only if ", "לחדש רק אם ") + (c || "…") : tr(DECS[d]);
const ruleLines = r => r && r.what ? [r.what, T("Responsible: ", "אחראי: ") + (r.who ? tr(WHO[r.who]) : "—"), T("We’ll know it works when: ", "נדע שזה עובד כש: ") + (r.check || "—")] : [];

/* the answer sections, in the style of a short worksheet: a heading, a prompt, short lines */
const SECTIONS = [
 {key:"arg", h:{en:"Our strongest argument", he:"הטיעון הכי חזק שלנו"}, p:{en:"Which exhibit makes your case? Name it, and say what it shows.", he:"איזה מיצג מוכיח את העמדה שלכם? ציינו אותו, ומה הוא מראה."}},
 {key:"risk", h:{en:"The main risk", he:"הסיכון המרכזי"}, p:{en:"What could happen if the company ignores your recommendation?", he:"מה עלול לקרות אם החברה תתעלם מההמלצה שלכם?"}},
 {key:"mind", h:{en:"What would change our mind?", he:"מה היה משנה את דעתנו?"}, p:{en:"One fact or event that would make your team switch sides.", he:"עובדה או אירוע אחד שהיו גורמים לצוות שלכם לעבור צד."}}
];

/* ---------------- shared state (backend rows: submit / alert / open / reset) ---------------- */
function send(kind, team, text) {
  const r = { ts: Date.now(), id: "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), team: team || 0, kind, text: text || "" };
  S.rows.push(r); save();
  if (CONFIG.ENDPOINT) fetch(CONFIG.ENDPOINT, { method: "POST", body: JSON.stringify(r) }).catch(() => {});
}
function pull(cb) {
  if (!CONFIG.ENDPOINT) { cb && cb(); return; }
  fetch(CONFIG.ENDPOINT + "?t=" + Date.now()).then(r => r.json()).then(d => {
    const have = new Set(S.rows.map(r => r.id));
    (d.posts || []).forEach(r => { if (r.id && !have.has(r.id)) S.rows.push(r); });
    save(); cb && cb();
  }).catch(() => cb && cb());
}
function session() {
  const rows = S.rows.slice().sort((a, b) => a.ts - b.ts);
  const lastReset = rows.filter(r => r.kind === "reset").map(r => r.ts).pop() || 0;
  const live = rows.filter(r => r.ts > lastReset), sub = {};
  live.filter(r => r.kind === "submit").forEach(r => { try { sub[r.team] = JSON.parse(r.text); } catch (e) {} });
  const alert = live.some(r => r.kind === "alert"), posted = ORDER.filter(k => sub[k]).length;
  return { sub, alert, posted, open: posted === 4 || live.some(r => r.kind === "open"), since: lastReset };
}

/* ---------------- router ---------------- */
function route() {
  const h = location.hash.slice(1) || "home", m = h.match(/^team(\d)$/);
  if (m && TEAMS[m[1]]) render("team", +m[1]);
  else render(["home", "machine", "teams", "wall"].includes(h) ? h : "home");
}
window.addEventListener("hashchange", route);
function go(h) { location.hash = h; }
function setLang(l) { const m = location.hash.match(/team(\d)/); if (m) draft(+m[1]); S.lang = l; save(); route(); }
function header() {
  $("#top").innerHTML = `<div class="top-in"><a class="brand" href="#home"><img src="img/logo.png" alt=""><span>Project REWIND</span></a>
   <nav class="nav-links"><button onclick="go('teams')">${T("The teams", "הצוותים")}</button><button onclick="go('wall')">${T("The wall", "הקיר")}</button>
   <button class="lang" onclick="setLang('${S.lang === "he" ? "en" : "he"}')">${S.lang === "he" ? "English" : "עברית"}</button></nav></div>`;
}
function render(v, k) {
  document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === "he" ? "rtl" : "ltr";
  header(); clearInterval(window._tick); clearInterval(window._poll);
  const app = $("#app"); app.className = "view-" + v;
  document.body.style.setProperty("--gc", k ? TEAMS[k].gc : "#18bfe8");
  document.body.style.setProperty("--gcl", k ? TEAMS[k].gcl : "#eaf7fd");
  ({ home: viewHome, machine: viewMachine, teams: viewTeams, team: viewTeam, wall: viewWall })[v](app, k);
  window.scrollTo({ top: 0 });
}

/* ---------------- home + time machine ---------------- */
const fmt = d => `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
function runTM(from, to, land, after) {
  const box = $("#tm"), out = box.querySelector(".tt-date"); out.textContent = fmt(from);
  box.querySelector(".tt-ic").textContent = to > from ? "⏩" : "⏪";
  const done = () => { out.textContent = land; box.classList.remove("warp"); after && after(); };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { done(); return; }
  box.classList.add("warp"); const t0 = performance.now(), D = 2200;
  const step = n => { const q = Math.min(1, (n - t0) / D), e = 1 - Math.pow(1 - q, 3);
    out.textContent = fmt(new Date(+from - (from - to) * e)); if (q < 1) requestAnimationFrame(step); else done(); };
  requestAnimationFrame(step);
}
function hiredHTML() {
  return `<div class="hired"><div class="hired-l"><div class="kicker">${T("Simulation · OpenAI · January 2027", "סימולציה · OpenAI · ינואר 2027")}</div><h2>${esc(tr(HIRED.h))}</h2><p>${esc(tr(HIRED.b))}</p></div>
   <div class="hired-q"><div class="kicker">${T("The decision", "ההכרעה")}</div><b>${esc(tr(DILEMMA))}</b><small>${esc(tr(DILEMMA_NOTE))}</small></div></div>`;
}
function viewHome(app) { viewMachine(app); }
function viewMachine(app) {
  const t = T("OpenAI’s AI agents under test ⚠️ Hugging Face reports an attack by unknown AI agents ⚠️ Who could have stopped it? ⚠️ ",
              "סוכני AI במבחן של OpenAI ⚠️ Hugging Face מדווחת על מתקפה של סוכני AI לא מזוהים ⚠️ מי היה יכול לעצור את זה? ⚠️ ");
  app.innerHTML = `<div class="wrapc home2">
   <section class="hero2"><div class="hero2-txt">
     <div class="w-kick">${T("Machines, Out of Control · Live activity · 2 December 2026", "מכונות שיצאו משליטה · פעילות חיה · 2 בדצמבר 2026")}</div>
     <h1>Project REWIND</h1>
     <p>${T("Go back through the Hugging Face incident, then decide what happens next.", "חוזרים אחורה דרך אירוע Hugging Face, ואז מחליטים מה קורה הלאה.")}</p>
     <button class="btn big" onclick="document.getElementById('tm').scrollIntoView({behavior:'smooth',block:'center'})">${T("Start the time machine", "הפעילו את מכונת הזמן")} ${ARR()}</button>
   </div></section>
   <div class="bn-head"><span class="bn-live"><i></i>${T("Breaking news", "חדשות מתפרצות")}</span><div class="bn-tick"><span>${esc(t + t)}</span></div></div>
   <div class="cliff card tt" id="tm"><img src="img/home.webp" alt=""><div class="tt-scan" aria-hidden="true"></div>
     <div class="tt-clock"><span class="tt-ic">⏪</span><span class="tt-lbl" id="tmL">${T("Travelling back in time", "חוזרים בזמן")}</span><bdi dir="ltr" class="tt-date">${fmt(new Date())}</bdi></div>
     <div class="cliff-txt"><p id="tmT">${T("May 2026. The first warning signs at OpenAI’s test lab …", "מאי 2026. סימני האזהרה הראשונים במעבדת הבדיקות של OpenAI …")}</p></div></div>
   <div id="dil" style="opacity:0;transform:translateY(14px);transition:opacity .7s,transform .7s">${hiredHTML()}
     <div class="row center" style="margin-top:28px"><button class="btn big" onclick="go('teams')">${T("Find your team", "מצאו את הצוות שלכם")} ${ARR()}</button></div></div></div>`;
  const box = $("#tm");
  const showHired = () => { const d = $("#dil"); if (d) { d.style.opacity = 1; d.style.transform = "none"; } };
  const run = () => runTM(new Date(), new Date(2026, 4, 12), "12.5.2026", () => { box.classList.add("arrived"); setTimeout(() => {
    if (!document.body.contains(box)) return;
    box.classList.remove("arrived");
    $("#tmL").textContent = T("Jumping forward", "קופצים קדימה");
    $("#tmT").textContent = T("January 2027. Congratulations: it’s your first day at OpenAI.", "ינואר 2027. מזל טוב: זה היום הראשון שלכם ב‑OpenAI.");
    runTM(new Date(2026, 4, 12), new Date(2027, 0, 15), "1.2027", () => { box.classList.add("arrived"); setTimeout(showHired, 500); });
  }, 2600); });
  const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); setTimeout(run, 300); } }, { threshold: .5 }); io.observe(box);
}

/* ---------------- the four teams ---------------- */
function viewTeams(app) {
  app.innerHTML = `<div class="wrapc">${hiredHTML()}
   <h2 style="margin:22px 0 4px">${T("Four teams. One decision.", "ארבעה צוותים. הכרעה אחת.")}</h2>
   <p class="hint" style="font-size:17px;margin:0 0 14px">${T("Every team reads the same four exhibits, from a different position. Find your team.", "כל הצוותים קוראים את אותם ארבעה מיצגים, מעמדה אחרת. מצאו את הצוות שלכם.")}</p>
   <div class="portals">${ORDER.map(k => { const t = TEAMS[k], g = GUIDES[k]; return `<button class="portal" style="--gc:${t.gc}" onclick="go('team${k}')">
     <div class="ph"><img src="${t.img}" alt=""><span class="pt"><img src="${g.img}" alt=""></span></div><div class="pb"><span class="grole">${esc(tr(t.pos))}</span><h3>${esc(tr(t.name))}</h3>
     <span class="go">${T("Enter with", "היכנסו עם")} ${esc(tr(g.name))} ${ARR()}</span></div></button>`; }).join("")}</div></div>`;
}

/* ---------------- a team's page: everything on one page, the exhibits one after the other ---------------- */
function exCard(e, i) {
  let d = "";
  if (e.bars) { const m = Math.max(...e.bars.map(x => x[1])) * 1.1; d += `<div class="xbars">${e.bars.map(x => `<div><span>${esc(x[0])}</span><i style="width:${(x[1] / m * 100).toFixed(0)}%"></i><b>${x[1]}</b></div>`).join("")}</div>`; }
  if (e.tl) d += `<div class="xtl">${e.tl.map((x, j) => `<div class="${j === e.tl.length - 1 ? "hot" : ""}"><b>${esc(tr(x[0]))}</b><span>${esc(tr(x[1]))}</span></div>`).join("")}</div>`;
  if (e.data) d += `<div class="xdata">${e.data.map(x => `<div><b>${esc(tr(x[0]))}</b><span>${esc(tr(x[1]))}</span></div>`).join("")}</div>`;
  return `<article class="xcard${e.is ? " is" : ""}">
    <div class="xl"><div class="xhead"><span class="xn">${i + 1}</span><span class="xk">${e.icon} ${T("Exhibit", "מיצג")} ${i + 1} · ${esc(tr(e.k))}</span></div>
      <div class="xtop">${e.img ? `<img class="ximg" src="img/${e.img}.webp" alt="">` : ""}<div><div class="xfact"><bdi>${esc(tr(e.fact))}</bdi></div><div class="xsub">${esc(tr(e.factSub))}</div></div></div>
      ${e.about ? `<p class="xabout">${esc(tr(e.about))}</p>` : ""}
      <div class="xq">${esc(tr(e.q))}</div><div class="xsrc"><bdi dir="ltr">${esc(e.src)}</bdi></div></div>
    <div class="xr">${d}</div></article>`;
}
function exBody(e) {
  let h = "";
  if (e.lead) h += `<p class="exp">${esc(e.lead)}</p>`;
  if (e.keys) h += `<div class="xdata">${e.keys.map(k => `<div><b>${esc(k[0])}</b><span>${esc(k[1])}</span></div>`).join("")}</div>`;
  if (e.tl) h += `<div class="xtl">${e.tl.map(x => `<div><b>${esc(x[0])}</b><span>${esc(x[1])}</span></div>`).join("")}</div>`;
  if (e.bars) { const b = e.bars; h += `<div class="xbars wide">${b.items.map(x => `<div><span>${esc(x[0])}</span><i style="width:${(x[1] / b.max * 100).toFixed(0)}%"></i><b>${x[1]}${b.unit || ""}</b></div>`).join("")}</div>`; }
  if (e.list) h += `<div class="xdata">${e.list.map(x => `<div><b>${esc(x[0])}</b><span>${esc(x[1])}</span></div>`).join("")}</div>`;
  if (e.gov) h += `<div class="xdata">${e.gov.map(g => `<div><b>${esc(g[0])}</b><span><i>${esc(g[1])}.</i> ${esc(g[2])}</span></div>`).join("")}</div>`;
  if (e.note) h += `<p class="exnote">${esc(e.note)}</p>`;
  return h;
}
function moreEx(k) {
  const g = GUIDES[k], d = document.createElement("div"); d.className = "presov";
  d.style.setProperty("--gc", TEAMS[k].gc); d.style.setProperty("--gcl", TEAMS[k].gcl);
  d.innerHTML = `<div class="presbox"></div>`; const box = d.querySelector(".presbox");
  const grid = () => { box.innerHTML = `<div class="presh"><span class="pt"><img src="${g.img}" alt=""></span><div><div class="kicker">${esc(tr(g.name))} · ${T("more from the reading unit", "עוד מיחידת הקריאה")}</div><h2>${T("More exhibits for your team", "מיצגים נוספים לצוות שלכם")}</h2></div>
      <button class="btn small" style="margin-inline-start:auto" onclick="this.closest('.presov').remove()">${T("Close", "סגירה")}</button></div>
      <div class="libgrid">${EXTRA[k].map((e, i) => `<button class="libcard" data-i="${i}">${e.img ? `<img src="img/${e.img}.webp" alt="">` : `<span class="libic">📄</span>`}<b>${esc(e.t)}</b></button>`).join("")}</div>`;
    box.querySelectorAll(".libcard").forEach(b => b.onclick = () => open(+b.dataset.i)); };
  const open = i => { const e = EXTRA[k][i];
    box.innerHTML = `<div class="presh"><button class="btn small ghost" id="libBack">${T("← All cards", "כל הכרטיסים →")}</button><button class="btn small" style="margin-inline-start:auto" onclick="this.closest('.presov').remove()">${T("Close", "סגירה")}</button></div>
      <div class="xcard libone" dir="ltr"><h3>${esc(e.t)}</h3>${e.img ? `<img class="libhero" src="img/${e.img}.webp" alt="">` : ""}${exBody(e)}<div class="xsrc">${esc(e.src)}</div></div>`;
    box.querySelector("#libBack").onclick = grid; };
  document.body.appendChild(d); d.onclick = ev => { if (ev.target === d) d.remove(); }; grid();
}
function decRow(k, field, cur) {
  return `<div class="kinds">${Object.keys(DECS).map(o => `<button class="kind ${cur === o ? "on" : ""}" onclick="pickD(${k},'${field}','${o}',this)">${esc(tr(DECS[o]))}</button>`).join("")}</div>`;
}
function linesHTML(k, key) {
  const L = ((S.draft[k] || {}).L || {})[key] || [""];
  return `<textarea class="lin" rows="3" data-key="${key}" data-i="0" oninput="lineIn(${k},this)" placeholder="${T("Write here …", "כתבו כאן …")}">${esc(L.filter(x => x).join("\n"))}</textarea>`;
}
function secHTML(k, s) {
  return `<div class="wsec"><div class="wsh"><b>${esc(tr(s.h))}</b>${s.opt ? `<span class="optag">${T("optional", "רשות")}</span>` : ""}</div><p class="wsp">${esc(tr(s.p))}</p><div id="sec_${s.key}">${linesHTML(k, s.key)}</div></div>`;
}
function viewTeam(app, k) {
  const t = TEAMS[k], g = GUIDES[k], d = S.draft[k] || {}, ss = session(), r = d.rule || {}, ff = ss.alert || S.ff[k];
  if (!S.start[k]) { S.start[k] = Date.now(); save(); }
  const exOpts = sel => `<select class="exsel" data-sel="${sel}" onchange="draft(${k})">${[T("Exhibit …", "מיצג …"), ...EXS.map((e, i) => (i + 1) + " · " + tr(e.k))].map((o, i) => `<option value="${i}" ${(d[sel] || 0) == i ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
  app.innerHTML = `<div class="wrapc team" style="--gc:${t.gc};--gcl:${t.gcl}">
   <div class="thead"><img src="${t.img}" alt=""><div class="thead-t"><span class="grole">${esc(tr(t.pos))}</span><h1>${esc(tr(t.name))}</h1></div>
     <div class="tstat"><span class="rw-chip"><span class="dot"></span><span id="clockT"></span></span></div></div>
   <div class="blk dil"><div class="kicker">${esc(tr(HIRED.h))} · ${T("January 2027 · simulation", "ינואר 2027 · סימולציה")}</div><h2 style="margin:0 0 4px">${esc(tr(DILEMMA))}</h2><p class="hint" style="margin:0">${esc(tr(DILEMMA_NOTE))}</p></div>
   <div class="say-row guide"><div class="spk"><span class="pt"><img src="${g.img}" alt=""></span><div class="spk-name">${esc(tr(g.name))}<small>${esc(tr(g.role))}</small></div></div>
     <div class="bubble">${esc(tr(g.say))}<div class="brief2"><b>${esc(tr(t.expert))}</b> ${esc(tr(t.rec))}</div><button class="morebtn" onclick="moreEx(${k})">👉 ${T("Click me for more exhibits", "לחצו עליי למיצגים נוספים")}</button></div></div>

   <h2 class="sech">1 · ${T("The four exhibits", "ארבעת המיצגים")} <small>${T("the same for every team · read them in order", "אותם מיצגים לכל הצוותים · קראו לפי הסדר")}</small></h2>
   <div class="xstack">${EXS.map(exCard).join("")}</div>

   <h2 class="sech">2 · ${T("Think and discuss", "חשבו ודונו")} <small>${T("the same questions for every team · answer from your side", "אותן שאלות לכל הצוותים · ענו מהצד שלכם")}</small></h2>
   <div class="blk thinkq">${SHARED_Q.map((q, i) => `<div class="sq"><div class="sqh"><span>${i + 1}</span>${esc(tr(q).replace("{as}", tr(t.as)))}</div><div id="sec_q${i}">${linesHTML(k, "q" + i)}</div></div>`).join("")}</div>

   <h2 class="sech">3 · ${T("Your call, as", "ההחלטה שלכם, בתור")} ${esc(tr(t.name))} <small>${T("short lines, one idea in each", "שורות קצרות, רעיון אחד בכל שורה")}</small></h2>
   <div class="blk form">
     <div class="wsec"><div class="wsh"><b>${T("Our decision", "ההחלטה שלנו")}</b></div>${decRow(k, "dec", d.dec)}
       <input class="fin" id="f_cond" placeholder="${T("Only if … (your condition)", "רק אם … (התנאי שלכם)")}" value="${esc(d.cond || "")}" oninput="draft(${k})" style="${d.dec === "cond" ? "" : "display:none"}"></div>
     <div class="wsec spec"><div class="wsh"><b>${esc(tr(SPEC_HEAD[k]))} …</b></div><p class="wsp">${esc(tr(t.spec))}</p><div id="sec_spec">${linesHTML(k, "spec")}</div></div>
     ${secHTML(k, SECTIONS[0])}
   </div>
   <h2 class="sech">4 · ${T("The rule Asimov was missing", "החוק שחסר לאסימוב")} <small>${T("your team’s recommendation", "ההמלצה של הצוות")}</small></h2>
   <div class="blk form">
     <div class="wsec rule"><div class="wsh"><b>${T("Asimov’s three laws did not stop the agents. Write the rule your team would add.", "שלושת החוקים של אסימוב לא עצרו את הסוכנים. כתבו את החוק שהצוות שלכם היה מוסיף.")}</b></div>
       <label class="rl">${T("What must happen?", "מה חייב לקרות?")}<input class="fin" id="f_what" placeholder="${T("e.g. No agent test may reach the internet without a human’s yes", "למשל: אף בדיקת סוכנים לא תגיע לאינטרנט בלי אישור של אדם")}" value="${esc(r.what || "")}" oninput="draft(${k})"></label>
       <label class="rl">${T("Who is responsible?", "מי אחראי?")}<div class="kinds">${Object.keys(WHO).map(o => `<button class="kind sm ${r.who === o ? "on" : ""}" onclick="pickWho(${k},'${o}',this)">${esc(tr(WHO[o]))}</button>`).join("")}</div></label>
       <label class="rl">${T("How will we know it works?", "איך נדע שזה עובד?")}<input class="fin" id="f_check" placeholder="${T("e.g. An auditor tests the stop button monthly, and no test reaches the internet unapproved", "למשל: מבקר בודק את כפתור העצירה כל חודש, ואף בדיקה לא מגיעה לאינטרנט בלי אישור")}" value="${esc(r.check || "")}" oninput="draft(${k})"></label></div>
     <div class="row"><button class="btn big" onclick="submitTeam(${k},false)">${T("We’re done: post to the wall", "סיימנו: פרסמו לקיר")} ${ARR()}</button><span id="subMsg"></span></div>
   </div>

   <div id="ffBox">${ff ? ffHTML(k) : ""}</div>
   <div class="blk wallstat" id="wallStat"></div></div>`;
  autoGrow(); drawStat(k); startClock(k); drawChange(k);
  window._poll = setInterval(() => pull(() => { drawStat(k); if (session().alert) showFF(k); }), 4000);
}
/* the flash-forward block and the "after" answer, with the opinion tracker */
function ffHTML(k) {
  const d = S.draft[k] || {}, rt = d.rule && d.rule.what ? d.rule.what : "";
  return `<div class="alertin" id="ffTop"><div class="bn-head"><span class="bn-live"><i></i>${T("Flash-forward", "קפיצה קדימה")}</span><div class="bn-tick"><span>${esc(tr(ALERT.h))} ⚠️ ${esc(tr(ALERT.h))} ⚠️ ${esc(tr(ALERT.h))} ⚠️ </span></div></div>
   <div class="ain"><div class="kicker" style="color:#c42359">${esc(tr(ALERT.when))}</div><h2>${esc(tr(ALERT.h))}</h2><p>${esc(tr(ALERT.b))}</p>${rt ? `<p class="arule">${T("Your rule:", "הכלל שלכם:")} <b>${esc(rt)}</b></p>` : ""}<p class="aq">${esc(tr(ALERT.q))}</p></div></div>
   <div class="blk form after2">
     <div class="wsec"><div class="wsh"><b>${T("Do you still stand by your decision?", "האם אתם עדיין עומדים מאחורי ההחלטה?")}</b></div><div class="was" id="wasLine"></div>${decRow(k, "dec2", d.dec2)}<div id="chgBadge"></div></div>
     <div class="wsec"><div class="wsh"><b>${T("Why yes, or why not?", "למה כן, או למה לא?")}</b></div><div id="sec_fix">${linesHTML(k, "fix")}</div></div>
     <div class="row"><button class="btn big" onclick="submitTeam(${k},true)">${T("Post our final answer", "פרסמו את התשובה הסופית")} ${ARR()}</button><span id="subMsg2"></span></div></div>`;
}
function showFF(k) {
  const b = $("#ffBox"); if (!b || b.innerHTML) return;
  S.ff[k] = true; save(); b.innerHTML = ffHTML(k); autoGrow(); drawChange(k);
  b.scrollIntoView({ behavior: "smooth", block: "start" });
}
function autoGrow() { document.querySelectorAll(".lin").forEach(x => { x.style.height = "auto"; x.style.height = x.scrollHeight + "px"; }); }
function lineIn(k, el) {
  const d = S.draft[k] = S.draft[k] || {}; d.L = d.L || {}; d.L[el.dataset.key] = [el.value]; save(); el.style.height = "auto"; el.style.height = el.scrollHeight + "px";
}
function lineAdd(k, key) { const d = S.draft[k] = S.draft[k] || {}; d.L = d.L || {}; (d.L[key] = d.L[key] || [""]).push(""); save();
  $("#sec_" + key).innerHTML = linesHTML(k, key); autoGrow(); const all = document.querySelectorAll(`#sec_${key} .lin`); all[all.length - 1].focus(); }
function lineDel(k, key, i) { const a = S.draft[k].L[key]; a.splice(i, 1); save(); $("#sec_" + key).innerHTML = linesHTML(k, key); autoGrow(); }
function pickT(k, i, b) { document.querySelectorAll(".tq").forEach(x => x.classList.remove("on")); b.classList.add("on");
  S.draft[k] = Object.assign(S.draft[k] || {}, { tq: i }); save(); $("#tAns").style.display = ""; autoGrow(); }
function pickD(k, field, o, b) {
  b.parentNode.querySelectorAll(".kind").forEach(x => x.classList.remove("on")); b.classList.add("on");
  S.draft[k] = Object.assign(S.draft[k] || {}, { [field]: o });
  if (field === "dec") $("#f_cond").style.display = o === "cond" ? "" : "none";
  draft(k); drawChange(k);
}
function pickWho(k, o, b) { b.parentNode.querySelectorAll(".kind").forEach(x => x.classList.remove("on")); b.classList.add("on");
  const d = S.draft[k] = S.draft[k] || {}; d.rule = Object.assign(d.rule || {}, { who: o }); draft(k); }
function draft(k) {
  const d = S.draft[k] = S.draft[k] || {}, v = id => ($(id) || {}).value;
  if (!$("#f_what")) return;
  d.cond = v("#f_cond") || ""; d.r1 = v("#f_r1") || ""; d.r2 = v("#f_r2") || "";
  document.querySelectorAll(".exsel").forEach(x => d[x.dataset.sel] = +x.value);
  d.rule = Object.assign(d.rule || {}, { what: v("#f_what") || "", check: v("#f_check") || "" }); save();
}
/* the opinion tracker: before → after, held or changed */
function drawChange(k) {
  const d = S.draft[k] || {}, w = $("#wasLine"), c = $("#chgBadge"); if (!w) return;
  w.innerHTML = d.dec ? `${T("Before the flash-forward you decided:", "לפני הקפיצה קדימה החלטתם:")} <b>${esc(decTxt(d.dec, d.cond))}</b>` : "";
  c.innerHTML = d.dec && d.dec2 ? (d.dec2 === d.dec ? `<span class="chg held">${T("Your decision held", "ההחלטה שלכם נשארה")}</span>` : `<span class="chg moved">${T("Your decision changed", "ההחלטה שלכם השתנתה")}: ${esc(tr(DECS[d.dec]))} ${ARR()} ${esc(tr(DECS[d.dec2]))}</span>`) : "";
}
function submitTeam(k, final) {
  draft(k); const d = S.draft[k], m = $(final ? "#subMsg2" : "#subMsg"), L = d.L || {}, clean = a => (a || []).map(x => x.trim()).filter(Boolean);
  if (!d.dec) { m.innerHTML = `<span class="hint err">${T("Choose your decision first.", "בחרו קודם החלטה.")}</span>`; return; }
  if (!(d.rule.what || "").trim()) { m.innerHTML = `<span class="hint err">${T("Write what your rule says must happen.", "כתבו מה הכלל שלכם אומר שחייב לקרות.")}</span>`; return; }
  if (final && !d.dec2) { m.innerHTML = `<span class="hint err">${T("Choose your decision now.", "בחרו את ההחלטה שלכם עכשיו.")}</span>`; return; }
  send("submit", k, JSON.stringify({ dec: d.dec, cond: d.cond, dec2: final ? d.dec2 : "", final: !!final, rule: d.rule,
    q: [0, 1, 2].map(i => clean(L["q" + i])), spec: clean(L.spec), arg: clean(L.arg), fix: clean(L.fix) }));
  m.innerHTML = `<span class="sentok">✓ ${final ? T("Final answer posted.", "התשובה הסופית פורסמה.") : T("Posted.", "פורסם.")}</span>`;
  drawStat(k); if (!final) setTimeout(() => showFF(k), 1200);
}
function drawStat(k) {
  const ss = session(), el = $("#wallStat"); if (!el) return;
  el.innerHTML = `<div class="kicker">${T("The wall", "הקיר")}</div>
   <div class="wsg">${ORDER.map(j => `<span class="ws ${ss.sub[j] ? "ok" : ""}" style="--gc:${TEAMS[j].gc}">${ss.sub[j] ? "✓" : "…"} ${esc(tr(TEAMS[j].name))}</span>`).join("")}</div>
   ${ss.open ? `<div class="row"><button class="btn" onclick="go('wall')">${T("Open the wall", "פתחו את הקיר")} ${ARR()}</button></div>`
             : `<p class="hint" style="margin-top:10px">${T(`The wall opens when all four teams have posted (${ss.posted} of 4 so far).`, `הקיר נפתח כשכל ארבעת הצוותים פרסמו (${ss.posted} מתוך 4 עד עכשיו).`)}</p>`}`;
}
function startClock(k) {
  const tick = () => { const el = $("#clockT"); if (!el) return;
    const s = Math.max(0, Math.round((S.start[k] + WORK_MIN * 60000 - Date.now()) / 1000));
    el.textContent = s > 0 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} ${T("left", "נותרו")}` : T("Time to post", "הזמן לפרסם");
  };
  tick(); window._tick = setInterval(tick, 1000);
}
document.addEventListener("keydown", e => { if (e.altKey && (e.key === "a" || e.key === "A")) { const m = location.hash.match(/team(\d)/); if (m) showFF(+m[1]); } });

/* ---------------- the wall: Human Control Protocol ---------------- */
function lst(title, a, cls) { return a && a.length ? `<div class="wans ${cls || ""}"><small>${title}</small>${a.map(esc).join("<br>")}</div>` : ""; }
function viewWall(app) {
  const draw = () => {
    const ss = session(), changed = ORDER.filter(k => ss.sub[k] && ss.sub[k].dec2 && ss.sub[k].dec2 !== ss.sub[k].dec).length;
    const cols = ORDER.map(k => { const t = TEAMS[k], p = ss.sub[k];
      const body = !p ? `<div class="await">${T("Awaiting team submission …", "ממתינים לצוות …")}</div>`
        : !ss.open ? `<div class="await ok">✓ ${T("Posted. Hidden until all four teams have posted.", "פורסם. מוסתר עד שכל ארבעת הצוותים יפרסמו.")}</div>`
        : `<div class="wdec">${esc(decTxt(p.dec, p.cond))}</div>
           ${p.dec2 ? `<div class="wchg ${p.dec2 !== p.dec ? "moved" : ""}">${T("After March 2027:", "אחרי מרץ 2027:")} <b>${esc(tr(DECS[p.dec2]))}</b> · ${p.dec2 !== p.dec ? T("changed", "השתנתה") : T("held", "נשארה")}</div>` : ""}
           ${lst(T("Technical or human failure?", "כשל טכני או אנושי?"), (p.q || [])[0])}
           ${lst(tr(SPEC_HEAD[k]), p.spec)}${lst(tr(SECTIONS[0].h), p.arg)}${lst(T("After March 2027: why", "אחרי מרץ 2027: למה"), p.fix, "after")}
           <div class="wrule">📜 ${ruleLines(p.rule).map(esc).join("<br>")}</div>`;
      return `<section class="wcol" style="--gc:${t.gc};--gcl:${t.gcl}"><div class="wch"><span class="pt"><img src="${GUIDES[k].img}" alt=""></span><b>${esc(tr(t.name))}</b><small>${esc(tr(t.pos))}</small>
        ${ss.open && p ? `<button class="presbtn" onclick="presentTeam(${k})">🎤 ${T("Present", "הצגה")}</button>` : ""}</div>${body}</section>`; }).join("");
    const rules = ORDER.filter(k => ss.sub[k]).map(k => `<li style="--gc:${TEAMS[k].gc}"><b>${esc(tr(TEAMS[k].name))}</b>${ruleLines(ss.sub[k].rule).map(esc).join(" · ")}</li>`).join("");
    app.innerHTML = `<div class="bhead"><div><div class="kicker">${T("Back to 2 December 2026 · the wall", "חזרה ל‑2 בדצמבר 2026 · הקיר")}</div><h1>${T("Human Control Protocol", "אמנת השליטה האנושית")}</h1>
        <p class="hint" style="font-size:17px;margin:0">${esc(tr(DILEMMA))}</p></div>
        <div class="lect"><button class="btn small ghost" onclick="send('alert',0);toast('${T("Flash-forward sent to every team", "הקפיצה קדימה נשלחה לכל הצוותים")}')">⚡ ${T("Send the flash-forward to all", "שלחו קפיצה קדימה לכולם")}</button>
        ${ss.open ? "" : `<button class="btn small ghost" onclick="send('open',0);render('wall')">${T("Open the wall now", "פתחו את הקיר עכשיו")}</button>`}
        <button class="btn small ghost" onclick="if(confirm('${T("Start a new session? The wall will be empty.", "להתחיל סבב חדש? הקיר יתרוקן.")}')){send('reset',0);render('wall')}">${T("New session", "סבב חדש")}</button></div></div>
      ${ss.open ? `<div class="tally">${T(`${changed} of 4 teams changed their decision after the flash-forward`, `${changed} מתוך 4 צוותים שינו את ההחלטה אחרי הקפיצה קדימה`)}</div>` : `<div class="lockbar">🔒 ${T(`The wall opens when all four teams have posted · ${ss.posted} of 4`, `הקיר נפתח כשכל ארבעת הצוותים פרסמו · ${ss.posted} מתוך 4`)}</div>`}
      <div class="wcols">${cols}</div>
      ${ss.open ? `<div class="blk proto"><div class="kicker">${T("The four rules Asimov was missing · our Human Control Protocol", "ארבעת החוקים שחסרו לאסימוב · אמנת השליטה האנושית שלנו")}</div><ol class="rules">${rules}</ol>
        <div class="closingq"><b>${T("To think about", "לחשוב על")}</b>${esc(tr(CLOSING_Q))}</div></div>` : ""}
      <p class="hint" style="margin-top:14px">${CONFIG.ENDPOINT ? T("🟢 Live: posts from the team laptops appear here every few seconds.", "🟢 חי: פרסומים מהמחשבים של הצוותים מופיעים כאן כל כמה שניות.") : T("Offline mode: only posts made on this computer appear. Connect the backend to link the team laptops.", "מצב לא מקוון: מופיעים רק פרסומים מהמחשב הזה. חברו את השרת כדי לקשר את המחשבים של הצוותים.")}</p>`;
  };
  draw(); pull(draw); window._poll = setInterval(() => pull(draw), 4000);
}
function presentTeam(k) {
  const t = TEAMS[k], p = session().sub[k]; if (!p) return;
  const d = document.createElement("div"); d.className = "presov"; d.style.setProperty("--gc", t.gc); d.style.setProperty("--gcl", t.gcl);
  d.innerHTML = `<div class="presbox"><div class="presh"><span class="pt"><img src="${GUIDES[k].img}" alt=""></span><div><div class="kicker">${T("Presenting now", "מציגים עכשיו")} · ${esc(tr(t.pos))}</div><h2>${esc(tr(t.name))}</h2></div>
    <button class="btn small" style="margin-inline-start:auto" onclick="this.closest('.presov').remove()">${T("Close", "סגירה")}</button></div>
    <div class="prescard"><div class="pbig">${esc(decTxt(p.dec, p.cond))} ${p.dec2 ? `<span class="pchg">${ARR()} ${T("after March 2027:", "אחרי מרץ 2027:")} ${esc(tr(DECS[p.dec2]))}</span>` : ""}</div></div>
    <div class="presposts">${[...SHARED_Q.map((q, i) => [tr(q).replace("{as}", tr(t.as)), (p.q || [])[i]]), [tr(SPEC_HEAD[k]), p.spec], [tr(SECTIONS[0].h), p.arg], [T("After March 2027: why", "אחרי מרץ 2027: למה"), p.fix]]
      .filter(x => x[1] && x[1].length).map(x => `<div class="post"><div class="pq">${esc(x[0])}</div><div class="ptx">${x[1].map(esc).join("<br>")}</div></div>`).join("")}</div>
    <div class="prescard rulec">📜 ${ruleLines(p.rule).map(esc).join("<br>")}</div></div>`;
  document.body.appendChild(d);
}
function toast(m) { const t = document.createElement("div"); t.className = "toast"; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 2200); }

route();
