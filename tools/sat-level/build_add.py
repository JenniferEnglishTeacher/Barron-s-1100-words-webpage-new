import json,random,re
from wordfreq import zipf_frequency as zf
R='/home/claude/sat/sat-level'
new=json.load(open('new2.json'))
for q in new: q['diff']=sum(zf(x.split()[0].lower(),'en') for x in q['opts'])/len(q['opts'])
def tier(d): return 0 if d>=3.19 else 1 if d>=2.73 else 2
src=open(R+'/data/exams.js').read()
lst=json.loads(re.search(r'TK_EXAM_LIST=(\[.*?\]);',src).group(1))
TIERS=json.loads(re.search(r'SATQ_TIERS=(\[.*?\]);',src).group(1))
start=len(lst)+1; i=start; added=[]
note='題目選自歷屆國中・高中・高職英文教師甄試的單句字彙選擇題（難度近 Digital SAT Words in Context）。滑過 SAT 單字＝中英解釋＋發音，點兩下＝開字卡。答錯自動登錄錯題本。'
for t in range(3):
    K=sorted([q for q in new if tier(q['diff'])==t],key=lambda q:(-q['diff'],q['id'],q['n']))
    N=max(1,len(K)//20); sets=[K[j*20:(j+1)*20] for j in range(N)]; sets[-1]+=K[N*20:]
    for s in sets:
        rnd=random.Random(i);s=s[:];rnd.shuffle(s)
        sid='satq-%02d'%i; qs=[]
        for k,q in enumerate(s,1):
            lv='國中' if q['level'].startswith('國中') else '高職' if q['level'].startswith('高職') else '高中'
            qs.append({'n':k,'stem':q['stem'],'opts':q['opts'],'ans':q['ans'],'src':f"{q['year']} 學年度 {lv}教甄 · 原卷第 {q['n']} 題",'from':q['id']+'#'+str(q['n'])})
        ex={'id':sid,'year':i,'level':TIERS[t][0],'title':f'SAT 難度詞彙題 Set {i}','part':f"{TIERS[t][0]}　{TIERS[t][1]}　· {len(qs)} 題",
            'note':note,'source':'','official':True,'groups':[{'section':'Vocabulary in Context','passage':[],'questions':qs}]}
        open(f'{R}/data/{sid}.js','w').write('window.TK_EXAMS=window.TK_EXAMS||{};\nwindow.TK_EXAMS["%s"]=%s;\n'%(sid,json.dumps(ex,ensure_ascii=False,indent=0)))
        e={'id':sid,'set':i,'tier':t,'level':TIERS[t][0],'title':ex['title'],'count':len(qs),'sample':[q['opts']['ABCDE'.index(q['ans'])] for q in s[:4]]}
        lst.append(e); added.append(e); i+=1
open(R+'/data/exams.js','w').write('window.TK_EXAM_LIST=%s;\nwindow.SATQ_TIERS=%s;\n'%(json.dumps(lst,ensure_ascii=False),json.dumps(TIERS,ensure_ascii=False)))
print('added sets',len(added),'qs',sum(x['count'] for x in added),'per tier',[sum(1 for x in added if x['tier']==t) for t in range(3)],'total sets',len(lst),'total qs',sum(x['count'] for x in lst))
