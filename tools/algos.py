"""Step traces for the Algorithms explorer.

Each demo runs the real algorithm on a small input and records frames.
build.py calls DEMOS[name]() and writes the frames into algo-data.js,
so every animation matches what the code really does.

Frame keys
  t   short step title          d  one or two plain sentences
  s   list of [name, value]     v  view, one of arr, grid, graph, buckets
  arr     a values, c {index: kind}, p {pointer name: index}, r [[lo, hi, kind, label]],
          bars true for bar heights, x2 {l label, a values, c {}} second row
  grid    g rows of cells, rl row labels, cl column labels, c [[r, c, kind]]
  graph   n [[id, label, x, y]], e [[a, b, label, directed]], nc {id: kind},
          ec [[a, b, kind]], nl {id: small label}, x2 optional row
  buckets b [[label, [items]]], c {"i": kind, "i.j": kind}
Kinds: cur, cmp, ok, bad, sel, mute
"""


def F(t, d, v, s=None, **kw):
    fr = {"t": t, "d": d, "v": v, "s": [[str(a), str(b)] for a, b in (s or [])]}
    fr.update(kw)
    return fr


def arr(a, t, d, s=None, c=None, p=None, r=None, bars=False, x2=None, lab=None):
    kw = {"a": list(a), "c": {str(k): v for k, v in (c or {}).items()}, "p": dict(p or {}), "r": r or [], "bars": bars}
    if x2:
        kw["x2"] = {"l": x2[0], "a": list(x2[1]), "c": {str(k): v for k, v in (x2[2] if len(x2) > 2 else {}).items()}}
    if lab:
        kw["lab"] = list(lab)
    return F(t, d, "arr", s, **kw)


def grid(g, t, d, s=None, rl=None, cl=None, c=None, x2=None):
    kw = {"g": [[("" if x is None else x) for x in row] for row in g], "rl": rl or [], "cl": cl or [], "c": c or []}
    if x2:
        kw["x2"] = {"l": x2[0], "a": list(x2[1]), "c": {str(k): v for k, v in (x2[2] if len(x2) > 2 else {}).items()}}
    return F(t, d, "grid", s, **kw)


def graph(n, e, t, d, s=None, nc=None, ec=None, nl=None, x2=None):
    kw = {"n": n, "e": e, "nc": dict(nc or {}), "ec": ec or [], "nl": dict(nl or {})}
    if x2:
        kw["x2"] = {"l": x2[0], "a": list(x2[1]), "c": {str(k): v for k, v in (x2[2] if len(x2) > 2 else {}).items()}}
    return F(t, d, "graph", s, **kw)


def buckets(b, t, d, s=None, c=None):
    return F(t, d, "buckets", s, b=[[str(l), [str(x) for x in items]] for l, items in b], c=dict(c or {}))


# ------------------------------------------------------------------ tree layout
class TN:
    def __init__(self, k):
        self.k, self.l, self.r, self.h = k, None, None, 1


def tree_nodes(root, label=lambda n: str(n.k)):
    """In order x positions and depth y. Returns nodes and edges for a graph frame."""
    out, edges, i = [], [], [0]

    def walk(n, d):
        if not n:
            return
        walk(n.l, d + 1)
        out.append([str(n.k), label(n), i[0], d])
        i[0] += 1
        walk(n.r, d + 1)

    def link(n):
        if not n:
            return
        for ch in (n.l, n.r):
            if ch:
                edges.append([str(n.k), str(ch.k), "", True])
                link(ch)
    walk(root, 0)
    link(root)
    return out, edges


def heap_nodes(h):
    """Array heap to tree nodes with ids by index."""
    out, edges = [], []
    pos = {}
    i = [0]

    def walk(j, d):
        if j >= len(h):
            return
        walk(2 * j + 1, d + 1)
        pos[j] = (i[0], d)
        i[0] += 1
        walk(2 * j + 2, d + 1)
    walk(0, 0)
    for j in range(len(h)):
        out.append([f"i{j}", str(h[j]), pos[j][0], pos[j][1]])
        if j:
            edges.append([f"i{(j - 1) // 2}", f"i{j}", "", True])
    return out, edges


# ================================================================== basics
def d_bigo():
    a = list(range(3, 49, 3))
    target = 39
    fr = [arr(a, "Sixteen sorted numbers", "Find 39. First, check one number at a time from the left. Then use binary search.", [["n", len(a)], ["target", target]])]
    for i, x in enumerate(a):
        c = {j: "mute" for j in range(i)}
        c[i] = "ok" if x == target else "cmp"
        if x == target or i in (0, 1, 2, 6):
            fr.append(arr(a, "Linear search" if x != target else "Linear search found it", f"Check index {i}. {x} {'is' if x == target else 'is not'} {target}.",
                          [["checks", i + 1], ["grows like", "n"]], c=c, p={"i": i}))
        if x == target:
            break
    lo, hi, n = 0, len(a) - 1, 0
    while lo <= hi:
        mid = (lo + hi) // 2
        n += 1
        c = {j: "mute" for j in range(len(a)) if j < lo or j > hi}
        c[mid] = "ok" if a[mid] == target else "cmp"
        msg = f"Middle is index {mid}, value {a[mid]}. " + ("Found it." if a[mid] == target else ("Too small, keep the right half." if a[mid] < target else "Too big, keep the left half."))
        fr.append(arr(a, "Binary search", msg, [["checks", n], ["grows like", "log n"]], c=c, p={"lo": lo, "mid": mid, "hi": hi}, r=[[lo, hi, "sel", "still possible"]]))
        if a[mid] == target:
            break
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    fr.append(arr([1, 2, 4, 8, 16, 32, 64], "How work grows", "Bars show checks for n of 1, 2, 4 and so on to 64 with linear search. Binary search needs only about log2 of n, 1 to 7 checks.",
                  [["n = 64, linear", 64], ["n = 64, binary", 7]], bars=True, lab=["1", "2", "4", "8", "16", "32", "64"],
                  x2=("log2 n + 1", [1, 2, 3, 4, 5, 6, 7])))
    return fr


def d_recursion():
    # fib(5) call tree, recorded in call order
    nodes, edges, order = [], [], []
    cnt = [0]

    def fib(n, parent, depth):
        my = f"c{cnt[0]}"
        cnt[0] += 1
        nodes.append([my, f"fib({n})", 0, depth])
        if parent:
            edges.append([parent, my, "", True])
        order.append(("call", my, n))
        if n < 2:
            order.append(("ret", my, n))
            return n
        v = fib(n - 1, my, depth + 1) + fib(n - 2, my, depth + 1)
        order.append(("ret", my, v))
        return v
    fib(5, None, 0)
    # x by post order leaf index for a tidy tree
    kids = {}
    for a, b, _, _ in edges:
        kids.setdefault(a, []).append(b)
    xi = [0]
    pos = {}

    def place(n):
        ch = kids.get(n, [])
        if not ch:
            pos[n] = xi[0]
            xi[0] += 1
        else:
            for c in ch:
                place(c)
            pos[n] = (pos[ch[0]] + pos[ch[-1]]) / 2
    place("c0")
    for nd in nodes:
        nd[2] = pos[nd[0]]
    fr = [graph([[n[0], n[1], n[2], n[3]] for n in nodes[:1]], [], "Call fib(5)", "fib(n) calls fib(n minus 1) and fib(n minus 2). The base case is n below 2.", [["calls", 1], ["stack depth", 1]], nc={"c0": "cur"})]
    shown, vals, stack, calls = {"c0"}, {}, ["c0"], 1
    seen_fib = {}
    for kind, nid, val in order[1:]:
        if kind == "call":
            shown.add(nid)
            stack.append(nid)
            calls += 1
        else:
            vals[nid] = val
            if stack and stack[-1] == nid:
                stack.pop()
        lab = next(n[1] for n in nodes if n[0] == nid)
        seen_fib[lab] = seen_fib.get(lab, 0) + (1 if kind == "call" else 0)
        if kind == "ret" or lab in ("fib(4)", "fib(3)", "fib(1)") or calls <= 4:
            nc = {k: ("ok" if k in vals else "sel") for k in shown}
            nc[nid] = "cur" if kind == "call" else "ok"
            for k in shown:
                if k in vals and seen_fib.get(next(n[1] for n in nodes if n[0] == k), 0) > 1 and k != nid:
                    nc[k] = "bad" if nc[k] == "ok" else nc[k]
            fr.append(graph([n for n in nodes if n[0] in shown], [e for e in edges if e[1] in shown],
                            f"{'Call' if kind == 'call' else 'Return'} {lab}", (f"{lab} is a base case and returns {val}." if kind == "ret" and lab in ("fib(0)", "fib(1)") else f"{lab} returns {val}." if kind == "ret" else f"Push {lab} on the call stack."),
                            [["calls", calls], ["stack depth", len(stack)]], nc=nc, nl={k: f"= {vals[k]}" for k in vals}))
    fr.append(graph(nodes, edges, "Repeated work", f"fib(5) made {calls} calls. fib(3) was computed twice and fib(2) three times. Memoization stores each answer the first time, so each of the 6 values fib(0) to fib(5) is computed once.",
                    [["calls", calls], ["values with memo", 6]], nc={n[0]: ("bad" if n[1] in ("fib(3)", "fib(2)") else "ok") for n in nodes}, nl={k: f"= {v}" for k, v in vals.items()}))
    return fr


