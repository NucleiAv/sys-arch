"""Advisory check. Flag practice questions whose words fit another lesson much better than their own.

Run: python tools/check_placement.py
Review each flag by hand. Basic questions in an overview lesson are often fine.
"""
import glob, os, re, math, sys
from collections import Counter
import yaml

os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TEACH = ["title", "lede", "idea", "walk", "how", "terms", "life", "tradeoffs", "mistakes", "security", "deep", "hld", "ask", "tags", "short"]
STOP = set("""a an the and or of to in on for is are be it this that with as by at from your you we our can do does how what why
when which who will would should not no if then than so into out up use used using one two more most each other its their they them
there here about over also just only very much many some any all new make makes like such may must need needs get gets give gives
has have had was were been being i my me he she his her us vs per via""".split())


def flat(v):
    if isinstance(v, dict):
        return " ".join(flat(x) for x in v.values())
    if isinstance(v, (list, tuple)):
        return " ".join(flat(x) for x in v)
    return "" if v is None else str(v)


def words(t):
    return [w for w in re.findall(r"[a-z][a-z0-9]+", t.lower()) if w not in STOP and len(w) > 2]


pages = {}
for f in sorted(glob.glob("content/learn/*.yaml") + glob.glob("content/infra/*.yaml") + glob.glob("content/cloud/*.yaml") + glob.glob("content/design/*.yaml")):
    b = os.path.basename(f)
    if b.startswith("_"):
        continue
    L = yaml.safe_load(open(f, encoding="utf-8"))
    if L.get("kind") == "practice":
        continue
    pages[f] = L

df = Counter()
vec = {}
for f, L in pages.items():
    c = Counter(words(" ".join(flat(L.get(k)) for k in TEACH)))
    vec[f] = c
    df.update(set(c))
N = len(pages)
idf = {w: math.log(N / (1 + n)) + 1 for w, n in df.items()}


def tfidf(c):
    v = {w: (1 + math.log(n)) * idf.get(w, math.log(N) + 1) for w, n in c.items()}
    norm = math.sqrt(sum(x * x for x in v.values())) or 1
    return {w: x / norm for w, x in v.items()}


pv = {f: tfidf(c) for f, c in vec.items()}


def cos(a, b):
    return sum(x * b.get(w, 0) for w, x in a.items())


rows = []
for f, L in pages.items():
    items = [("interview", q) for q in L.get("interview") or []] + [("quiz", q) for q in L.get("quiz") or []]
    for kind, q in items:
        text = q["q"] + " " + flat(q.get("a")) + " " + flat(q.get("keys")) + " " + flat(q.get("opts")) + " " + flat(q.get("rows"))
        qv = tfidf(Counter(words(text)))
        scores = sorted(((cos(qv, pv[g]), g) for g in pages), reverse=True)
        own = cos(qv, pv[f])
        best, bf = scores[0]
        rank = [g for _, g in scores].index(f) + 1
        if bf != f and best > own * 1.25 and rank > 2:
            rows.append((best / max(own, 1e-6), kind, os.path.relpath(f), os.path.relpath(bf), rank, q["q"][:110]))
for r in sorted(rows, reverse=True):
    print(f"{r[0]:.2f} {r[1]:9} {r[2]:32} -> {r[3]:32} rank {r[4]:2} | {r[5]}")
print(len(rows), "flagged")
