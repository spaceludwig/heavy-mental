import re, collections, json
AFF='/usr/share/hunspell/en_US.aff'; DIC='/usr/share/hunspell/en_US.dic'
rules=collections.defaultdict(list); cross={}
for line in open(AFF,encoding='utf-8'):
    p=line.split()
    if len(p)>=5 and p[0] in('PFX','SFX') and p[1] in cross or (len(p)>=5 and p[0] in ('PFX','SFX')):
        if len(p)==4: continue
        strip='' if p[2]=='0' else p[2]; add='' if p[3]=='0' else p[3].split('/')[0]
        cond=p[4]
        rx=re.compile((cond+'$') if p[0]=='SFX' else ('^'+cond))
        rules[p[1]].append((p[0],strip,add,rx))
    if len(p)==4 and p[0] in('PFX','SFX'): cross[p[1]]=(p[2]=='Y')
words={}; base=set()
def ok(w): return w.isascii() and w.isalpha() and w.islower()
for i,line in enumerate(open(DIC,encoding='utf-8')):
    if i==0: continue
    line=line.strip().split()[0] if line.strip() else ''
    if not line: continue
    w,_,fl=line.partition('/')
    if '!' in fl or not ok(w): continue
    base.add(w)
    forms={w}
    pf=[];sf=[]
    for f in fl:
        for typ,strip,add,rx in rules.get(f,[]):
            if not rx.search(w): continue
            if typ=='SFX':
                nw=(w[:len(w)-len(strip)] if strip else w)+add
                if strip and not w.endswith(strip): continue
                sf.append((f,nw))
            else:
                if strip and not w.startswith(strip): continue
                pf.append((f,add,strip))
    for f,nw in sf: forms.add(nw)
    for f,add,strip in pf:
        forms.add(add+w[len(strip):])
        if cross.get(f):
            for f2,nw in sf:
                if cross.get(f2): forms.add(add+nw[len(strip):])
    for x in forms:
        if ok(x): words[x]=words.get(x,False) or (x==w)
allw=sorted(w for w in words if 3<=len(w)<=15)
open('dict_all.txt','w').write('\n'.join(allw))
open('dict_base.txt','w').write('\n'.join(sorted(w for w in allw if w in base)))
print(len(allw), len([w for w in allw if w in base]))
c=collections.Counter(len(w) for w in allw); print(sorted(c.items()))
