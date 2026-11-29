/* Endpoints pad. For "design the API" questions, write one row per call.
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
    let rows = load(id);
    while (rows.length < 3) rows.push(blank());
    let tm;
    const persist = () => { save(id, rows); clearTimeout(tm); if (onChange) tm = setTimeout(onChange, 300); };
    slot.innerHTML = `
      <p class="ep-intro small muted"><b>Endpoints.</b> Write the list of requests an app can send to your server, one row per request. One row per call. Example, <code>POST</code> <code>/v1/posts</code>, creates a post, <code>201</code>, signed in users. Use <code>{id}</code> for ids and add paging to lists.</p>
      <div class="ep-wrap"><table class="ep">
        <thead><tr><th>Method</th><th>Path</th><th>What it does</th><th>Returns</th><th>Who can call</th><th><span class="sr-only">Remove</span></th></tr></thead>
        <tbody></tbody>
      </table></div>
      <div class="ep-bar"><button type="button" class="ep-add">Add a call</button></div>`;
    const body = slot.querySelector("tbody");
    const draw = () => {
      body.innerHTML = rows.map((r, i) => `<tr data-i="${i}">
        <td data-h="Method"><select data-f="m" aria-label="Method of call ${i + 1}">${METHODS.map(m => `<option${m === r.m ? " selected" : ""}>${m}</option>`).join("")}</select></td>
        <td data-h="Path"><input data-f="p" value="${esc(r.p)}" placeholder="/v1/things" aria-label="Path of call ${i + 1}" spellcheck="false" autocomplete="off"></td>
        <td data-h="What it does"><input data-f="w" value="${esc(r.w)}" placeholder="what it does" aria-label="What call ${i + 1} does"></td>
        <td data-h="Returns"><input data-f="c" value="${esc(r.c)}" placeholder="200, 404" aria-label="Status codes of call ${i + 1}" spellcheck="false"></td>
        <td data-h="Who can call"><input data-f="a" value="${esc(r.a)}" placeholder="anyone, owner" aria-label="Who can call ${i + 1}"></td>
        <td><button type="button" class="ep-del" aria-label="Remove call ${i + 1}">&#215;</button></td></tr>`).join("");
    };
    body.addEventListener("input", e => { const f = e.target.dataset.f; if (!f) return; rows[+e.target.closest("tr").dataset.i][f] = e.target.value; persist(); });
    body.addEventListener("click", e => { const b = e.target.closest(".ep-del"); if (!b) return; rows.splice(+b.closest("tr").dataset.i, 1); if (!rows.length) rows.push(blank()); persist(); draw(); });
    slot.querySelector(".ep-add").addEventListener("click", () => { rows.push(blank()); draw(); body.querySelector("tr:last-child input").focus(); });
    draw();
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
