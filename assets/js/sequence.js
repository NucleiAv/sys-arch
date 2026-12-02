/* Sequence pad. For "what happens, step by step" questions.
   Name who takes part, then add numbered messages between them in time order.
   If the question lists expected steps, "Check my steps" marks each of your rows:
   which expected step it matches, whether it is out of order, and which steps are missing.
   It is plain keyword and order matching, so no AI model runs.
   Saves in this browser under sysarch.sequence.v1, one per question. */
(function () {
  "use strict";
  const KEY = "sysarch.sequence.v1";
  const NS = "http://www.w3.org/2000/svg";
  const COL = 180, CH = 7.3, LH = 15;
  const all = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const load = id => all()[id] || { p: [], s: [] };
  const save = (id, d) => { const a = all(); if (d.s.some(x => x.m) || d.p.some(Boolean)) a[id] = d; else delete a[id]; try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} };
  const esc = s => String(s || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  let seq = 0;

  /* Break a label into lines of at most n characters, on spaces where possible. */
  function wrap(text, n) {
    const out = []; let cur = "";
    String(text).split(/\s+/).filter(Boolean).forEach(w => {
      while (w.length > n) { if (cur) { out.push(cur); cur = ""; } out.push(w.slice(0, n)); w = w.slice(n); }
      if (!cur) cur = w; else if ((cur + " " + w).length <= n) cur += " " + w; else { out.push(cur); cur = w; }
    });
    if (cur) out.push(cur);
    return out.length ? out : [""];
  }

  /* Compare the rows with the expected steps, in order. */
  const norm = s => " " + String(s || "").toLowerCase().replace(/[^a-z0-9/.\-=>' ]+/g, " ").replace(/\s+/g, " ") + " ";
  function has(text, kw) {
    const k = String(kw).toLowerCase();
    if (k.length <= 3) return new RegExp("(^|[^a-z0-9])" + k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "([^a-z0-9]|$)").test(text);
    return text.includes(k);
  }
  /* A step may say "any", any time, or "before N", anywhere before step N, since some checks
     have more than one right place. Rate limits, for example, often run first at the gateway. */
  const flexOf = st => { const f = String(st[3] || ""); if (f === "any") return { any: true }; const m = /^before (\d+)$/.exec(f); return m ? { before: +m[1] - 1 } : null; };
  function match(d, steps) {
    /* A row is read by where the arrow goes and its message, since the receiver does the work.
       The sender counts only when that finds nothing, such as Auth service -> API: valid. */
    const kws = (t) => steps.map(st => (st[1] || []).filter(w => has(t, w)).length);
    const rows = d.s.map(x => norm(`${d.p[x.t] || ""} ${x.m}`));
    const score = d.s.map((x, r) => { const sc = kws(rows[r]); return sc.some(Boolean) ? sc : kws(norm(d.p[x.f] || "")); });
    const flex = steps.map(flexOf);
    /* When a flexible step clearly fits a row best, do not also offer that row to the ordered steps. */
    const hits = score.map(sc => {
      const h = sc.map((n, k) => n ? k : -1).filter(k => k >= 0);
      const topFlex = Math.max(0, ...h.filter(k => flex[k]).map(k => sc[k])), topFix = Math.max(0, ...h.filter(k => !flex[k]).map(k => sc[k]));
      return topFlex > topFix ? h.filter(k => flex[k]) : h;
    });
    /* Give each row at most one ordered step so the labels never go backwards.
       Pick the labelling that covers the most different steps, then labels the most rows.
       Later rows with the same label are part of that step, such as a reply. */
    const anyStep = k => !!flex[k];
    let best = new Map([[-1, { n: 0, c: 0, s: 0, a: [] }]]);
    const better = (x, y) => !y || x.n > y.n || (x.n === y.n && (x.c > y.c || (x.c === y.c && x.s > y.s)));
    hits.forEach((h, r) => {
      const next = new Map(best);
      h.filter(k => !anyStep(k)).forEach(k => best.forEach((v, last) => {
        if (k < last) return;
        const cand = { n: v.n + (k > last ? 1 : 0), c: v.c + 1, s: v.s + score[r][k], a: v.a.concat([[r, k]]) };
        if (better(cand, next.get(k))) next.set(k, cand);
      }));
      best = next;
    });
    let top = null; best.forEach(v => { if (better(v, top)) top = v; });
    const rowStep = rows.map(() => null), first = {};
    top.a.forEach(([r, k]) => { rowStep[r] = k; if (first[k] == null) first[k] = r; });
    hits.forEach((h, r) => { if (rowStep[r] === null) { const k = h.find(anyStep); if (k != null) { rowStep[r] = k; if (first[k] == null) first[k] = r; } } });
    const res = steps.map((st, k) => first[k] != null ? { state: flex[k] && flex[k].before != null && first[flex[k].before] != null && first[k] > first[flex[k].before] ? "order" : "ok", row: first[k] }
      : (() => { const r = hits.findIndex(h => h.includes(k)); return r >= 0 ? { state: "order", row: r } : { state: "missing", row: -1 }; })());
    /* A row that also holds a later step may be two messages folded into one.
       Only say so when no other row already has that later step. A preflight that names
       the coming POST is fine when the real POST has its own row. */
    const mixed = rows.map((_, r) => rowStep[r] === null || anyStep(rowStep[r]) ? [] : [...new Set(hits[r])].filter(k => k > rowStep[r] && !anyStep(k) && first[k] == null));
    const good = res.filter(x => x.state === "ok").length;
    return { rows, hits, rowStep, first, mixed, res, good, total: steps.length };
  }
  /* The report, shown in the pad and in the Feedback tab. Missing steps show only a hint, never the answer. */
  function report(m, steps) {
    const li = steps.map((st, k) => {
      const fx = flexOf(st), r = m.res[k];
      const tag = fx ? ` <span class="sq-any">${fx.any ? "any time" : `any time before step ${fx.before + 1}`}</span>` : "";
      const after = fx && fx.before != null ? ` It must come before step ${fx.before + 1}.` : k ? ` It comes after step ${k}.` : " It comes first.";
      if (r.state === "ok") return `<li class="hit"><span><b>Step ${k + 1}.</b> ${esc(st[0])}${tag}, your row ${r.row + 1}.</span></li>`;
      if (r.state === "order") return `<li class="warn"><span><b>Step ${k + 1}.</b> ${esc(st[0])}. You have it in row ${r.row + 1}, but it is out of order.</span> <button type="button" class="hint-btn" aria-expanded="false">Hint</button><span class="hint" hidden>${esc(st[2] || "")}${after}</span></li>`;
      return `<li class="miss"><span><b>Step ${k + 1}</b> is missing.</span> <button type="button" class="hint-btn" aria-expanded="false">Hint</button><span class="hint" hidden>${esc(st[2] || "")}</span></li>`;
    }).join("");
    const mixed = m.mixed.map((ks, i) => [i, ks]).filter(x => x[1].length);
    const mix = mixed.length ? `<p class="sq-mix small">${mixed.map(([i, ks]) => `Row ${i + 1} is step ${m.rowStep[i] + 1}, but it also looks like step ${ks.map(k => k + 1).join(" and ")}.`).join(" ")} Is each of those really one message? If the parts happen at different times, split them into separate rows in the right order.</p>` : "";
    const line = m.good === m.total ? "Every expected step is there, in order. Compare with the model answer for detail." : `${m.good} of ${m.total} expected steps are in place.`;
    return `<p class="sq-sum"><b>Step by step.</b> ${line}</p><ol class="fb-list sq-rep">${li}</ol>${mix}`;
  }

  function mount(slot, id, onChange, steps) {
    if (slot.dataset.ready) return;
    slot.dataset.ready = "1";
    const uid = "sq" + (++seq);
    steps = Array.isArray(steps) && steps.length ? steps : null;
    let d = load(id), sel = new Set(), checking = false, clip = [];
    const past = [], future = [];
    slot.innerHTML = `
      <p class="sk-what"><b>Sequence.</b> Show what happens over time. Name who takes part, then add the messages in order, one per row. The picture below draws itself, with time going down.</p>
      <div class="sq-edit">
        <div class="sq-parts"><span class="sk-lbl">Who takes part</span><span class="sq-plist"></span><button type="button" class="sq-addp">Add someone</button></div>
        <ol class="sq-steps" tabindex="-1" aria-label="Steps. Click a step number to select it."></ol>
        <div class="sq-bar"><button type="button" class="sq-adds">Add a step</button><button type="button" class="sq-undo" title="Undo, Ctrl+Z" disabled>Undo</button><button type="button" class="sq-redo" title="Redo, Ctrl+Y" disabled>Redo</button>${steps ? '<button type="button" class="sq-check" aria-expanded="false">Check my steps</button>' : ""}<span class="sk-spacer"></span><span class="sk-status small muted" aria-live="polite"></span><button type="button" class="sq-keys" aria-expanded="false">Shortcuts</button><button type="button" class="sq-png">Download PNG</button><button type="button" class="sq-md" title="A Markdown file with your steps and a Mermaid diagram">Download Markdown</button><button type="button" class="sq-clear" hidden>Clear</button></div>
        <p class="sk-keyhelp" hidden>Click a step number to select it, Shift click for more. <b>Ctrl+A</b> select all steps, <b>Ctrl+C</b> copy, <b>Ctrl+V</b> paste after the selection, <b>Delete</b> removes, <b>Ctrl+Z</b> undo, <b>Ctrl+Y</b> redo, <b>Ctrl+S</b> save, <b>Esc</b> clears the selection. Inside a text box the keys edit the text as usual. You can also paste lines such as <code>Browser -&gt; DNS: where is example.com?</code></p>
        <div class="sq-report" hidden></div>
      </div>
      <div class="sq-empty"><p>Add who takes part, such as Phone, API and Database, then add the steps.</p><button type="button" class="sq-start">Or insert a short example to edit</button></div>
      <div class="sq-view"><svg class="dg sq-svg" role="img" aria-label="Sequence diagram of your steps"></svg></div>`;
    const $ = s => slot.querySelector(s);
    const plist = $(".sq-plist"), list = $(".sq-steps"), svg = $(".sq-svg"), undoB = $(".sq-undo"), redoB = $(".sq-redo"), empty = $(".sq-empty"), clear = $(".sq-clear"), status = $(".sk-status"), rep = $(".sq-report"), chk = $(".sq-check");
    let tm, st;
    const say = t => { status.textContent = t; clearTimeout(st); st = setTimeout(() => (status.textContent = ""), 2600); };
    const persist = () => { save(id, d); clearTimeout(tm); if (onChange) tm = setTimeout(onChange, 300); };
    const record = () => { past.push(JSON.stringify(d)); if (past.length > 100) past.shift(); future.length = 0; };
    const change = fn => { record(); fn(); persist(); draw(); };

    function draw() {
      const n = d.p.length;
      sel = new Set([...sel].filter(i => i < d.s.length));
      empty.hidden = n > 0 || d.s.length > 0;
      clear.hidden = !(n || d.s.length);
      undoB.disabled = !past.length; redoB.disabled = !future.length;
      plist.innerHTML = d.p.map((p, i) => `<span class="sq-p"><input value="${esc(p)}" size="${Math.max(8, Math.min(40, (p || "").length + 1))}" data-p="${i}" placeholder="Name" aria-label="Name of participant ${i + 1}" spellcheck="false"><button type="button" class="sq-delp" data-p="${i}" aria-label="Remove ${esc(p) || "participant"}">&#215;</button></span>`).join("");
      const opts = s => d.p.map((p, i) => `<option value="${i}"${i === s ? " selected" : ""}>${esc(p) || "Unnamed " + (i + 1)}</option>`).join("");
      const m = checking && steps ? match(d, steps) : null;
      list.innerHTML = d.s.map((s, i) => `<li data-s="${i}" class="${sel.has(i) ? "on" : ""}"><button type="button" class="sq-n mono" data-a="sel" aria-pressed="${sel.has(i)}" aria-label="Select step ${i + 1}">${i + 1}</button>
        <select data-f="f" title="${esc(d.p[s.f] || "")}" aria-label="Step ${i + 1} from">${opts(s.f)}</select><span class="sq-arrow" aria-hidden="true">&#8594;</span>
        <select data-f="t" title="${esc(d.p[s.t] || "")}" aria-label="Step ${i + 1} to">${opts(s.t)}</select>
        <input data-f="m" value="${esc(s.m)}" placeholder="message, such as POST /orders or saves the order" aria-label="Step ${i + 1} message">
        <span class="sq-ctl"><button type="button" data-a="up" aria-label="Move step ${i + 1} up"${i ? "" : " disabled"}>&#8593;</button><button type="button" data-a="down" aria-label="Move step ${i + 1} down"${i < d.s.length - 1 ? "" : " disabled"}>&#8595;</button><button type="button" data-a="del" aria-label="Remove step ${i + 1}">&#215;</button></span>${m ? chip(m, i) : ""}</li>`).join("");
      rep.hidden = !m;
      if (m) rep.innerHTML = report(m, steps);
      picture();
    }
    function chip(m, i) {
      const k = m.rowStep[i];
      const ks = [...new Set(m.hits[i])], extra = m.mixed[i] || [];
      if (k !== null) {
        const also = extra.length ? `, but also looks like step ${extra.map(x => x + 1).join(" and ")}` : "";
        return `<span class="sq-chip ${extra.length ? "warn" : "ok"}">${m.first[k] === i ? "Step" : "Part of step"} ${k + 1}${also}</span>`;
      }
      if (ks.length) return `<span class="sq-chip warn">Looks like step ${ks.map(x => x + 1).join(" or ")}, but out of order</span>`;
      return `<span class="sq-chip">Not one of the expected steps. Fine if it is extra detail</span>`;
    }
    function picture() {
      svg.innerHTML = "";
      const n = d.p.length;
      if (!n) { svg.setAttribute("width", 0); svg.setAttribute("height", 0); return; }
      const x = i => COL / 2 + i * COL;
      const lay = d.s.map((s, i) => {
        if (s.f == null || s.t == null) return { lines: [""], h: 30 };
        const span = s.f === s.t ? 150 : Math.abs(x(s.t) - x(s.f)) - 16;
        const lines = wrap(`${i + 1}. ${s.m || ""}`, Math.max(12, Math.floor(span / CH)));
        return { lines, h: 22 + lines.length * LH };
      });
      const TOP = 32 + Math.min(3, Math.max(1, ...d.p.map(p => wrap(p || "Unnamed", 21).length))) * 15;
      const W = Math.max(n * COL, 340), H = TOP + lay.reduce((a, l) => a + l.h, 0) + 30;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("width", W); svg.setAttribute("height", H);
      const defs = el("defs", {}, svg);
      const mk = el("marker", { id: uid + "-a", viewBox: "0 0 10 10", refX: "9", refY: "5", markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse" }, defs);
      el("path", { d: "M0 0L10 5L0 10z", class: "sk-head" }, mk);
      d.p.forEach((p, i) => {
        el("line", { x1: x(i), y1: TOP, x2: x(i), y2: H - 8, class: "sq-life" }, svg);
        const nl = wrap(p || "Unnamed", 21).slice(0, 3), bh = 14 + nl.length * 15;
        el("rect", { x: x(i) - 80, y: 4, width: 160, height: bh, rx: 8, class: "box-r" }, svg);
        const t = el("text", { x: x(i), y: 4 + bh / 2 - (nl.length - 1) * 7.5 + 4.5, "text-anchor": "middle", class: "t-s" }, svg);
        nl.forEach((ln, j) => { const ts = el("tspan", { x: x(i), dy: j ? 15 : 0 }, t); ts.textContent = ln; });
      });
      let y0 = TOP;
      d.s.forEach((s, i) => {
        const L = lay[i], y = y0 + L.h - 10;
        y0 += L.h;
        if (s.f == null || s.t == null) return;
        const g = el("g", { class: "sq-row" + (sel.has(i) ? " on" : "") }, svg);
        const text = (tx, anchor) => {
          const t = el("text", { x: tx, y: y - 8 - (L.lines.length - 1) * LH, "text-anchor": anchor, class: "t-mono sq-lab" }, g);
          L.lines.forEach((ln, j) => { const ts = el("tspan", { x: tx, dy: j ? LH : 0 }, t); ts.textContent = ln; });
        };
        if (s.f === s.t) {
          const a = x(s.f);
          el("path", { d: `M${a} ${y - 8} h34 v16 h-32`, class: "ln", fill: "none", "marker-end": `url(#${uid}-a)` }, g);
          text(a + 40, "start");
        } else {
          const a = x(s.f), b = x(s.t), back = b < a;
          el("line", { x1: a, y1: y, x2: b + (back ? 4 : -4), y2: y, class: back ? "ln sq-back" : "ln", "marker-end": `url(#${uid}-a)` }, g);
          text((a + b) / 2, "middle");
        }
      });
    }

    /* Selection, copy and paste of steps */
    const pick = (i, add) => { if (add) { sel.has(i) ? sel.delete(i) : sel.add(i); } else sel = sel.size === 1 && sel.has(i) ? new Set() : new Set([i]); draw(); list.focus({ preventScroll: true }); };
    const asText = idx => idx.map(i => d.s[i]).map(s => `${d.p[s.f] || "?"} -> ${d.p[s.t] || "?"}: ${s.m || ""}`).join("\n");
    function pasteText(txt) {
      const rows = String(txt).split(/\r?\n/).map(l => l.match(/^\s*(?:\d+[.)]\s*)?(.+?)\s*(?:->|→|=>)\s*(.+?)\s*:\s*(.*)$/)).filter(Boolean);
      if (!rows.length) return false;
      change(() => {
        const idx = name => { const k = d.p.findIndex(p => p.trim().toLowerCase() === name.trim().toLowerCase()); if (k >= 0) return k; if (d.p.length >= 6) return 0; d.p.push(name.trim()); return d.p.length - 1; };
        const at = sel.size ? Math.max(...sel) + 1 : d.s.length;
        const add = rows.map(r => ({ f: idx(r[1]), t: idx(r[2]), m: r[3] }));
        d.s.splice(at, 0, ...add);
        sel = new Set(add.map((_, j) => at + j));
      });
      say(`Pasted ${rows.length} step${rows.length > 1 ? "s" : ""}.`);
      return true;
    }
    const removeSel = () => { if (!sel.size) return; const n = sel.size; change(() => { d.s = d.s.filter((_, i) => !sel.has(i)); sel = new Set(); }); say(`Removed ${n} step${n > 1 ? "s" : ""}. Ctrl+Z brings ${n > 1 ? "them" : "it"} back.`); };
    const undo = () => { if (!past.length) { say("Nothing to undo."); return; } future.push(JSON.stringify(d)); d = JSON.parse(past.pop()); persist(); draw(); say("Undone."); };
    const redo = () => { if (!future.length) { say("Nothing to redo."); return; } past.push(JSON.stringify(d)); d = JSON.parse(future.pop()); persist(); draw(); say("Redone."); };
    const typing = t => t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT");

    slot.addEventListener("keydown", e => {
      const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
      if (mod && k === "s") { e.preventDefault(); save(id, d); say("Saved in this browser. It also saves after every change."); return; }
      if (typing(e.target)) { if (e.key === "Escape") e.target.blur(); return; }
      if (mod && k === "z" && !e.shiftKey) { e.preventDefault(); undo(); return; }
      if (mod && (k === "y" || (k === "z" && e.shiftKey))) { e.preventDefault(); redo(); return; }
      if (mod && k === "a") { e.preventDefault(); sel = new Set(d.s.map((_, i) => i)); draw(); list.focus({ preventScroll: true }); say(`Selected ${d.s.length} steps.`); return; }
      if (e.key === "Delete" || e.key === "Backspace") { if (sel.size) { e.preventDefault(); removeSel(); } return; }
      if (e.key === "Escape") { sel = new Set(); draw(); }
    });
    slot.addEventListener("copy", e => {
      if (typing(e.target) || !sel.size) return;
      const idx = [...sel].sort((a, b) => a - b);
      clip = idx.map(i => ({ ...d.s[i], fp: d.p[d.s[i].f], tp: d.p[d.s[i].t] }));
      e.clipboardData.setData("text/plain", asText(idx)); e.preventDefault(); say(`Copied ${idx.length} step${idx.length > 1 ? "s" : ""}.`);
    });
    slot.addEventListener("paste", e => {
      if (typing(e.target)) return;
      const txt = e.clipboardData && e.clipboardData.getData("text/plain");
      if (txt && pasteText(txt)) { e.preventDefault(); return; }
      if (clip.length) { e.preventDefault(); pasteText(clip.map(c => `${c.fp} -> ${c.tp}: ${c.m}`).join("\n")); }
      else say("Nothing to paste. Copy steps first, or lines such as A -> B: message.");
    });

    plist.addEventListener("focusin", e => { if (e.target.dataset.p != null) record(); });
    plist.addEventListener("input", e => { const i = e.target.dataset.p; if (i == null) return; d.p[+i] = e.target.value; persist(); picture(); list.querySelectorAll("select").forEach(s => { const o = s.options[+i]; if (o) o.textContent = e.target.value || "Unnamed " + (+i + 1); }); });
    plist.addEventListener("click", e => {
      const b = e.target.closest(".sq-delp"); if (!b) return;
      const i = +b.dataset.p;
      change(() => {
        d.p.splice(i, 1);
        d.s = d.s.filter(s => s.f !== i && s.t !== i).map(s => ({ ...s, f: s.f > i ? s.f - 1 : s.f, t: s.t > i ? s.t - 1 : s.t }));
      });
    });
    $(".sq-addp").addEventListener("click", () => { if (d.p.length >= 6) { say("Six people at most, so the picture stays readable."); return; } change(() => d.p.push("")); plist.querySelector(".sq-p:last-child input").focus(); });
    $(".sq-adds").addEventListener("click", () => {
      if (d.p.length < 2) { change(() => { while (d.p.length < 2) d.p.push(""); }); plist.querySelector("input").focus(); return; }
      const last = d.s[d.s.length - 1];
      change(() => d.s.push(last ? { f: last.t, t: last.f, m: "" } : { f: 0, t: 1, m: "" }));
      list.querySelector("li:last-child input").focus();
    });
    list.addEventListener("focusin", e => { if (e.target.dataset.f === "m") record(); });
    list.addEventListener("input", e => {
      if (e.target.dataset.f !== "m") return;
      d.s[+e.target.closest("li").dataset.s].m = e.target.value; persist(); picture();
      if (checking) { clearTimeout(list.__t); list.__t = setTimeout(() => { const f = document.activeElement, pos = f && f.selectionStart, row = f && f.closest && f.closest("li") ? f.closest("li").dataset.s : null; draw(); if (row != null) { const inp = list.querySelector(`li[data-s="${row}"] input`); if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch (er) {} } } }, 700); }
    });
    list.addEventListener("change", e => { const f = e.target.dataset.f; if (f !== "f" && f !== "t") return; change(() => { d.s[+e.target.closest("li").dataset.s][f] = +e.target.value; }); });
    list.addEventListener("click", e => {
      const b = e.target.closest("button[data-a]"); if (!b) return;
      const i = +b.closest("li").dataset.s, a = b.dataset.a;
      if (a === "sel") { pick(i, e.shiftKey || e.ctrlKey || e.metaKey); return; }
      change(() => {
        if (a === "del") d.s.splice(i, 1);
        if (a === "up" && i > 0) [d.s[i - 1], d.s[i]] = [d.s[i], d.s[i - 1]];
        if (a === "down" && i < d.s.length - 1) [d.s[i + 1], d.s[i]] = [d.s[i], d.s[i + 1]];
      });
    });
    undoB.addEventListener("click", undo);
    redoB.addEventListener("click", redo);
    if (chk) chk.addEventListener("click", () => { checking = !checking; chk.textContent = checking ? "Hide the check" : "Check my steps"; chk.setAttribute("aria-expanded", String(checking)); chk.classList.toggle("on", checking); draw(); });
    $(".sq-keys").addEventListener("click", e => { const h = $(".sk-keyhelp"); h.hidden = !h.hidden; e.currentTarget.setAttribute("aria-expanded", String(!h.hidden)); e.currentTarget.textContent = h.hidden ? "Shortcuts" : "Hide shortcuts"; });
    $(".sq-md").addEventListener("click", () => {
      const s = d.s.filter(x => x.f != null && x.t != null);
      if (!d.p.length || !window.PadExport) { say("Add someone first."); return; }
      const X = window.PadExport, nm = i => X.cell(d.p[i]) || "Unnamed " + (i + 1);
      const body = ["## Who takes part", "", ...d.p.map((p, i) => `- ${nm(i)}`), "",
        "## Steps", "", ...(s.length ? s.map((x, i) => `${i + 1}. ${nm(x.f)} → ${nm(x.t)}${x.m ? `: ${X.cell(x.m)}` : ""}`) : ["No steps yet."]), "",
        "## Diagram", "", "Paste this into any Mermaid viewer, or view the file on GitHub, to see the drawing.", "", "```mermaid", "sequenceDiagram",
        ...d.p.map((p, i) => `  participant P${i} as ${X.mm(p) || "Unnamed " + (i + 1)}`),
        ...s.map(x => `  P${x.f}->>P${x.t}: ${X.mm(x.m) || " "}`), "```"].join("\n");
      X.md(slot, "sequence-" + id, "Sequence", body);
    });
    $(".sq-png").addEventListener("click", () => { if (!d.p.length) { say("Add someone first."); return; } if (window.PadExport) window.PadExport.png(svg, "sequence-" + id); });
    clear.addEventListener("click", () => { if (confirm("Remove everyone and every step from this sequence? You can undo it while this page is open.")) change(() => { d = { p: [], s: [] }; sel = new Set(); }); });
    $(".sq-start").addEventListener("click", () => change(() => {
      d = { p: ["Phone", "API", "Database"], s: [{ f: 0, t: 1, m: "POST /orders" }, { f: 1, t: 2, m: "save the order" }, { f: 2, t: 1, m: "saved" }, { f: 1, t: 0, m: "201 Created" }] };
    }));
    draw();
  }

  const FAIL = /\b(timeout|time out|times out|retry|retries|retried|fail|fails|failed|crash|crashes|error|duplicate|twice|again|lost|drops?|down|conflict|race)\b/i;
  const SAVE = /\b(save|saves|saved|store|stores|stored|write|writes|commit|commits|insert|inserts|persist|log|record)\b/i;
  function read(id, steps) {
    const d = load(id);
    const s = d.s.filter(x => x.f != null && x.t != null);
    if (!s.length) return null;
    const names = d.p.map(p => p || "someone");
    const text = d.p.join(" ") + " " + s.map(x => x.m).join(" ");
    const used = new Set(); s.forEach(x => { used.add(x.f); used.add(x.t); });
    const idle = d.p.map((p, i) => i).filter(i => !used.has(i));
    const base = [
      [!idle.length, "Everyone takes part", idle.length ? `${idle.map(i => names[i]).join(", ")} never sends or receives anything. Remove them, or show their part.` : ""],
      [s.every(x => (x.m || "").trim()), "Every arrow has a message", (() => { const e = d.s.map((x, i) => x.f != null && x.t != null && !(x.m || "").trim() ? i + 1 : 0).filter(Boolean); return !e.length ? "" : `${e.length > 1 ? "Rows " + e.slice(0, -1).join(", ") + " and " + e[e.length - 1] + " have" : "Row " + e[0] + " has"} no message. Write what each arrow carries, such as GET /orders/7 with a token, 429 Too Many Requests, or saves the order.`; })()]
    ];
    if (Array.isArray(steps) && steps.length) {
      const m = match(d, steps);
      return { text, checks: base, label: "Your sequence", html: report(m, steps) };
    }
    const checks = [
      [d.p.length >= 2 && s.length >= 3, "Enough steps", "Who starts it, who does the work, and who answers? Most flows need at least three messages."],
      ...base,
      [s.some(x => x.t < x.f), "An answer comes back", "How does the one who started it learn the result? Add the reply."],
      [s.some(x => SAVE.test(x.m)), "Something is saved", "Where is the result written down, and is that before or after the reply?"],
      [s.some(x => FAIL.test(x.m)), "A failure is shown", "What if one message is lost, arrives twice or times out? Add the steps that handle it."]
    ];
    return { text, checks, label: "Your sequence" };
  }
  window.SequencePad = { mount, read };
})();
