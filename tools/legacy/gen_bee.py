import random, collections, json
random.seed(20261203)
common=[w for w in open('common2.txt').read().split() if len(w)>=4]
BASE=set(open('dict_base.txt').read().split())
df={l.split()[0]:int(l.split()[1]) for l in open('df.txt')}
bymask=collections.defaultdict(list)
def mask(w):
    m=0
    for ch in set(w): m|=1<<(ord(ch)-97)
    return m
for w in common: bymask[mask(w)].append(w)
masks=list(bymask)
pang=[m for m in masks if bin(m).count('1')==7 and not m&(1<<18) and any(w in BASE and len(w)<=9 and df.get(w,0)>=6 for w in bymask[m])]
print(len(pang),'pangram sets')
out=[]
for pm in pang:
    subs=[m for m in masks if m&pm==m]
    letters=[chr(97+i) for i in range(26) if pm>>i&1]
    if sum(l in 'aeiou' for l in letters) not in (2,3): continue
    cands=[]
    for c in letters:
        cb=1<<(ord(c)-97)
        ws=[w for m in subs if m&cb for w in bymask[m]]
        pts=sum(1 if len(w)==4 else len(w)+(7 if mask(w)==pm else 0) for w in ws)
        if 24<=len(ws)<=50 and 90<=pts<=220: cands.append((c,len(ws),pts))
    if cands:
        c,n,p=random.choice(cands)
        out.append((c+''.join(l for l in letters if l!=c),n,p,max(bymask[pm],key=lambda w:df.get(w,0))))
random.shuffle(out)
print(len(out)); print(out[:12])
print(' '.join(o[3] for o in out))
out=out[:500]
json.dump([o[0] for o in out],open('bee_bank.json','w'))

c=out[3][0]; pm=mask(c)
ws=sorted(w for m in masks if m&pm==m and m&mask(c[0]) for w in bymask[m]); print(c, ' '.join(ws))
c=out[7][0]; pm=mask(c)
ws=sorted(w for m in masks if m&pm==m and m&mask(c[0]) for w in bymask[m]); print(c, ' '.join(ws))