def d_numbers():
    n = 30
    a = list(range(2, n + 1))
    prime = {x: True for x in a}
    fr = [arr(a, "Numbers 2 to 30", "The sieve of Eratosthenes finds every prime up to n by crossing out multiples.", [["n", n]])]
    p = 2
    while p * p <= n:
        if prime[p]:
            crossed = []
            for m in range(p * p, n + 1, p):
                if prime[m]:
                    prime[m] = False
                    crossed.append(m)
            c = {i: ("mute" if not prime[x] else "ok" if x < p else "sel") for i, x in enumerate(a)}
            c[a.index(p)] = "cur"
            for m in crossed:
                c[a.index(m)] = "bad"
            fr.append(arr(a, f"Cross out multiples of {p}", f"{p} is prime. Start at {p} times {p} = {p * p}, because smaller multiples were crossed out already. Crossed {len(crossed)} numbers.",
                          [["prime", p], ["crossed now", len(crossed)]], c=c, p={"p": a.index(p)}))
        p += 1
    primes = [x for x in a if prime[x]]
    fr.append(arr(a, "Done", f"Stop when p times p is over {n}. The {len(primes)} numbers left are prime.", [["primes", len(primes)], ["time", "O(n log log n)"]],
                  c={i: ("ok" if prime[x] else "mute") for i, x in enumerate(a)}, x2=("primes", primes)))
    # Euclid
    a0, b0 = 252, 105
    x, y = a0, b0
    rows = []
    while y:
        rows.append([x, y, x % y])
        x, y = y, x % y
    for i in range(len(rows)):
        fr.append(grid([r for r in rows[:i + 1]], "Euclid's GCD", f"gcd({rows[i][0]}, {rows[i][1]}) equals gcd({rows[i][1]}, {rows[i][2]}), because {rows[i][0]} mod {rows[i][1]} is {rows[i][2]}." + (f" The remainder is 0, so the answer is {rows[i][1]}." if rows[i][2] == 0 else ""),
                       [["a", rows[i][0]], ["b", rows[i][1]]], cl=["a", "b", "a mod b"], c=[[i, 2, "ok" if rows[i][2] == 0 else "cur"]]))
    return fr


def bits(x, w=8):
    return [int(c) for c in format(x, f"0{w}b")]


def d_bits():
    n = 0b10110100
    fr = [grid([bits(n)], "n = 180", "Count the 1 bits with Brian Kernighan's trick. n and (n minus 1) clears the lowest 1 bit.", [["n", n], ["count", 0]], rl=["n"], cl=[str(7 - i) for i in range(8)])]
    cnt = 0
    while n:
        m = n - 1
        low = (n & -n).bit_length() - 1
        nn = n & m
        cnt += 1
        fr.append(grid([bits(n), bits(m), bits(nn)], f"Clear bit {low}", f"n minus 1 flips the lowest 1 and the zeros below it. n AND (n minus 1) keeps everything else. Count is {cnt}.",
                       [["n", n], ["count", cnt]], rl=["n", "n - 1", "n & (n - 1)"], cl=[str(7 - i) for i in range(8)], c=[[0, 7 - low, "cur"], [2, 7 - low, "bad"]]))
        n = nn
    fr.append(grid([bits(0)], "Zero left", f"The loop ran once per 1 bit, {cnt} times, not 8 times.", [["n", 0], ["count", cnt]], rl=["n"], cl=[str(7 - i) for i in range(8)]))
    x = 37
    fr.append(grid([bits(x), bits(x & 1), bits(x ^ (1 << 3)), bits(x | (1 << 1))], "Common tricks", "x AND 1 tells odd or even. x XOR (1 shifted left 3) flips bit 3. x OR (1 shifted left 1) sets bit 1.",
                   [["x", x], ["x is odd", "yes"]], rl=["x = 37", "x & 1", "x ^ (1<<3)", "x | (1<<1)"], cl=[str(7 - i) for i in range(8)], c=[[1, 7, "ok"], [2, 4, "cur"], [3, 6, "cur"]]))
    return fr


# ================================================================== linear
def d_arrays():
    fr = []
    cap, size, copies, data = 1, 0, 0, []
    for v in [7, 3, 9, 4, 8, 1]:
        if size == cap:
            old = data + [None] * (cap - size)
            cap *= 2
            copies += size
            fr.append(arr([x if x is not None else "" for x in data] + [""] * (cap - size), "Full, so grow", f"Capacity {cap // 2} is full. Allocate {cap} slots and copy {size} items across. This copy is the slow step.",
                          [["size", size], ["capacity", cap], ["items copied so far", copies]], c={i: "sel" for i in range(size)}))
        data.append(v)
        size += 1
        fr.append(arr(data + [""] * (cap - size), f"Append {v}", f"Write {v} at index {size - 1}. This is O(1) when there is room.",
                      [["size", size], ["capacity", cap], ["items copied so far", copies]], c={size - 1: "ok", **{i: "mute" for i in range(size, cap)}}))
    fr.append(arr(data + [""] * (cap - size), "Amortized O(1)", f"6 appends caused {copies} copies in total. Doubling keeps total copies under 2n, so each append is O(1) on average.",
                  [["size", size], ["capacity", cap], ["copies per append", round(copies / size, 2)]]))
    fr.append(arr(data, "Read by index", "a[3] jumps straight to the 4th slot using start address plus 3 times item size. O(1).", [["index", 3], ["value", data[3]]], c={3: "cur"}, p={"i": 3}))
    ins = data[:2] + [5] + data[2:]
    fr.append(arr(ins, "Insert in the middle", "Inserting 5 at index 2 shifts every later item one place right. O(n).", [["shifted", len(data) - 2]], c={2: "ok", **{i: "cmp" for i in range(3, len(ins))}}))
    return fr


def d_prefix():
    a = [-2, 1, -3, 4, -1, 2, 1, -5, 4]
    pre = [0]
    for x in a:
        pre.append(pre[-1] + x)
    fr = [arr(a, "Prefix sums", "pre[i] is the sum of the first i items. Then any range sum is one subtraction.", [["n", len(a)]], x2=("pre", pre))]
    l, r = 3, 6
    fr.append(arr(a, "Range sum in O(1)", f"Sum of a[{l}..{r}] is pre[{r + 1}] minus pre[{l}] = {pre[r + 1]} minus {pre[l]} = {pre[r + 1] - pre[l]}.",
                  [["l", l], ["r", r], ["sum", pre[r + 1] - pre[l]]], r=[[l, r, "sel", "range"]], x2=("pre", pre, {l: "cmp", r + 1: "cmp"})))
    cur, best, s, bs, be = 0, a[0], 0, 0, 0
    for i, x in enumerate(a):
        if cur + x < x:
            cur, s = x, i
            why = f"Starting fresh at {x} beats extending, so the run restarts here."
        else:
            cur += x
            why = f"Extend the run, current sum {cur}."
        if cur > best:
            best, bs, be = cur, s, i
            why += f" New best {best}."
        fr.append(arr(a, "Kadane's algorithm", why, [["i", i], ["current", cur], ["best", best]], c={i: "cur"}, p={"i": i},
                      r=[[s, i, "sel", "current run"], [bs, be, "ok", "best"]]))
    fr.append(arr(a, "Best subarray", f"The largest sum is {best}, from index {bs} to {be}. One pass, O(n) time, O(1) space.", [["best", best]], c={i: "ok" for i in range(bs, be + 1)}))
    return fr


def d_strings():
    s, t = "listen", "silent"
    cnt = {}
    fr = [arr(list(s), "Anagram check", f"Are {s} and {t} anagrams? Count letters in the first word, then take them away with the second.", [["first", s], ["second", t]], x2=("second", list(t)))]
    for i, ch in enumerate(s):
        cnt[ch] = cnt.get(ch, 0) + 1
    fr.append(buckets(sorted(cnt.items()) and [[k, [v]] for k, v in sorted(cnt.items())], "Count the first word", "A hash map from letter to count. One pass, O(n).", [["distinct letters", len(cnt)]]))
    for i, ch in enumerate(t):
        cnt[ch] = cnt.get(ch, 0) - 1
        if i in (0, 2, 5):
            fr.append(buckets([[k, [v]] for k, v in sorted(cnt.items())], f"Subtract {ch}", f"Letter {i + 1} of the second word lowers its count.", [["checked", i + 1]], c={str(sorted(cnt).index(ch)): "cur"}))
    ok = all(v == 0 for v in cnt.values())
    fr.append(buckets([[k, [v]] for k, v in sorted(cnt.items())], "All zero" if ok else "Mismatch", "Every count is zero, so they are anagrams. O(n) time and O(k) space for k letters." if ok else "Some count is not zero.",
                      [["anagram", "yes" if ok else "no"]], c={str(i): "ok" for i in range(len(cnt))}))
    w = "racecar"
    i, j = 0, len(w) - 1
    while i < j:
        fr.append(arr(list(w), "Palindrome with two pointers", f"Compare {w[i]} at {i} with {w[j]} at {j}. They match, move both inward.", [["i", i], ["j", j]], c={i: "cmp", j: "cmp"}, p={"i": i, "j": j}))
        i, j = i + 1, j - 1
    fr.append(arr(list(w), "Palindrome", "The pointers met. racecar reads the same both ways.", [["result", "palindrome"]], c={k: "ok" for k in range(len(w))}))
    return fr


