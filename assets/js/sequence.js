/* Sequence pad. For "what happens, step by step" questions.
   Name who takes part, then add numbered messages between them in time order.
   Saves in this browser under sysarch.sequence.v1, one per question. */
(function () {
  "use strict";
  const KEY = "sysarch.sequence.v1";
  const NS = "http://www.w3.org/2000/svg";
  const COL = 170, TOP = 46, ROW = 46;
  const all = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const load = id => all()[id] || { p: [], s: [] };
  const save = (id, d) => { const a = all(); if (d.s.some(x => x.m) || d.p.some(Boolean)) a[id] = d; else delete a[id]; try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} };
  const esc = s => String(s || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  let seq = 0;

  function mount(slot, id, onChange) {
    if (slot.dataset.ready) return;
    slot.dataset.ready = "1";
    const uid = "sq" + (++seq);
    let d = load(id);
    const past = [];
    slot.innerHTML = `
      <p class="sk-what"><b>Sequence.</b> Show what happens over time. Name who takes part, then add the messages in order, one per row. The picture below draws itself, with time going down.</p>
      <div class="sq-edit">
        <div class="sq-parts"><span class="sk-lbl">Who takes part</span><span class="sq-plist"></span><button type="button" class="sq-addp">Add someone</button></div>
        <ol class="sq-steps"></ol>
        <div class="sq-bar"><button type="button" class="sq-adds">Add a step</button><button type="button" class="sq-undo" disabled>Undo</button><span class="sk-spacer"></span><button type="button" class="sq-clear" hidden>Clear</button></div>
      </div>
      <div class="sq-empty"><p>Add who takes part, such as Phone, API and Database, then add the steps.</p><button type="button" class="sq-start">Or insert a short example to edit</button></div>
      <div class="sq-view"><svg class="dg sq-svg" role="img" aria-label="Sequence diagram of your steps"></svg></div>`;
    const $ = s => slot.querySelector(s);
    const plist = $(".sq-plist"), steps = $(".sq-steps"), svg = $(".sq-svg"), undoB = $(".sq-undo"), empty = $(".sq-empty"), clear = $(".sq-clear");
    let tm;
    const persist = () => { save(id, d); clearTimeout(tm); if (onChange) tm = setTimeout(onChange, 300); };
    const record = () => { past.push(JSON.stringify(d)); if (past.length > 100) past.shift(); };
    const change = fn => { record(); fn(); persist(); draw(); };

    function draw() {
      const n = d.p.length;
      empty.hidden = n > 0 || d.s.length > 0;
      clear.hidden = !(n || d.s.length);
      undoB.disabled = !past.length;
      plist.innerHTML = d.p.map((p, i) => `<span class="sq-p"><input value="${esc(p)}" data-p="${i}" placeholder="Name" aria-label="Name of participant ${i + 1}" spellcheck="false"><button type="button" class="sq-delp" data-p="${i}" aria-label="Remove ${esc(p) || "participant"}">&#215;</button></span>`).join("");
      const opts = sel => d.p.map((p, i) => `<option value="${i}"${i === sel ? " selected" : ""}>${esc(p) || "Unnamed " + (i + 1)}</option>`).join("");
      steps.innerHTML = d.s.map((s, i) => `<li data-s="${i}"><span class="sq-n mono">${i + 1}</span>
        <select data-f="f" aria-label="Step ${i + 1} from">${opts(s.f)}</select><span class="sq-arrow" aria-hidden="true">&#8594;</span>
        <select data-f="t" aria-label="Step ${i + 1} to">${opts(s.t)}</select>
        <input data-f="m" value="${esc(s.m)}" placeholder="message, such as POST /orders or saves the order" aria-label="Step ${i + 1} message">
        <span class="sq-ctl"><button type="button" data-a="up" aria-label="Move step ${i + 1} up"${i ? "" : " disabled"}>&#8593;</button><button type="button" data-a="down" aria-label="Move step ${i + 1} down"${i < d.s.length - 1 ? "" : " disabled"}>&#8595;</button><button type="button" data-a="del" aria-label="Remove step ${i + 1}">&#215;</button></span></li>`).join("");
      picture();
    }
    function picture() {
      svg.innerHTML = "";
      const n = d.p.length;
      if (!n) { svg.setAttribute("width", 0); svg.setAttribute("height", 0); return; }
      const W = Math.max(n * COL, 340), H = TOP + Math.max(d.s.length, 1) * ROW + 30;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("width", W); svg.setAttribute("height", H);
      const defs = el("defs", {}, svg);
      const mk = el("marker", { id: uid + "-a", viewBox: "0 0 10 10", refX: "9", refY: "5", markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse" }, defs);
      el("path", { d: "M0 0L10 5L0 10z", class: "sk-head" }, mk);
      const x = i => COL / 2 + i * COL;
      d.p.forEach((p, i) => {
        el("line", { x1: x(i), y1: TOP, x2: x(i), y2: H - 8, class: "sq-life" }, svg);
        el("rect", { x: x(i) - 70, y: 4, width: 140, height: 32, rx: 8, class: "box-r" }, svg);
        const t = el("text", { x: x(i), y: 25, "text-anchor": "middle", class: "t-s" }, svg); t.textContent = (p || "Unnamed").slice(0, 20);
      });
      d.s.forEach((s, i) => {
        const y = TOP + 26 + i * ROW;
        if (s.f == null || s.t == null || !d.p.length) return;
        const label = `${i + 1}. ${s.m || ""}`.slice(0, 44);
        if (s.f === s.t) {
          const a = x(s.f);
          el("path", { d: `M${a} ${y - 8} h34 v16 h-32`, class: "ln", fill: "none", "marker-end": `url(#${uid}-a)` }, svg);
          const t = el("text", { x: a + 40, y: y + 4, class: "t-mono sq-lab" }, svg); t.textContent = label;
        } else {
          const a = x(s.f), b = x(s.t), back = b < a;
          el("line", { x1: a, y1: y, x2: b + (back ? 4 : -4), y2: y, class: back ? "ln sq-back" : "ln", "marker-end": `url(#${uid}-a)` }, svg);
          const t = el("text", { x: (a + b) / 2, y: y - 7, "text-anchor": "middle", class: "t-mono sq-lab" }, svg); t.textContent = label;
        }
      });
    }

    plist.addEventListener("focusin", e => { if (e.target.dataset.p != null) record(); });
    plist.addEventListener("input", e => { const i = e.target.dataset.p; if (i == null) return; d.p[+i] = e.target.value; persist(); picture(); steps.querySelectorAll("select").forEach(sel => { const o = sel.options[+i]; if (o) o.textContent = e.target.value || "Unnamed " + (+i + 1); }); });
    plist.addEventListener("click", e => {
      const b = e.target.closest(".sq-delp"); if (!b) return;
      const i = +b.dataset.p;
      change(() => {
        d.p.splice(i, 1);
        d.s = d.s.filter(s => s.f !== i && s.t !== i).map(s => ({ ...s, f: s.f > i ? s.f - 1 : s.f, t: s.t > i ? s.t - 1 : s.t }));
      });
    });
    $(".sq-addp").addEventListener("click", () => { if (d.p.length >= 6) return; change(() => d.p.push("")); plist.querySelector(".sq-p:last-child input").focus(); });
    $(".sq-adds").addEventListener("click", () => {
      if (d.p.length < 2) { change(() => { while (d.p.length < 2) d.p.push(""); }); plist.querySelector("input").focus(); return; }
      const last = d.s[d.s.length - 1];
      change(() => d.s.push(last ? { f: last.t, t: last.f, m: "" } : { f: 0, t: 1, m: "" }));
      steps.querySelector("li:last-child input").focus();
    });
    steps.addEventListener("focusin", e => { if (e.target.dataset.f === "m") record(); });
    steps.addEventListener("input", e => { const f = e.target.dataset.f; if (f !== "m") return; d.s[+e.target.closest("li").dataset.s].m = e.target.value; persist(); picture(); });
    steps.addEventListener("change", e => { const f = e.target.dataset.f; if (f !== "f" && f !== "t") return; change(() => { d.s[+e.target.closest("li").dataset.s][f] = +e.target.value; }); });
    steps.addEventListener("click", e => {
      const b = e.target.closest("button[data-a]"); if (!b) return;
      const i = +b.closest("li").dataset.s, a = b.dataset.a;
      change(() => {
        if (a === "del") d.s.splice(i, 1);
        if (a === "up" && i > 0) [d.s[i - 1], d.s[i]] = [d.s[i], d.s[i - 1]];
        if (a === "down" && i < d.s.length - 1) [d.s[i + 1], d.s[i]] = [d.s[i], d.s[i + 1]];
      });
    });
    undoB.addEventListener("click", () => { if (!past.length) return; d = JSON.parse(past.pop()); persist(); draw(); });
    slot.addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && e.target.tagName !== "INPUT") { e.preventDefault(); undoB.click(); } });
    clear.addEventListener("click", () => { if (confirm("Remove everyone and every step from this sequence? You can undo it while this page is open.")) change(() => { d = { p: [], s: [] }; }); });
    $(".sq-start").addEventListener("click", () => change(() => {
      d = { p: ["Phone", "API", "Database"], s: [{ f: 0, t: 1, m: "POST /orders" }, { f: 1, t: 2, m: "save the order" }, { f: 2, t: 1, m: "saved" }, { f: 1, t: 0, m: "201 Created" }] };
    }));
    draw();
  }

  const FAIL = /\b(timeout|time out|times out|retry|retries|retried|fail|fails|failed|crash|crashes|error|duplicate|twice|again|lost|drops?|down|conflict|race)\b/i;
  const SAVE = /\b(save|saves|saved|store|stores|stored|write|writes|commit|commits|insert|inserts|persist|log|record)\b/i;
  function read(id) {
    const d = load(id);
    const s = d.s.filter(x => x.f != null && x.t != null);
    if (!s.length) return null;
    const names = d.p.map(p => p || "someone");
    const text = d.p.join(" ") + " " + s.map(x => x.m).join(" ");
    const used = new Set(); s.forEach(x => { used.add(x.f); used.add(x.t); });
    const idle = d.p.map((p, i) => i).filter(i => !used.has(i));
    const back = s.some(x => x.t < x.f);
    const checks = [
      [d.p.length >= 2 && s.length >= 3, "Enough steps", "Who starts it, who does the work, and who answers? Most flows need at least three messages."],
      [!idle.length, "Everyone takes part", idle.length ? `${idle.map(i => names[i]).join(", ")} never sends or receives anything. Remove them, or show their part.` : ""],
      [s.every(x => (x.m || "").trim()), "Every step named", "Name each message, such as POST /orders, saves the order, or 201 Created."],
      [back, "An answer comes back", "How does the one who started it learn the result? Add the reply."],
      [s.some(x => SAVE.test(x.m)), "Something is saved", "Where is the result written down, and is that before or after the reply?"],
      [s.some(x => FAIL.test(x.m)), "A failure is shown", "What if one message is lost, arrives twice or times out? Add the steps that handle it."]
    ];
    return { text, checks, label: "Your sequence" };
  }
  window.SequencePad = { mount, read };
})();
