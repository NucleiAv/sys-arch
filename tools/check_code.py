"""Check that every code block in the content is written the way its language is really written.

Run from the repository root:  python tools/check_code.py [content_dir]

Finds fenced blocks (```lang ... ```) in every string in the YAML, plus `code`, `solution` and
`a_code` fields, then checks by language.
  python       compiles (snippets that are only fragments can opt out with a `# fragment` line)
  json         parses
  yaml         parses (Kubernetes, Compose, Actions, Ansible)
  brace langs  hcl, proto, go, java, js, ts, c, rego, bicep, graphql, nginx, groovy, rust
               braces balance, and every line inside a { } block is indented deeper than the line that opened it
  any          no tab characters mixed with spaces, no line squashed with ; } { into one long line
"""
import glob, json, os, re, sys, warnings
import yaml

ROOT = sys.argv[1] if len(sys.argv) > 1 else "content"
BRACE = {"hcl", "terraform", "tf", "proto", "protobuf", "go", "java", "js", "javascript", "ts", "typescript", "c", "cpp", "rego",
         "bicep", "graphql", "gql", "nginx", "groovy", "rust", "kotlin", "swift", "css", "csharp", "cs", "promql", "kql"}
FENCE = re.compile(r"```([\w+-]*)[^\n]*\n(.*?)```", re.S)
problems = []


def guess(code):
    c = code.strip()
    if re.search(r"^\s*(def |class |import |from \w+ import|for .* in .*:|if .*:|while .*:|print\()", c, re.M) and not re.search(r"[{};]\s*$", c, re.M):
        return "python"
    if re.match(r"^[\[{]", c):
        try:
            json.loads(c); return "json"
        except Exception:
            pass
    if re.search(r"^(syntax|service|message|resource|provider|variable|terraform|module|output|data|locals|package|func|type)\b.*\{\s*$", c, re.M):
        return "brace"
    if re.search(r"^(apiVersion|kind|services|steps|jobs|on|hosts|name|- name):", c, re.M):
        return "yaml"
    return ""


def brace_check(code, where):
    lines = code.rstrip("\n").split("\n")
    depth, stack = 0, []
    for i, ln in enumerate(lines, 1):
        s = re.sub(r'"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'|//.*|#.*', "", ln)
        ind = len(ln) - len(ln.lstrip(" "))
        stripped = ln.strip()
        if stack and stripped and not stripped.startswith(("}", ")", "]")) and ind <= stack[-1][0]:
            problems.append((where, f"line {i} is not indented inside the block opened on line {stack[-1][1]}: {stripped[:60]}"))
        for ch in s:
            if ch in "{([":
                stack.append((ind, i))
            elif ch in "})]":
                if not stack:
                    problems.append((where, f"line {i} closes a bracket that was never opened")); return
                stack.pop()
        if stripped.count(";") >= 2 and re.search(r";\s*\S", stripped) and not stripped.startswith(("for", "//")):
            problems.append((where, f"line {i} squashes several statements onto one line: {stripped[:60]}"))
    if stack:
        problems.append((where, f"{len(stack)} bracket(s) never closed, first opened on line {stack[0][1]}"))


def check(code, lang, where):
    lang = (lang or "").lower()
    if "\t" in code and re.search(r"^ +\S", code, re.M):
        problems.append((where, "mixes tabs and spaces"))
    kind = lang or guess(code)
    if kind in ("python", "py"):
        if re.search(r"^\s*#\s*fragment", code, re.M):
            return
        try:
            with warnings.catch_warnings():
                warnings.simplefilter("ignore")
                compile(code, where, "exec")
        except SyntaxError as e:
            problems.append((where, f"python does not compile, line {e.lineno}: {e.msg}"))
    elif kind == "json":
        try:
            json.loads(code)
        except Exception as e:
            problems.append((where, f"json does not parse: {e}"))
    elif kind in ("yaml", "yml"):
        try:
            list(yaml.safe_load_all(code))
        except Exception as e:
            problems.append((where, "yaml does not parse: " + str(e).split("\n")[0]))
    elif kind in BRACE or kind == "brace":
        brace_check(code, where)


def walk(v, where, key=""):
    if isinstance(v, dict):
        for k, x in v.items():
            walk(x, f"{where}.{k}", str(k))
    elif isinstance(v, list):
        for i, x in enumerate(v):
            walk(x, f"{where}[{i}]", key)
    elif isinstance(v, str):
        if key in ("code", "solution", "a_code") and "```" not in v:
            check(v, "", where)
        for m in FENCE.finditer(v):
            check(m.group(2), m.group(1), where + (f" ({m.group(1)})" if m.group(1) else ""))


n = 0
for f in sorted(glob.glob(os.path.join(ROOT, "**", "*.yaml"), recursive=True)):
    try:
        d = yaml.safe_load(open(f, encoding="utf-8"))
    except Exception:
        continue
    n += 1
    walk(d, f.replace("\\", "/"))
for w, msg in problems:
    print(f"{w}: {msg}")
print(f"{n} files checked, {len(problems)} code problems")
sys.exit(1 if problems else 0)