def d_matching():
    pat, txt = "ABABC", "ABABDABABCAB"
    lps = [0] * len(pat)
    k = 0
    fr = []
    for i in range(1, len(pat)):
        while k and pat[i] != pat[k]:
            k = lps[k - 1]
        if pat[i] == pat[k]:
            k += 1
        lps[i] = k
    fr.append(grid([list(pat), lps], "The failure table", "lps[i] is the length of the longest proper prefix of pattern[0..i] that is also a suffix. It says how far to fall back after a mismatch.",
                   [["pattern", pat]], rl=["pattern", "lps"], cl=[str(i) for i in range(len(pat))], c=[[1, i, "sel"] for i in range(len(pat))]))
    j = 0
    comps = 0

    def view(i, j, kind, title, d):
        start = i - j
        row2 = [""] * len(txt)
        for q in range(len(pat)):
            if 0 <= start + q < len(txt):
                row2[start + q] = pat[q]
        c = [[0, i, kind], [1, i, kind]] + [[1, start + q, "ok"] for q in range(j) if start + q != i]
        return grid([list(txt), row2], title, d, [["text index", i], ["matched", j], ["comparisons", comps]], rl=["text", "pattern"], cl=[str(x) for x in range(len(txt))], c=c)
    i = 0
    while i < len(txt):
        comps += 1
        if txt[i] == pat[j]:
            if j in (0, 3) or j == len(pat) - 1:
                fr.append(view(i, j, "ok", "Match", f"text[{i}] = pattern[{j}] = {txt[i]}. Move both forward."))
            i += 1
            j += 1
            if j == len(pat):
                fr.append(view(i - 1, j - 1, "ok", "Found", f"The whole pattern matched, ending at text index {i - 1}. It starts at {i - len(pat)}."))
                j = lps[j - 1]
        else:
            if j:
                fr.append(view(i, j, "bad", "Mismatch, fall back", f"text[{i}] is {txt[i]} but pattern[{j}] is {pat[j]}. Do not move back in the text. Set j to lps[{j - 1}] = {lps[j - 1]}."))
                j = lps[j - 1]
            else:
                fr.append(view(i, j, "bad", "Mismatch at start", f"text[{i}] is {txt[i]}, not {pat[0]}. Move on."))
                i += 1
    fr.append(grid([list(txt)], "Linear time", f"KMP never moves backward in the text. {comps} comparisons for a text of {len(txt)}, O(n plus m) overall.", [["comparisons", comps]], rl=["text"],
                   cl=[str(x) for x in range(len(txt))], c=[[0, q, "ok"] for q in range(5, 10)]))
    return fr


def list_graph(vals, nxt, extra=None):
    n = [[f"n{i}", str(v), i, 0] for i, v in enumerate(vals)]
    n.append(["null", "null", len(vals), 0])
    e = [[f"n{i}", ("null" if j is None else f"n{j}"), "", True] for i, j in enumerate(nxt)]
    return n, e


def d_linked():
    vals = [1, 2, 3, 4]
    nxt = [1, 2, 3, None]
    n, e = list_graph(vals, nxt)
    fr = [graph(n, e, "A singly linked list", "Each node holds a value and a pointer to the next node. Reverse it in place with three pointers.", [["prev", "null"], ["cur", "1"]], nc={"n0": "cur"}, nl={"n0": "head"})]
    prev, cur = None, 0
    while cur is not None:
        nx = nxt[cur]
        nxt[cur] = prev
        n, e = list_graph(vals, nxt)
        lbl = {f"n{cur}": "cur"}
        if prev is not None:
            lbl[f"n{prev}"] = "prev"
        if nx is not None:
            lbl[f"n{nx}"] = "next"
        fr.append(graph(n, e, f"Point {vals[cur]} back", f"Save next, then set {vals[cur]}.next to {'null' if prev is None else vals[prev]}. Then move prev and cur one step.",
                        [["prev", "null" if prev is None else vals[prev]], ["cur", vals[cur]], ["next", "null" if nx is None else vals[nx]]],
                        nc={f"n{cur}": "cur", **({f"n{prev}": "ok"} if prev is not None else {})}, ec=[[f"n{cur}", "null" if prev is None else f"n{prev}", "cur"]], nl=lbl))
        prev, cur = cur, nx
    n, e = list_graph(vals, nxt)
    fr.append(graph(n, e, "Reversed", "4 is the new head. Each node was visited once, O(n) time and O(1) extra space.", [["head", 4]], nc={f"n{i}": "ok" for i in range(4)}, nl={"n3": "head"}))
    return fr


def d_fastslow():
    vals = [3, 1, 4, 1, 5, 9, 2]
    nxt = [1, 2, 3, 4, 5, 6, 2]
    pos = [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [4, 1], [2.5, 1.4]]
    n = [[f"n{i}", str(v), pos[i][0], pos[i][1]] for i, v in enumerate(vals)]
    e = [[f"n{i}", f"n{j}", "", True] for i, j in enumerate(nxt)]
    fr = [graph(n, e, "Is there a cycle?", "Floyd's tortoise and hare. Slow moves one node, fast moves two. If they ever meet, there is a cycle.", [["slow", 0], ["fast", 0]], nl={"n0": "slow, fast"})]
    s = f = 0
    step = 0
    while True:
        s = nxt[s]
        f = nxt[nxt[f]]
        step += 1
        lbl = {f"n{s}": "slow"}
        lbl[f"n{f}"] = "fast" if f != s else "slow, fast"
        fr.append(graph(n, e, f"Move {step}", "They meet, so there is a cycle." if s == f else f"slow at node {s}, fast at node {f}.", [["slow", s], ["fast", f], ["moves", step]],
                        nc={f"n{s}": "cur", f"n{f}": "bad" if s != f else "ok"}, nl=lbl))
        if s == f:
            break
    s2 = 0
    while s2 != s:
        s2, s = nxt[s2], nxt[s]
    fr.append(graph(n, e, "Find the cycle start", f"Move one pointer back to the head. Step both one node at a time. They meet at node {s}, value {vals[s]}, where the cycle begins.",
                    [["cycle starts at", s], ["extra space", "O(1)"]], nc={f"n{s}": "ok"}, ec=[["n6", "n2", "bad"]], nl={f"n{s}": "start"}))
    return fr


def d_stacks():
    a = [2, 7, 3, 5, 4, 6, 8]
    ans = [-1] * len(a)
    st = []
    fr = [arr(a, "Next greater element", "For each number, find the next number to its right that is bigger. A monotonic stack does it in one pass.", [["stack", "empty"]], x2=("answer", ["?"] * len(a)))]
    for i, x in enumerate(a):
        popped = []
        while st and a[st[-1]] < x:
            j = st.pop()
            ans[j] = x
            popped.append(j)
        st.append(i)
        d = f"{x} is bigger than {', '.join(str(a[j]) for j in popped)}, so pop {'them' if len(popped) > 1 else 'it'} and record {x} as the answer." if popped else f"Nothing smaller on top. Push index {i}."
        fr.append(arr(a, f"Read {x}", d + " The stack stays in decreasing order.", [["stack", " ".join(str(a[k]) for k in st)]],
                      c={i: "cur", **{j: "ok" for j in popped}, **{k: "sel" for k in st if k != i}}, p={"i": i},
                      x2=("answer", [str(v) if v != -1 or k < i and k not in st else "?" for k, v in enumerate(ans)], {j: "ok" for j in popped})))
    fr.append(arr(a, "Done", "Indexes left on the stack have no bigger number to the right, so their answer is minus 1. Each index is pushed and popped once, O(n).",
                  [["stack", " ".join(str(a[k]) for k in st)]], c={k: "mute" for k in st}, x2=("answer", ans)))
    return fr


def d_queues():
    a = [1, 3, -1, -3, 5, 3, 6, 7]
    k = 3
    dq, out = [], []
    fr = [arr(a, "Sliding window maximum", f"Find the maximum of every window of {k}. A deque keeps indexes of useful candidates, largest at the front.", [["k", k]], x2=("deque", []))]
    for i, x in enumerate(a):
        if dq and dq[0] <= i - k:
            dq.pop(0)
        while dq and a[dq[-1]] <= x:
            dq.pop()
        dq.append(i)
        if i >= k - 1:
            out.append(a[dq[0]])
        fr.append(arr(a, f"Window ends at {i}", (f"Max of window {i - k + 1} to {i} is a[{dq[0]}] = {a[dq[0]]}, at the front." if i >= k - 1 else "Fill the first window.") + " Smaller items behind a new one are removed from the back.",
                      [["deque values", " ".join(str(a[q]) for q in dq)], ["output", " ".join(map(str, out))]], c={i: "cur", dq[0]: "ok"}, p={"i": i},
                      r=[[max(0, i - k + 1), i, "sel", "window"]], x2=("deque", [a[q] for q in dq], {0: "ok"})))
    fr.append(arr(out, "Result", "Each index enters and leaves the deque once, so the whole run is O(n), not O(n times k).", [["windows", len(out)]], c={i: "ok" for i in range(len(out))}))
    return fr


