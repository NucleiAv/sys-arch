/* Code pad. A plain textarea that indents like a code editor, a language picker,
   and a checker that gives a verdict on code without running it.
   Shared by Boxes and Arrows and Prompt to Patch. Keep both copies the same. */
(function () {
  "use strict";
  const LANGS = [["graphql", "GraphQL"], ["sql", "SQL"], ["bash", "Bash, shell"], ["javascript", "JavaScript"], ["python", "Python"],
    ["yaml", "YAML"], ["json", "JSON"], ["http", "HTTP"], ["dockerfile", "Dockerfile"], ["hcl", "Terraform, HCL"], ["protobuf", "Protobuf"],
    ["ini", "INI, systemd"], ["text", "Plain text"]];
  const KEY = (document.body && document.body.dataset.codeKey) || (location.pathname.indexOf("/ai-cyber") >= 0 ? "aicyber.codelang.v1" : "sysarch.codelang.v1");
  const all = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const langOf = qid => all()[qid];
  const setLang = (qid, v) => { const a = all(); a[qid] = v; try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} };
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  /* Hints and labels may hold code in backticks. */
  const rich = s => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");

  /* The toolbar and the box. saved is the escaped answer already stored for this question. */
  function html(qid, lang, saved) {
    const l = langOf(qid) || lang || "text";
    return `<div class="cp-bar"><label class="cp-lbl">Language <select class="cp-lang" aria-label="Code language">${LANGS.map(([v, n]) => `<option value="${v}"${v === l ? " selected" : ""}>${n}</option>`).join("")}</select></label><span class="cp-help small muted">Enter keeps the indent. Tab indents, Shift+Tab outdents. Press Esc, then Tab, to leave the box.</span></div>
      <textarea class="cp-ta" rows="10" wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off" data-lang="${l}" placeholder="Write your code here. It saves in this browser." aria-label="Your code">${saved || ""}</textarea>`;
  }

  /* Python uses 4 spaces, the rest use 2. YAML and Python open a block after a colon. */
  const unitOf = l => " ".repeat(l === "python" ? 4 : 2);
  const OPEN = { "{": "}", "[": "]", "(": ")" };
  function attach(ta, sel, qid) {
    let leave = false;
    const lang = () => sel.value;
    /* insertText keeps the browser's own undo history. setRangeText is the fallback. */
    const put = (text, a, b) => {
      ta.focus();
      if (a != null) ta.setSelectionRange(a, b);
      if (!document.execCommand || !document.execCommand("insertText", false, text)) {
        ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, "end");
        ta.dispatchEvent(new Event("input", { bubbles: true }));
      }
    };
    const lineStart = i => ta.value.lastIndexOf("\n", i - 1) + 1;
    sel.addEventListener("change", () => { setLang(qid, lang()); ta.dataset.lang = lang(); ta.dispatchEvent(new Event("cp-lang", { bubbles: true })); });
    ta.addEventListener("keydown", e => {
      if (e.key === "Escape") { leave = true; return; }
      if (e.key === "Tab" && leave) { leave = false; return; }
      leave = false;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const v = ta.value, s = ta.selectionStart, en = ta.selectionEnd, u = unitOf(lang());
      if (e.key === "Tab") {
        e.preventDefault();
        if (s === en && !e.shiftKey) { put(u); return; }
        const a = lineStart(s), lines = v.slice(a, en).split("\n");
        const out = lines.map(l => e.shiftKey ? l.replace(new RegExp("^ {1," + u.length + "}"), "") : u + l).join("\n");
        put(out, a, en);
        ta.setSelectionRange(a, a + out.length);
        return;
      }
      if (e.key === "Enter" && s === en) {
        e.preventDefault();
        const a = lineStart(s), line = v.slice(a, s), ind = (line.match(/^[ \t]*/) || [""])[0];
        const last = line.trimEnd().slice(-1), next = v.charAt(s);
        const opens = OPEN[last] || (last === ":" && /^(yaml|python)$/.test(lang()));
        if (OPEN[last] && next === OPEN[last]) {
          put("\n" + ind + u + "\n" + ind);
          const c = s + 1 + ind.length + u.length;
          ta.setSelectionRange(c, c);
          return;
        }
        put("\n" + ind + (opens ? u : ""));
        return;
      }
      /* A closing bracket typed on an empty line moves back one level. */
      if ((e.key === "}" || e.key === "]" || e.key === ")") && s === en) {
        const before = v.slice(lineStart(s), s);
        if (before.length && /^ +$/.test(before)) {
          e.preventDefault();
          put(e.key, s - Math.min(u.length, before.length), s);
        }
      }
    });
  }

  /* Remove strings and comments so brackets inside them do not count. */
  function bare(code, lang) {
    let s = String(code);
    s = s.replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`/g, '""');
    if (/^(javascript|protobuf|hcl|graphql|json)$/.test(lang)) s = s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
    if (/^(python|bash|yaml|hcl|graphql|dockerfile|ini)$/.test(lang)) s = s.replace(/(^|\s)#[^\n]*/g, "$1");
    if (lang === "sql") s = s.replace(/--[^\n]*/g, "");
    return s;
  }
  function balanced(code, lang) {
    const st = [], pair = { ")": "(", "]": "[", "}": "{" };
    for (const ch of bare(code, lang)) {
      if (ch === "(" || ch === "[" || ch === "{") st.push(ch);
      else if (pair[ch]) { if (st.pop() !== pair[ch]) return false; }
    }
    return !st.length;
  }
  const BRACKETS = /^(graphql|javascript|json|sql|python|protobuf|hcl)$/;

  /* checks is a list of [label, patterns, hint, mode]. A check passes when any pattern matches,
     or, with mode "not", when none matches. Patterns are case insensitive regular expressions. */
  function run(code, checks, lang) {
    const out = [];
    const src = String(code || "");
    const test = p => { try { return new RegExp(p, "i").test(src); } catch (e) { return false; } };
    if (lang === "json") {
      let ok = true; try { JSON.parse(src); } catch (e) { ok = false; }
      out.push([ok, "Valid JSON", "JSON needs double quotes on keys and strings, no trailing commas and no comments."]);
    } else if (BRACKETS.test(lang)) {
      out.push([balanced(src, lang), "Brackets and braces are balanced", "An opening ( [ or { has no matching close, or a close has no opening."]);
    }
    (checks || []).forEach(c => {
      const pats = Array.isArray(c[1]) ? c[1] : [c[1]];
      const hit = pats.some(test);
      out.push([c[3] === "not" ? !hit : hit, c[0], c[2] || "", c[3] === "not"]);
    });
    return out;
  }
  function verdict(code, checks, lang) {
    if (!String(code || "").trim()) return `<p class="fb-line">Write your code first, then press <b>Check my answer</b>.</p>`;
    const res = run(code, checks, lang), miss = res.filter(r => !r[0]);
    const list = a => a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : a[0];
    const lower = m => m[1].charAt(0).toLowerCase() + m[1].slice(1);
    const lack = miss.filter(m => !m[3]).map(lower), wrong = miss.filter(m => m[3]).map(lower);
    const head = miss.length
      ? `<p class="cp-verdict bad"><b>Verdict. Not complete yet.</b>${lack.length ? ` Missing, ${rich(list(lack))}.` : ""}${wrong.length ? ` To fix, ${rich(list(wrong))}.` : ""} Open a hint for each cross.</p>`
      : `<p class="cp-verdict ok"><b>Verdict. Looks correct.</b> Your code has every part this task needs. It does not have to match the model answer word for word.</p>`;
    const items = res.map(r => r[0] ? `<li class="hit">${rich(r[1])}</li>`
      : `<li class="miss"><span>${rich(r[1])}</span> <button type="button" class="hint-btn" aria-expanded="false">Hint</button><span class="hint" hidden>${rich(r[2])}</span></li>`).join("");
    return `${head}<ul class="fb-list fb-grid">${items}</ul><p class="fb-note">The check reads your code for the parts the task needs. It does not run it, so a misspelt name can still slip through. Different code that does the same job passes too.</p>`;
  }

  /* ---------- Write boxes. Markdown style code with ` and ```, a toolbar and a preview ---------- */
  /* The answer stays plain text, so saved answers and the key word check work as before. */
  function render(text) {
    const out = [];
    let src = String(text || ""), re = /```[ \t]*([\w+-]*)[ \t]*\n([\s\S]*?)(?:\n?```|$)/g, last = 0, m;
    const para = t => t.split(/\n{2,}/).map(x => x.replace(/^\n+|\n+$/g, "")).filter(x => x.trim()).map(p => `<p>${inline(p).replace(/\n/g, "<br>")}</p>`).join("");
    while ((m = re.exec(src))) {
      out.push(para(src.slice(last, m.index)));
      out.push(`<pre class="code"><code>${esc(m[2])}</code></pre>`);
      last = re.lastIndex;
    }
    out.push(para(src.slice(last)));
    return out.join("") || '<p class="muted">Nothing to preview yet.</p>';
  }
  const inline = t => esc(t).replace(/`([^`\n]+)`/g, "<code>$1</code>");
  /* Inside an open ``` block, the box indents like the code pad. */
  const inFence = (v, i) => ((v.slice(0, i).match(/^```/gm) || []).length % 2) === 1;
  function md(ta) {
    if (ta.dataset.md) return;
    ta.dataset.md = "1";
    const bar = document.createElement("div");
    bar.className = "md-bar";
    bar.innerHTML = `<button type="button" class="md-btn" data-md="inline" title="Inline code, Ctrl+E"><code>\`</code> Code</button><button type="button" class="md-btn" data-md="block" title="Code block, Ctrl+Shift+E"><code>\`\`\`</code> Code block</button><button type="button" class="md-btn" data-md="prev" aria-pressed="false">Preview</button><span class="md-help small muted">Wrap code in \` for a word, or \`\`\` on its own lines for a block. Code is tinted as you type. Preview shows it formatted.</span>`;
    const prev = document.createElement("div");
    prev.className = "md-prev";
    prev.hidden = true;
    ta.parentNode.insertBefore(bar, ta);
    ta.parentNode.insertBefore(prev, ta.nextSibling);
    /* A textarea shows one font only, so code is marked by a layer behind it. The layer holds the
       same text in clear ink, with tinted marks under code. The textarea above it draws the letters. */
    const wrapEl = document.createElement("div");
    wrapEl.className = "md-wrap";
    ta.parentNode.insertBefore(wrapEl, ta);
    wrapEl.appendChild(ta);
    const hl = document.createElement("div");
    hl.className = "md-hl";
    hl.setAttribute("aria-hidden", "true");
    wrapEl.insertBefore(hl, ta);
    const marks = t => {
      const inl = x => esc(x).replace(/`[^`\n]+`/g, c => `<mark class="md-c">${c}</mark>`);
      let out = "", last = 0, m;
      const re = /```[\s\S]*?(```|$)/g;
      while ((m = re.exec(t))) {
        out += inl(t.slice(last, m.index)) + `<mark class="md-b">${esc(m[0])}</mark>`;
        last = re.lastIndex;
        if (re.lastIndex >= t.length) break;
      }
      return out + inl(t.slice(last)) + "\n";
    };
    const KEYS = ["fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "wordSpacing", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "tabSize"];
    const sync = () => {
      const cs = getComputedStyle(ta);
      KEYS.forEach(k => { hl.style[k] = cs[k]; });
      hl.style.top = cs.borderTopWidth;
      hl.style.left = cs.borderLeftWidth;
      hl.style.width = ta.clientWidth + "px";
      hl.style.height = ta.clientHeight + "px";
      hl.innerHTML = marks(ta.value);
      hl.scrollTop = ta.scrollTop;
    };
    ta.addEventListener("input", sync);
    ta.addEventListener("scroll", () => { hl.scrollTop = ta.scrollTop; });
    if (window.ResizeObserver) new ResizeObserver(sync).observe(ta);
    sync();
    const put = (text, a, b) => {
      ta.focus();
      if (a != null) ta.setSelectionRange(a, b);
      if (!document.execCommand || !document.execCommand("insertText", false, text)) {
        ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, "end");
        ta.dispatchEvent(new Event("input", { bubbles: true }));
      }
    };
    const wrapInline = () => {
      const s = ta.selectionStart, e = ta.selectionEnd, sel = ta.value.slice(s, e);
      put("`" + sel + "`");
      if (!sel) ta.setSelectionRange(s + 1, s + 1);
    };
    const wrapBlock = () => {
      const v = ta.value, s = ta.selectionStart, e = ta.selectionEnd, sel = v.slice(s, e);
      const pre = s > 0 && v.charAt(s - 1) !== "\n" ? "\n" : "";
      const post = e < v.length && v.charAt(e) !== "\n" ? "\n" : "";
      put(pre + "```\n" + (sel ? sel + (sel.endsWith("\n") ? "" : "\n") : "\n") + "```" + post);
      if (!sel) { const c = s + pre.length + 4; ta.setSelectionRange(c, c); }
    };
    const showPrev = on => {
      prev.hidden = !on; wrapEl.hidden = on;
      bar.querySelector('[data-md="prev"]').setAttribute("aria-pressed", String(on));
      bar.querySelector('[data-md="prev"]').textContent = on ? "Edit" : "Preview";
      if (on) prev.innerHTML = render(ta.value);
    };
    bar.addEventListener("click", e => {
      const b = e.target.closest("[data-md]"); if (!b) return;
      if (b.dataset.md === "prev") { showPrev(prev.hidden); return; }
      if (!prev.hidden) showPrev(false);
      b.dataset.md === "inline" ? wrapInline() : wrapBlock();
    });
    ta.addEventListener("keydown", e => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "e" || e.key === "E")) { e.preventDefault(); e.shiftKey ? wrapBlock() : wrapInline(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const v = ta.value, s = ta.selectionStart;
      if (!inFence(v, s)) return;
      const ls = v.lastIndexOf("\n", s - 1) + 1, line = v.slice(ls, s), ind = (line.match(/^ */) || [""])[0];
      if (e.key === "Tab" && !e.shiftKey && s === ta.selectionEnd) { e.preventDefault(); put("  "); }
      else if (e.key === "Enter" && s === ta.selectionEnd) {
        e.preventDefault();
        const last = line.trimEnd().slice(-1);
        put("\n" + ind + ("{[(:".includes(last) && last ? "  " : ""));
      }
    });
  }
  window.CodePad = { LANGS, html, attach, run, verdict, langOf, md, render };
})();
