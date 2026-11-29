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
  /* Shuffle so the right answer is never in the same place. Returns a new list of indexes. */
  const SK = (it, qid) => !!(window.SketchPad && window.SketchPad.wants(it.q, qid));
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
      /* iv and open. Tabs for the answer, an optional sketch, and feedback.
         On wide cards the feedback sits beside the answer, on narrow ones it is a tab. */
      const iv = it.type === "iv", sk = SK(it, qid);
      const saved = (notes.get(qid) || "").replace(/</g, "&lt;");
      return `<div class="q open${iv ? " iv" : ""}" data-q="${qid}" data-work="ans" data-view="ans">${num}<p class="qq">${it.q}</p>${info}
        <div class="qt-tabs" role="tablist" aria-label="Answer tools">
          <button type="button" role="tab" data-t="ans" aria-selected="true">Your answer</button>${sk ? '<button type="button" role="tab" data-t="sk" aria-selected="false">Sketch</button>' : ""}<button type="button" role="tab" data-t="fb" aria-selected="false" class="qt-fbtab" disabled>${iv ? "Feedback" : "Compare"}</button>
        </div>
        <div class="qt-body">
          <div class="qt-work">
            <div class="qt-pane" data-p="ans"><textarea rows="${iv ? 6 : 5}" placeholder="${iv ? "Answer as if you were in the interview." : "Write your answer here."} It saves in this browser." aria-label="Your answer">${saved}</textarea></div>
            ${sk ? '<div class="qt-pane sk-slot" data-p="sk"></div>' : ""}
          </div>
          <div class="qt-fb" aria-live="polite">
            ${iv ? '<div class="fbk"></div>' : ""}
            <div class="model-gate"><p class="small muted">${iv ? "Try to fix the missing points yourself first, using the hints and the lesson. Reading a model answer too early makes it stick less." : "Compare only after you have written your own answer."}</p><button type="button" class="btn btn-quiet btn-sm show-model">Show the model answer</button></div>
            <div class="model">${iv ? '<span class="k mono">A strong answer</span>' : ""}${it.a || ""}${it.fb ? `<div class="fb-more"><span class="k mono">What makes it great</span>${it.fb}</div>` : ""}</div>
          </div>
        </div>
        <div class="row"><button type="button" class="btn btn-primary btn-sm reveal">${iv ? "Check my answer" : "Compare with a model answer"}</button><span class="saved mono"></span></div></div>`;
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
        $(".check-btn", q).addEventListener("click", () => {
          const v = parseFloat(String(inp.value).replace(/[, $%]/g, ""));
          const tol = it.tol != null ? it.tol : Math.abs(it.a) * 0.01;
          const ok = !isNaN(v) && Math.abs(v - it.a) <= tol;
          notes.set(qid, inp.value);
          $(".res", q).textContent = ok ? "Correct" : "Not yet. Try again or read the working below";
          $(".res", q).className = "res " + (ok ? "good" : "bad");
          q.classList.add("done");
          if (!isNaN(v)) mark(box, qid, ok);
        });
      } else if (it.type === "fill") {
        const inp = $("input", q), res = $(".res", q);
        const ok = v => it.a.some(x => norm(x) === norm(v));
        const check = () => {
          if (!inp.value.trim()) { res.textContent = "Type an answer first"; res.className = "res bad"; return; }
          const good = ok(inp.value);
          inp.classList.toggle("right", good); inp.classList.toggle("wrong", !good);
          res.textContent = good ? "Correct" : "Not yet. Try again, or show the answer";
          res.className = "res " + (good ? "good" : "bad");
          if (good) { q.classList.add("done"); store.set("q." + qid, 1); }
          mark(box, qid, good);
        };
        $(".check-btn", q).addEventListener("click", check);
        inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); check(); } });
        $(".show-btn", q).addEventListener("click", () => { inp.value = it.a[0]; inp.classList.add("shown"); res.textContent = "The answer is filled in. Read why below"; res.className = "res"; q.classList.add("done"); mark(box, qid, false, true); });
      } else {
        const iv = it.type === "iv";
        const ta = $("textarea", q), sv = $(".saved", q), fbk = $(".fbk", q), fbtab = $(".qt-fbtab", q);
        const view = t => {
          q.dataset.view = t;
          if (t !== "fb") q.dataset.work = t;
          const side = t === "fb" && getComputedStyle(fbtab).display === "none";
          $$(".qt-tabs [data-t]", q).forEach(b => b.setAttribute("aria-selected", String(side ? b.dataset.t === q.dataset.work : b.dataset.t === t)));
          if (t === "sk" && window.SketchPad) window.SketchPad.mount($(".sk-slot", q), qid, () => { if (q.classList.contains("fb-open")) check(false); });
        };
        const check = jump => {
          if (iv) {
            const sketch = window.SketchPad ? window.SketchPad.read(qid, it.q) : null;
            fbk.innerHTML = feedback(ta.value + " " + (sketch ? sketch.text : ""), it.keys || [], sketch);
            if (qid.startsWith("bank-") && ta.value.trim().split(/\s+/).length >= 4) store.set("ivfb." + qid, 1);
          }
          q.classList.add("fb-open");
          fbtab.disabled = false;
          if (jump) view("fb");
        };
        let t;
        ta.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { notes.set(qid, ta.value.trim()); sv.textContent = "saved"; if (iv && q.classList.contains("fb-open")) check(false); }, 400); });
        $$(".qt-tabs [data-t]", q).forEach(b => b.addEventListener("click", () => view(b.dataset.t)));
        $(".reveal", q).addEventListener("click", () => check(true));
        $(".show-model", q).addEventListener("click", e => { q.classList.add("shown"); e.target.closest(".model-gate").hidden = true; });
        q.addEventListener("click", e => {
          const h = e.target.closest(".hint-btn"); if (!h) return;
          h.hidden = true; h.nextElementSibling.hidden = false;
        });
      }
    });
  }
  /* Feedback on a written answer. Each key point lists words that show you covered it. */
  function feedback(text, keys, sketch) {
    const t = " " + String(text).toLowerCase().replace(/[^a-z0-9%.]+/g, " ") + " ";
    const words = t.trim().split(/\s+/).filter(Boolean).length;
    if (!keys.length) return "";
    const nk = w => String(w).toLowerCase().replace(/[^a-z0-9%.]+/g, " ").trim();
    const hit = keys.map(k => k[1].map(nk).filter(Boolean).some(w => t.includes(" " + w) || t.includes(w + " ") || (w.length > 4 && t.includes(w))));
    const n = hit.filter(Boolean).length, f = n / keys.length;
    const line = words < 4 ? "You have not written much yet. Try first, even three lines or a sketch. The hints below say what to think about."
      : f === 1 ? "Excellent. You covered every key point. Compare with the model answer for order and wording."
      : f >= 0.6 ? "Good answer. Use the hints for the missing points, then add them in your own words."
      : f >= 0.3 ? "A fair start. Open one hint at a time, reread that part of the lesson, then improve your answer."
      : "Not there yet. That is fine. Use the hints and the links to the lesson, then try again before you look at any model answer.";
    const item = (k, i) => hit[i]
      ? `<li class="hit">${k[0]}</li>`
      : `<li class="miss"><span>Point ${i + 1} is not in your answer yet.</span> <button type="button" class="hint-btn">Hint</button><span class="hint" hidden>${k[0]}.${k[2] ? ` <a href="${k[2]}">Read it in the lesson</a>` : ""}</span></li>`;
    let sk = "";
    if (sketch && sketch.checks.length) {
      sk = `<p class="fb-sub"><b>Your sketch.</b> ${sketch.checks.filter(c => c[0]).length} of ${sketch.checks.length} checks pass. Box and arrow names count toward the key points too.</p>
        <ul class="fb-list">${sketch.checks.map(c => `<li class="${c[0] ? "hit" : "miss"}">${c[1]}</li>`).join("")}</ul>`;
    }
    return `<p class="fb-line"><b>${n} of ${keys.length} key points.</b> ${line}</p><ul class="fb-list">${keys.map(item).join("")}</ul>${sk}
      <p class="small muted">This check looks for key words, so it can miss a point you made in other words. Use it as a guide, not a grade. It updates as you edit.</p>`;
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
    s.innerHTML = `<b>${right} of ${qs.length}</b> right. ${right === qs.length ? "Well done. Mark the page done at the bottom." : "Read the explanations above, then go back to the part you missed."}`;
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
