import json,re,sys,glob,collections
P=json.load(open('pool.json'))
def lem(t):
    t=t.lower()
    c=[t]
    for suf,rep in [('ies','y'),('ied','y'),('ily','y'),('ies','ie'),('es',''),('s',''),('ed',''),('ed','e'),('d',''),('ing',''),('ing','e'),('ly',''),('ally','al'),('ally',''),('er',''),('est',''),('ness',''),('ment','')]:
        if t.endswith(suf) and len(t)-len(suf)>=3:
            b=t[:-len(suf)]+rep; c.append(b)
            if suf in('ed','ing') and len(b)>3 and b[-1]==b[-2]: c.append(b[:-1])
    for x in c:
        if x in P: return x
    return None
def parse(f):
    out=[]
    for ln in open(f,encoding='utf-8'):
        ln=ln.strip()
        if not ln or ln.startswith('#'): continue
        a,b=ln.split('|||'); opts=[o.strip() for o in b.split(';')]
        out.append({'p':a.strip(),'opts':opts})
    return out
if __name__=='__main__':
    allk=collections.Counter(); bad=0; n=0
    for f in sorted(glob.glob('b*.txt')):
        for i,q in enumerate(parse(f),1):
            n+=1
            wc=len(q['p'].split()); 
            toks=re.findall(r"[A-Za-z]+",q['p'])
            ps={lem(t) for t in toks}-{None}
            os_=[lem(o.split()[0]) for o in q['opts']]
            sat=ps|set(x for x in os_ if x)
            allk[q['opts'][0].lower()]+=1
            prob=[]
            if q['p'].count('_____')!=1: prob.append('blank')
            if not 40<=wc<=65: prob.append(f'wc{wc}')
            if len(q['opts'])!=4: prob.append('nopts')
            if None in os_ and '-v' in sys.argv: prob.append('optnotSAT:'+','.join(o for o,l in zip(q['opts'],os_) if not l))
            if len(sat)<8: prob.append(f'sat{len(sat)}:'+','.join(sorted(sat)))
            if prob: bad+=1; print(f,i,prob, q['opts'][0])
    d=[k for k,v in allk.items() if v>1]
    print('items',n,'problems',bad,'dup keys',d)
