/* Lesson pages. Question sets, embedded course pages, sidebar, done marks. */
(function () {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const store = window.AIC.store;
  const NOTES = "sysarch.notes.v1";
  const notes = {
    all() { try { return JSON.parse(localStorage.getItem(NOTES)) || {}; } catch (e) { return {}; } },
    get(k) { return this.all()[k] || ""; },
    set(k, v) { const a = this.all(); if (v) a[k] = v; else delete a[k]; try { localStorage.setItem(NOTES, JSON.stringify(a)); } catch (e) {} }
  };
  const TICK = '<span class="box"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13c2 1.4 3.7 3.2 5.2 5.4C11.6 12.6 15.4 7.4 21 3"/></svg>';
  const norm = s => String(s).toLowerCase().replace(/[^a-z0-9.]/g, "");
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  /* A typo, not a wrong idea. At most two letters added, removed or changed, on words of 4 letters or more. */
  function near(a, b) {
    if (a.length < 4 || Math.abs(a.length - b.length) > 2) return false;
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length] <= 2;
  }
  /* Shuffle so the right answer is never in the same place. Returns a new list of indexes. */
  /* Each written question names its practice tool in the content, tool: sketch, tables or endpoints.
     Design tasks default to a sketch. Everything else is written only. */
  const TOOL = { sketch: "system", tables: "data", endpoints: "api", sequence: "seq" };
  const SK = (it, qid) => TOOL[it.tool] || (it.tool !== "none" && it.tool !== "code" && /-task\./.test(qid) ? "system" : "");
  const mix = n => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- question sets ---------- */
  function renderSet(box) {
    const id = box.dataset.id;
    const src = $(`script[data-for="${id}"]`);
    if (!src) return;
    const items = JSON.parse(src.textContent);
    box.innerHTML = items.map((it, i) => {
      const qid = `${id}.${i}`;
      const num = `<span class="qn mono">${items.length > 1 ? "Q" + (i + 1) : "Q"}</span>`;
      const info = it.info ? `<div class="qinfo">${it.info}</div>` : "";
      if (it.type === "mcq") {
        return `<div class="q mcq" data-q="${qid}">${num}<p class="qq">${it.q}</p>${info}
          <div class="opts">${mix(it.opts.length).map(j => `<button type="button" data-j="${j}">${it.opts[j]}</button>`).join("")}</div>
          <div class="why">${it.why || ""}</div></div>`;
      }
      if (it.type === "sort") {
        return `<div class="q sort" data-q="${qid}">${num}<p class="qq">${it.q}</p>${info}
          <div class="rows">${mix(it.rows.length).map(j => `<label class="srow"><span>${it.rows[j][0]}</span><select data-j="${j}"><option value="">Choose</option>${mix(it.opts.length).map(o => `<option>${it.opts[o]}</option>`).join("")}</select><i class="mark" aria-hidden="true"></i></label>`).join("")}</div>
          <button type="button" class="btn btn-quiet btn-sm check-btn">Check my answers</button><div class="why">${it.why || ""}</div></div>`;
      }
      if (it.type === "num") {
        return `<div class="q num" data-q="${qid}">${num}<p class="qq">${it.q}</p>${info}
          <div class="numrow"><input type="text" inputmode="decimal" aria-label="Your answer" value="${(notes.get(qid) || "").replace(/"/g, "&quot;")}"><span class="mono">${it.unit || ""}</span>
          <button type="button" class="btn btn-quiet btn-sm check-btn">Check</button><span class="res" aria-live="polite"></span></div>
          <div class="why">${it.why || ""}</div></div>`;
      }
      if (it.type === "fill") {
        const parts = String(it.q).split("____");
        return `<div class="q fill" data-q="${qid}">${num}<p class="qq">${parts[0]}<input type="text" class="blank" aria-label="Fill the blank" autocomplete="off" spellcheck="false">${parts.slice(1).join("____")}</p>${info}
          <div class="row"><button type="button" class="btn btn-quiet btn-sm check-btn">Check</button><button type="button" class="btn btn-quiet btn-sm show-btn">Show answer</button><span class="res" aria-live="polite"></span></div>
          <div class="why">${it.why || ""}</div></div>`;
      }
      /* iv and open. Tabs keep the card the same size. Write, Sketch for system design
         questions, and Feedback, which also holds the model answer behind a show and hide button. */
      const iv = it.type === "iv", sk = SK(it, qid);
      /* Open questions get their own Feedback tab beside the model answer when there is something to check. */
      const chk = !iv && ((it.keys && it.keys.length) || sk || (it.tool === "code" && it.checks));
      const saved = (notes.get(qid) || "").replace(/</g, "&lt;");
      const fbName = iv ? "Feedback" : "Model answer";
      /* Questions that ask for code get a code pad in place of the plain box. It saves to the
         same place as the plain box, so an answer written before keeps showing. */
      const code = it.tool === "code" && !!window.CodePad;
      const ansPane = code
        ? `<div class="qt-pane cp" data-p="ans">${window.CodePad.html(qid, it.lang, saved)}</div>`
        : `<div class="qt-pane" data-p="ans"><textarea rows="${iv ? 6 : 5}" placeholder="${iv ? "Answer as if you were in the interview." : "Write your answer here."} It saves in this browser." aria-label="Your answer">${saved}</textarea></div>`;
      return `<div class="q open${iv ? " iv" : ""}${code ? " is-code" : ""}" data-q="${qid}" data-work="ans"${sk ? ` data-sk="${sk}"` : ""}>${num}<p class="qq">${it.q}</p>${info}
        <div class="qt-tabs" role="tablist" aria-label="Answer, sketch and feedback">
          <button type="button" role="tab" data-t="ans" aria-selected="true">${code ? "Code" : "Write"}</button>${sk ? '<button type="button" role="tab" data-t="sk" aria-selected="false">' + ({ api: "Endpoints", data: "Tables", seq: "Sequence" }[sk] || "Sketch") + '</button>' : ""}${chk ? '<button type="button" role="tab" data-t="chk" aria-selected="false">Feedback</button>' : ""}<button type="button" role="tab" data-t="fb" aria-selected="false">${fbName}</button>
        </div>
        ${ansPane}
        ${sk ? '<div class="qt-pane sk-slot" data-p="sk"></div>' : ""}
        ${chk ? `<div class="qt-pane qt-fb" data-p="chk" aria-live="polite"><div class="fbk"><p class="fb-empty">Write an answer${sk ? " or use the " + ({ api: "Endpoints", data: "Tables", seq: "Sequence" }[sk] || "Sketch") + " tab" : ""}, then press <b>Check my answer</b>.</p></div></div>` : ""}
        <div class="qt-pane qt-fb" data-p="fb" aria-live="polite">
          ${iv ? '<div class="fbk"><p class="fb-empty">Write an answer or sketch, then press <b>Check my answer</b>.</p></div>' : ""}
          <div class="model-gate"><button type="button" class="btn btn-quiet btn-sm show-model" aria-expanded="false">Show the model answer</button><span class="small muted">${iv ? "Try the hints first. Answers stick better when you find them yourself." : "Write your own answer first, then compare."}</span></div>
          <div class="model">${iv ? '<span class="k mono">A strong answer</span>' : ""}${it.a || ""}${it.fb ? `<div class="fb-more"><span class="k mono">What makes it great</span>${it.fb}</div>` : ""}</div>
        </div>
        <div class="row qt-row">${iv || chk ? '<button type="button" class="btn btn-primary btn-sm reveal">Check my answer</button>' : ""}<span class="saved mono"></span></div></div>`;
    }).join("");

    $$(".q", box).forEach((q, i) => {
      const it = items[i], qid = q.dataset.q;
      if (it.type === "mcq") {
        q.addEventListener("click", e => {
          const b = e.target.closest("button"); if (!b || q.classList.contains("done")) return;
          q.classList.add("done");
          const ok = +b.dataset.j === it.a;
          $$("button", q).forEach(x => { if (+x.dataset.j === it.a) x.classList.add("right"); });
          if (!ok) b.classList.add("wrong");
          $(".why", q).insertAdjacentHTML("afterbegin", `<b>${ok ? "Correct." : "Not quite."}</b> `);
          store.set("q." + qid, ok ? 1 : 0);
          mark(box, qid, ok);
        });
      } else if (it.type === "sort") {
        $(".check-btn", q).addEventListener("click", () => {
          let good = 0;
          $$("select", q).forEach(s => {
            const want = it.rows[+s.dataset.j][1];
            const ok = s.value === want;
            if (ok) good++;
            s.closest(".srow").classList.toggle("right", ok);
            s.closest(".srow").classList.toggle("wrong", !ok);
            s.closest(".srow").querySelector(".mark").textContent = ok ? "" : want;
          });
          q.classList.add("done");
          const w = $(".why", q);
          w.querySelector(".tally") ? w.querySelector(".tally").remove() : null;
          w.insertAdjacentHTML("afterbegin", `<b class="tally">${good} of ${it.rows.length} right. </b>`);
          mark(box, qid, good === it.rows.length);
        });
      } else if (it.type === "num") {
        const inp = $("input", q);
        const check = () => {
          const v = parseFloat(String(inp.value).replace(/[, $%]/g, ""));
          const tol = it.tol != null ? it.tol : Math.abs(it.a) * 0.01;
          const ok = !isNaN(v) && Math.abs(v - it.a) <= tol;
          notes.set(qid, inp.value);
          $(".res", q).textContent = ok ? "Correct" : "Not yet. Try again or read the working below";
          $(".res", q).className = "res " + (ok ? "good" : "bad");
          q.classList.add("done");
          if (!isNaN(v)) mark(box, qid, ok);
        };
        $(".check-btn", q).addEventListener("click", check);
        inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); check(); } });
      } else if (it.type === "fill") {
        const inp = $("input", q), res = $(".res", q);
        const ok = v => it.a.some(x => norm(x) === norm(v));
        const check = () => {
          if (!inp.value.trim()) { res.textContent = "Type an answer first"; res.className = "res bad"; return; }
          const good = ok(inp.value);
          inp.classList.toggle("right", good); inp.classList.toggle("wrong", !good);
          const peeked = box.__shown && box.__shown[qid];
          const close = !good && it.a.some(x => near(norm(x), norm(inp.value)));
          res.textContent = good ? (peeked ? "Correct. It still counts as shown in the score, because you opened the answer" : "Correct") : close ? "Very close. Check the spelling, a letter or two is off" : "Not yet. Try again, or show the answer";
          res.className = "res " + (good ? "good" : "bad");
          if (good) { q.classList.add("done"); store.set("q." + qid, 1); }
          mark(box, qid, good);
        };
        $(".check-btn", q).addEventListener("click", check);
        inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); check(); } });
        let mine = "";
        $(".show-btn", q).addEventListener("click", e => {
          const b = e.currentTarget;
          if (!inp.classList.contains("shown")) {
            mine = inp.value; inp.value = it.a[0]; inp.classList.add("shown");
            /* Say the answer in words too, above the reason, so it stays visible if the box is edited. */
            if (!$(".ans-line", q)) {
              const more = it.a.slice(1).filter(x => norm(x) !== norm(it.a[0]));
              $(".why", q).insertAdjacentHTML("afterbegin", `<p class="ans-line"><b>The answer is</b> <code>${esc(it.a[0])}</code>.${more.length ? ` Also accepted, ${more.map(x => `<code>${esc(x)}</code>`).join(", ")}.` : ""}</p>`);
            }
            res.textContent = "The answer is filled in. Read why below"; res.className = "res"; q.classList.add("done"); mark(box, qid, false, true);
            b.textContent = "Hide answer";
          } else {
            inp.value = mine; inp.classList.remove("shown", "right", "wrong");
            res.textContent = "Answer hidden. This one still counts as shown."; res.className = "res"; q.classList.remove("done");
            b.textContent = "Show answer";
          }
        });
      } else {
        const iv = it.type === "iv";
        const ta = $("textarea", q), sv = $(".saved", q), fbk = $(".fbk", q), gate = $(".show-model", q);
        if (ta.classList.contains("cp-ta")) { window.CodePad.attach(ta, $(".cp-lang", q), qid); ta.addEventListener("cp-lang", () => { if (q.classList.contains("fb-open")) check(); }); }
        else if (window.CodePad && window.CodePad.md) window.CodePad.md(ta);
        const view = t => {
          q.dataset.work = t;
          $$(".qt-tabs [data-t]", q).forEach(b => b.setAttribute("aria-selected", String(b.dataset.t === t)));
          const redo = () => { if (q.classList.contains("fb-open")) check(); };
          if (t === "sk" && q.dataset.sk === "api" && window.EndpointPad) window.EndpointPad.mount($(".sk-slot", q), qid, redo);
          else if (t === "sk" && q.dataset.sk === "seq" && window.SequencePad) window.SequencePad.mount($(".sk-slot", q), qid, redo, it.steps);
          else if (t === "sk" && window.SketchPad) window.SketchPad.mount($(".sk-slot", q), qid, redo, q.dataset.sk);
        };
        const check = () => {
          if (!fbk) return;
          const pads = { api: window.EndpointPad, seq: window.SequencePad };
          const sketch = !q.dataset.sk ? null : pads[q.dataset.sk] ? pads[q.dataset.sk].read(qid, it.steps) : (window.SketchPad ? window.SketchPad.read(qid, null, q.dataset.sk) : null);
          /* Code gets a verdict from its own checks, so different but correct code still passes. */
          fbk.innerHTML = ta.classList.contains("cp-ta") && it.checks
            ? window.CodePad.verdict(ta.value, it.checks, $(".cp-lang", q).value)
            : feedback(ta.value + " " + (sketch ? sketch.text : ""), it.keys || [], sketch);
          if (qid.startsWith("bank-") && ta.value.trim().split(/\s+/).length >= 4) store.set("ivfb." + qid, 1);
          q.classList.add("fb-open");
        };
        const fbTab = iv ? "fb" : "chk";
        let t;
        ta.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { notes.set(qid, ta.classList.contains("cp-ta") ? ta.value.replace(/s+$/, "") : ta.value.trim()); sv.textContent = "saved"; if (fbk && q.classList.contains("fb-open")) check(); }, 400); });
        $$(".qt-tabs [data-t]", q).forEach(b => b.addEventListener("click", () => { if (b.dataset.t === fbTab) check(); view(b.dataset.t); }));
        if (fbk) $(".reveal", q).addEventListener("click", () => { check(); view(fbTab); });
        gate.addEventListener("click", () => {
          const open = !q.classList.contains("shown");
          q.classList.toggle("shown", open);
          gate.textContent = open ? "Hide the model answer" : "Show the model answer";
          gate.setAttribute("aria-expanded", String(open));
        });
        q.addEventListener("click", e => {
          const h = e.target.closest(".hint-btn"); if (!h) return;
          const tip = h.nextElementSibling, open = tip.hidden;
          tip.hidden = !open;
          h.textContent = open ? "Hide hint" : "Hint";
          h.setAttribute("aria-expanded", String(open));
        });
      }
    });
  }
  /* Feedback on a written answer. Each key point lists words that show you covered it. */
  function feedback(text, keys, sketch) {
    const t = " " + String(text).toLowerCase().replace(/[^a-z0-9%.]+/g, " ") + " ";
    const words = t.trim().split(/\s+/).filter(Boolean).length;
    if (!keys.length && !sketch) return `<p class="fb-line">Draw or write something first, then check again.</p>`;
    const nk = w => String(w).toLowerCase().replace(/[^a-z0-9%.]+/g, " ").trim();
    const hit = keys.map(k => k[1].map(nk).filter(Boolean).some(w => t.includes(" " + w) || t.includes(w + " ") || (w.length > 4 && t.includes(w))));
    const n = hit.filter(Boolean).length, f = n / keys.length;
    const line = words < 4 ? "Write a few lines or sketch first. The hints say what to think about."
      : f === 1 ? "Every key point covered. Compare with the model answer for order and wording."
      : f >= 0.6 ? "Good. Open a hint for each missing point, then add it in your own words."
      : f >= 0.3 ? "A fair start. Open one hint at a time and reread that part of the lesson."
      : "Not there yet. Use the hints and the lesson links, then try again.";
    const item = (k, i) => hit[i]
      ? `<li class="hit">${k[0]}</li>`
      : `<li class="miss"><span>Point ${i + 1} is missing</span> <button type="button" class="hint-btn" aria-expanded="false">Hint</button><span class="hint" hidden>${k[0]}.${k[2] ? ` <a href="${k[2]}">Read it in the lesson</a>` : ""}</span></li>`;
    let sk = "";
    if (sketch && sketch.checks.length) {
      const bad = sketch.checks.filter(c => !c[0]);
      /* Show every check, the ones that pass with a tick, and the ones that do not with a hint. */
      const all = `<ul class="fb-list fb-grid">${sketch.checks.map(c => c[0]
        ? `<li class="hit">${c[1]}</li>`
        : `<li class="miss"><span>${c[1]}</span> <button type="button" class="hint-btn" aria-expanded="false">Hint</button><span class="hint" hidden>${c[2]}</span></li>`).join("")}</ul>`;
      const onlyBad = bad.length ? `<ul class="fb-list fb-grid">${bad.map(c => `<li class="miss"><span>${c[1]}</span> <button type="button" class="hint-btn" aria-expanded="false">Hint</button><span class="hint" hidden>${c[2]}</span></li>`).join("")}</ul>` : "";
      sk = sketch.html
        ? `<div class="fb-sub fb-seq">${sketch.html}${onlyBad}</div>`
        : `<p class="fb-sub"><b>${sketch.label || "Your sketch"}.</b> ${bad.length ? `${sketch.checks.length - bad.length} of ${sketch.checks.length} checks pass. A tick means the check passes. Open a hint for each cross.` : "Every check passes. Its words count toward the key points above."}</p>${all}
          <p class="fb-note">These checks look at the shape of your ${sketch.label === "Your endpoints" ? "endpoints" : "drawing"}, not whether it answers this question. The model answer shows a full design.</p>`;
    }
    const head = keys.length ? `<p class="fb-line"><b>${n} of ${keys.length} key points.</b> ${line}</p><ul class="fb-list fb-grid">${keys.map(item).join("")}</ul>` : "";
    return `${head}${sk}
      <p class="fb-note">A key word check, so it can miss a point you made in other words. It updates as you edit${sketch ? " or draw" : ""}.</p>`;
  }
  /* Score every question that has a right answer. Your last try on each one counts.
     Showing the answer counts as a miss, so you cannot check it in afterwards. */
  function mark(box, qid, ok, shown) {
    const res = box.__res || (box.__res = {}), gave = box.__shown || (box.__shown = {});
    if (shown) gave[qid] = 1;
    res[qid] = gave[qid] ? false : ok;
    score(box);
  }
  function score(box) {
    const qs = $$(".q.mcq, .q.fill, .q.num, .q.sort", box);
    if (qs.length < 2) return;
    const res = box.__res || {};
    if (!qs.every(q => q.dataset.q in res)) return;
    const right = qs.filter(q => res[q.dataset.q]).length;
    let s = $(".qscore", box);
    if (!s) { s = document.createElement("p"); s.className = "qscore"; box.appendChild(s); }
    s.classList.toggle("all", right === qs.length);
    /* Say which questions cost points and why, so a "Correct" on screen never hides a miss. */
    const gave = box.__shown || {}, nm = q => $(".qn", q).textContent.trim();
    const list = a => a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : a[0];
    const shown = qs.filter(q => gave[q.dataset.q]).map(nm);
    const wrong = qs.filter(q => !res[q.dataset.q] && !gave[q.dataset.q]).map(nm);
    const why = (wrong.length ? ` Not right yet, ${list(wrong)}.` : "") + (shown.length ? ` You opened the answer for ${list(shown)}, so ${shown.length > 1 ? "they count" : "it counts"} as missed even after a correct check.` : "");
    s.innerHTML = `<b>${right} of ${qs.length}</b> right.${right === qs.length ? " Well done. Mark the page done at the bottom." : why + " Read the explanations, then press Try the quiz again."}${openNote(box)}${right === qs.length ? "" : ' <button type="button" class="btn btn-quiet btn-sm q-again">Try the quiz again</button>'}`;
    const again = $(".q-again", s);
    if (again) again.addEventListener("click", () => {
      /* Only quiz state resets. Written answers and sketches live in saved notes and stay. */
      box.__res = {}; box.__shown = {};
      renderSet(box);
      box.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }
  /* Written questions have no single right answer, so the score leaves them out and says where to check them. */
  function openNote(box) {
    const open = $$(".q.open", box).filter(q => $(".fbk", q)).map(q => $(".qn", q).textContent.trim());
    if (!open.length) return "";
    const many = open.length > 1;
    return ` <span class="muted">${open.join(" and ")} ${many ? "are written questions, so they are" : "is a written question, so it is"} not in this score. Check ${many ? "them" : "it"} in the Feedback tab.</span>`;
  }

  /* ---------- sidebar and done marks ---------- */
  function initSide() {
    const btn = $(".side-btn"), nav = $("#side-nav"), side = $(".side");
    if (btn && nav) btn.addEventListener("click", () => { const o = nav.classList.toggle("open"); btn.setAttribute("aria-expanded", o); });
    $$("[data-done]").forEach(a => { if (store.get(a.dataset.done)) a.classList.add("is-done"); });
    /* bring the current group into view inside the sidebar */
    const cur = $(".side .side-mod.cur") || $(".side [aria-current='page']");
    if (cur && side && window.innerWidth > 1000) side.scrollTop = Math.max(0, cur.offsetTop - 90);
    /* highlight the part of the page you are reading */
    const links = $$(".side-mod.cur a[href^='#']");
    if (links.length && "IntersectionObserver" in window) {
      const map = new Map(links.map(l => [l.getAttribute("href").slice(1), l]));
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (!e.isIntersecting) return;
        links.forEach(l => l.classList.remove("spy"));
        const l = map.get(e.target.id); if (l) l.classList.add("spy");
      }), { rootMargin: "-20% 0px -70% 0px" });
      map.forEach((l, id) => { const t = document.getElementById(id); if (t) io.observe(t); });
      links.forEach(l => l.addEventListener("click", () => { if (nav) nav.classList.remove("open"); }));
    }
    /* left and right arrow keys move between pages */
    document.addEventListener("keydown", e => {
      if (e.target.closest("input, textarea, select, [contenteditable], .scene, .sk-slot") || e.altKey || e.ctrlKey || e.metaKey) return;
      const pg = e.key === "ArrowRight" ? $(".pager .next") : e.key === "ArrowLeft" ? $(".pager .prev") : null;
      if (pg && pg.href) location.href = pg.href;
    });
    $$("input[data-id]").forEach(i => {
      i.checked = store.get(i.dataset.id);
      i.addEventListener("change", () => {
        store.set(i.dataset.id, i.checked);
        $$(`[data-done="${i.dataset.id}"]`).forEach(a => a.classList.toggle("is-done", i.checked));
      });
    });
  }

  window.AIC.renderSet = renderSet;
  document.addEventListener("DOMContentLoaded", () => {
    $$(".qset").forEach(renderSet);
    if (window.AIC.enhanceAll) window.AIC.enhanceAll(document);
    initSide();
  });
})();
