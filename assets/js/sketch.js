/* Sketch pad. A small box and arrow editor for design questions.
   Drawings save in this browser under sysarch.sketch.v1, one per question. */
(function () {
  "use strict";
  const KEY = "sysarch.sketch.v1";
  const W = 800, H = 400, G = 20;
  const NS = "http://www.w3.org/2000/svg";
  const KINDS = {
    client: { cls: "box", tag: "client" },
    service: { cls: "box-r", tag: "service" },
    db: { cls: "box-def", tag: "database" },
    cache: { cls: "box-def", tag: "cache" },
    queue: { cls: "box-r", tag: "queue" },
    ext: { cls: "box-atk", tag: "external" },
    note: { cls: "sk-note", tag: "note" }
  };
  const all = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const load = id => all()[id] || { n: [], e: [] };
  const save = (id, d) => { const a = all(); if (d.n.length || d.e.length) a[id] = d; else delete a[id]; try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} };
  const snap = v => Math.round(v / G) * G;
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const width = n => Math.max(100, Math.min(260, Math.round(String(n.t).length * 7.4) + 28));
  const HH = 52;
  let seq = 0;

  function mount(slot, id, onChange) {
    if (slot.dataset.ready) return;
    slot.dataset.ready = "1";
    const uid = "sk" + (++seq);
    let d = load(id), sel = null, connectFrom = null, connecting = false;
    slot.innerHTML = `
      <div class="sk-bar" role="toolbar" aria-label="Sketch tools">
        <div class="sk-row"><span class="sk-lbl">Add</span>${Object.keys(KINDS).map(k => `<button type="button" class="sk-add" data-k="${k}">${KINDS[k].tag}</button>`).join("")}</div>
        <div class="sk-row">
          <button type="button" class="sk-conn" aria-pressed="false">Connect two boxes</button>
          <label class="sk-name" hidden><span>Name</span><input type="text" class="sk-label" aria-label="Name of the selected box or arrow"></label>
          <button type="button" class="sk-del" hidden>Delete selected</button>
          <span class="sk-spacer"></span>
          <button type="button" class="sk-png">Download PNG</button>
          <button type="button" class="sk-clear" hidden>Clear sketch</button>
        </div>
      </div>
      <p class="sk-status" aria-live="polite"></p>
      <div class="sk-wrap"><svg class="dg sk-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Your sketch"></svg>
        <div class="sk-empty"><p>Pick a box type above to start drawing.</p><button type="button" class="sk-start">Or insert a sample layout to edit</button><p class="small muted">Client, load balancer, service, cache and database, already connected.</p></div></div>
      <div class="sk-live"></div>`;
    const svg = slot.querySelector("svg"), lab = slot.querySelector(".sk-label"), del = slot.querySelector(".sk-del"), conn = slot.querySelector(".sk-conn");
    const nameBox = slot.querySelector(".sk-name"), status = slot.querySelector(".sk-status"), empty = slot.querySelector(".sk-empty"), clear = slot.querySelector(".sk-clear"), live = slot.querySelector(".sk-live");
    const defs = el("defs", {}, svg);
    const mk = el("marker", { id: uid + "-a", viewBox: "0 0 10 10", refX: "9", refY: "5", markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse" }, defs);
    el("path", { d: "M0 0L10 5L0 10z", class: "sk-head" }, mk);
    const pat = el("pattern", { id: uid + "-g", width: G, height: G, patternUnits: "userSpaceOnUse" }, defs);
    el("circle", { cx: 1, cy: 1, r: 1, class: "sk-dot" }, pat);
    el("rect", { x: 0, y: 0, width: W, height: H, fill: `url(#${uid}-g)`, class: "sk-bg" }, svg);
    const gE = el("g", {}, svg), gN = el("g", {}, svg);

    let tm;
    const persist = () => { save(id, d); clearTimeout(tm); if (onChange) tm = setTimeout(onChange, 300); };
    const find = nid => d.n.find(n => n.id === nid);
    const pt = ev => { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
    const edgePoint = (a, b) => {
      const ax = a.x + width(a) / 2, ay = a.y + HH / 2, bx = b.x + width(b) / 2, by = b.y + HH / 2;
      const dx = bx - ax, dy = by - ay; if (!dx && !dy) return [ax, ay];
      const tx = (width(a) / 2 + 4) / Math.abs(dx || 1e-9), ty = (HH / 2 + 4) / Math.abs(dy || 1e-9), t = Math.min(tx, ty);
      return [ax + dx * t, ay + dy * t];
    };

    function draw() {
      gE.innerHTML = ""; gN.innerHTML = "";
      empty.hidden = d.n.length > 0;
      clear.hidden = d.n.length === 0;
      const r = read(id, d);
      live.innerHTML = r ? `<span class="sk-lbl">Checks</span>` + r.checks.map(c => `<span class="sk-chip ${c[0] ? "ok" : "no"}" title="${c[2]}">${c[0] ? "&#10003;" : "&#215;"} ${c[1]}</span>`).join("") + (r.checks.find(c => !c[0]) ? `<p class="sk-next"><b>Next.</b> ${r.checks.find(c => !c[0])[2]}</p>` : `<p class="sk-next"><b>All checks pass.</b> Press Check my answer to compare with the key points.</p>`) : "";
      status.textContent = connecting ? (connectFrom ? "Now tap the box the arrow should point to." : "Tap the box the arrow starts from. Press Connect two boxes again to stop.") : "";
      d.e.forEach((e, i) => {
        const a = find(e.a), b = find(e.b); if (!a || !b) return;
        const [x1, y1] = edgePoint(a, b), [x2, y2] = edgePoint(b, a);
        const g = el("g", { class: "sk-edge" + (sel && sel.e === i ? " on" : ""), "data-e": i }, gE);
        el("line", { x1, y1, x2, y2, class: "sk-hit" }, g);
        el("line", { x1, y1, x2, y2, class: "ln", "marker-end": `url(#${uid}-a)` }, g);
        if (e.t) { const t = el("text", { x: (x1 + x2) / 2, y: (y1 + y2) / 2 - 6, "text-anchor": "middle", class: "t-mono sk-elab" }, g); t.textContent = e.t; }
      });
      d.n.forEach(n => {
        const k = KINDS[n.k] || KINDS.service, w = width(n);
        const g = el("g", { class: "sk-node" + (sel && sel.n === n.id ? " on" : "") + (connectFrom === n.id ? " from" : ""), "data-n": n.id, transform: `translate(${n.x} ${n.y})`, tabindex: "0" }, gN);
        el("rect", { width: w, height: HH, rx: n.k === "db" ? 14 : 8, class: k.cls }, g);
        const tg = el("text", { x: w / 2, y: 17, "text-anchor": "middle", class: "t-mono" }, g); tg.textContent = k.tag;
        const tx = el("text", { x: w / 2, y: 37, "text-anchor": "middle", class: "t-s" }, g); tx.textContent = n.t;
      });
    }
    function select(s) {
      sel = s;
      const item = s ? (s.n ? find(s.n) : d.e[s.e]) : null;
      nameBox.hidden = del.hidden = !item;
      lab.value = item ? item.t || "" : "";
      draw();
    }
    function add(k, t, x, y) {
      const n = { id: "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), k, t: t || (k === "note" ? "Note" : KINDS[k].tag[0].toUpperCase() + KINDS[k].tag.slice(1)), x: x == null ? snap(40 + (d.n.length % 6) * 150) : x, y: y == null ? snap(60 + Math.floor(d.n.length / 6) * 110) : y };
      d.n.push(n); persist(); select({ n: n.id }); return n;
    }
    function remove() {
      if (!sel) return;
      if (sel.n) { d.e = d.e.filter(e => e.a !== sel.n && e.b !== sel.n); d.n = d.n.filter(n => n.id !== sel.n); }
      else d.e.splice(sel.e, 1);
      persist(); select(null);
    }

    slot.querySelectorAll(".sk-add").forEach(b => b.addEventListener("click", () => add(b.dataset.k)));
    conn.addEventListener("click", () => { connecting = !connecting; connectFrom = null; conn.setAttribute("aria-pressed", connecting); conn.classList.toggle("on", connecting); conn.textContent = connecting ? "Stop connecting" : "Connect two boxes"; draw(); });
    lab.addEventListener("input", () => { if (!sel) return; const item = sel.n ? find(sel.n) : d.e[sel.e]; if (item) { item.t = lab.value; persist(); draw(); } });
    lab.addEventListener("keydown", e => { if (e.key === "Enter") lab.blur(); });
    del.addEventListener("click", remove);
    slot.querySelector(".sk-clear").addEventListener("click", () => { if (confirm("Delete every box and arrow in this sketch? This cannot be undone.")) { d = { n: [], e: [] }; persist(); select(null); } });
    slot.querySelector(".sk-start").addEventListener("click", () => {
      const y = snap(H / 2 - HH / 2);
      const c = add("client", "Client", 40, y), l = add("service", "Load balancer", 220, y), s = add("service", "App service", 420, y), b = add("db", "Database", 640, y), ca = add("cache", "Cache", 420, y - 140);
      d.e.push({ a: c.id, b: l.id, t: "HTTPS" }, { a: l.id, b: s.id, t: "" }, { a: s.id, b: b.id, t: "SQL" }, { a: s.id, b: ca.id, t: "" });
      persist(); select(null);
    });
    slot.querySelector(".sk-png").addEventListener("click", () => png(svg, id));

    let drag = null;
    svg.addEventListener("pointerdown", ev => {
      const ng = ev.target.closest(".sk-node"), eg = ev.target.closest(".sk-edge");
      if (ng) {
        const nid = ng.dataset.n;
        if (connecting) {
          if (!connectFrom) { connectFrom = nid; draw(); }
          else if (connectFrom !== nid) { d.e.push({ a: connectFrom, b: nid, t: "" }); persist(); connectFrom = null; select({ e: d.e.length - 1 }); }
          return;
        }
        const n = find(nid), p = pt(ev);
        drag = { n, dx: p.x - n.x, dy: p.y - n.y };
        svg.setPointerCapture(ev.pointerId);
        if (!sel || sel.n !== nid) select({ n: nid });
        ev.preventDefault();
      } else if (eg) { select({ e: +eg.dataset.e }); }
      else { connectFrom = null; select(null); }
    });
    svg.addEventListener("pointermove", ev => {
      if (!drag) return;
      const p = pt(ev), n = drag.n;
      n.x = Math.max(0, Math.min(W - width(n), snap(p.x - drag.dx)));
      n.y = Math.max(0, Math.min(H - HH, snap(p.y - drag.dy)));
      draw();
    });
    const end = () => { if (drag) { drag = null; persist(); } };
    svg.addEventListener("pointerup", end);
    svg.addEventListener("pointercancel", end);
    svg.addEventListener("dblclick", ev => { if (ev.target.closest(".sk-node")) { lab.focus(); lab.select(); } });
    slot.addEventListener("keydown", ev => {
      if (ev.target === lab || !sel) return;
      if (ev.key === "Delete" || ev.key === "Backspace") { ev.preventDefault(); remove(); return; }
      const mv = { ArrowLeft: [-G, 0], ArrowRight: [G, 0], ArrowUp: [0, -G], ArrowDown: [0, G] }[ev.key];
      if (mv && sel.n) { ev.preventDefault(); const n = find(sel.n); n.x = Math.max(0, n.x + mv[0]); n.y = Math.max(0, n.y + mv[1]); persist(); draw(); }
    });
    draw();
  }

  /* Copy computed colours onto the shapes so the PNG looks like the screen. */
  function png(svg, id) {
    const c = svg.cloneNode(true);
    const src = svg.querySelectorAll("*"), dst = c.querySelectorAll("*");
    src.forEach((s, i) => { const cs = getComputedStyle(s); ["fill", "stroke", "stroke-width", "stroke-dasharray", "font-family", "font-size", "font-weight", "opacity"].forEach(p => dst[i].style.setProperty(p, cs.getPropertyValue(p))); });
    c.setAttribute("xmlns", NS); c.setAttribute("width", W * 2); c.setAttribute("height", H * 2);
    const bg = getComputedStyle(document.body).backgroundColor;
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement("canvas"); cv.width = W * 2; cv.height = H * 2;
      const x = cv.getContext("2d"); x.fillStyle = bg; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(img, 0, 0);
      const a = document.createElement("a"); a.download = "sketch-" + id.replace(/[^a-z0-9]+/gi, "-") + ".png"; a.href = cv.toDataURL("image/png"); a.click();
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(c));
  }

  /* Questions that ask you to design, draw or lay something out get a sketch tab. */
  const ASK = /\b(design|draw|sketch|diagram|architecture|endpoints|the api|data model|pipeline|platform|landing zone|account structure|walk through)\b/i;
  const STORE = /\b(db|database|store|storage|table|cache|redis|s3|bucket|queue|kafka|log|index|dynamodb|aurora|rds|postgres|mysql|ledger)\b/i;
  const ENTRY = /\b(client|user|users|browser|app|mobile|phone|web|partner|caller|device)\b/i;
  /* Read a saved sketch. Returns its words, for key point matching, and simple structure checks. */
  function read(id, data) {
    const d = data || load(id);
    if (!d.n.length) return null;
    const text = d.n.map(n => (KINDS[n.k] ? KINDS[n.k].tag : "") + " " + n.t).concat(d.e.map(e => e.t || "")).join(" ");
    const linked = new Set(); d.e.forEach(e => { linked.add(e.a); linked.add(e.b); });
    const boxes = d.n.filter(n => n.k !== "note");
    const renamed = boxes.filter(n => n.t.trim().toLowerCase() !== KINDS[n.k].tag && !/^(client|service|database|cache|queue|external|note)$/i.test(n.t.trim()));
    const checks = [
      [boxes.length >= 3, "3 or more parts", "Draw at least three parts, such as who calls, what handles it, and where data lives."],
      [boxes.some(n => n.k === "client" || ENTRY.test(n.t)), "A starting point", "Add who starts the request, a client, user or app."],
      [boxes.some(n => ["db", "cache", "queue"].includes(n.k) || STORE.test(n.t)), "Data has a home", "Add where data lives, a database, cache, queue or store."],
      [boxes.length > 0 && boxes.every(n => linked.has(n.id)), "All connected", "Connect every box with an arrow, or remove the ones you do not need."],
      [renamed.length >= Math.ceil(boxes.length / 2), "Real names", "Rename boxes to what they are, such as Posts API or Postgres, not just their type."],
      [d.e.length > 0 && d.e.filter(e => (e.t || "").trim()).length >= Math.ceil(d.e.length / 2), "Arrows labelled", "Name what flows on the arrows, such as HTTPS, SQL or an event name."]
    ];
    return { text, checks };
  }
  window.SketchPad = {
    wants: (q, qid) => /-task\./.test(qid) || ASK.test(String(q).replace(/<[^>]+>/g, " ")),
    mount,
    read
  };
})();
