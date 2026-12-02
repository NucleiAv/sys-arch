"""Check every code question.

1. It has a language and a list of checks.
2. Every check pattern compiles.
3. The model answer's code passes every check, the same way the page checks it.
4. Each sample in bad, if given, fails at least one check, so the checks really catch mistakes.

Run: python tools/check_codepad.py
"""
import glob
import json
import re
import sys

import yaml

BRACKETS = {"graphql", "javascript", "json", "sql", "python", "protobuf", "hcl"}
STR = re.compile(r'"(?:\\.|[^"\\\n])*"|\'(?:\\.|[^\'\\\n])*\'|`(?:\\.|[^`\\])*`')


def bare(code, lang):
    s = STR.sub('""', code)
    if lang in ("javascript", "protobuf", "hcl", "graphql", "json"):
        s = re.sub(r"/\*[\s\S]*?\*/", "", s)
        s = re.sub(r"//[^\n]*", "", s)
    if lang in ("python", "bash", "yaml", "hcl", "graphql", "dockerfile", "ini"):
        s = re.sub(r"(^|\s)#[^\n]*", r"\1", s)
    if lang == "sql":
        s = re.sub(r"--[^\n]*", "", s)
    return s


def balanced(code, lang):
    st, pair = [], {")": "(", "]": "[", "}": "{"}
    for ch in bare(code, lang):
        if ch in "([{":
            st.append(ch)
        elif ch in pair:
            if not st or st.pop() != pair[ch]:
                return False
    return not st


def run(code, checks, lang):
    out = []
    if lang == "json":
        try:
            json.loads(code)
            out.append((True, "Valid JSON"))
        except Exception:
            out.append((False, "Valid JSON"))
    elif lang in BRACKETS:
        out.append((balanced(code, lang), "Brackets and braces are balanced"))
    for c in checks:
        pats = c[1] if isinstance(c[1], list) else [c[1]]
        hit = any(re.search(p, code, re.I) for p in pats)
        out.append((not hit if len(c) > 3 and c[3] == "not" else hit, c[0]))
    return out


def code_of(a):
    blocks = re.findall(r"```[\w-]*\n([\s\S]*?)```", a or "")
    return "\n".join(blocks) if blocks else (a or "")


def walk(o, path, f, found):
    if isinstance(o, dict):
        if o.get("tool") == "code":
            found.append((f, path, o))
        for k, v in o.items():
            walk(v, f"{path}.{k}", f, found)
    elif isinstance(o, list):
        for i, v in enumerate(o):
            walk(v, f"{path}[{i}]", f, found)


def main():
    found, bad = [], 0
    for f in sorted(glob.glob("content/**/*.yaml", recursive=True)):
        try:
            d = yaml.safe_load(open(f, encoding="utf-8"))
        except Exception:
            continue
        walk(d, "", f, found)
    for f, path, it in found:
        where = f"{f}{path}"
        lang, checks = it.get("lang"), it.get("checks")
        if not lang or not checks:
            print("no lang or checks", where)
            bad += 1
            continue
        for c in checks:
            for p in (c[1] if isinstance(c[1], list) else [c[1]]):
                try:
                    re.compile(p)
                except re.error as e:
                    print("bad pattern", where, p, e)
                    bad += 1
        for ok, label in run(code_of(it.get("a")), checks, lang):
            if not ok:
                print("model answer fails", where, "::", label)
                bad += 1
        for sample in it.get("bad") or []:
            if all(ok for ok, _ in run(sample, checks, lang)):
                print("bad sample passes every check", where, "::", sample[:60].replace("\n", " "))
                bad += 1
    print(f"code questions {len(found)}")
    print(f"code problems {bad}")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
