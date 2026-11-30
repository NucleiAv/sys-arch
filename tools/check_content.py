"""Content checks. Scene stats match their headers, scene steps name real nodes, quiz answers point at real options, sort rows use listed options, fill questions have a blank. Run: python tools/check_content.py"""
import os
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import yaml,glob
for f in sorted(glob.glob('content/**/*.yaml',recursive=True)):
    d=yaml.safe_load(open(f,encoding='utf-8'))
    if not isinstance(d,dict): continue
    def scs(d):
        for sc in d.get('scenes',[]) or []: yield sc
        for st in d.get('steps',[]) or []:
            if isinstance(st,dict):
                for sc in st.get('scenes',[]) or []: yield sc
    for sc in scs(d):
        n=len(sc.get('stats',[]))
        for i,s in enumerate(sc['steps']):
            if 'stats' in s and len(s['stats'])!=n: print(f,sc['title'][:30],i+1,s['stats'])
            for k in s.get('on',[])+[x for fl in s.get('flow',[]) for x in fl[:2]]+list((s.get('mark') or {}).keys()):
                if k not in sc['nodes']: print(f,'bad node',k)
    for q in (d.get('quiz') or []):
        if q.get('type') in (None,'mcq') and 'opts' in q and not (0<=q['a']<len(q['opts'])): print(f,'bad a',q['q'][:40])
        if q.get('type')=='sort':
            for r in q['rows']:
                if r[1] not in q['opts']: print(f,'sort row not in opts',r)
cnt=0
for f in sorted(glob.glob('content/**/*.yaml',recursive=True)):
    d=yaml.safe_load(open(f,encoding='utf-8'))
    if not isinstance(d,dict): continue
    rounds=(d.get('rounds') or [])+((d.get('desk') or {}).get('rounds') or [])
    for r in rounds:
        for q in r['items']:
            cnt+=1
            t=q.get('type')
            if t in (None,'mcq') and not (0<=q['a']<len(q['opts'])): print(f,'bad a',q['q'][:40])
            if t=='sort':
                for row in q['rows']:
                    if row[1] not in q['opts']: print(f,'row not in opts',row)
            if t=='fill' and '____' not in q['q']: print(f,'fill without blank')
print('round items',cnt)
for f in sorted(glob.glob('content/**/*.yaml',recursive=True)):
    d=yaml.safe_load(open(f,encoding='utf-8'))
    if not isinstance(d,dict): continue
    for sc in d.get('scenes',[]) or []:
        for k,n in sc['nodes'].items():
            extra=set(n)-{'label','x','y','kind','tag'}
            if extra: print(f,'node',k,'unexpected keys',extra)
