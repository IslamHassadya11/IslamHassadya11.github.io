/* ReelCut front end. Talks to the API at window.REELCUT_API (config.js), or same origin. */
(() => {
  "use strict";
  const API = (window.REELCUT_API || "").replace(/\/$/, "");
  const $ = (id) => document.getElementById(id);
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
  };

  // ---------------------------------------------------------------- utils
  const fmt = (s) => {
    if (s == null || !isFinite(s)) return "0:00";
    s = Math.max(0, Math.round(s));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return h ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}` : `${m}:${String(sec).padStart(2, "0")}`;
  };
  const parseTime = (str) => {
    str = String(str).trim();
    if (!str) return null;
    if (/^\d+(\.\d+)?$/.test(str)) return parseFloat(str);
    const parts = str.split(":").map(Number);
    if (parts.some((n) => isNaN(n))) return null;
    return parts.reduce((acc, n) => acc * 60 + n, 0);
  };
  const fmtBytes = (b) => (b > 1e9 ? (b / 1e9).toFixed(2) + " GB" : b > 1e6 ? (b / 1e6).toFixed(1) + " MB" : Math.round(b / 1e3) + " KB");
  const fmtViews = (n) => (n == null ? "" : n >= 1e9 ? (n / 1e9).toFixed(1) + "B views" : n >= 1e6 ? (n / 1e6).toFixed(1) + "M views" : n >= 1e3 ? Math.round(n / 1e3) + "K views" : n + " views");
  let toastTimer;
  const toast = (msg) => {
    const t = $("toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 3200);
  };
  let accessKey = store.get("rc-key", "");
  const fileUrl = (jobId) => `${API}/api/jobs/${jobId}/file` + (accessKey ? `?key=${encodeURIComponent(accessKey)}` : "");
  async function api(path, opts = {}) {
    let res;
    const headers = { ...(opts.headers || {}) };
    if (accessKey) headers["X-ReelCut-Key"] = accessKey;
    try { res = await fetch(API + path, { ...opts, headers }); }
    catch { throw new Error("Can't reach the ReelCut server. Try again in a minute."); }
    if (res.status === 401 && path !== "/api/check") { showLock(true); throw new Error("Enter your password first."); }
    if (res.status === 204) return {};
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.detail ? (typeof data.detail === "string" ? data.detail : "Invalid request.") : `Server error (${res.status})`);
    return data;
  }

  // ---------------------------------------------------------------- theme
  const applyTheme = (t) => { document.documentElement.dataset.theme = t; store.set("rc-theme", t); };
  applyTheme(store.get("rc-theme", "dark"));
  $("themeBtn").onclick = () => applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  $("menuBtn").onclick = () => $("rail").classList.toggle("collapsed");

  // ---------------------------------------------------------------- views
  const showView = (name) => {
    document.querySelectorAll(".rail-item").forEach((b) => b.classList.toggle("active", b.dataset.view === name));
    ["link", "upload", "history"].forEach((v) => ($("view-" + v).hidden = v !== name));
    if (name === "history") renderHistory();
  };
  document.querySelectorAll(".rail-item").forEach((b) => (b.onclick = () => showView(b.dataset.view)));

  // ---------------------------------------------------------------- trimmer
  function createTrimmer(el, onChange) {
    let dur = 0, start = 0, end = 0;
    const pct = (t) => (dur ? (t / dur) * 100 : 0);
    const render = () => {
      el.hStart.style.left = pct(start) + "%";
      el.hEnd.style.left = pct(end) + "%";
      el.fill.style.left = pct(start) + "%";
      el.fill.style.width = pct(end - start) + "%";
      el.tipStart.textContent = fmt(start);
      el.tipEnd.textContent = fmt(end);
      if (document.activeElement !== el.startIn) el.startIn.value = fmt(start);
      if (document.activeElement !== el.endIn) el.endIn.value = fmt(end);
      el.len.textContent = fmt(end - start);
      onChange && onChange(start, end);
    };
    const timeAt = (clientX) => {
      const r = el.timeline.getBoundingClientRect();
      return Math.min(1, Math.max(0, (clientX - r.left) / r.width)) * dur;
    };
    const drag = (handle, which) => {
      handle.addEventListener("pointerdown", (e) => {
        e.preventDefault(); e.stopPropagation();
        handle.setPointerCapture(e.pointerId); handle.classList.add("drag");
        const move = (ev) => {
          const t = Math.round(timeAt(ev.clientX));
          if (which === "start") start = Math.min(t, end - 1); else end = Math.max(t, start + 1);
          start = Math.max(0, start); end = Math.min(dur, end); render();
        };
        const up = () => { handle.classList.remove("drag"); handle.removeEventListener("pointermove", move); handle.removeEventListener("pointerup", up); };
        handle.addEventListener("pointermove", move); handle.addEventListener("pointerup", up);
      });
      handle.addEventListener("keydown", (e) => {
        const step = e.shiftKey ? 10 : 1;
        if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
        e.preventDefault();
        const d = e.key === "ArrowLeft" ? -step : step;
        if (which === "start") start = Math.max(0, Math.min(start + d, end - 1));
        else end = Math.min(dur, Math.max(end + d, start + 1));
        render();
      });
    };
    drag(el.hStart, "start"); drag(el.hEnd, "end");
    el.timeline.addEventListener("pointerdown", (e) => {
      const t = Math.round(timeAt(e.clientX));
      if (Math.abs(t - start) < Math.abs(t - end)) start = Math.min(t, end - 1); else end = Math.max(t, start + 1);
      render();
    });
    const bindInput = (input, which) => input.addEventListener("change", () => {
      const t = parseTime(input.value);
      if (t == null) { toast("Use a time like 1:23 or 1:02:03"); render(); return; }
      if (which === "start") start = Math.max(0, Math.min(t, end - 1)); else end = Math.min(dur, Math.max(t, start + 1));
      input.blur(); render();
    });
    bindInput(el.startIn, "start"); bindInput(el.endIn, "end");
    return {
      setDuration(d) { dur = Math.max(1, d || 1); start = 0; end = dur; render(); },
      set(s, e) { if (s != null) start = Math.max(0, Math.min(s, end - 1)); if (e != null) end = Math.min(dur, Math.max(e, start + 1)); render(); },
      get: () => ({ start, end, dur }),
      isFull: () => start <= 0 && end >= dur,
    };
  }

  // ---------------------------------------------------------------- jobs
  function runJob(jobId, ui, meta) {
    ui.card.hidden = false; ui.card.classList.remove("error");
    ui.save.hidden = true;
    const bar = ui.fill.parentElement;
    const tick = async () => {
      let j;
      try { j = await api(`/api/jobs/${jobId}`); }
      catch (e) { return fail(e.message); }
      ui.msg.textContent = j.message || j.status;
      if (j.progress == null) { bar.classList.add("indeterminate"); ui.pct.textContent = ""; }
      else { bar.classList.remove("indeterminate"); ui.fill.style.width = j.progress + "%"; ui.pct.textContent = Math.round(j.progress) + "%"; }
      if (j.status === "done") {
        bar.classList.remove("indeterminate"); ui.fill.style.width = "100%";
        ui.pct.textContent = j.size ? fmtBytes(j.size) : "";
        ui.save.href = fileUrl(jobId);
        ui.save.setAttribute("download", j.name || "");
        ui.saveLabel.textContent = "Save " + (j.name && j.name.length < 38 ? j.name : (meta.kind || "file").toUpperCase());
        ui.save.hidden = false;
        ui.done && ui.done();
        addHistory({ ...meta, jobId, name: j.name, size: j.size, at: Date.now() });
        toast("Ready! Press Save to download.");
        return;
      }
      if (j.status === "error") return fail(j.message);
      setTimeout(tick, 900);
    };
    const fail = (m) => {
      ui.card.classList.add("error"); ui.msg.textContent = m || "Something went wrong."; ui.pct.textContent = "";
      bar.classList.remove("indeterminate"); ui.done && ui.done();
    };
    tick();
  }

  // ---------------------------------------------------------------- link view
  let info = null, kind = "mp4", quality = "best";
  const trim = createTrimmer({
    timeline: $("timeline"), fill: $("tlFill"), hStart: $("hStart"), hEnd: $("hEnd"),
    tipStart: $("tipStart"), tipEnd: $("tipEnd"), startIn: $("startIn"), endIn: $("endIn"), len: $("clipLen"),
  });
  $("trimToggle").onchange = (e) => ($("trimmer").dataset.disabled = String(!e.target.checked));

  const urlInput = $("urlInput");
  urlInput.addEventListener("input", () => ($("clearBtn").hidden = !urlInput.value));
  $("clearBtn").onclick = () => { urlInput.value = ""; $("clearBtn").hidden = true; urlInput.focus(); };
  $("pasteBtn").onclick = async () => {
    try { urlInput.value = (await navigator.clipboard.readText()).trim(); $("clearBtn").hidden = !urlInput.value; $("urlForm").requestSubmit(); }
    catch { toast("Your browser blocked clipboard access. Paste with Ctrl+V."); urlInput.focus(); }
  };

  document.querySelectorAll("[data-kind]").forEach((c) => (c.onclick = () => {
    kind = c.dataset.kind;
    document.querySelectorAll("[data-kind]").forEach((x) => x.classList.toggle("active", x === c));
    renderQuality();
  }));

  function renderQuality() {
    const box = $("qualityChips"); box.innerHTML = "";
    let opts;
    if (kind === "mp3") opts = [["320", "320 kbps", "best"], ["256", "256 kbps"], ["192", "192 kbps"], ["128", "128 kbps", "small"]];
    else {
      const hs = info && info.heights && info.heights.length ? info.heights : [1080, 720, 480, 360];
      opts = [["best", "Best", "auto"], ...hs.map((h) => [String(h), h >= 2160 ? "4K" : h >= 1440 ? "1440p" : h + "p", h >= 720 ? "HD" : ""])];
    }
    if (!opts.some((o) => o[0] === quality)) quality = opts[kind === "mp3" ? 2 : 0][0];
    opts.forEach(([val, label, sub]) => {
      const b = document.createElement("button");
      b.className = "chip" + (val === quality ? " active" : "");
      b.innerHTML = `${label}${sub ? ` <small>${sub}</small>` : ""}`;
      b.onclick = () => { quality = val; renderQuality(); };
      box.appendChild(b);
    });
    $("dlLabel").textContent = `Download ${kind.toUpperCase()}`;
  }

  $("urlForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const url = urlInput.value.trim();
    if (!url) return;
    showView("link");
    $("emptyState").hidden = true; $("watch").hidden = true; $("skeleton").hidden = false;
    $("jobCard").hidden = true;
    try {
      info = await api(`/api/info?url=${encodeURIComponent(url)}`);
      info.url = url;
      renderInfo();
      history.replaceState(null, "", `?url=${encodeURIComponent(url)}`);
    } catch (err) {
      $("emptyState").hidden = false; toast(err.message);
    } finally { $("skeleton").hidden = true; }
  });

  function renderInfo() {
    $("watch").hidden = false;
    const player = $("player");
    player.querySelector(".preview-el")?.remove();
    $("thumb").hidden = false;
    $("thumb").src = info.thumbnail || "";
    $("thumb").style.visibility = info.thumbnail ? "visible" : "hidden";
    $("durBadge").textContent = info.duration ? fmt(info.duration) : "LIVE";
    $("title").textContent = info.title;
    $("uploader").textContent = info.uploader || "Unknown";
    $("avatar").textContent = (info.uploader || "?").trim().charAt(0).toUpperCase();
    $("subline").textContent = [info.extractor, fmtViews(info.view_count)].filter(Boolean).join(" · ");
    $("openSrcBtn").href = info.webpage_url;
    $("previewBtn").hidden = !info.preview;
    $("player").classList.toggle("no-thumb", !info.thumbnail);
    $("player").dataset.audio = String(!info.has_video);
    const mp4Chip = document.querySelector('[data-kind="mp4"]');
    mp4Chip.disabled = !info.has_video;
    mp4Chip.title = info.has_video ? "" : "This source is audio only";
    if (!info.has_video && kind === "mp4") document.querySelector('[data-kind="mp3"]').click();
    $("trimToggle").checked = false; $("trimmer").dataset.disabled = "true";
    $("trimToggle").disabled = !info.duration;
    trim.setDuration(info.duration || 1);
    renderQuality();
  }

  $("previewBtn").onclick = () => {
    const p = info.preview; if (!p) return;
    const { start, end } = trim.get();
    const useTrim = $("trimToggle").checked;
    const s0 = useTrim ? Math.floor(start) : 0, e0 = Math.ceil(end);
    let el;
    if (p.type === "media") {
      el = document.createElement(info.has_video ? "video" : "audio");
      el.controls = true; el.autoplay = true; el.playsInline = true;
      el.src = p.url + (useTrim ? `#t=${s0},${e0}` : "");
      el.onerror = () => toast("This source can't be previewed here, but it can still be downloaded.");
    } else {
      el = document.createElement("iframe");
      el.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; el.allowFullscreen = true;
      if (p.type === "youtube") el.src = `https://www.youtube-nocookie.com/embed/${p.id}?autoplay=1&rel=0` + (useTrim ? `&start=${s0}&end=${e0}` : "");
      else if (p.type === "vimeo") el.src = `https://player.vimeo.com/video/${p.id}?autoplay=1#t=${s0}s`;
      else if (p.type === "dailymotion") el.src = `https://www.dailymotion.com/embed/video/${p.id}?autoplay=1&start=${s0}`;
    }
    el.className = "preview-el";
    $("player").querySelector(".preview-el")?.remove();
    $("thumb").hidden = true; $("previewBtn").hidden = true;
    $("player").appendChild(el);
  };
  $("copyLinkBtn").onclick = async () => {
    try { await navigator.clipboard.writeText(info.webpage_url); toast("Link copied"); } catch { toast("Couldn't copy"); }
  };

  $("downloadBtn").onclick = async () => {
    if (!info) return;
    const btn = $("downloadBtn"); btn.disabled = true;
    const useTrim = $("trimToggle").checked && !trim.isFull();
    const { start, end } = trim.get();
    const body = { url: info.url, kind, quality, duration: info.duration, title: info.title,
      start: useTrim ? start : null, end: useTrim ? end : null };
    try {
      const { job_id } = await api("/api/download", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      runJob(job_id, { card: $("jobCard"), msg: $("jobMsg"), pct: $("jobPct"), fill: $("barFill"), save: $("saveBtn"), saveLabel: $("saveLabel"), done: () => (btn.disabled = false) },
        { title: info.title, uploader: info.uploader, thumbnail: info.thumbnail, url: info.url, kind, clip: useTrim ? [start, end] : null });
    } catch (err) { toast(err.message); btn.disabled = false; }
  };

  // ---------------------------------------------------------------- upload view
  let ukind = "mp4", ufile = null;
  const video = $("uVideo");
  const utrim = createTrimmer({
    timeline: $("uTimeline"), fill: $("uFill"), hStart: $("uStart"), hEnd: $("uEnd"),
    tipStart: $("uTipStart"), tipEnd: $("uTipEnd"), startIn: $("uStartIn"), endIn: $("uEndIn"), len: $("uLen"),
  });
  let maxMb = 1024;
  document.querySelectorAll("[data-ukind]").forEach((c) => (c.onclick = () => {
    ukind = c.dataset.ukind;
    document.querySelectorAll("[data-ukind]").forEach((x) => x.classList.toggle("active", x === c));
    $("cutLabel").textContent = `Cut & export ${ukind.toUpperCase()}`;
  }));
  const drop = $("drop");
  ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", (e) => e.dataTransfer.files[0] && loadFile(e.dataTransfer.files[0]));
  $("fileIn").onchange = (e) => e.target.files[0] && loadFile(e.target.files[0]);
  $("newFileBtn").onclick = () => { $("fileIn").value = ""; $("fileIn").click(); };

  function loadFile(f) {
    if (f.size > maxMb * 1024 * 1024) { toast(`That file is over ${maxMb} MB.`); return; }
    ufile = f;
    if (video.src) URL.revokeObjectURL(video.src);
    video.src = URL.createObjectURL(f);
    $("uTitle").textContent = f.name;
    $("uInfo").textContent = `${fmtBytes(f.size)} · ${f.type || "media file"}`;
    drop.hidden = true; $("uWatch").hidden = false; $("uJobCard").hidden = true;
    if (f.type.startsWith("audio")) { document.querySelector('[data-ukind="mp3"]').click(); }
  }
  video.addEventListener("loadedmetadata", () => utrim.setDuration(video.duration));
  video.addEventListener("error", () => toast("Your browser can't preview this file, but it can still be cut. Type the times."));
  let clipEnd = null;
  video.addEventListener("timeupdate", () => {
    const { dur } = utrim.get();
    $("uPlayhead").style.left = (dur ? (video.currentTime / dur) * 100 : 0) + "%";
    if (clipEnd != null && video.currentTime >= clipEnd) { video.pause(); clipEnd = null; }
  });
  $("setStartBtn").onclick = () => utrim.set(Math.floor(video.currentTime), null);
  $("setEndBtn").onclick = () => utrim.set(null, Math.ceil(video.currentTime));
  $("playClipBtn").onclick = () => { const { start, end } = utrim.get(); video.currentTime = start; clipEnd = end; video.play(); };

  $("cutBtn").onclick = () => {
    if (!ufile) return;
    const btn = $("cutBtn"); btn.disabled = true;
    const { start, end } = utrim.get();
    const full = utrim.isFull();
    const fd = new FormData();
    fd.append("file", ufile); fd.append("kind", ukind); fd.append("quality", "192");
    if (!full) { fd.append("start", String(start)); fd.append("end", String(end)); }
    const ui = { card: $("uJobCard"), msg: $("uJobMsg"), pct: $("uJobPct"), fill: $("uBarFill"), save: $("uSaveBtn"), saveLabel: $("uSaveLabel"), done: () => (btn.disabled = false) };
    ui.card.hidden = false; ui.card.classList.remove("error"); ui.save.hidden = true;
    ui.fill.parentElement.classList.remove("indeterminate");
    const xhr = new XMLHttpRequest();
    xhr.open("POST", API + "/api/cut");
    if (accessKey) xhr.setRequestHeader("X-ReelCut-Key", accessKey);
    xhr.upload.onprogress = (e) => {
      if (!e.lengthComputable) return;
      const p = (e.loaded / e.total) * 100;
      ui.msg.textContent = "Uploading…"; ui.pct.textContent = Math.round(p) + "%"; ui.fill.style.width = p + "%";
    };
    xhr.onload = () => {
      let data = {}; try { data = JSON.parse(xhr.responseText); } catch { /* not JSON */ }
      if (xhr.status === 401) { showLock(true); btn.disabled = false; ui.card.hidden = true; return; }
      if (xhr.status >= 400 || !data.job_id) {
        ui.card.classList.add("error"); ui.msg.textContent = data.detail || `Upload failed (${xhr.status})`; ui.pct.textContent = ""; btn.disabled = false; return;
      }
      runJob(data.job_id, ui, { title: ufile.name, uploader: "Your file", kind: ukind, clip: full ? null : [start, end] });
    };
    xhr.onerror = () => { ui.card.classList.add("error"); ui.msg.textContent = "Can't reach the ReelCut server."; btn.disabled = false; };
    xhr.send(fd);
  };

  // ---------------------------------------------------------------- history
  const addHistory = (item) => { const h = store.get("rc-history", []); h.unshift(item); store.set("rc-history", h.slice(0, 40)); };
  function renderHistory() {
    const h = store.get("rc-history", []);
    const grid = $("histGrid"); grid.innerHTML = "";
    $("histEmpty").hidden = h.length > 0;
    h.forEach((it) => {
      const card = document.createElement("div"); card.className = "vcard";
      const thumb = document.createElement("div"); thumb.className = "vthumb";
      if (it.thumbnail) { const img = document.createElement("img"); img.src = it.thumbnail; img.alt = ""; img.loading = "lazy"; thumb.appendChild(img); }
      else thumb.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 3v10.6A4 4 0 1014 17V7h4V3z"/></svg>';
      if (it.clip) { const b = document.createElement("span"); b.className = "badge"; b.textContent = `${fmt(it.clip[0])}–${fmt(it.clip[1])}`; thumb.appendChild(b); }
      const meta = document.createElement("div"); meta.className = "vmeta";
      const av = document.createElement("span"); av.className = "avatar"; av.textContent = (it.uploader || "?").charAt(0).toUpperCase();
      const txt = document.createElement("div");
      const t = document.createElement("div"); t.className = "vtitle"; t.textContent = it.title || it.name;
      const s = document.createElement("div"); s.className = "vsub";
      s.innerHTML = `<span class="tag">${(it.kind || "").toUpperCase()}</span>`;
      s.append(`${it.uploader || ""} · ${new Date(it.at).toLocaleString()}`);
      txt.append(t, s); meta.append(av, txt); card.append(thumb, meta);
      card.onclick = async () => {
        try {
          const j = await api(`/api/jobs/${it.jobId}`);
          if (j.status === "done") { const a = document.createElement("a"); a.href = fileUrl(it.jobId); a.download = it.name || ""; a.click(); return; }
        } catch { /* expired */ }
        if (it.url) { urlInput.value = it.url; $("clearBtn").hidden = false; $("urlForm").requestSubmit(); }
        else toast("That file has expired on the server.");
      };
      grid.appendChild(card);
    });
  }
  $("clearHistBtn").onclick = () => { store.set("rc-history", []); renderHistory(); };

  // ---------------------------------------------------------------- password lock
  function showLock(wrong) {
    $("lock").hidden = false; $("lockErr").hidden = !wrong || !accessKey;
    $("lockInput").value = ""; setTimeout(() => $("lockInput").focus(), 50);
  }
  async function keyWorks(k) {
    try { const r = await fetch(API + "/api/check", { headers: { "X-ReelCut-Key": k } }); return r.ok; }
    catch { return null; }
  }
  $("lockForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const k = $("lockInput").value.trim(); if (!k) return;
    const ok = await keyWorks(k);
    if (ok === null) { toast("Can't reach the ReelCut server."); return; }
    if (!ok) { $("lockErr").hidden = false; $("lockInput").select(); return; }
    accessKey = k; store.set("rc-key", k);
    $("lock").hidden = true; $("lockBtn").hidden = false; toast("Unlocked");
    if (pendingUrl) { urlInput.value = pendingUrl; pendingUrl = null; $("urlForm").requestSubmit(); }
  });
  $("lockBtn").onclick = () => { accessKey = ""; store.set("rc-key", ""); $("lockBtn").hidden = true; showLock(false); };

  // ---------------------------------------------------------------- boot
  renderQuality();
  let pendingUrl = new URLSearchParams(location.search).get("url");
  (async () => {
    let h;
    try { h = await api("/api/health"); }
    catch {
      const b = document.createElement("div"); b.className = "banner";
      b.textContent = "The ReelCut server isn't reachable right now, so downloads won't work yet.";
      $("view-link").prepend(b);
      return;
    }
    maxMb = h.max_upload_mb || maxMb; $("maxMb").textContent = maxMb;
    if (h.locked) {
      if (!accessKey || !(await keyWorks(accessKey))) { showLock(false); return; }
      $("lockBtn").hidden = false;
    }
    if (pendingUrl) { urlInput.value = pendingUrl; $("clearBtn").hidden = false; pendingUrl = null; $("urlForm").requestSubmit(); }
  })();
})();
