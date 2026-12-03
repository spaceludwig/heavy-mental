import itertools, re, json, collections
N=9
ROWS=[r for r in (''.join(p) for p in itertools.product('.#',repeat=N)) if '.' in r and all(len(x)>=3 for x in re.findall(r'\.+',r))]
RS=set(ROWS)
PAL=[r for r in ROWS if r==r[::-1]]
# valid column prefixes
PRE=set(r[:k] for r in ROWS for k in range(N+1))
out=[]
def conn(rows):
    wh=[(r,c) for r in range(N) for c in range(N) if rows[r][c]=='.']
    seen={wh[0]}; st=[wh[0]]
    while st:
        r,c=st.pop()
        for dr,dc in((1,0),(-1,0),(0,1),(0,-1)):
            x=(r+dr,c+dc)
            if 0<=x[0]<N and 0<=x[1]<N and rows[x[0]][x[1]]=='.' and x not in seen: seen.add(x); st.append(x)
    return len(seen)==len(wh)
def rec(rows):
    k=len(rows)
    if k==5:
        full=rows+[r[::-1] for r in rows[3::-1]]
        if all(''.join(full[r][c] for r in range(N)) in RS for c in range(N)) and conn(full):
            out.append(full)
        return
    for r in (PAL if k==4 else ROWS):
        nr=rows+[r]
        if all(''.join(x[c] for x in nr) in PRE for c in range(N)): rec(nr)
rec([])
print(len(ROWS),len(out))
def slots(g):
    L=[]
    for line in list(g)+[''.join(g[r][c] for r in range(N)) for c in range(N)]:
        L+= [len(x) for x in re.findall(r'\.+',line)]
    return L
good=[]
for g in out:
    b=sum(r.count('#') for r in g); L=slots(g)
    if b<=20 and len(L)<=36: good.append(g)
print(len(good))
json.dump(good,open('pats.json','w'))
c=collections.Counter()
for g in good:
    ac=[ [len(x) for x in re.findall(r'\.+',row)] for row in g]
    key=(9 in ac[4], tuple(sorted(set(l for r in (0,1,2,3) for l in ac[r] if 5<=l<=7))))
    c[key]+=1
for k,v in sorted(c.items(),key=lambda x:-x[1])[:20]: print(k,v)
import random; random.seed(1)
for g in random.sample(good,4): print('\n'.join(g),'\n')
