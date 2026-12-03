import json,re,glob,random
from val import parse,lem,P
items=[]
for f in sorted(glob.glob('b*.txt')): items+=parse(f)
assert len(items)==500
rnd=random.Random(2026)
rnd.shuffle(items)
pos=[i%4 for i in range(500)]; rnd.shuffle(pos)
out=[]
for i,(q,ap) in enumerate(zip(items,pos)):
    key=q['opts'][0]; ds=q['opts'][1:]; rnd.shuffle(ds)
    opts=ds[:ap]+[key]+ds[ap:]
    toks=re.findall(r"[A-Za-z]+",q['p'])
    ps=[]; 
    for t in toks:
        l=lem(t)
        if l and l not in ps: ps.append(l)
    ol=[lem(o.split()[0]) for o in opts]
    sat=ps+[x for x in ol if x and x not in ps]
    def gl(o):
        l=lem(o.split()[0]); v=P.get(l) if l else None
        return {'w':o,'zh':(v or {}).get('c',''),'d':(v or {}).get('d','')}
    out.append({'n':i+1,'passage':q['p'],'opts':opts,'ans':'ABCD'[ap],'gloss':[gl(o) for o in opts],'sat':sat,'wc':len(q['p'].split())})
json.dump(out,open('mock.json','w'),ensure_ascii=False)
import collections
print(collections.Counter(x['ans'] for x in out), min(len(x['sat']) for x in out), sum(len(x['sat']) for x in out)/500, sum(x['wc'] for x in out)/500)
print(sum(1 for x in out for g in x['gloss'] if not g['zh']),'opts without gloss')
X=dict(l.strip().split('=',1) for l in open('gloss_extra.txt') if '=' in l)
for q in out:
    for g in q['gloss']:
        if not g['zh']: g['zh']=X.get(g['w'],'')
json.dump(out,open('mock.json','w'),ensure_ascii=False)
print('nogloss',sum(1 for q in out for g in q['gloss'] if not g['zh']))
