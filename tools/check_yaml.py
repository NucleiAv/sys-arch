"""Parse every content YAML file and print one line per error. Run: python tools/check_yaml.py"""
import glob, os, sys
import yaml
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
bad = 0
for f in sorted(glob.glob("content/**/*.yaml", recursive=True)):
    try:
        yaml.safe_load(open(f, encoding="utf-8"))
    except yaml.YAMLError as e:
        bad += 1
        m = getattr(e, "problem_mark", None)
        print(f"{f}:{m.line + 1 if m else '?'}: {getattr(e, 'problem', e)}")
print("yaml ok" if not bad else f"{bad} yaml errors")
sys.exit(1 if bad else 0)
