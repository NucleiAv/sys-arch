/* Endpoints pad. For "design the API" questions, write one row per call.
   Click a row number to select rows. Ctrl+A, C, V, Z, Y, S and Delete work like the sketch pad.
   Rows save in this browser under sysarch.endpoints.v1, one list per question. */
(function () {
  "use strict";
  const KEY = "sysarch.endpoints.v1";
  const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];
  const all = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const load = id => all()[id] || [];
  const filled = r => r && (r.p || r.w || r.c || r.a);
  const save = (id, rows) => { const a = all(); const keep = rows.filter(filled); if (keep.length) a[id] = keep; else delete a[id]; try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} };
  const esc = s => String(s || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const blank = () => ({ m: "GET", p: "", w: "", c: "", a: "" });

  function mount(slot, id, onChange) {
    if (slot.dataset.ready) return;
    slot.dataset.ready = "1";
    let rows = load(id), sel = new Set(), clip = [];
    while (rows.length < 3) rows.push(blank());
    const past = [], future = [];
    let tm, st;
    const persist = () => { save(id, rows); clearTimeout(tm); if (onChange) tm = setTimeout(onChange, 300); };
    const record = () => { past.push(JSON.stringify(rows)); if (past.length > 100) past.shift(); future.length = 0; };
    const change = fn => { record(); fn(); if (!rows.length) rows.push(blank()); persist(); draw(); };
    slot.innerHTML = `
      <p class="ep-intro small muted"><b>Endpoints.</b> Write the list of requests an app can send to your server, one row per request. Example, <code>POST</code> <code>/v1/posts</code>, creates a post, <code>201</code>, signed in users. Use <code>{id}</code> for ids and add paging to lists.</p>
      <div class="ep-wrap" tabindex="-1"><table class="ep">
        <thead><tr><th><span class="sr-only">Select</span></th><th>Method</th><th>Path</th><th>What it does</th><th>Returns</th><th>Who can call</th><th><span class="sr-only">Remove</span></th></tr></thead>
        <tbody></tbody>
      </table></div>
      <div class="ep-bar"><button type="button" class="ep-add">Add a call</button><button type="button" class="ep-undo" title="Undo, Ctrl+Z" disabled>Undo</button><button type="button" class="ep-redo" title="Redo, Ctrl+Y" disabled>Redo</button><span class="sk-spacer"></span><span class="sk-status small muted" aria-live="polite"></span><button type="button" class="ep-keys" aria-expanded="false">Shortcuts</button><button type="button" class="ep-png">Download PNG</button><button type="button" class="ep-md" title="A Markdown file with your calls as a table">Download Markdown</button></div>
      <p class="sk-keyhelp" hidden>Click a row number to select it, Shift click for more. <b>Ctrl+A</b> select all rows, <b>Ctrl+C</b> copy, <b>Ctrl+V</b> paste after the selection, <b>Delete</b> removes, <b>Ctrl+Z</b> undo, <b>Ctrl+Y</b> redo, <b>Ctrl+S</b> save, <b>Esc</b> clears the selection. Inside a text box the keys edit the text as usual. You can also paste lines such as <code>POST /v1/posts | creates a post | 201 | signed in users</code></p>`;
    const body = slot.querySelector("tbody"), wrapEl = slot.querySelector(".ep-wrap"), status = slot.querySelector(".sk-status");
    const undoB = slot.querySelector(".ep-undo"), redoB = slot.querySelector(".ep-redo");
    const say = t => { status.textContent = t; clearTimeout(st); st = setTimeout(() => (status.textContent = ""), 2600); };
    /* Grow a cell to show all its text. */
    const fit = t => { t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px"; };
    const draw = () => {
      sel = new Set([...sel].filter(i => i < rows.length));
      undoB.disabled = !past.length; redoB.disabled = !future.length;
      body.innerHTML = rows.map((r, i) => `<tr data-i="${i}" class="${sel.has(i) ? "on" : ""}">
        <td class="ep-n"><button type="button" class="ep-sel mono" aria-pressed="${sel.has(i)}" aria-label="Select call ${i + 1}">${i + 1}</button></td>
        <td data-h="Method"><select data-f="m" aria-label="Method of call ${i + 1}">${METHODS.map(m => `<option${m === r.m ? " selected" : ""}>${m}</option>`).join("")}</select></td>
        <td data-h="Path"><textarea data-f="p" rows="1" placeholder="/v1/things" aria-label="Path of call ${i + 1}" spellcheck="false" autocomplete="off">${esc(r.p)}</textarea></td>
        <td data-h="What it does"><textarea data-f="w" rows="1" placeholder="what it does" aria-label="What call ${i + 1} does">${esc(r.w)}</textarea></td>
        <td data-h="Returns"><textarea data-f="c" rows="1" placeholder="200, 404" aria-label="Status codes of call ${i + 1}" spellcheck="false">${esc(r.c)}</textarea></td>
        <td data-h="Who can call"><textarea data-f="a" rows="1" placeholder="anyone, owner" aria-label="Who can call ${i + 1}">${esc(r.a)}</textarea></td>
        <td><button type="button" class="ep-del" aria-label="Remove call ${i + 1}">&#215;</button></td></tr>`).join("");
      body.querySelectorAll("textarea").forEach(fit);
    };
    const line = r => `${r.m} ${r.p} | ${r.w} | ${r.c} | ${r.a}`;
    const pasteText = txt => {
      const add = String(txt).split(/\r?\n/).map(l => l.match(/^\s*(GET|POST|PUT|PATCH|DELETE)\s+(\S+)\s*(?:\|\s*([^|]*?)\s*(?:\|\s*([^|]*?)\s*(?:\|\s*(.*?)\s*)?)?)?$/i)).filter(Boolean)
        .map(m => ({ m: m[1].toUpperCase(), p: m[2], w: m[3] || "", c: m[4] || "", a: m[5] || "" }));
      if (!add.length) return false;
      change(() => { rows = rows.filter(filled); const at = sel.size ? Math.min(Math.max(...sel) + 1, rows.length) : rows.length; rows.splice(at, 0, ...add); sel = new Set(add.map((_, j) => at + j)); });
      say(`Pasted ${add.length} call${add.length > 1 ? "s" : ""}.`);
      return true;
    };
    const typing = t => t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT");
    const undo = () => { if (!past.length) { say("Nothing to undo."); return; } future.push(JSON.stringify(rows)); rows = JSON.parse(past.pop()); persist(); draw(); say("Undone."); };
    const redo = () => { if (!future.length) { say("Nothing to redo."); return; } past.push(JSON.stringify(rows)); rows = JSON.parse(future.pop()); persist(); draw(); say("Redone."); };
    body.addEventListener("focusin", e => { if (e.target.dataset.f && e.target.tagName === "TEXTAREA") record(); });
    body.addEventListener("input", e => { const f = e.target.dataset.f; if (!f || e.target.tagName !== "TEXTAREA") return; e.target.value = e.target.value.replace(/[\r\n]+/g, " "); rows[+e.target.closest("tr").dataset.i][f] = e.target.value; fit(e.target); persist(); });
    /* Enter does not add a new line. Each cell is one line of text that wraps to fit. */
    body.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.tagName === "TEXTAREA") e.preventDefault(); });
    body.addEventListener("change", e => { if (e.target.dataset.f !== "m") return; const i = +e.target.closest("tr").dataset.i, v = e.target.value; change(() => { rows[i].m = v; }); });
    body.addEventListener("click", e => {
      const s = e.target.closest(".ep-sel");
      if (s) {
        const i = +s.closest("tr").dataset.i;
        if (e.shiftKey || e.ctrlKey || e.metaKey) { if (sel.has(i)) sel.delete(i); else sel.add(i); } else sel = sel.size === 1 && sel.has(i) ? new Set() : new Set([i]);
        draw(); wrapEl.focus({ preventScroll: true }); return;
      }
      const b = e.target.closest(".ep-del"); if (!b) return;
      const i = +b.closest("tr").dataset.i; change(() => rows.splice(i, 1));
    });
    slot.addEventListener("keydown", e => {
      const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
      if (mod && k === "s") { e.preventDefault(); save(id, rows); say("Saved in this browser. It also saves after every change."); return; }
      if (typing(e.target)) { if (e.key === "Escape") e.target.blur(); return; }
      if (mod && k === "z" && !e.shiftKey) { e.preventDefault(); undo(); return; }
      if (mod && (k === "y" || (k === "z" && e.shiftKey))) { e.preventDefault(); redo(); return; }
      if (mod && k === "a") { e.preventDefault(); sel = new Set(rows.map((_, i) => i)); draw(); wrapEl.focus({ preventScroll: true }); say(`Selected ${rows.length} calls.`); return; }
      if ((e.key === "Delete" || e.key === "Backspace") && sel.size) { e.preventDefault(); const n = sel.size; change(() => { rows = rows.filter((_, i) => !sel.has(i)); sel = new Set(); }); say(`Removed ${n}. Ctrl+Z brings ${n > 1 ? "them" : "it"} back.`); return; }
      if (e.key === "Escape") { sel = new Set(); draw(); }
    });
    slot.addEventListener("copy", e => {
      if (typing(e.target) || !sel.size) return;
      const idx = [...sel].sort((a, b) => a - b);
      clip = idx.map(i => ({ ...rows[i] }));
      e.clipboardData.setData("text/plain", idx.map(i => line(rows[i])).join("\n")); e.preventDefault();
      say(`Copied ${idx.length} call${idx.length > 1 ? "s" : ""}.`);
    });
    slot.addEventListener("paste", e => {
      if (typing(e.target)) return;
      const txt = e.clipboardData && e.clipboardData.getData("text/plain");
      if (txt && pasteText(txt)) { e.preventDefault(); return; }
      if (clip.length) { e.preventDefault(); pasteText(clip.map(line).join("\n")); } else say("Nothing to paste. Copy rows first.");
    });
    slot.querySelector(".ep-add").addEventListener("click", () => { change(() => rows.push(blank())); body.querySelector("tr:last-child textarea").focus(); });
    undoB.addEventListener("click", undo);
    redoB.addEventListener("click", redo);
    slot.querySelector(".ep-keys").addEventListener("click", e => { const h = slot.querySelector(".sk-keyhelp"); h.hidden = !h.hidden; e.currentTarget.setAttribute("aria-expanded", String(!h.hidden)); e.currentTarget.textContent = h.hidden ? "Shortcuts" : "Hide shortcuts"; });
    slot.querySelector(".ep-md").addEventListener("click", () => {
      const r = rows.filter(filled);
      if (!r.length || !window.PadExport) { say("Write a call first."); return; }
      const c = window.PadExport.cell;
      const body = ["## Endpoints", "", "| Method | Path | What it does | Returns | Who can call |", "| --- | --- | --- | --- | --- |",
        ...r.map(x => `| ${c(x.m)} | ${x.p ? "`" + c(x.p).replace(/`/g, "") + "`" : ""} | ${c(x.w)} | ${c(x.c)} | ${c(x.a)} |`)].join("\n");
      window.PadExport.md(slot, "endpoints-" + id, "Endpoints", body);
    });
    slot.querySelector(".ep-png").addEventListener("click", () => { const r = rows.filter(filled); if (!r.length) { say("Write a call first."); return; } png(r, "endpoints-" + id); });
    draw();
    if (window.ResizeObserver) new ResizeObserver(() => body.querySelectorAll("textarea").forEach(fit)).observe(wrapEl);
  }

  /* Draw the rows as a small table and save it as a PNG, in the colours on screen. */
  function png(rows, name) {
    const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
    const mono = v("--mono") || "monospace", sans = v("--sans") || "sans-serif";
    const cols = [["Method", r => r.m], ["Path", r => r.p], ["What it does", r => r.w], ["Returns", r => r.c], ["Who can call", r => r.a]];
    const cv = document.createElement("canvas"), x = cv.getContext("2d"), S = 2, pad = 12, rh = 34;
    x.font = `13px ${mono}`;
    const wd = cols.map(([h, f]) => Math.min(380, Math.max(x.measureText(h).width, ...rows.map(r => x.measureText(f(r) || "").width)) + pad * 2));
    const W = wd.reduce((a, b) => a + b, 0) + 2, H = rh * (rows.length + 1) + 2;
    cv.width = W * S; cv.height = H * S; x.scale(S, S);
    x.fillStyle = getComputedStyle(document.body).backgroundColor; x.fillRect(0, 0, W, H);
    x.strokeStyle = v("--line-2") || "#999"; x.lineWidth = 1;
    let cx = 1;
    cols.forEach(([h, f], j) => {
      x.fillStyle = v("--ink-3") || "#666"; x.font = `600 12px ${sans}`; x.fillText(h, cx + pad, 22);
      rows.forEach((r, i) => {
        x.fillStyle = j === 0 ? (v("--def") || "#245") : (v("--ink") || "#111");
        x.font = `${j < 2 ? 600 : 400} 13px ${j < 2 ? mono : sans}`;
        let t = f(r) || "";
        while (t && x.measureText(t).width > wd[j] - pad * 2) t = t.slice(0, -1);
        x.fillText(t, cx + pad, rh * (i + 1) + 22);
      });
      cx += wd[j];
    });
    for (let i = 1; i <= rows.length; i++) { x.beginPath(); x.moveTo(1, rh * i + 0.5); x.lineTo(W - 1, rh * i + 0.5); x.stroke(); }
    x.strokeRect(0.5, 0.5, W - 1, H - 1);
    const a = document.createElement("a"); a.download = String(name).replace(/[^a-z0-9]+/gi, "-") + ".png"; a.href = cv.toDataURL("image/png"); a.click();
  }

  /* Words for key point matching, and checks with a question to think about. */
  function read(id) {
    const rows = load(id).filter(r => r.p);
    if (!rows.length) return null;
    const text = rows.map(r => `${r.m} ${r.p} ${r.w} ${r.c} ${r.a}`).join(" ");
    const path = r => r.p.split("?")[0];
    const verbs = rows.filter(r => /\/(get|create|add|update|edit|delete|remove|fetch|list)[a-z_-]*/i.test(path(r)));
    const lists = rows.filter(r => r.m === "GET" && !/\{[^}]+\}\/?$|\/:\w+\/?$|\/\d+\/?$/.test(path(r)));
    const unpaged = lists.filter(r => !/[?&](limit|after|before|cursor|page|offset|page_token|starting_after)=/i.test(r.p));
    const posts = rows.filter(r => r.m === "POST");
    const changingGets = rows.filter(r => r.m === "GET" && /\b(create|delete|remove|update|change|edit|add)\b/i.test(r.w));
    const noWho = rows.filter(r => !r.a.trim());
    const checks = [
      [!verbs.length, "Nouns in paths", verbs.length ? `${verbs[0].p} has a verb in the path. Which method already says that action?` : ""],
      [rows.every(r => /^\/v\d+\//i.test(r.p)), "A version", "Old apps keep calling your API for years. Where could a version number go in every path?"],
      [!lists.length || !unpaged.length, "Lists are paged", unpaged.length ? `${unpaged[0].p} could return millions of items. How does a client ask for the next page?` : ""],
      [!posts.length || posts.every(r => /201/.test(r.c)), "Create says created", "Which status code tells the client that something new now exists?"],
      [!changingGets.length, "GET only reads", changingGets.length ? `${changingGets[0].p} is a GET that changes data. Why is that risky, and which method fits?` : ""],
      [!noWho.length, "Access for every call", "Who may call each one? A public reader, any signed in user, or only the owner?"]
    ];
    return { text, checks, label: "Your endpoints" };
  }

  window.EndpointPad = { mount, read };
})();
