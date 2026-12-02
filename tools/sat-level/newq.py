import json,re,glob
from wordfreq import zipf_frequency as zf
R='/home/claude/sat/sat-level/data'
old=[];
for f in sorted(glob.glob(R+'/satq-*.js')):
    s=open(f).read(); d=json.loads(s[s.index('=',40)+1:].rstrip().rstrip(';'))
    for q in d['groups'][0]['questions']: q['set']=d['id']; old.append(q)
key=lambda s: re.sub(r'\W','',(s or '').lower())[:80]
of={q['from'] for q in old}; ok={key(q['stem']) for q in old}
K=json.load(open('keep.json'))
new=[q for q in K if f"{q['id']}#{q['n']}" not in of and key(q['stem']) not in ok]
print('old',len(old),'keep',len(K),'new',len(new))
# old tier diff boundaries
L=json.load(open('/dev/stdin')) if False else None
def diff(o): return sum(zf(x.split()[0],'en') for x in o)/len(o)
tiers={}
lst=re.search(r'TK_EXAM_LIST=(\[.*?\]);',open(R+'/exams.js').read()).group(1); lst=json.loads(lst)
tier_of={x['id']:x['tier'] for x in lst}
import statistics
for t in range(3):
    ds=[diff([y.lower() for y in q['opts']]) for q in old if tier_of[q['set']]==t]
    print(t,len(ds),round(min(ds),2),round(max(ds),2),round(statistics.median(ds),2))
from collections import Counter
print(Counter(q['id'][:3] for q in new).most_common(20))
json.dump(new,open('new.json','w'),ensure_ascii=False)