def d_hashing():
    keys = [15, 22, 8, 37, 29, 44, 11]
    m = 5
    tab = [[] for _ in range(m)]
    fr = [buckets([[f"{i}", []] for i in range(m)], "Empty table", f"5 buckets. h(key) = key mod {m}. Collisions are kept in a short list per bucket, called chaining.", [["buckets", m], ["load factor", 0]])]
    for n, kk in enumerate(keys, 1):
        b = kk % m
        tab[b].append(kk)
        col = len(tab[b]) > 1
        fr.append(buckets([[f"{i}", tab[i]] for i in range(m)], f"Insert {kk}", f"{kk} mod {m} = {b}." + (" Bucket taken, add it to the chain. That is a collision." if col else ""),
                          [["items", n], ["load factor", round(n / m, 2)]], c={str(b): "bad" if col else "cur", f"{b}.{len(tab[b]) - 1}": "ok"}))
        if n / m > 1 and n == 6:
            m2 = 11
            t2 = [[] for _ in range(m2)]
            for x in [y for bb in tab for y in bb]:
                t2[x % m2].append(x)
            tab, m = t2, m2
            fr.append(buckets([[f"{i}", tab[i]] for i in range(m)], "Resize and rehash", "Load factor passed 1, so grow to 11 buckets and put every key back with the new h. Chains get short again.",
                              [["items", n], ["load factor", round(n / m, 2)]]))
    b = 37 % m
    fr.append(buckets([[f"{i}", tab[i]] for i in range(m)], "Look up 37", f"37 mod {m} = {b}. Scan that one short chain. O(1) on average, O(n) if every key collides.",
                      [["bucket", b]], c={str(b): "cur", f"{b}.{tab[b].index(37)}": "ok"}))
    return fr


def d_hashmap():
    a = [8, 3, 11, 5, 7]
    target = 12
    seen = {}
    fr = [arr(a, "Two sum", f"Find two numbers that add to {target}. Keep a hash map of value to index for numbers already seen.", [["target", target]], x2=("seen", []))]
    for i, x in enumerate(a):
        need = target - x
        if need in seen:
            fr.append(arr(a, f"Read {x}", f"Need {need}. It is in the map at index {seen[need]}. Answer is indexes {seen[need]} and {i}.", [["need", need], ["answer", f"{seen[need]}, {i}"]],
                          c={i: "ok", seen[need]: "ok"}, p={"i": i}, x2=("seen", [f"{k}:{v}" for k, v in seen.items()], {list(seen).index(need): "ok"})))
            break
        seen[x] = i
        fr.append(arr(a, f"Read {x}", f"Need {need}. Not seen yet. Store {x} with index {i}.", [["need", need]], c={i: "cur"}, p={"i": i}, x2=("seen", [f"{k}:{v}" for k, v in seen.items()], {len(seen) - 1: "sel"})))
    fr.append(arr(a, "One pass", "Each lookup and insert is O(1) on average, so the whole search is O(n), instead of O(n squared) for checking every pair.", [["pairs checked by brute force", 10]]))
    return fr


# ================================================================== trees
def bst_insert(root, k):
    if not root:
        return TN(k)
    if k < root.k:
        root.l = bst_insert(root.l, k)
    else:
        root.r = bst_insert(root.r, k)
    return root


def d_trees():
    root = None
    for k in [8, 4, 12, 2, 6, 10, 14]:
        root = bst_insert(root, k)
    n, e = tree_nodes(root)
    fr = [graph(n, e, "A binary tree", "Every node has at most two children. Visit them in three depth first orders, or level by level.", [["nodes", 7], ["height", 3]])]
    out = []

    def ino(t):
        if not t:
            return
        ino(t.l)
        out.append(t.k)
        fr.append(graph(n, e, "In order, left node right", f"Visit {t.k} after its whole left subtree.", [["output", " ".join(map(str, out))]],
                        nc={**{str(x): "ok" for x in out}, str(t.k): "cur"}, x2=("in order", out[:])))
        ino(t.r)
    ino(root)
    pre, post = [], []

    def p1(t):
        if t:
            pre.append(t.k)
            p1(t.l)
            p1(t.r)

    def p2(t):
        if t:
            p2(t.l)
            p2(t.r)
            post.append(t.k)
    p1(root)
    p2(root)
    fr.append(graph(n, e, "Pre order and post order", "Pre order visits a node before its children, good for copying a tree. Post order visits it after, good for deleting or sizing.",
                    [["pre order", " ".join(map(str, pre))], ["post order", " ".join(map(str, post))]], x2=("pre order", pre)))
    q, lv = [root], []
    while q:
        t = q.pop(0)
        lv.append(t.k)
        q += [c for c in (t.l, t.r) if c]
        if len(lv) in (1, 3, 7):
            fr.append(graph(n, e, "Level order with a queue", f"Breadth first. Take the front of the queue, add its children to the back. Visited {len(lv)}.",
                            [["queue", " ".join(str(x.k) for x in q) or "empty"]], nc={str(x): "ok" for x in lv}, x2=("level order", lv[:])))
    return fr


def d_bst():
    root = None
    fr = []
    for k in [50, 30, 70, 20, 40, 60, 80, 35]:
        path = []
        t = root
        while t:
            path.append(t.k)
            t = t.l if k < t.k else t.r
        root = bst_insert(root, k)
        n, e = tree_nodes(root)
        if k in (50, 30, 70, 40, 35):
            fr.append(graph(n, e, f"Insert {k}", ("The first key is the root." if not path else f"Go {' then '.join(('left' if k < p else 'right') + ' of ' + str(p) for p in path)}. Place {k} in the empty spot."),
                            [["compared", len(path)], ["nodes", len(n)]], nc={**{str(p): "cmp" for p in path}, str(k): "ok"}))
    n, e = tree_nodes(root)
    target, t, path = 60, root, []
    while t:
        path.append(t.k)
        fr.append(graph(n, e, "Search 60", f"At {t.k}. " + ("Found." if t.k == target else ("60 is smaller, go left." if target < t.k else "60 is bigger, go right.")), [["steps", len(path)]],
                        nc={**{str(p): "cmp" for p in path[:-1]}, str(t.k): "ok" if t.k == target else "cur"}))
        if t.k == target:
            break
        t = t.l if target < t.k else t.r
    skew = None
    for k in [10, 20, 30, 40, 50]:
        skew = bst_insert(skew, k)
    n2, e2 = tree_nodes(skew)
    fr.append(graph(n2, e2, "Sorted inserts make a line", "Inserting keys in sorted order makes every node a right child. Search becomes O(n). Balanced trees fix this.", [["height", 5]], nc={str(k): "bad" for k in [10, 20, 30, 40, 50]}))
    return fr


def h(t):
    return t.h if t else 0


def upd(t):
    t.h = 1 + max(h(t.l), h(t.r))


def rot_r(y):
    x = y.l
    y.l, x.r = x.r, y
    upd(y)
    upd(x)
    return x


def rot_l(x):
    y = x.r
    x.r, y.l = y.l, x
    upd(x)
    upd(y)
    return y


def d_balanced():
    fr = []
    log = []

    def ins(t, k):
        if not t:
            return TN(k)
        if k < t.k:
            t.l = ins(t.l, k)
        else:
            t.r = ins(t.r, k)
        upd(t)
        b = h(t.l) - h(t.r)
        if b > 1 and k < t.l.k:
            log.append(("right rotation", t.k))
            return rot_r(t)
        if b < -1 and k > t.r.k:
            log.append(("left rotation", t.k))
            return rot_l(t)
        if b > 1:
            log.append(("left right rotation", t.k))
            t.l = rot_l(t.l)
            return rot_r(t)
        if b < -1:
            log.append(("right left rotation", t.k))
            t.r = rot_r(t.r)
            return rot_l(t)
        return t
    root = None
    for k in [10, 20, 30, 25, 28, 5]:
        before = len(log)
        if k in (30, 28):
            plain = None

            def copy(t):
                if not t:
                    return None
                c = TN(t.k)
                c.l, c.r, c.h = copy(t.l), copy(t.r), t.h
                return c
            plain = bst_insert(copy(root), k)
            n, e = tree_nodes(plain)
            fr.append(graph(n, e, f"Insert {k}, out of balance", "Heights of left and right subtrees now differ by 2 at one node. An AVL tree allows at most 1.", [["rule", "balance in -1, 0, 1"]], nc={str(k): "bad"}))
        root = ins(root, k)
        n, e = tree_nodes(root, lambda t: str(t.k))
        bal = {}

        def walk(t):
            if t:
                bal[str(t.k)] = f"bf {h(t.l) - h(t.r)}"
                walk(t.l)
                walk(t.r)
        walk(root)
        if len(log) > before:
            kind, at = log[-1]
            fr.append(graph(n, e, f"Fixed with a {kind}", f"Rotate around {at}. The middle key moves up. Order is kept, and height drops back.", [["height", root.h]], nc={str(root.k): "ok", str(k): "cur"}, nl=bal))
        else:
            fr.append(graph(n, e, f"Insert {k}", "Every balance factor is between minus 1 and 1. No rotation needed.", [["height", root.h]], nc={str(k): "cur"}, nl=bal))
    return fr


