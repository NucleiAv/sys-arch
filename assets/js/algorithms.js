/* Algorithms explorer. Every frame comes from a real run of the algorithm
   in tools/algos.py, written to algo-data.js by tools/build.py.
   Views: arr (cells or bars with pointers and ranges), grid (tables and boards),
   graph (trees, lists and graphs), buckets (hash tables and radix buckets). */
(function () {
  "use strict";
  const A = window.ALGOS || [];
  const CATS = window.ACATS || {};
  const NS = "http://www.w3.org/2000/svg";
  const RM = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const el = (n, a = {}, p, txt) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (txt !== undefined) e.textContent = txt; if (p) p.appendChild(e); return e; };
  const SEEN = "sysarch.ax.seen";
  const seen = { all() { try { return JSON.parse(localStorage.getItem(SEEN)) || {}; } catch (e) { return {}; } },
    add(id) { const a = this.all(); a[id] = 1; try { localStorage.setItem(SEEN, JSON.stringify(a)); } catch (e) {} } };
  const KIND = { cur: "Current", cmp: "Comparing", ok: "Done or chosen", bad: "Rejected or conflict", sel: "In range or waiting", mute: "Out of play" };
  const CAT_ABBR = { basics: "BAS", linear: "LIN", trees: "TRE", graphs: "GRA", techniques: "TEC" };

  let cur = null, step = 0, playing = false, speed = 1, timer = 0, cat = "", q = "";

  /* ---------- list ---------- */
  function renderList() {
    const rows = $("#ax-rows"); if (!rows) return;
    const s = seen.all(), qq = q.trim().toLowerCase();
    const list = A.filter(a => (!cat || a.cat === cat) && (!qq || (a.name + " " + a.full + " " + a.id).toLowerCase().includes(qq)));
    $("#ax-count").textContent = list.length;
    rows.innerHTML = list.map(a => `<a class="px-row${cur && cur.id === a.id ? " on" : ""}" href="#/${a.id}" data-id="${a.id}">
      <span class="px-layer mono">${CAT_ABBR[a.cat] || ""}</span><span class="px-nm"><b>${esc(a.name)}</b><small>${esc(a.full)}</small></span>
      <span class="px-mark">${cur && cur.id === a.id ? '<svg viewBox="0 0 24 24" aria-label="Open"><path d="M5 12.5l4.5 4.5L19 7"/></svg>' : s[a.id] ? '<span class="px-seen mono">seen</span>' : ""}</span></a>`).join("")
      || '<p class="small muted" style="padding:12px">No topic matches. Clear the search.</p>';
  }

  function renderHead() {
    const a = cur;
    document.title = `${a.name}. Algorithms, animated`;
    $("#ax-eyebrow").textContent = `${a.name} / ${CATS[a.cat] || ""}`;
    $("#ax-title").textContent = a.title;
    $("#ax-lede").innerHTML = a.lede;
    $("#ax-crumbs").innerHTML = `<a href="index.html">Home</a><span>/</span><a href="#/">Algorithms</a><span>/</span><span>${esc(CATS[a.cat] || "")}</span><span>/</span><span>${esc(a.name)}</span>`;
    $("#ax-facts").innerHTML = a.facts.map(([k, v]) => `<span class="px-fact"><span class="mono">${esc(k)}</span>${esc(v)}</span>`).join("");
  }

  /* ---------- drawing helpers ---------- */
  function svgFor(W, H, label) {
    const st = $("#ax-stage"); st.innerHTML = "";
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "ax-svg", role: "img", "aria-label": label });
    svg.style.maxWidth = W + "px";
    svg.style.minWidth = Math.round(Math.min(W, Math.max(300, W * 0.6))) + "px";
    st.appendChild(svg);
    el("defs", {}, svg).innerHTML = ["", "cur", "ok", "bad", "mute", "cmp"].map(k => `<marker id="ax-ar${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="ax-mk ${k ? "k-" + k : ""}"/></marker>`).join("");
    return svg;
  }
  const cls = (base, k) => base + (k ? " k-" + k : "");
  function cellText(v) { const s = String(v); return s.length > 7 ? s.slice(0, 6) + "\u2026" : s; }
  function row(svg, x0, y0, vals, kinds, cw, ch, label) {
    if (label) el("text", { x: x0 - 10, y: y0 + ch / 2 + 4, "text-anchor": "end", class: "ax-rl" }, svg, label);
    vals.forEach((v, i) => {
      const k = kinds ? kinds[i] : "";
      const g = el("g", { class: cls("ax-cell", k) }, svg);
      el("rect", { x: x0 + i * cw + 2, y: y0, width: cw - 4, height: ch, rx: 8 }, g);
      el("text", { x: x0 + i * cw + cw / 2, y: y0 + ch / 2 + 5, "text-anchor": "middle", class: "ax-v" }, g, cellText(v));
    });
  }

  /* ---------- array view ---------- */
  function drawArr(f) {
    const n = f.a.length, x2 = f.x2;
    const cw = n > 12 ? 44 : 54, ch = 44, left = x2 ? 96 : 24;
    const ptrs = {};
    Object.entries(f.p || {}).forEach(([name, i]) => (ptrs[i] = ptrs[i] ? ptrs[i] + ", " + name : name));
    const top = 34;
    const maxv = f.bars ? Math.max(1, ...f.a.map(v => +v || 0)) : 0;
    const barH = f.bars ? 150 : 0;
    const rowsY = top + barH;
    const rangeH = (f.r || []).length * 20 + 26;
    const x2n = x2 ? x2.a.length : 0;
    const W = left + Math.max(n, x2n) * cw + 24;
    const H = rowsY + ch + rangeH + (x2 ? ch + 30 : 0) + 8;
    const svg = svgFor(W, H, cur.title);
    /* pointers above */
    Object.entries(ptrs).forEach(([i, name]) => {
      const x = left + (+i) * cw + cw / 2;
      el("text", { x, y: 16, "text-anchor": "middle", class: "ax-ptr" }, svg, name);
      el("path", { d: `M${x} 21 V${top - 4}`, class: "ax-ptrln", "marker-end": "url(#ax-arcur)" }, svg);
    });
    if (f.bars) {
      f.a.forEach((v, i) => {
        const k = (f.c || {})[i] || "";
        const h = Math.max(4, (barH - 18) * (+v || 0) / maxv);
        const g = el("g", { class: cls("ax-bar", k) }, svg);
        el("rect", { x: left + i * cw + 6, y: rowsY - h, width: cw - 12, height: h, rx: 6 }, g);
      });
    }
    row(svg, left, rowsY, f.a, f.a.map((_, i) => (f.c || {})[i] || ""), cw, ch, x2 ? "array" : "");
    /* index labels */
    f.a.forEach((_, i) => el("text", { x: left + i * cw + cw / 2, y: rowsY + ch + 15, "text-anchor": "middle", class: "ax-idx" }, svg, f.lab ? f.lab[i] : i));
    /* ranges */
    (f.r || []).forEach(([lo, hi, k, lab], j) => {
      if (hi < lo) return;
      const y = rowsY + ch + 26 + j * 20, x1 = left + lo * cw + 4, xx = left + (hi + 1) * cw - 4;
      el("path", { d: `M${x1} ${y - 6} V${y} H${xx} V${y - 6}`, class: cls("ax-rng", k) }, svg);
      if (lab) el("text", { x: xx + 6, y: y + 4, class: cls("ax-rngt", k) }, svg, lab);
    });
    if (x2) row(svg, left, rowsY + ch + rangeH, x2.a.length ? x2.a : ["empty"], (x2.a.length ? x2.a : [""]).map((_, i) => (x2.c || {})[i] || (x2.a.length ? "" : "mute")), cw, ch, x2.l);
  }

  /* ---------- grid view ---------- */
  function drawGrid(f) {
    const R = f.g.length, C = Math.max(...f.g.map(r => r.length), 1);
    const cw = C > 10 ? 34 : 44, ch = 36;
    const rlW = f.rl && f.rl.length ? Math.max(30, ...f.rl.map(s => String(s).length * 7.5)) + 14 : 14;
    const top = f.cl && f.cl.length ? 26 : 8;
    const x2 = f.x2;
    const W = rlW + C * cw + 20, H = top + R * ch + (x2 ? ch + 26 : 0) + 12;
    const svg = svgFor(Math.max(W, x2 ? rlW + x2.a.length * 54 + 20 : 0), H, cur.title);
    const kind = {}; (f.c || []).forEach(([r, c, k]) => (kind[r + "," + c] = k));
    (f.cl || []).forEach((t, j) => el("text", { x: rlW + j * cw + cw / 2, y: 17, "text-anchor": "middle", class: "ax-idx" }, svg, t));
    f.g.forEach((r, i) => {
      if (f.rl && f.rl[i] !== undefined) el("text", { x: rlW - 10, y: top + i * ch + ch / 2 + 4, "text-anchor": "end", class: "ax-rl" }, svg, f.rl[i]);
      r.forEach((v, j) => {
        const k = kind[i + "," + j] || "";
        const g = el("g", { class: cls("ax-cell ax-gc", k) + (v === "" ? " empty" : "") + (v === "#" ? " fill" : "") }, svg);
        el("rect", { x: rlW + j * cw + 1.5, y: top + i * ch + 1.5, width: cw - 3, height: ch - 3, rx: 5 }, g);
        if (v !== "#") el("text", { x: rlW + j * cw + cw / 2, y: top + i * ch + ch / 2 + 5, "text-anchor": "middle", class: "ax-v" }, g, cellText(v));
      });
    });
    if (x2) row(svg, rlW, top + R * ch + 18, x2.a, x2.a.map((_, i) => (x2.c || {})[i] || ""), 54, ch, x2.l);
  }

  /* ---------- graph view ---------- */
  function drawGraph(f) {
    const xs = f.n.map(n => n[2]), ys = f.n.map(n => n[3]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), maxY = Math.max(...ys), minY = Math.min(...ys);
    const ux = f.n.length > 9 ? 64 : 96, uy = 84;
    const longest = Math.max(...f.n.map(n => String(n[1]).length));
    const rw = Math.max(40, longest * 8.6 + 18), rh = 36;
    const padX = rw / 2 + 60, padTop = 40;
    const x2 = f.x2;
    const W = Math.max((maxX - minX) * ux + padX * 2, x2 ? 110 + x2.a.length * 54 : 0);
    const gH = (maxY - minY) * uy + rh + padTop + 34;
    const H = gH + (x2 ? 60 : 0);
    const svg = svgFor(W, H, cur.title);
    const P = {}; f.n.forEach(n => (P[n[0]] = [padX + (n[2] - minX) * ux, padTop + rh / 2 + (n[3] - minY) * uy]));
    const ek = {}; (f.ec || []).forEach(([a, b, k]) => { ek[a + ">" + b] = k; ek[b + ">" + a] = ek[b + ">" + a] || k; });
    f.e.forEach(([a, b, lab, dir]) => {
      if (!P[a] || !P[b]) return;
      const [x1, y1] = P[a], [x2_, y2] = P[b];
      const dx = x2_ - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
      /* stop the line at the box edge */
      const cut = (ux_, uy_) => { const tx = Math.abs(ux_) > 1e-6 ? (rw / 2 + 3) / Math.abs(ux_) : 1e9, ty = Math.abs(uy_) > 1e-6 ? (rh / 2 + 3) / Math.abs(uy_) : 1e9; return Math.min(tx, ty); };
      const s1 = cut(dx / L, dy / L), sx = x1 + dx / L * s1, sy = y1 + dy / L * s1, ex = x2_ - dx / L * s1, ey = y2 - dy / L * s1;
      const k = ek[a + ">" + b] || "";
      const curve = f.e.some(o => o[0] === b && o[1] === a) && dir;
      let d = `M${sx} ${sy} L${ex} ${ey}`, mx = (sx + ex) / 2, my = (sy + ey) / 2;
      if (curve) { const nx = -dy / L * 16, ny = dx / L * 16; d = `M${sx} ${sy} Q${(sx + ex) / 2 + nx} ${(sy + ey) / 2 + ny} ${ex} ${ey}`; mx += nx / 2; my += ny / 2; }
      el("path", Object.assign({ d, class: cls("ax-edge", k) }, dir ? { "marker-end": `url(#ax-ar${k})` } : {}), svg);
      if (lab) { const g = el("g", { class: "ax-elab" }, svg); el("rect", { x: mx - 11, y: my - 10, width: 22, height: 18, rx: 5 }, g); el("text", { x: mx, y: my + 4, "text-anchor": "middle" }, g, lab); }
    });
    const notes = [];
    f.n.forEach(([id, label]) => {
      const [x, y] = P[id], k = (f.nc || {})[id] || "";
      const g = el("g", { class: cls("ax-node", k) + (id === "null" ? " nul" : "") }, svg);
      el("rect", { x: x - rw / 2, y: y - rh / 2, width: rw, height: rh, rx: 11 }, g);
      el("text", { x, y: y + 5, "text-anchor": "middle", class: "ax-v" }, g, label);
      if ((f.nl || {})[id]) { const t = el("g", { class: "ax-note" }, svg); const tx = el("text", { x: x + rw / 2 - 6, y: y - rh / 2 - 6, class: "ax-nl" }, t, f.nl[id]); notes.push(tx); }
    });
    /* small paper backing behind each note so it stays readable over edges */
    requestAnimationFrame(() => notes.forEach(t => { try { const b = t.getBBox(); t.parentNode.insertBefore(el("rect", { x: b.x - 3, y: b.y - 1, width: b.width + 6, height: b.height + 2, rx: 4, class: "ax-notebg" }), t); } catch (e) {} }));
    if (x2) row(svg, 100, gH + 8, x2.a.length ? x2.a : ["empty"], (x2.a.length ? x2.a : [""]).map((_, i) => (x2.c || {})[i] || (x2.a.length ? "" : "mute")), 54, 40, x2.l);
  }

  /* ---------- buckets view ---------- */
  function drawBuckets(f) {
    const rows = f.b, ch = 38, bw = 56, iw = 58;
    const maxItems = Math.max(1, ...rows.map(r => r[1].length));
    const W = 30 + bw + 30 + maxItems * (iw + 24) + 20, H = rows.length * (ch + 10) + 16;
    const svg = svgFor(W, H, cur.title);
    rows.forEach(([lab, items], i) => {
      const y = 8 + i * (ch + 10), k = (f.c || {})[String(i)] || "";
      const g = el("g", { class: cls("ax-cell ax-bk", k) }, svg);
      el("rect", { x: 30, y, width: bw, height: ch, rx: 8 }, g);
      el("text", { x: 30 + bw / 2, y: y + ch / 2 + 5, "text-anchor": "middle", class: "ax-v" }, g, lab);
      let x = 30 + bw;
      items.forEach((it, j) => {
        el("path", { d: `M${x + 3} ${y + ch / 2} H${x + 20}`, class: "ax-edge", "marker-end": "url(#ax-ar)" }, svg);
        const kk = (f.c || {})[i + "." + j] || "";
        const gi = el("g", { class: cls("ax-cell", kk) }, svg);
        el("rect", { x: x + 24, y, width: iw, height: ch, rx: 8 }, gi);
        el("text", { x: x + 24 + iw / 2, y: y + ch / 2 + 5, "text-anchor": "middle", class: "ax-v" }, gi, cellText(it));
        x += iw + 24;
      });
      if (!items.length) el("text", { x: x + 14, y: y + ch / 2 + 4, class: "ax-nl" }, svg, "empty");
    });
  }

  /* ---------- panels ---------- */
  function usedKinds(f) {
    const k = new Set();
    const add = v => { if (v) k.add(v); };
    if (f.c) (Array.isArray(f.c) ? f.c.map(x => x[2]) : Object.values(f.c)).forEach(add);
    Object.values(f.nc || {}).forEach(add); (f.ec || []).forEach(x => add(x[2])); (f.r || []).forEach(x => add(x[2]));
    if (f.x2) Object.values(f.x2.c || {}).forEach(add);
    return [...k].filter(x => KIND[x]);
  }
  function renderStats() {
    const f = cur.frames[step], N = cur.frames.length;
    $("#ax-stats").innerHTML = [["Step", `${step + 1} / ${N}`], ...f.s.slice(0, 3)].map(([k, v]) => `<div class="px-stat"><span class="mono">${esc(k)}</span><b>${esc(v)}</b></div>`).join("");
    $("#ax-stepno").textContent = `STEP ${String(step + 1).padStart(2, "0")} / ${String(N).padStart(2, "0")}`;
    $("#ax-legend").innerHTML = usedKinds(f).map(k => `<span><i class="lg ax-lg k-${k}"></i>${KIND[k]}</span>`).join("");
    $("#ax-prog").innerHTML = cur.frames.map((x, i) => `<button type="button" class="${i < step ? "past" : i === step ? "on" : ""}" aria-label="Step ${i + 1}. ${esc(x.t)}" title="${esc(x.t)}"></button>`).join("");
    $("#ax-rail").innerHTML = cur.frames.map((x, i) => `<button type="button" class="${i < step ? "past" : i === step ? "on" : ""}" aria-label="Step ${i + 1}. ${esc(x.t)}"><span>${i + 1}</span>${i === step ? `<em>${esc(x.t)}</em>` : ""}</button>`).join("");
    $("#ax-railno").textContent = `Step ${step + 1} of ${N}`;
  }
  function renderStepTab() {
    const f = cur.frames[step];
    $("#ax-tab-step").innerHTML = `<div class="px-step-top"><span class="mono">STEP ${step + 1} / ${cur.frames.length}</span></div>
      <h2>${esc(f.t)}</h2><div class="prose"><p>${f.d}</p></div>
      ${f.s.length ? `<dl class="px-kv">${f.s.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd class="mono">${esc(v)}</dd></div>`).join("")}</dl>` : ""}`;
  }
  function renderOverview() {
    $("#ax-tab-over").innerHTML = `<dl class="px-kv ax-facts">${cur.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd class="mono">${esc(v)}</dd></div>`).join("")}</dl>
      <div class="prose">${cur.overview}</div>${cur.refs.length ? `<h3>Go deeper</h3><ol class="reflist">${cur.refs.map(r => `<li>${r}</li>`).join("")}</ol>` : ""}`;
  }
  function renderPractice() {
    const box = $("#ax-tab-prac"), id = "ax-" + cur.id;
    box.innerHTML = `<p class="small muted">Watch the run and read the key info first. Every answer shows the reason.</p><div class="qset" data-id="${id}"></div><script type="application/json" data-for="${id}">${JSON.stringify(cur.quiz).replace(/</g, "\\u003c")}<\/script>`;
    if (window.AIC && window.AIC.renderSet) window.AIC.renderSet($(".qset", box));
  }

  /* ---------- flow ---------- */
  function paint() {
    const f = cur.frames[step];
    ({ arr: drawArr, grid: drawGrid, graph: drawGraph, buckets: drawBuckets })[f.v](f);
    const st = $("#ax-stage");
    if (!RM) { st.classList.remove("ax-in"); void st.offsetWidth; st.classList.add("ax-in"); }
    renderStats(); renderStepTab();
    $("#ax-prev").disabled = step === 0;
    $("#ax-next").disabled = step === cur.frames.length - 1;
    history.replaceState(null, "", `#/${cur.id}/${step + 1}`);
    if (step === cur.frames.length - 1) { seen.add(cur.id); }
    clearTimeout(timer);
    if (playing) timer = setTimeout(() => { if (!playing) return; if (step < cur.frames.length - 1) go(step + 1); else setPlay(false); }, 1700 / speed);
  }
  function setPlay(v) {
    playing = v;
    const b = $("#ax-play"); b.classList.toggle("on", v); b.setAttribute("aria-label", v ? "Pause" : "Play"); b.textContent = v ? "Pause" : "Play";
    clearTimeout(timer);
    if (v) go(step >= cur.frames.length - 1 ? 0 : step + 1);
  }
  function go(i) { step = Math.max(0, Math.min(cur.frames.length - 1, i)); paint(); }
  function open(id, st) {
    const a = A.find(x => x.id === id) || A[0];
    if (!a) return;
    const changed = !cur || cur.id !== a.id;
    cur = a;
    if (changed) { setPlay(false); renderHead(); renderOverview(); renderPractice(); renderList(); closeDrawer(); window.scrollTo({ top: 0 }); }
    go((st || 1) - 1);
  }
  function closeDrawer() { const l = $("#ax-list"); if (l) l.classList.remove("open"); document.body.classList.remove("px-drawer"); }
  function fromHash() {
    const m = location.hash.match(/^#\/([\w-]+)(?:\/(\d+))?/);
    open(m ? m[1] : (A[0] && A[0].id), m && m[2] ? +m[2] : 1);
  }

  function init() {
    if (!$("#ax") || !A.length) return;
    $$(".px-tabs button").forEach(b => b.addEventListener("click", () => { cat = b.dataset.cat; $$(".px-tabs button").forEach(x => x.setAttribute("aria-pressed", x === b)); renderList(); }));
    $("#ax-q").addEventListener("input", e => { q = e.target.value; renderList(); });
    $("#ax-rows").addEventListener("click", e => { const a = e.target.closest(".px-row"); if (a) { e.preventDefault(); location.hash = `#/${a.dataset.id}`; } });
    $$(".px-tabs2 button").forEach(b => b.addEventListener("click", () => {
      $$(".px-tabs2 button").forEach(x => x.setAttribute("aria-pressed", x === b));
      ["step", "over", "prac"].forEach(t => ($("#ax-tab-" + t).hidden = t !== b.dataset.tab));
    }));
    $("#ax-play").addEventListener("click", () => setPlay(!playing));
    $("#ax-prev").addEventListener("click", () => { setPlay(false); go(step - 1); });
    $("#ax-next").addEventListener("click", () => { setPlay(false); go(step + 1); });
    $("#ax-restart").addEventListener("click", () => { setPlay(false); go(0); });
    $("#ax-speed").addEventListener("change", e => { speed = +e.target.value; });
    $("#ax-prog").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { setPlay(false); go([...b.parentNode.children].indexOf(b)); } });
    $("#ax-rail").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { setPlay(false); go([...b.parentNode.children].indexOf(b)); } });
    $("#ax-open").addEventListener("click", () => { $("#ax-list").classList.add("open"); document.body.classList.add("px-drawer"); $("#ax-q").focus(); });
    $(".px-close").addEventListener("click", closeDrawer);
    document.addEventListener("keydown", e => {
      if (e.target.closest("input, textarea, select") || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowRight") { setPlay(false); go(step + 1); }
      else if (e.key === "ArrowLeft") { setPlay(false); go(step - 1); }
      else if (e.key === " " && e.target === document.body) { e.preventDefault(); setPlay(!playing); }
      else if (e.key === "Escape") closeDrawer();
    });
    window.addEventListener("hashchange", fromHash);
    fromHash();
  }
  document.addEventListener("DOMContentLoaded", init);
})();
