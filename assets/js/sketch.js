/* Sketch pad. A small box and arrow editor for design questions.
   Drawings save in this browser under sysarch.sketch.v1, one per question. */
(function () {
  "use strict";
  const KEY = "sysarch.sketch.v1";
  const W = 1600, H = 1000, G = 20, HH = 52;
  const NS = "http://www.w3.org/2000/svg";
  const KINDS = {
    client: { cls: "box", tag: "client" },
    service: { cls: "box-r", tag: "service" },
    db: { cls: "box-def", tag: "database" },
    cache: { cls: "box-def", tag: "cache" },
    queue: { cls: "box-r", tag: "queue" },
    ext: { cls: "box-atk", tag: "external" },
    note: { cls: "sk-note", tag: "note" },
    table: { cls: "box-r", tag: "table" }
  };
  /* System questions draw parts of a system. Data model questions draw tables and how they relate. */
  const SETS = { system: ["client", "service", "db", "cache", "queue", "ext", "note"], data: ["table", "note"] };
  const MODE = {
    system: { what: "<b>Sketch.</b> Draw the parts of the system as boxes, such as the app, a server and a database, and join them with arrows to show what talks to what.", empty: "Pick a box type above to start drawing.", sample: "Or insert a starting layout to edit", sampleNote: "A generic client, load balancer, service, cache and database. It is a starting shape, not the answer. Rename and change the boxes to fit the question.", arrow: "such as HTTPS or SQL" },
    data: { what: "<b>Tables.</b> Draw one box for each database table, such as accounts or transfers, and join two tables when one points to the other.", empty: "Add a table for each main thing the question talks about.", sample: "Or insert a two table example to edit", sampleNote: "Two tables linked one to many, to show the idea. Replace them with your own.", arrow: "such as 1 to many, or the key it uses, such as user_id" }
  };
  const all = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const load = id => all()[id] || { n: [], e: [] };
  const save = (id, d) => { const a = all(); if (d.n.length || d.e.length) a[id] = d; else delete a[id]; try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} };
  const snap = v => Math.round(v / G) * G;
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const width = n => Math.max(100, Math.min(260, Math.round(String(n.t).length * 7.4) + 28));
  const nid = () => "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  let seq = 0, clip = null;

  function mount(slot, id, onChange, mode) {
    mode = MODE[mode] ? mode : "system";
    const M = MODE[mode];
    if (slot.dataset.ready) return;
    slot.dataset.ready = "1";
    const uid = "sk" + (++seq);
    let d = load(id), sel = new Set(), selE = null, connectFrom = null, connecting = false;
    const past = [], future = [];
    slot.innerHTML = `
      <p class="sk-what">${M.what}</p>
      <div class="sk-bar" role="toolbar" aria-label="Sketch tools">
        <div class="sk-row"><span class="sk-lbl">Add</span>${SETS[mode].map(k => `<button type="button" class="sk-add" data-k="${k}">${KINDS[k].tag}</button>`).join("")}</div>
        <div class="sk-row">
          <button type="button" class="sk-conn" aria-pressed="false">Connect two boxes</button>
          <button type="button" class="sk-undo" title="Undo, Ctrl+Z" disabled>Undo</button>
          <button type="button" class="sk-redo" title="Redo, Ctrl+Y" disabled>Redo</button>
          <label class="sk-name" hidden><span>Name</span><input type="text" class="sk-label" aria-label="Name of the selected box or arrow"></label>
          <button type="button" class="sk-del" hidden>Delete</button>
          <span class="sk-spacer"></span>
          <button type="button" class="sk-keys" aria-expanded="false">Shortcuts</button>
          <button type="button" class="sk-png">Download PNG</button>
          <button type="button" class="sk-md" title="A Markdown file with your boxes, arrows and a Mermaid diagram">Download Markdown</button>
          <button type="button" class="sk-clear" hidden>Clear sketch</button>
        </div>
        <p class="sk-keyhelp" hidden>Drag a box to move it. Shift click to select more than one. <b>Ctrl+Z</b> undo, <b>Ctrl+Y</b> redo, <b>Ctrl+A</b> select all, <b>Ctrl+C</b> and <b>Ctrl+V</b> copy and paste, <b>Ctrl+S</b> save, <b>Delete</b> removes, arrow keys nudge, <b>Esc</b> clears the selection. Double click a box to rename it. The canvas scrolls.</p>
      </div>
      <p class="sk-status" aria-live="polite"></p>
      <div class="sk-view">
        <div class="sk-scroll" tabindex="0" aria-label="Sketch canvas. Use the shortcuts listed under Shortcuts."><svg class="dg sk-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Your sketch"></svg></div>
        <div class="sk-empty"><p>${M.empty}</p><button type="button" class="sk-start">${M.sample}</button><p class="small muted">${M.sampleNote}</p></div>
      </div>`;
    const $ = s => slot.querySelector(s);
    const svg = $("svg"), scroller = $(".sk-scroll"), lab = $(".sk-label"), del = $(".sk-del"), conn = $(".sk-conn");
    const nameBox = $(".sk-name"), status = $(".sk-status"), empty = $(".sk-empty"), clear = $(".sk-clear"), undoB = $(".sk-undo"), redoB = $(".sk-redo");
    const defs = el("defs", {}, svg);
    const mk = el("marker", { id: uid + "-a", viewBox: "0 0 10 10", refX: "9", refY: "5", markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse" }, defs);
    el("path", { d: "M0 0L10 5L0 10z", class: "sk-head" }, mk);
    const pat = el("pattern", { id: uid + "-g", width: G, height: G, patternUnits: "userSpaceOnUse" }, defs);
    el("circle", { cx: 1, cy: 1, r: 1, class: "sk-dot" }, pat);
    el("rect", { x: 0, y: 0, width: W, height: H, fill: `url(#${uid}-g)`, class: "sk-bg" }, svg);
    const gE = el("g", {}, svg), gN = el("g", {}, svg);

    let tm, st;
    const connectMsg = () => connectFrom ? "Now click the box the arrow should point to." : "Click the box the arrow starts from. Press Stop connecting, or Esc, to stop.";
    const say = (msg, keep) => { status.textContent = msg; clearTimeout(st); if (!keep) st = setTimeout(() => { status.textContent = connecting ? connectMsg() : ""; }, 2500); };
    const persist = () => { save(id, d); clearTimeout(tm); if (onChange) tm = setTimeout(onChange, 300); };
    const record = () => { past.push(JSON.stringify(d)); if (past.length > 100) past.shift(); future.length = 0; };
    const change = fn => { record(); fn(); persist(); draw(); };
    const find = id2 => d.n.find(n => n.id === id2);
    const pt = ev => { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
    const edgePoint = (a, b) => {
      const ax = a.x + width(a) / 2, ay = a.y + HH / 2, bx = b.x + width(b) / 2, by = b.y + HH / 2;
      const dx = bx - ax, dy = by - ay; if (!dx && !dy) return [ax, ay];
      const t = Math.min((width(a) / 2 + 4) / Math.abs(dx || 1e-9), (HH / 2 + 4) / Math.abs(dy || 1e-9));
      return [ax + dx * t, ay + dy * t];
    };
    const one = () => (sel.size === 1 && selE == null) ? find([...sel][0]) : (selE != null && !sel.size ? d.e[selE] : null);

    function draw() {
      gE.innerHTML = ""; gN.innerHTML = "";
      empty.hidden = d.n.length > 0;
      clear.hidden = d.n.length === 0;
      undoB.disabled = !past.length; redoB.disabled = !future.length;
      d.e.forEach((e, i) => {
        const a = find(e.a), b = find(e.b); if (!a || !b) return;
        const [x1, y1] = edgePoint(a, b), [x2, y2] = edgePoint(b, a);
        const g = el("g", { class: "sk-edge" + (selE === i ? " on" : ""), "data-e": i }, gE);
        el("line", { x1, y1, x2, y2, class: "sk-hit" }, g);
        el("line", { x1, y1, x2, y2, class: "ln", "marker-end": `url(#${uid}-a)` }, g);
        if (e.t) { const t = el("text", { x: (x1 + x2) / 2, y: (y1 + y2) / 2 - 6, "text-anchor": "middle", class: "t-mono sk-elab" }, g); t.textContent = e.t; }
      });
      d.n.forEach(n => {
        const k = KINDS[n.k] || KINDS.service, w = width(n);
        const g = el("g", { class: "sk-node" + (sel.has(n.id) ? " on" : "") + (connectFrom === n.id ? " from" : ""), "data-n": n.id, transform: `translate(${n.x} ${n.y})` }, gN);
        el("rect", { width: w, height: HH, rx: n.k === "db" ? 14 : 8, class: k.cls }, g);
        const tg = el("text", { x: w / 2, y: 17, "text-anchor": "middle", class: "t-mono" }, g); tg.textContent = k.tag;
        const tx = el("text", { x: w / 2, y: 37, "text-anchor": "middle", class: "t-s" }, g); tx.textContent = n.t;
      });
      const item = one();
      nameBox.hidden = !item;
      del.hidden = !sel.size && selE == null;
      del.textContent = sel.size > 1 ? `Delete ${sel.size} boxes` : "Delete";
      if (item && document.activeElement !== lab) lab.value = item.t || "";
    }
    function select(ids, edge = null) { sel = new Set(ids); selE = edge; draw(); }
    function visibleSpot() { return { x: snap(scroller.scrollLeft + 40 + (d.n.length % 5) * 150), y: snap(scroller.scrollTop + 40 + (Math.floor(d.n.length / 5) % 4) * 100) }; }
    function add(k, t, x, y) {
      const p = x == null ? visibleSpot() : { x, y };
      const n = { id: nid(), k, t: t || (k === "note" ? "Note" : KINDS[k].tag[0].toUpperCase() + KINDS[k].tag.slice(1)), x: p.x, y: p.y };
      d.n.push(n); return n;
    }
    function removeSel() {
      if (!sel.size && selE == null) return;
      change(() => {
        if (sel.size) { d.e = d.e.filter(e => !sel.has(e.a) && !sel.has(e.b)); d.n = d.n.filter(n => !sel.has(n.id)); }
        else d.e.splice(selE, 1);
        sel = new Set(); selE = null;
      });
    }
    function undo() { if (!past.length) { say("Nothing to undo."); return; } future.push(JSON.stringify(d)); d = JSON.parse(past.pop()); sel = new Set(); selE = null; persist(); draw(); say("Undone."); }
    function redo() { if (!future.length) { say("Nothing to redo."); return; } past.push(JSON.stringify(d)); d = JSON.parse(future.pop()); sel = new Set(); selE = null; persist(); draw(); say("Redone."); }
    function copy() {
      if (!sel.size) { say("Select boxes to copy first."); return; }
      clip = { n: d.n.filter(n => sel.has(n.id)), e: d.e.filter(e => sel.has(e.a) && sel.has(e.b)) };
      say(`Copied ${clip.n.length} box${clip.n.length > 1 ? "es" : ""}.`);
    }
    function paste() {
      if (!clip || !clip.n.length) { say("Nothing copied yet."); return; }
      const map = {};
      change(() => {
        clip.n.forEach(n => { const m = { ...n, id: nid(), x: Math.min(W - width(n), n.x + 40), y: Math.min(H - HH, n.y + 40) }; map[n.id] = m.id; d.n.push(m); });
        clip.e.forEach(e => d.e.push({ a: map[e.a], b: map[e.b], t: e.t }));
        sel = new Set(Object.values(map)); selE = null;
      });
      clip = { n: d.n.filter(n => sel.has(n.id)), e: d.e.filter(e => sel.has(e.a) && sel.has(e.b)) };
      say("Pasted.");
    }

    slot.querySelectorAll(".sk-add").forEach(b => b.addEventListener("click", () => { let n; change(() => { n = add(b.dataset.k); }); select([n.id]); }));
    conn.addEventListener("click", () => { connecting = !connecting; connectFrom = null; conn.setAttribute("aria-pressed", String(connecting)); conn.classList.toggle("on", connecting); conn.textContent = connecting ? "Stop connecting" : "Connect two boxes"; say(connecting ? connectMsg() : "", connecting); draw(); });
    let labRec = false;
    lab.addEventListener("focus", () => { labRec = false; });
    lab.addEventListener("input", () => { const item = one(); if (!item) return; if (!labRec) { record(); labRec = true; } item.t = lab.value; persist(); draw(); });
    lab.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === "Escape") { lab.blur(); scroller.focus({ preventScroll: true }); } });
    del.addEventListener("click", removeSel);
    undoB.addEventListener("click", undo);
    redoB.addEventListener("click", redo);
    $(".sk-keys").addEventListener("click", e => { const h = $(".sk-keyhelp"); h.hidden = !h.hidden; e.currentTarget.setAttribute("aria-expanded", String(!h.hidden)); e.currentTarget.textContent = h.hidden ? "Shortcuts" : "Hide shortcuts"; });
    clear.addEventListener("click", () => { if (confirm("Delete every box and arrow in this sketch? You can undo it with Ctrl+Z while this page is open.")) change(() => { d = { n: [], e: [] }; sel = new Set(); selE = null; }); });
    $(".sk-start").addEventListener("click", () => {
      change(() => {
        if (mode === "data") {
          const u = add("table", "users", 60, 120), o = add("table", "orders", 360, 120);
          d.e.push({ a: u.id, b: o.id, t: "1 to many, user_id" });
        } else {
          const y = 200, c = add("client", "Client", 40, y), l = add("service", "Load balancer", 220, y), s = add("service", "App service", 420, y), b = add("db", "Database", 640, y), ca = add("cache", "Cache", 420, 60);
          d.e.push({ a: c.id, b: l.id, t: "HTTPS" }, { a: l.id, b: s.id, t: "" }, { a: s.id, b: b.id, t: "SQL" }, { a: s.id, b: ca.id, t: "" });
        }
      });
      say(mode === "data" ? "Example added. It is not the answer. Rename the tables and add the ones your design needs." : "Starting layout added. It is not the answer. Rename the boxes for this design and add or remove parts.");
    });
    $(".sk-png").addEventListener("click", () => { if (!d.n.length) say("Draw something first."); else png(svg, id, d); });
    $(".sk-md").addEventListener("click", () => { if (!d.n.length) say("Draw something first."); else exportMd(slot, (mode === "data" ? "tables-" : "sketch-") + id, mode === "data" ? "Tables" : "Sketch", sketchMd(d, mode)); });

    let drag = null;
    svg.addEventListener("pointerdown", ev => {
      scroller.focus({ preventScroll: true });
      const ng = ev.target.closest(".sk-node"), eg = ev.target.closest(".sk-edge");
      if (ng) {
        const id2 = ng.dataset.n;
        if (connecting) {
          if (!connectFrom) { connectFrom = id2; draw(); say(connectMsg(), true); }
          else if (connectFrom !== id2) { const a = connectFrom; change(() => d.e.push({ a, b: id2, t: "" })); connectFrom = null; select([], d.e.length - 1); say(`${mode === "data" ? "Line added" : "Arrow added"}. Type a name for it, ${M.arrow}.`); lab.focus(); }
          return;
        }
        if (ev.shiftKey) { const s = new Set(sel); if (s.has(id2)) s.delete(id2); else s.add(id2); select([...s]); return; }
        if (!sel.has(id2)) select([id2]);
        const p = pt(ev);
        drag = { start: JSON.stringify(d), p, moved: false, base: d.n.filter(n => sel.has(n.id)).map(n => [n, n.x, n.y]) };
        svg.setPointerCapture(ev.pointerId);
        ev.preventDefault();
      } else if (eg) { select([], +eg.dataset.e); }
      else { connectFrom = null; select([]); }
    });
    svg.addEventListener("pointermove", ev => {
      if (!drag) return;
      const p = pt(ev), dx = p.x - drag.p.x, dy = p.y - drag.p.y;
      if (Math.abs(dx) + Math.abs(dy) > 2) drag.moved = true;
      drag.base.forEach(([n, x, y]) => { n.x = Math.max(0, Math.min(W - width(n), snap(x + dx))); n.y = Math.max(0, Math.min(H - HH, snap(y + dy))); });
      draw();
    });
    const end = () => { if (!drag) return; if (drag.moved) { past.push(drag.start); future.length = 0; persist(); draw(); } drag = null; };
    svg.addEventListener("pointerup", end);
    svg.addEventListener("pointercancel", end);
    svg.addEventListener("dblclick", ev => { if (ev.target.closest(".sk-node") && one()) { lab.focus(); lab.select(); } });
    slot.addEventListener("keydown", ev => {
      if (ev.target === lab) return;
      const mod = ev.ctrlKey || ev.metaKey, k = ev.key.toLowerCase();
      if (mod && k === "z" && !ev.shiftKey) { ev.preventDefault(); undo(); return; }
      if (mod && (k === "y" || (k === "z" && ev.shiftKey))) { ev.preventDefault(); redo(); return; }
      if (mod && k === "a") { ev.preventDefault(); select(d.n.map(n => n.id)); say(`Selected ${d.n.length} boxes.`); return; }
      if (mod && k === "c") { ev.preventDefault(); copy(); return; }
      if (mod && k === "v") { ev.preventDefault(); paste(); return; }
      if (mod && k === "s") { ev.preventDefault(); save(id, d); say("Saved in this browser. It also saves by itself after every change."); return; }
      if (ev.key === "Escape") { connectFrom = null; if (connecting) conn.click(); select([]); return; }
      if (ev.key === "Delete" || ev.key === "Backspace") { if (sel.size || selE != null) { ev.preventDefault(); removeSel(); } return; }
      const mv = { ArrowLeft: [-G, 0], ArrowRight: [G, 0], ArrowUp: [0, -G], ArrowDown: [0, G] }[ev.key];
      if (mv && sel.size) { ev.preventDefault(); change(() => d.n.filter(n => sel.has(n.id)).forEach(n => { n.x = Math.max(0, Math.min(W - width(n), n.x + mv[0])); n.y = Math.max(0, Math.min(H - HH, n.y + mv[1])); })); }
    });
    draw();
  }

  /* Export only the part with boxes, with the colours from the screen. */
  function png(svg, id, d) {
    const xs = d.n.map(n => n.x), ys = d.n.map(n => n.y), xe = d.n.map(n => n.x + width(n)), ye = d.n.map(n => n.y + HH);
    const x0 = Math.max(0, Math.min(...xs) - 40), y0 = Math.max(0, Math.min(...ys) - 40);
    exportPng(svg, "sketch-" + id, { x: x0, y: y0, w: Math.max(...xe) + 40 - x0, h: Math.max(...ye) + 40 - y0 });
  }
  /* Shared by every pad. Copies the on screen colours into the SVG, draws it on a canvas at 2x and downloads it. */
  function exportPng(svg, name, box) {
    const vb = (svg.getAttribute("viewBox") || "0 0 300 150").split(/\s+/).map(Number);
    const b = box || { x: vb[0], y: vb[1], w: vb[2], h: vb[3] };
    const c = svg.cloneNode(true);
    const src = svg.querySelectorAll("*"), dst = c.querySelectorAll("*");
    src.forEach((s, i) => { const cs = getComputedStyle(s); ["fill", "stroke", "stroke-width", "stroke-dasharray", "font-family", "font-size", "font-weight", "opacity", "paint-order", "visibility"].forEach(p => dst[i].style.setProperty(p, cs.getPropertyValue(p))); });
    c.setAttribute("xmlns", NS); c.setAttribute("viewBox", `${b.x} ${b.y} ${b.w} ${b.h}`); c.setAttribute("width", b.w * 2); c.setAttribute("height", b.h * 2);
    c.removeAttribute("style");
    const bg = getComputedStyle(document.body).backgroundColor;
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement("canvas"); cv.width = b.w * 2; cv.height = b.h * 2;
      const x = cv.getContext("2d"); x.fillStyle = bg; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(img, 0, 0);
      const a = document.createElement("a"); a.download = String(name).replace(/[^a-z0-9]+/gi, "-") + ".png"; a.href = cv.toDataURL("image/png"); a.click();
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(c));
  }
  /* Shared by every pad. Saves a Markdown file with the question, the pad as text and
     your written answer, so it opens in any editor and renders on GitHub. */
  const mdCell = s => String(s == null ? "" : s).replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
  const mmText = s => String(s == null ? "" : s).replace(/"/g, "'").replace(/[\[\]{}<>|;#]/g, " ").replace(/\s+/g, " ").trim();
  function exportMd(slot, name, kind, body) {
    const q = slot.closest(".q");
    const ask = q && q.querySelector(".qq") ? q.querySelector(".qq").textContent.trim() : "";
    const ta = q && q.querySelector("textarea");
    const mine = ta && ta.value.trim();
    const page = document.title.replace(/\s+/g, " ").trim();
    const lines = [`# ${kind}`, ""];
    if (ask) lines.push(`**Question.** ${ask}`, "");
    lines.push(`From ${page}, saved ${new Date().toLocaleDateString("en-CA")}.`, "", body.trim(), "");
    if (mine) lines.push("## My written answer", "", mine, "");
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.download = String(name).replace(/[^a-z0-9]+/gi, "-") + ".md";
    a.href = URL.createObjectURL(blob);
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function sketchMd(d, mode) {
    const byId = {}; d.n.forEach((n, i) => { byId[n.id] = { n, k: "n" + (i + 1) }; });
    const name = n => mdCell(n.t) || "Unnamed";
    const parts = d.n.filter(n => n.k !== "note"), notes = d.n.filter(n => n.k === "note");
    const out = [];
    if (mode === "data") {
      out.push("## Tables", "", ...parts.map(n => `- **${name(n)}**`), "");
      if (d.e.length) out.push("## Links", "", ...d.e.filter(e => byId[e.a] && byId[e.b]).map(e => `- ${name(byId[e.a].n)} to ${name(byId[e.b].n)}${e.t ? `, ${mdCell(e.t)}` : ""}`), "");
    } else {
      out.push("## Boxes", "", ...parts.map(n => `- **${name(n)}**${KINDS[n.k] ? ` (${KINDS[n.k].tag})` : ""}`), "");
      if (d.e.length) out.push("## Arrows", "", ...d.e.filter(e => byId[e.a] && byId[e.b]).map(e => `- ${name(byId[e.a].n)} → ${name(byId[e.b].n)}${e.t ? `: ${mdCell(e.t)}` : ""}`), "");
    }
    if (notes.length) out.push("## Notes", "", ...notes.map(n => `- ${name(n)}`), "");
    const shape = n => n.k === "db" ? `[("${mmText(n.t)}")]` : n.k === "queue" ? `[["${mmText(n.t)}"]]` : n.k === "cache" ? `[("${mmText(n.t)}")]` : `["${mmText(n.t) || "Unnamed"}"]`;
    const mm = ["flowchart LR", ...parts.map(n => `  ${byId[n.id].k}${shape(n)}`),
      ...d.e.filter(e => byId[e.a] && byId[e.b] && byId[e.a].n.k !== "note" && byId[e.b].n.k !== "note")
        .map(e => `  ${byId[e.a].k} ${mode === "data" ? "---" : "-->"}${e.t ? `|"${mmText(e.t)}"|` : ""} ${byId[e.b].k}`)];
    out.push("## Diagram", "", "Paste this into any Mermaid viewer, or view the file on GitHub, to see the drawing.", "", "```mermaid", ...mm, "```");
    return out.join("\n");
  }
  window.PadExport = { png: exportPng, md: exportMd, cell: mdCell, mm: mmText };

  /* Questions about a system's shape get a sketch tab. API endpoint questions do not,
     because their answer is a list of calls, not boxes and arrows. */
  const ASK = /\b(design|draw|sketch|diagram|architecture|pipeline|platform|landing zone|account structure|walk through)\b/i;
  const API = /\b(rest api|the api for|endpoints)\b/i;
  const NOT = /\b(graphql schema|\.proto)\b/i;
  const DATA = /\b(data model|schema|entities|database design|design the tables)\b/i;
  const STORE = /\b(db|database|store|storage|table|cache|redis|s3|bucket|queue|kafka|log|index|dynamodb|aurora|rds|postgres|mysql|ledger)\b/i;
  const ENTRY = /\b(client|user|users|browser|app|mobile|phone|web|partner|caller|device)\b/i;
  /* Read a sketch. Returns its words, for key point matching, and structure checks with a question to think about. */
  function read(id, data, mode) {
    const d = data || load(id);
    if (!d.n.length) return null;
    const text = d.n.map(n => (KINDS[n.k] ? KINDS[n.k].tag : "") + " " + n.t).concat(d.e.map(e => e.t || "")).join(" ");
    const linked = new Set(); d.e.forEach(e => { linked.add(e.a); linked.add(e.b); });
    const boxes = d.n.filter(n => n.k !== "note");
    const named = boxes.filter(n => !/^(client|service|database|cache|queue|external|note)$/i.test(n.t.trim()));
    const lone = boxes.filter(n => !linked.has(n.id));
    if (mode === "data") {
      const tables = d.n.filter(n => n.k !== "note");
      const loneT = tables.filter(n => !linked.has(n.id));
      return { text, checks: [
        [tables.length >= 2, "Enough tables", "What are the main things the question talks about? Each one usually needs its own table."],
        [tables.length > 0 && !loneT.length, "Tables linked", loneT.length ? `${loneT.map(n => n.t).slice(0, 3).join(", ")} ${loneT.length > 1 ? "are" : "is"} not linked. Which table refers to ${loneT.length > 1 ? "them" : "it"}, and by which key?` : "Every table is linked."],
        [tables.filter(n => !/^(table|note)$/i.test(n.t.trim())).length === tables.length, "Real names", "Name each table for what it holds, such as accounts or transfers."],
        [d.e.length > 0 && d.e.every(e => (e.t || "").trim()), "Relationships named", "Label each line with how the tables relate, such as 1 to many, and the key that links them."]
      ] };
    }
    const checks = [
      [boxes.length >= 3, "Enough parts", "Most systems need at least who calls, what handles it, and where data lives."],
      [boxes.some(n => n.k === "client" || ENTRY.test(n.t)), "Who starts it", "Who sends the first request? Add the user, app or partner."],
      [boxes.some(n => ["db", "cache", "queue"].includes(n.k) || STORE.test(n.t)), "Where data lives", "Where is data kept after a restart? Add the database or store."],
      [boxes.length > 0 && !lone.length, "Everything connected", lone.length ? `${lone.map(n => n.t).slice(0, 3).join(", ")} ${lone.length > 1 ? "have" : "has"} no arrow. How does a request reach ${lone.length > 1 ? "them" : "it"}?` : "Every box has an arrow."],
      [named.length >= Math.ceil(boxes.length / 2), "Real names", "Name boxes for their job in this design, such as Posts API or Postgres."],
      [d.e.length > 0 && d.e.filter(e => (e.t || "").trim()).length >= Math.ceil(d.e.length / 2), "Arrows say what flows", "Label arrows with what travels on them, such as HTTPS, SQL or an event name."]
    ];
    return { text, checks };
  }
  window.SketchPad = {
    /* Returns "api" for an endpoints table, "data" for tables, "system" for boxes, or "" for nothing. */
    wants: (q, qid) => {
      const t = String(q).replace(/<[^>]+>/g, " ");
      if (API.test(t)) return "api";
      if (NOT.test(t)) return "";
      if (DATA.test(t)) return "data";
      return (/-task\./.test(qid) || ASK.test(t)) ? "system" : "";
    },
    mount,
    read
  };
})();