def d_heap():
    hp = []
    fr = []
    for v in [5, 9, 3, 7, 1, 8]:
        hp.append(v)
        i = len(hp) - 1
        swaps = 0
        while i and hp[(i - 1) // 2] > hp[i]:
            p = (i - 1) // 2
            hp[p], hp[i] = hp[i], hp[p]
            i = p
            swaps += 1
        n, e = heap_nodes(hp)
        fr.append(graph(n, e, f"Push {v}", f"Add {v} at the end, then swap it up while its parent is bigger. {swaps} swaps." + (" It became the new minimum at the root." if i == 0 and swaps else ""),
                        [["size", len(hp)], ["min", hp[0]]], nc={f"i{i}": "ok"}, x2=("array", hp[:], {i: "ok"})))
    top = hp[0]
    hp[0] = hp.pop()
    n, e = heap_nodes(hp)
    fr.append(graph(n, e, f"Pop the minimum {top}", "Take the root. Move the last item to the root, then sift it down.", [["size", len(hp)]], nc={"i0": "bad"}, x2=("array", hp[:], {0: "bad"})))
    i = 0
    while True:
        l, r, s = 2 * i + 1, 2 * i + 2, i
        if l < len(hp) and hp[l] < hp[s]:
            s = l
        if r < len(hp) and hp[r] < hp[s]:
            s = r
        if s == i:
            break
        hp[i], hp[s] = hp[s], hp[i]
        n, e = heap_nodes(hp)
        fr.append(graph(n, e, "Sift down", f"Swap with the smaller child, {hp[i]}. Each level is one swap, so pop is O(log n).", [["min", hp[0]]], nc={f"i{s}": "cur", f"i{i}": "ok"}, x2=("array", hp[:], {s: "cur", i: "ok"})))
        i = s
    fr.append(graph(n, e, "Heap again", f"The new minimum {hp[0]} is at the root. Children of index i sit at 2i plus 1 and 2i plus 2, so no pointers are needed.", [["min", hp[0]]], nc={"i0": "ok"}, x2=("array", hp[:])))
    return fr


def d_trie():
    words = ["car", "cat", "cart", "dog"]
    trie = {}
    fr = []

    def nodes():
        out, ed, xi = [["r", "root", 0, 0]], [], [0]

        def walk(t, path, d):
            ks = sorted(t)
            ks = [k for k in ks if k != "$"]
            if not ks:
                x = xi[0]
                xi[0] += 1
                return x
            xs = []
            for k in ks:
                nid = path + k
                x = walk(t[k], nid, d + 1)
                out.append([nid, k, x, d + 1])
                ed.append([path or "r", nid, "", True])
                xs.append(x)
            return (xs[0] + xs[-1]) / 2
        rx = walk(trie, "", 0)
        out[0][2] = rx
        return out, ed

    def ends():
        res = {}

        def walk(t, p):
            for k, v in t.items():
                if k == "$":
                    res[p] = "end"
                else:
                    walk(v, p + k)
        walk(trie, "")
        return res
    for w in words:
        t = trie
        new = []
        for ch in w:
            if ch not in t:
                t[ch] = {}
                new.append(ch)
            t = t[ch]
        t["$"] = True
        n, e = nodes()
        shared = len(w) - len(new)
        fr.append(graph(n, e, f"Insert {w}", f"Walk one letter at a time. {shared} letters already existed and were shared. Mark the last node as a word end.",
                        [["words", words.index(w) + 1], ["new nodes", len(new)]], nc={w[:i + 1]: ("ok" if i >= shared else "cmp") for i in range(len(w))}, nl=ends()))
    n, e = nodes()
    fr.append(graph(n, e, "Prefix ca", "Follow c then a. Every word below that node starts with ca, car, cart and cat. The time depends on the prefix length, not on how many words are stored.",
                    [["matches", "car, cart, cat"]], nc={"c": "cur", "ca": "cur", "car": "ok", "cart": "ok", "cat": "ok"}, nl=ends()))
    return fr


def d_segment():
    a = [5, 2, 6, 3, 1, 4, 7, 2]
    n = len(a)
    tree = {}

    def build(node, l, r):
        if l == r:
            tree[node] = (a[l], l, r)
            return a[l]
        m = (l + r) // 2
        s = build(2 * node, l, m) + build(2 * node + 1, m + 1, r)
        tree[node] = (s, l, r)
        return s
    build(1, 0, n - 1)

    def gnodes():
        out, ed = [], []
        for nd, (s, l, r) in tree.items():
            d = nd.bit_length() - 1
            out.append([f"t{nd}", str(s), (l + r) / 2, d])
            if nd > 1:
                ed.append([f"t{nd // 2}", f"t{nd}", "", True])
        return out, ed
    gn, ge = gnodes()
    nl = {f"t{k}": f"{v[1]}..{v[2]}" for k, v in tree.items()}
    fr = [graph(gn, ge, "A segment tree", "Each node stores the sum of a range. Leaves are single items. Building it takes O(n).", [["n", n], ["root sum", tree[1][0]]], nl=nl, x2=("array", a))]
    ql, qr = 2, 6
    used, seen = [], []

    def q(node, l, r):
        seen.append(node)
        if qr < l or r < ql:
            return 0
        if ql <= l and r <= qr:
            used.append(node)
            return tree[node][0]
        m = (l + r) // 2
        return q(2 * node, l, m) + q(2 * node + 1, m + 1, r)
    s = q(1, 0, n - 1)
    fr.append(graph(gn, ge, f"Sum of indexes {ql} to {qr}", f"Visit nodes from the root. Use a node whole when its range sits inside the query. Here {len(used)} nodes cover it, giving {s}.",
                    [["answer", s], ["nodes visited", len(seen)], ["time", "O(log n)"]], nc={**{f"t{x}": "cmp" for x in seen}, **{f"t{x}": "ok" for x in used}}, nl=nl, x2=("array", a, {i: "sel" for i in range(ql, qr + 1)})))
    i, v = 4, 9
    delta = v - a[i]
    a[i] = v
    node, l, r, path = 1, 0, n - 1, []
    while True:
        path.append(node)
        tree[node] = (tree[node][0] + delta, l, r)
        if l == r:
            break
        m = (l + r) // 2
        node, l, r = (2 * node, l, m) if i <= m else (2 * node + 1, m + 1, r)
    gn, ge = gnodes()
    fr.append(graph(gn, ge, f"Update a[{i}] to {v}", f"Change the leaf, then fix the {len(path)} sums on the path to the root. O(log n).", [["root sum", tree[1][0]]], nc={f"t{x}": "cur" for x in path}, nl=nl, x2=("array", a, {i: "cur"})))
    return fr


# ================================================================== graphs
G1_POS = {"A": (0, 1), "B": (1, 0), "C": (1, 2), "D": (2, 0), "E": (2, 2), "F": (3, 1)}
G1_E = [("A", "B"), ("A", "C"), ("B", "D"), ("C", "D"), ("C", "E"), ("D", "F"), ("E", "F")]


def gnodes(pos, labels=None):
    return [[k, labels.get(k, k) if labels else k, x, y] for k, (x, y) in pos.items()]


def d_bfsdfs():
    adj = {k: [] for k in G1_POS}
    for a, b in G1_E:
        adj[a].append(b)
        adj[b].append(a)
    for k in adj:
        adj[k].sort()
    n = gnodes(G1_POS)
    e = [[a, b, "", False] for a, b in G1_E]
    dist = {"A": 0}
    q = ["A"]
    par = {}
    fr = [graph(n, e, "Breadth first search from A", "BFS visits nodes in rings of distance, using a queue. It finds shortest paths when edges have no weights.", [["queue", "A"]], nc={"A": "cur"}, nl={"A": "d 0"}, x2=("queue", q[:]))]
    while q:
        u = q.pop(0)
        added = []
        for v in adj[u]:
            if v not in dist:
                dist[v] = dist[u] + 1
                par[v] = u
                q.append(v)
                added.append(v)
        fr.append(graph(n, e, f"Visit {u}", f"Take {u} from the front. " + (f"Add unseen neighbours {', '.join(added)} at distance {dist[u] + 1}." if added else "No new neighbours."),
                        [["queue", " ".join(q) or "empty"]], nc={**{k: "ok" for k in dist if k not in q}, **{k: "sel" for k in q}, u: "cur"},
                        ec=[[par[k], k, "ok"] for k in par], nl={k: f"d {v}" for k, v in dist.items()}, x2=("queue", q[:])))
    seen, order, st = set(), [], ["A"]
    while st:
        u = st.pop()
        if u in seen:
            continue
        seen.add(u)
        order.append(u)
        for v in reversed(adj[u]):
            if v not in seen:
                st.append(v)
    fr.append(graph(n, e, "Depth first order", f"DFS goes as deep as it can before backing up, using a stack or recursion. From A it visits {' '.join(order)}. Both are O(V plus E).",
                    [["DFS order", " ".join(order)], ["BFS order", " ".join(sorted(dist, key=lambda k: (dist[k], k)))]], nc={k: "ok" for k in order}, x2=("DFS order", order)))
    return fr


def d_topo():
    pos = {"shop": (0, 0), "socks": (0, 2), "pants": (1, 0), "shoes": (2, 1), "belt": (2, 0), "coat": (3, 0)}
    E = [("shop", "pants"), ("pants", "belt"), ("pants", "shoes"), ("socks", "shoes"), ("belt", "coat"), ("shoes", "coat")]
    indeg = {k: 0 for k in pos}
    adj = {k: [] for k in pos}
    for a, b in E:
        indeg[b] += 1
        adj[a].append(b)
    n = gnodes(pos)
    e = [[a, b, "", True] for a, b in E]
    q = sorted(k for k in pos if indeg[k] == 0)
    order = []
    fr = [graph(n, e, "Order with dependencies", "An arrow means must come before. Kahn's algorithm repeatedly takes a task with no remaining inputs.", [["ready", " ".join(q)]],
                nc={k: "sel" for k in q}, nl={k: f"in {v}" for k, v in indeg.items()}, x2=("ready", q[:]))]
    while q:
        u = q.pop(0)
        order.append(u)
        freed = []
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
                freed.append(v)
        fr.append(graph(n, e, f"Take {u}", f"Add {u} to the order and remove its arrows." + (f" {', '.join(freed)} now {'has' if len(freed) == 1 else 'have'} no inputs left." if freed else ""),
                        [["order", " ".join(order)]], nc={**{k: "ok" for k in order}, **{k: "sel" for k in q}, u: "cur"}, ec=[[u, v, "mute"] for v in adj[u]],
                        nl={k: f"in {v}" for k, v in indeg.items() if k not in order}, x2=("order", order[:])))
    fr.append(graph(n, e, "A valid order", "If some nodes never reach zero inputs, there is a cycle and no order exists. Build systems and package managers use this.", [["order", " ".join(order)]], nc={k: "ok" for k in order}, x2=("order", order)))
    return fr


def d_shortest():
    import heapq
    pos = {"A": (0, 1), "B": (1, 0), "C": (1, 2), "D": (2, 0), "E": (2, 2), "F": (3, 1)}
    W = [("A", "B", 4), ("A", "C", 1), ("C", "B", 2), ("B", "D", 5), ("C", "E", 8), ("D", "E", 1), ("D", "F", 6), ("E", "F", 2)]
    adj = {k: [] for k in pos}
    for a, b, w in W:
        adj[a].append((b, w))
        adj[b].append((a, w))
    n = gnodes(pos)
    e = [[a, b, str(w), False] for a, b, w in W]
    INF = "inf"
    dist = {k: INF for k in pos}
    dist["A"] = 0
    par = {}
    pq = [(0, "A")]
    done = set()
    fr = [graph(n, e, "Dijkstra from A", "Always settle the closest unsettled node next, using a priority queue. Weights must not be negative.", [["queue", "A 0"]], nc={"A": "cur"}, nl={k: f"{v}" for k, v in dist.items()})]
    while pq:
        d, u = heapq.heappop(pq)
        if u in done:
            continue
        done.add(u)
        better = []
        for v, w in adj[u]:
            if v in done:
                continue
            nd = d + w
            if dist[v] == INF or nd < dist[v]:
                dist[v] = nd
                par[v] = u
                heapq.heappush(pq, (nd, v))
                better.append(f"{v} to {nd}")
        fr.append(graph(n, e, f"Settle {u} at {d}", f"{u} is the closest unsettled node. " + (f"Relax its edges, improving {', '.join(better)}." if better else "No edge improves anything."),
                        [["settled", " ".join(sorted(done))], ["queue", " ".join(f"{x}{y}" for y, x in sorted(pq) if x not in done)]],
                        nc={**{k: "ok" for k in done}, u: "cur"}, ec=[[par[k], k, "ok"] for k in par], nl={k: f"{v}" for k, v in dist.items()}))
    path, k = [], "F"
    while k != "A":
        path.append(k)
        k = par[k]
    path = ["A"] + path[::-1]
    fr.append(graph(n, e, "Shortest path to F", f"Follow parents back from F. The path is {' '.join(path)} with cost {dist['F']}. With a binary heap, O((V plus E) log V).",
                    [["path", " ".join(path)], ["cost", dist["F"]]], nc={k: "ok" for k in path}, ec=[[path[i], path[i + 1], "ok"] for i in range(len(path) - 1)], nl={k: f"{v}" for k, v in dist.items()}))
    return fr


def d_mst():
    pos = {"A": (0, 1), "B": (1, 0), "C": (1, 2), "D": (2, 0), "E": (2, 2), "F": (3, 1)}
    W = [("A", "B", 4), ("A", "C", 3), ("B", "C", 1), ("B", "D", 2), ("C", "E", 4), ("D", "E", 3), ("D", "F", 5), ("E", "F", 6), ("C", "D", 4)]
    par = {k: k for k in pos}
    rank = {k: 0 for k in pos}

    def find(x):
        while par[x] != x:
            par[x] = par[par[x]]
            x = par[x]
        return x

    def union(a, b):
        ra, rb = find(a), find(b)
        if ra == rb:
            return False
        if rank[ra] < rank[rb]:
            ra, rb = rb, ra
        par[rb] = ra
        if rank[ra] == rank[rb]:
            rank[ra] += 1
        return True
    n = gnodes(pos)
    e = [[a, b, str(w), False] for a, b, w in W]
    fr = [graph(n, e, "Kruskal's minimum spanning tree", "Sort edges by weight. Take each edge unless it joins two nodes already connected. Union find answers that quickly.", [["edges", len(W)]])]
    take, rej, total = [], [], 0
    for a, b, w in sorted(W, key=lambda x: (x[2], x[0], x[1])):
        if union(a, b):
            take.append([a, b])
            total += w
            msg = f"{a} and {b} are in different groups. Take it and union the groups."
        else:
            rej.append([a, b])
            msg = f"{a} and {b} already share a root, {find(a)}. This edge would make a cycle, so skip it."
        groups = {}
        for k in pos:
            groups.setdefault(find(k), []).append(k)
        fr.append(graph(n, e, f"Edge {a} {b}, weight {w}", msg, [["total", total], ["groups", " | ".join("".join(v) for v in groups.values())]],
                        ec=[[x, y, "ok"] for x, y in take] + [[x, y, "mute"] for x, y in rej] + [[a, b, "cur" if [a, b] in take else "bad"]], nl={k: f"root {find(k)}" for k in pos}))
        if len(take) == len(pos) - 1:
            break
    fr.append(graph(n, e, "Done", f"{len(pos) - 1} edges connect all {len(pos)} nodes with total weight {total}. Sorting dominates, O(E log E).", [["total", total]], ec=[[x, y, "ok"] for x, y in take], nc={k: "ok" for k in pos}))
    return fr


def d_scc():
    pos = {"A": (0, 0), "B": (1, 0), "C": (0.5, 1), "D": (2, 0), "E": (3, 0), "F": (2.5, 1), "G": (4, 0.5)}
    E = [("A", "B"), ("B", "C"), ("C", "A"), ("B", "D"), ("D", "E"), ("E", "F"), ("F", "D"), ("E", "G")]
    adj = {k: [] for k in pos}
    radj = {k: [] for k in pos}
    for a, b in E:
        adj[a].append(b)
        radj[b].append(a)
    n = gnodes(pos)
    e = [[a, b, "", True] for a, b in E]
    seen, fin = set(), []

    def dfs(u):
        seen.add(u)
        for v in adj[u]:
            if v not in seen:
                dfs(v)
        fin.append(u)
    for k in sorted(pos):
        if k not in seen:
            dfs(k)
    fr = [graph(n, e, "Strongly connected components", "A group where every node can reach every other. Kosaraju's algorithm uses two depth first passes.", [["nodes", 7]]),
          graph(n, e, "Pass 1, finish order", f"Run DFS on the graph and list nodes when they finish. Order is {' '.join(fin)}.", [["finish order", " ".join(fin)]], nc={k: "sel" for k in pos}, x2=("finished", fin))]
    re = [[b, a, "", True] for a, b in E]
    comp, cid = {}, 0
    for s in reversed(fin):
        if s in comp:
            continue
        st, grp = [s], []
        while st:
            u = st.pop()
            if u in comp:
                continue
            comp[u] = cid
            grp.append(u)
            st += [v for v in radj[u] if v not in comp]
        kinds = ["ok", "cur", "sel", "cmp"]
        fr.append(graph(n, re, f"Pass 2, from {s}", f"On the reversed graph, take the latest finished node not yet grouped. Everything it reaches is one component, {''.join(sorted(grp))}.",
                        [["components", cid + 1]], nc={k: kinds[comp[k] % 4] for k in comp}, nl={k: f"group {comp[k] + 1}" for k in comp}))
        cid += 1
    fr.append(graph(n, e, "Three components", "ABC and DEF are cycles. G stands alone. Shrinking each group to one node gives a DAG. O(V plus E).", [["components", cid]],
                    nc={k: ["ok", "cur", "sel"][comp[k] % 3] for k in comp}, nl={k: f"group {comp[k] + 1}" for k in comp}))
    return fr


# ================================================================== techniques
def d_sorting():
    a = [6, 3, 8, 2, 7, 4, 1, 5]
    fr = [arr(a, "Quicksort", "Pick a pivot, move smaller items to its left and larger to its right, then sort each side the same way. This uses the last item as the pivot.", [["n", len(a)]], bars=True)]
    comps = [0]

    def qs(lo, hi, depth):
        if lo >= hi:
            return
        p = a[hi]
        i = lo
        for j in range(lo, hi):
            comps[0] += 1
            if a[j] < p:
                a[i], a[j] = a[j], a[i]
                i += 1
        a[i], a[hi] = a[hi], a[i]
        fr.append(arr(a, f"Partition around {p}", f"Items below {p} moved left. {p} is now at index {i}, its final place.", [["pivot", p], ["comparisons", comps[0]], ["depth", depth]],
                      bars=True, c={i: "ok", **{k: "sel" for k in range(lo, i)}, **{k: "cmp" for k in range(i + 1, hi + 1)}}, r=[[lo, hi, "sel", "part"]], p={"pivot": i}))
        qs(lo, i - 1, depth + 1)
        qs(i + 1, hi, depth + 1)
    qs(0, len(a) - 1, 1)
    fr.append(arr(a, "Sorted", f"{comps[0]} comparisons. On average O(n log n). A bad pivot every time, such as on sorted input, gives O(n squared), so real libraries pick pivots carefully.",
                  [["comparisons", comps[0]]], bars=True, c={i: "ok" for i in range(len(a))}))
    return fr


def d_linearsort():
    a = [4, 1, 3, 4, 2, 1, 0, 3]
    k = 5
    cnt = [0] * k
    fr = [arr(a, "Counting sort", f"Values are small integers from 0 to {k - 1}. Count each value instead of comparing.", [["n", len(a)], ["k", k]], x2=("count", cnt[:]))]
    for i, x in enumerate(a):
        cnt[x] += 1
        if i in (0, 3, 7):
            fr.append(arr(a, f"Count {x}", f"count[{x}] becomes {cnt[x]}.", [["read", i + 1]], c={i: "cur"}, p={"i": i}, x2=("count", cnt[:], {x: "ok"})))
    pre = cnt[:]
    for i in range(1, k):
        pre[i] += pre[i - 1]
    fr.append(arr(a, "Running totals", "Add counts from the left. pre[v] is how many items are at most v, which tells where each value ends in the output.", [["k", k]], x2=("ends", pre)))
    out = [None] * len(a)
    for x in reversed(a):
        pre[x] -= 1
        out[pre[x]] = x
    fr.append(arr(out, "Output", "Walk the input from the right and drop each item into its slot. Equal values keep their order, so it is stable. O(n plus k), with no comparisons.",
                  [["comparisons", 0]], c={i: "ok" for i in range(len(out))}))
    b = [170, 45, 75, 90, 802, 24, 2, 66]
    for exp in (1, 10, 100):
        bk = [[] for _ in range(10)]
        for x in b:
            bk[(x // exp) % 10].append(x)
        b = [x for g in bk for x in g]
        fr.append(buckets([[str(i), g] for i, g in enumerate(bk)], f"Radix sort, {['ones', 'tens', 'hundreds'][[1, 10, 100].index(exp)]} digit", "Stable sort by one digit at a time, from the lowest. After the last digit the list is sorted.",
                          [["list now", " ".join(map(str, b))]]))
    return fr


def d_binsearch():
    a = [2, 5, 5, 5, 8, 11, 14, 19, 23]
    t = 5
    lo, hi = 0, len(a)
    fr = [arr(a, "Lower bound", f"Find the first index where the value is at least {t}. Keep a half open range lo to hi.", [["lo", lo], ["hi", hi]], r=[[0, len(a) - 1, "sel", "search"]])]
    while lo < hi:
        mid = (lo + hi) // 2
        go_left = a[mid] >= t
        fr.append(arr(a, f"mid = {mid}", f"a[{mid}] = {a[mid]} " + ("is at least 5, so the answer is mid or to its left. hi = mid." if go_left else "is below 5, so the answer is to the right. lo = mid plus 1."),
                      [["lo", lo], ["hi", hi], ["mid", mid]], c={mid: "cmp"}, p={"lo": lo, "mid": mid}, r=[[lo, hi - 1, "sel", "search"]]))
        if go_left:
            hi = mid
        else:
            lo = mid + 1
    fr.append(arr(a, "Answer", f"lo = hi = {lo}. The first 5 is at index {lo}. Upper bound, the first value above 5, works the same way and gives 4, so there are 3 fives.", [["lower bound", lo], ["upper bound", 4]],
                  c={lo: "ok", 1: "ok", 2: "ok", 3: "ok"}, p={"lo": lo}))
    piles, hrs = [3, 6, 7, 11], 8
    lo, hi = 1, max(piles)
    rows = []
    while lo < hi:
        mid = (lo + hi) // 2
        need = sum((p + mid - 1) // mid for p in piles)
        rows.append([lo, hi, mid, need, "fits" if need <= hrs else "too slow"])
        if need <= hrs:
            hi = mid
        else:
            lo = mid + 1
    for i in range(len(rows)):
        fr.append(grid(rows[:i + 1], "Binary search on the answer", f"Eat piles {piles} within {hrs} hours. What is the slowest speed that works? Hours needed only fall as speed rises, so search the speed." + (f" The answer is {lo}." if i == len(rows) - 1 else ""),
                       [["answer", lo if i == len(rows) - 1 else "?"]], cl=["lo", "hi", "speed", "hours", "result"], c=[[i, 4, "ok" if rows[i][4] == "fits" else "bad"]]))
    return fr


def d_twopointers():
    s = "abcabcbb"
    last = {}
    l, best, bl = 0, 0, 0
    fr = [arr(list(s), "Longest substring with no repeats", "A sliding window. Grow the right end. When a letter repeats, jump the left end past its last position.", [["best", 0]])]
    for r, ch in enumerate(s):
        jumped = ch in last and last[ch] >= l
        if jumped:
            l = last[ch] + 1
        last[ch] = r
        if r - l + 1 > best:
            best, bl = r - l + 1, l
        fr.append(arr(list(s), f"Add {ch} at {r}", (f"{ch} was already in the window, so move left to {l}. " if jumped else "") + f"Window is {s[l:r + 1]}, length {r - l + 1}.",
                      [["left", l], ["right", r], ["best", best]], c={r: "bad" if jumped else "cur"}, p={"l": l, "r": r}, r=[[l, r, "sel", "window"], [bl, bl + best - 1, "ok", "best"]]))
    fr.append(arr(list(s), "Done", f"The best is {s[bl:bl + best]}, length {best}. Each pointer only moves right, so O(n).", [["best", best]], c={i: "ok" for i in range(bl, bl + best)}))
    a = [1, 2, 4, 7, 11, 15]
    t = 15
    i, j = 0, len(a) - 1
    while i < j:
        sm = a[i] + a[j]
        fr.append(arr(a, "Two pointers on a sorted array", f"{a[i]} plus {a[j]} = {sm}. " + ("Found it." if sm == t else "Too small, move left up." if sm < t else "Too big, move right down."),
                      [["target", t], ["sum", sm]], c={i: "ok" if sm == t else "cmp", j: "ok" if sm == t else "cmp"}, p={"i": i, "j": j}))
        if sm == t:
            break
        if sm < t:
            i += 1
        else:
            j -= 1
    return fr


def d_divide():
    a = [38, 27, 43, 3, 9, 82, 10, 19]
    fr = [arr(a, "Merge sort", "Split the list in half until pieces have one item, then merge sorted pieces back together.", [["n", len(a)]], bars=True)]
    comps = [0]

    def ms(lo, hi, depth):
        if hi - lo < 1:
            return
        mid = (lo + hi) // 2
        ms(lo, mid, depth + 1)
        ms(mid + 1, hi, depth + 1)
        left, right = a[lo:mid + 1], a[mid + 1:hi + 1]
        i = j = 0
        k = lo
        while i < len(left) and j < len(right):
            comps[0] += 1
            if left[i] <= right[j]:
                a[k] = left[i]
                i += 1
            else:
                a[k] = right[j]
                j += 1
            k += 1
        a[k:hi + 1] = left[i:] + right[j:]
        fr.append(arr(a, f"Merge {lo} to {hi}", f"Two sorted halves become one sorted run of {hi - lo + 1}. Take the smaller front item each time.", [["depth", depth], ["comparisons", comps[0]]],
                      bars=True, r=[[lo, mid, "sel", "left"], [mid + 1, hi, "cmp", "right"]], c={x: "ok" for x in range(lo, hi + 1)}))
    ms(0, len(a) - 1, 1)
    fr.append(arr(a, "Sorted", f"log2 of 8 = 3 levels, each doing O(n) merge work. T(n) = 2T(n/2) plus O(n), which is O(n log n) in every case. {comps[0]} comparisons.", [["comparisons", comps[0]]],
                  bars=True, c={i: "ok" for i in range(len(a))}))
    return fr


def d_backtrack():
    N = 4
    cols = []
    fr = []
    tries = [0]

    def board(extra=None, bad=None):
        g = [["" for _ in range(N)] for _ in range(N)]
        c = []
        for r, cc in enumerate(cols):
            g[r][cc] = "Q"
            c.append([r, cc, "ok"])
        if extra:
            g[extra[0]][extra[1]] = "Q"
            c.append([extra[0], extra[1], "bad" if bad else "cur"])
        return g, c

    def safe(r, c):
        return all(cc != c and abs(cc - c) != r - rr for rr, cc in enumerate(cols))

    def solve(r):
        if r == N:
            return True
        for c in range(N):
            tries[0] += 1
            ok = safe(r, c)
            g, cc = board((r, c), not ok)
            if ok or len(fr) < 14:
                fr.append(grid(g, f"Row {r + 1}, column {c + 1}", ("Safe, place the queen and go to the next row." if ok else "Attacked by a queen above, try the next column."),
                               [["queens", len(cols) + (1 if ok else 0)], ["tries", tries[0]]], rl=[str(i + 1) for i in range(N)], cl=[str(i + 1) for i in range(N)], c=cc))
            if ok:
                cols.append(c)
                if solve(r + 1):
                    return True
                cols.pop()
                g, cc = board()
                fr.append(grid(g, "Backtrack", f"Row {r + 2} had no safe column. Remove the queen from row {r + 1} and try its next column.", [["queens", len(cols)], ["tries", tries[0]]],
                               rl=[str(i + 1) for i in range(N)], cl=[str(i + 1) for i in range(N)], c=cc))
        return False
    solve(0)
    g, cc = board()
    fr.append(grid(g, "Solved", f"Four queens, none attacking another, after {tries[0]} tries. Backtracking prunes a branch as soon as it breaks a rule.", [["tries", tries[0]], ["columns", " ".join(str(c + 1) for c in cols)]],
                   rl=[str(i + 1) for i in range(N)], cl=[str(i + 1) for i in range(N)], c=cc))
    return fr


def d_greedy():
    iv = [("A", 1, 4), ("B", 3, 5), ("C", 0, 6), ("D", 5, 7), ("E", 3, 9), ("F", 5, 9), ("G", 6, 10), ("H", 8, 11)]
    iv.sort(key=lambda x: x[2])
    T = 11
    g = [["" if not (s <= t < e) else "#" for t in range(T)] for _, s, e in iv]
    rl = [f"{n} {s}-{e}" for n, s, e in iv]
    fr = [grid(g, "Activity selection", "Pick the most meetings that do not overlap, in one room. Greedy rule, sort by end time and always take the one that ends first.", [["chosen", 0]], rl=rl, cl=[str(t) for t in range(T)])]
    end, chosen = -1, []
    for i, (nme, s, e) in enumerate(iv):
        take = s >= end
        if take:
            chosen.append(i)
            end = e
        c = [[r, t, "ok"] for r in chosen for t in range(iv[r][1], iv[r][2])]
        c += [[i, t, "cur" if take else "bad"] for t in range(s, e)]
        fr.append(grid(g, f"{nme}, {s} to {e}", (f"Starts at or after {iv[chosen[-2]][2] if len(chosen) > 1 else 0}, so take it. The room is busy until {e}." if take else f"Starts at {s}, before the room is free at {end}. Skip it."),
                       [["chosen", " ".join(iv[r][0] for r in chosen)], ["free from", end]], rl=rl, cl=[str(t) for t in range(T)], c=c))
    fr.append(grid(g, "Why greedy works here", f"Taking the earliest end leaves the most time for the rest. An exchange argument proves no other choice does better. {len(chosen)} meetings, O(n log n) for the sort.",
                   [["chosen", " ".join(iv[r][0] for r in chosen)]], rl=rl, cl=[str(t) for t in range(T)], c=[[r, t, "ok"] for r in chosen for t in range(iv[r][1], iv[r][2])]))
    return fr


def d_dpbasics():
    n = 7
    dp = [None] * (n + 1)
    dp[0], dp[1] = 1, 1
    fr = [arr(dp, "Climbing stairs", f"How many ways to climb {n} steps taking 1 or 2 at a time? ways(i) = ways(i minus 1) plus ways(i minus 2).", [["n", n]], lab=[str(i) for i in range(n + 1)], c={0: "ok", 1: "ok"})]
    for i in range(2, n + 1):
        dp[i] = dp[i - 1] + dp[i - 2]
        fr.append(arr([x if x is not None else "" for x in dp], f"ways({i})", f"Last move was 1 step from {i - 1} or 2 steps from {i - 2}. {dp[i - 1]} plus {dp[i - 2]} = {dp[i]}.",
                      [["i", i], ["ways", dp[i]]], lab=[str(k) for k in range(n + 1)], c={i: "cur", i - 1: "cmp", i - 2: "cmp", **{k: "ok" for k in range(i - 2)}}, p={"i": i}))
    fr.append(arr(dp, "Answer", f"{dp[n]} ways. Each subproblem is solved once, O(n) time. Only the last two values are needed, so space can be O(1).", [["ways", dp[n]]],
                  lab=[str(k) for k in range(n + 1)], c={k: "ok" for k in range(n + 1)}))
    return fr


def d_classicdp():
    a, b = "ABCBDAB", "BDCAB"
    m, n = len(a), len(b)
    L = [[0] * (n + 1) for _ in range(m + 1)]
    fr = [grid(L, "Longest common subsequence", f"Letters in the same order in both {a} and {b}, not always next to each other. cell(i, j) is the LCS of the first i and first j letters.",
               [["rows", a], ["columns", b]], rl=["-"] + list(a), cl=["-"] + list(b))]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                L[i][j] = L[i - 1][j - 1] + 1
            else:
                L[i][j] = max(L[i - 1][j], L[i][j - 1])
        fr.append(grid([r[:] for r in L], f"Row {a[i - 1]}", "Same letter, take the diagonal plus 1. Different, take the larger of up or left.", [["filled rows", i]], rl=["-"] + list(a), cl=["-"] + list(b),
                       c=[[i, j, "ok" if a[i - 1] == b[j - 1] else "cur"] for j in range(1, n + 1)]))
    i, j, out, path = m, n, [], []
    while i and j:
        path.append([i, j, "sel"])
        if a[i - 1] == b[j - 1]:
            out.append(a[i - 1])
            path[-1][2] = "ok"
            i, j = i - 1, j - 1
        elif L[i - 1][j] >= L[i][j - 1]:
            i -= 1
        else:
            j -= 1
    fr.append(grid(L, "Trace back", f"Walk back from the corner. Diagonal moves on matching letters spell {''.join(reversed(out))}, length {L[m][n]}. O(m times n) time.",
                   [["LCS", "".join(reversed(out))]], rl=["-"] + list(a), cl=["-"] + list(b), c=path))
    W = 5
    items = [("A", 1, 1), ("B", 3, 4), ("C", 4, 5), ("D", 2, 3)]
    K = [[0] * (W + 1) for _ in range(len(items) + 1)]
    for i, (nm, w, v) in enumerate(items, 1):
        for c in range(W + 1):
            K[i][c] = K[i - 1][c]
            if w <= c:
                K[i][c] = max(K[i][c], K[i - 1][c - w] + v)
    fr.append(grid(K, "0 1 knapsack", f"Items as name weight value, {', '.join(f'{n} {w} {v}' for n, w, v in items)}. Capacity {W}. Each cell is the best value with the first i items and capacity c. Best is {K[-1][-1]}.",
                   [["best value", K[-1][-1]]], rl=["none"] + [x[0] for x in items], cl=[str(c) for c in range(W + 1)], c=[[len(items), W, "ok"]]))
    return fr


def d_dppatterns():
    coins = [1, 3, 4]
    amt = 6
    INF = 99
    dp = [0] + [INF] * amt
    pick = [None] * (amt + 1)
    fr = [arr(["0"] + ["inf"] * amt, "Coin change, fewest coins", f"Coins {coins}. Make {amt}. dp[x] = 1 plus the minimum of dp[x minus c] for each coin c.", [["amount", amt]], lab=[str(i) for i in range(amt + 1)])]
    for x in range(1, amt + 1):
        for c in coins:
            if c <= x and dp[x - c] + 1 < dp[x]:
                dp[x] = dp[x - c] + 1
                pick[x] = c
        fr.append(arr([str(v) if v < INF else "inf" for v in dp], f"dp[{x}]", f"Best is coin {pick[x]} plus dp[{x - pick[x]}], giving {dp[x]} coins.", [["x", x], ["coins", dp[x]]],
                      lab=[str(i) for i in range(amt + 1)], c={x: "cur", x - pick[x]: "cmp"}, p={"x": x}))
    used, x = [], amt
    while x:
        used.append(pick[x])
        x -= pick[x]
    fr.append(arr([str(v) for v in dp], "Greedy would fail", f"Answer {dp[amt]} coins, {' plus '.join(map(str, used))}. Greedy takes the biggest coin first, 4 plus 1 plus 1, which is 3 coins. DP checks every option.",
                  [["DP", dp[amt]], ["greedy", 3]], lab=[str(i) for i in range(amt + 1)], c={amt: "ok"}))
    return fr


DEMOS = {
    "bigo": d_bigo, "recursion": d_recursion, "numbers": d_numbers, "bits": d_bits,
    "arrays": d_arrays, "prefix": d_prefix, "strings": d_strings, "matching": d_matching, "linked": d_linked, "fastslow": d_fastslow,
    "stacks": d_stacks, "queues": d_queues, "hashing": d_hashing, "hashmap": d_hashmap,
    "trees": d_trees, "bst": d_bst, "balanced": d_balanced, "heap": d_heap, "trie": d_trie, "segment": d_segment,
    "bfsdfs": d_bfsdfs, "topo": d_topo, "shortest": d_shortest, "mst": d_mst, "scc": d_scc,
    "sorting": d_sorting, "linearsort": d_linearsort, "binsearch": d_binsearch, "twopointers": d_twopointers, "divide": d_divide,
    "backtrack": d_backtrack, "greedy": d_greedy, "dpbasics": d_dpbasics, "classicdp": d_classicdp, "dppatterns": d_dppatterns,
}

if __name__ == "__main__":
    for k, f in DEMOS.items():
        fr = f()
        print(f"{k:12} {len(fr):3} frames  last: {fr[-1]['t']} | {fr[-1]['d'][:90]}")
