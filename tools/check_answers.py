"""Check every interview question two ways.

1. The model answer must hit every key point, using the same word match as the page.
2. Every key point must be taught on the page before the practice, so a learner can
   find it. At least two of its key words must appear in the teaching parts. Teaching parts are the idea, how it works, terms, scenarios, trade-offs,
   mistakes, security, deep dives, the big picture and the diagrams and scenes.

Run: python tools/check_answers.py [--verbose]
"""
import glob
import os
import re
import sys

import yaml

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from synonyms import expand  # noqa: E402

TEACH = ["lede", "idea", "walk", "how", "terms", "life", "tradeoffs", "mistakes", "security", "deep", "hld", "ask", "reqs",
         "api", "data", "diagrams", "scenes", "security_diagrams", "idea_diagrams", "trade_intro"]
WHERE = [("idea", "idea"), ("walk", "walk"), ("terms", "words"), ("how", "how"), ("diagrams", "how"), ("scenes", "watch"), ("life", "life"),
         ("tradeoffs", "trade"), ("mistakes", "mistakes"), ("security", "security"), ("security_diagrams", "security"),
         ("ask", "ask"), ("reqs", "reqs"), ("api", "api"), ("data", "data"), ("hld", "hld"), ("deep", "deep")]


def norm(s):
    return " " + re.sub(r"[^a-z0-9%.]+", " ", str(s).lower()) + " "


def nkey(w):
    return re.sub(r"[^a-z0-9%.]+", " ", str(w).lower()).strip()


def hit(t, words):
    for w in words:
        w = nkey(w)
        if not w:
            continue
        if " " + w in t or w + " " in t or (len(w) > 4 and w in t):
            return True
    return False


def flat(v):
    if v is None:
        return ""
    if isinstance(v, str):
        return v
    if isinstance(v, dict):
        return " ".join(flat(x) for x in v.values())
    if isinstance(v, (list, tuple)):
        return " ".join(flat(x) for x in v)
    return str(v)


def items_of(L):
    out = [("interview", q) for q in L.get("interview") or []]
    t = L.get("task")
    if isinstance(t, dict):
        out += [("task", q) for q in t.get("items") or []]
    rounds = (L.get("desk") or {}).get("rounds", []) + (L.get("rounds") or [] if L.get("kind") == "practice" else [])
    out += [("desk", q) for r in rounds for q in r.get("items") or [] if q.get("type") == "open"]
    return out


def where_taught(L, words):
    for key, part in WHERE:
        if hit(norm(flat(L.get(key))), words):
            return part
    return None


def main():
    verbose = "--verbose" in sys.argv
    bad_answer, not_taught = [], []
    files = sorted(glob.glob("content/learn/*.yaml") + glob.glob("content/infra/*.yaml") + glob.glob("content/cloud/*.yaml") + glob.glob("content/design/*.yaml"))
    n = 0
    for f in files:
        if os.path.basename(f).startswith("_"):
            continue
        L = yaml.safe_load(open(f, encoding="utf-8"))
        teach = norm(" ".join(flat(L.get(k)) for k in TEACH))
        for kind, q in items_of(L):
            n += 1
            a = norm(q.get("a", ""))
            for k in q.get("keys") or []:
                if not hit(a, expand(k[1])):
                    bad_answer.append((f, q["q"][:70], k[0]))
                if kind == "desk":
                    continue
                words = [nkey(w) for w in k[1] if nkey(w)]
                if len([w for w in words if hit(teach, [w])]) < min(2, len(words)):
                    not_taught.append((f, q["q"][:70], k[0]))
    bank = yaml.safe_load(open("content/interview.yaml", encoding="utf-8"))
    for key, v in bank.items():
        if not isinstance(v, list):
            continue
        for q in v:
            if not isinstance(q, dict) or "keys" not in q:
                continue
            n += 1
            a = norm(q.get("a", ""))
            for k in q.get("keys") or []:
                if not hit(a, expand(k[1])):
                    bad_answer.append(("content/interview.yaml", q["q"][:70], k[0]))
    print(f"questions {n}")
    print(f"model answers missing a key point: {len(bad_answer)}")
    print(f"key points not taught on the page: {len(not_taught)}")
    if verbose:
        for x in bad_answer:
            print("ANSWER", *x, sep=" | ")
        for x in not_taught:
            print("TEACH ", *x, sep=" | ")
    return 1 if bad_answer or not_taught else 0


if __name__ == "__main__":
    sys.exit(main())
