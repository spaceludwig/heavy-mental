import random, math, json, sys, time, collections
from lists import *
N=9
df={l.split()[0]:int(l.split()[1]) for l in open('df.txt')}
BASE=set(open('dict_base.txt').read().split())
COMMON=set(open('common2.txt').read().split())
BAN=set(open('ban.txt').read().split()) if __import__('os').path.exists('ban.txt') else set()
__import__('sys').path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import worksafe
BAN|={w for w in BASE|COMMON if worksafe.level(w)}  # work-safe: never fill a grid with these
pool=collections.defaultdict(dict)
for w in COMMON:
    if w in BAN or w in RUDE: continue
    L=len(w)
    if L==3 and w not in THREE: continue
    if 3<=L<=9:
        s=1+min(3,math.log10(1+df.get(w,0)))+(2 if (w in FIVE or L==3) else 0)-(0 if w in BASE else .8)
        if L==4 and w.endswith('s') and w[:-1] not in THREE: s-=1
        if L in (4,5,6) and df.get(w,0)==0 and w not in FIVE: s-=1.5
        if L>=5 and w not in BASE: s-=.5
        pool[L][w]=s
# Hand grades for every 4-8 letter candidate (tools/data/grades.txt): 3 everyday, 2 known to most
# well-read adults, 1 obscure, 0 never. Only 2s and 3s may fill a grid, and 3s are preferred.
GRADE={}
if __import__('os').path.exists('grades.txt'):
    GRADE={l.split()[0]:int(l.split()[1]) for l in open('grades.txt') if l.strip()}
    for L in range(4,9):
        pool[L]={w:(4.0 if GRADE[w]==3 else 3.0) for w in pool[L] if GRADE.get(w,0)>=2}
PUZ=[
("Heavy Mental","brainwave",["genius","wisdom"]),
("Shop Talk","workbench",["chisel","router"]),
("Morning Person","breakfast",["bacon","toast"]),
("Northern Exposure","snowstorm",["mitten","hockey"]),
("Loud Noises","amplifier",["guitar","encore"]),
("Plot Twist","character",["villain","mystery"]),
("Star Power","telescope",["galaxy","nebula"]),
("Word Nerd","crossword",["anagram","pangram"]),
("Mise en Place","casserole",["whisk","ladle"]),
("Time Out","stopwatch",["minute","second"]),
("Game Theory","checkmate",["bishop","knight"]),
("Road Trip","dashboard",["detour","cruise"]),
("Paper Chase","newspaper",["editor","column"]),
("Deep Water","submarine",["anchor","harbor"]),
("Green Thumb","",["trowel","sprout"]),
("Bookworm","",["library","chapter"]),
("Sweet Tooth","",["toffee","eclair"]),
("Night Owl","",["dream","snore"]),
("Heavy Lifting","",["squat","bench"]),
("Lab Notes","",["beaker","proton"]),
("Sea Legs","",["pirate","parrot"]),
("Money Talks","",["wallet","budget"]),
("Dog Days","",["poodle","beagle"]),
("High Notes","",["tenor","opera"]),
("Tech Support","",["reboot","laptop"]),
("Fast Food","",["burger","nachos"]),
("Rock Solid","",["granite","diamond"]),
("Second Nature","",["forest","meadow"]),
]
def slots_of(g):
    sl=[]
    for r in range(N):
        c=0
        while c<N:
            if g[r][c]!='#':
                s=c
                while c<N and g[r][c]!='#': c+=1
                sl.append([(r,x) for x in range(s,c)])
            else: c+=1
    for c in range(N):
        r=0
        while r<N:
            if g[r][c]!='#':
                s=r
                while r<N and g[r][c]!='#': r+=1
                sl.append([(x,c) for x in range(s,r)])
            else: r+=1
    return sl
import itertools, re
ROWS=[r for r in (''.join(p) for p in itertools.product('.#',repeat=N)) if '.' in r and all(len(x)>=3 for x in re.findall(r'\.+',r)) and r.count('#')<=4]
def pattern(rng,L,rp):
    rows=[None]*N
    for r in range(4):
        if r==rp:
            opts=[x for x in ROWS if x.startswith('.'*L+('#' if L<N else ''))]
        else: opts=ROWS
        rows[r]=rng.choice(opts)
    rows[4]='.'*N
    for r in range(4): rows[8-r]=rows[r][::-1]
    g=[list(r) for r in rows]
    nb=sum(r.count('#') for r in rows)
    if nb>20 or nb<10: return None
    sl=slots_of(g)
    if any(len(s)<3 for s in sl): return None
    if len(sl)>34 or sum(len(s)>=7 for s in sl)>5: return None
    wh=[(r,c) for r in range(N) for c in range(N) if g[r][c]!='#']
    seen={wh[0]}; st=[wh[0]]
    while st:
        r,c=st.pop()
        for dr,dc in((1,0),(-1,0),(0,1),(0,-1)):
            x=(r+dr,c+dc)
            if 0<=x[0]<N and 0<=x[1]<N and g[x[0]][x[1]]!='#' and x not in seen: seen.add(x); st.append(x)
    if len(seen)!=len(wh): return None
    return g
def fill(g,seeds,rng,deadline):
    sl=slots_of(g)
    words={}; idx={}
    for L in set(len(s) for s in sl):
        ws=sorted(pool[L],key=lambda w:-(pool[L][w]+rng.random()*1.6))
        words[L]=ws; d=collections.defaultdict(int)
        for i,w in enumerate(ws):
            for p,ch in enumerate(w): d[(p,ch)]|=1<<i
        idx[L]=d
    grid={}
    for (r,c),ch in seeds.items(): grid[(r,c)]=ch
    used=set(); assign={}
    seedslots=set()
    for i,s in enumerate(sl):
        if all(x in grid for x in s):
            seedslots.add(i); assign[i]=''.join(grid[x] for x in s); used.add(assign[i])
    full={L:(1<<len(words[L]))-1 for L in words}
    def dom(i):
        s=sl[i]; L=len(s); m=full[L]
        for p,x in enumerate(s):
            if x in grid:
                m&=idx[L].get((p,grid[x]),0)
                if not m: return 0
        return m
    nodes=[0]
    def rec():
        nodes[0]+=1
        if nodes[0]%200==0 and time.time()>deadline: raise TimeoutError
        best=None;bm=0;bc=10**9
        for i in range(len(sl)):
            if i in assign: continue
            m=dom(i); c=m.bit_count()
            if c==0: return False
            if c<bc: best,bm,bc=i,m,c
        if best is None: return True
        s=sl[best]; L=len(s); tries=0
        while bm and tries<14:
            low=bm&-bm; j=low.bit_length()-1; bm^=low
            w=words[L][j]
            if w in used: continue
            tries+=1
            newly=[x for x in s if x not in grid]
            for p,x in enumerate(s): grid[x]=w[p]
            assign[best]=w; used.add(w)
            # completed crossing slots must be words
            ok=True
            for i2 in range(len(sl)):
                if i2 not in assign and all(x in grid for x in sl[i2]):
                    ww=''.join(grid[x] for x in sl[i2])
                    if ww not in pool[len(ww)] or ww in used: ok=False;break
            if ok:
                auto=[]
                for i2 in range(len(sl)):
                    if i2 not in assign and all(x in grid for x in sl[i2]):
                        ww=''.join(grid[x] for x in sl[i2]); assign[i2]=ww; used.add(ww); auto.append((i2,ww))
                if len(set(w for _,w in auto))==len(auto) and rec(): return True
                for i2,ww in auto: del assign[i2]; used.discard(ww)
            del assign[best]; used.discard(w)
            for x in newly: del grid[x]
        return False
    if rec():
        return [(s,assign[i]) for i,s in enumerate(sl)]
    return None
def score(res): return sum(pool[len(w)].get(w,3) for _,w in res)/len(res)
PATS=json.load(open('pats.json'))
def rot(s): return [(N-1-r,N-1-c) for r,c in reversed(s)]
def make(title,center,pair,seed,tlimit=45,marquee=True):
    rng=random.Random(seed); best=None; t0=time.time()
    L=len(pair[0]); cands=[]
    for g in PATS:
        sl=slots_of(g); nb=sum(r.count('#') for r in g)
        if not(12<=nb<=22) or len(sl)>36: continue
        if min(g[0].count('.'),g[8].count('.'),sum(r[0]=='.' for r in g),sum(r[8]=='.' for r in g))<5: continue
        hard=sum(len(x)**2 for x in sl if len(x)>=6)
        mq=[x for x in sl if len(x)==9 and rot(x)==x]
        if marquee and not mq: continue
        prs=[(x,rot(x)) for x in sl if len(x)==L and x<rot(x) and x[0][0]!=x[-1][0]+99]
        prs=[(x,y) for x,y in prs if not (marquee and (set(x)&set(mq[0]) and False))]
        for x,y in prs:
            for m in (mq if marquee else [None]):
                if m is not None and (x==m or y==m): continue
                cands.append((hard+rng.random()*40,g,m,x,y))
    cands.sort(key=lambda t:t[0]); n=0
    for _,g,m,x,y in cands[:1500]:
        if time.time()-t0>tlimit: break
        n+=1
        seeds={}
        if m is not None:
            for cell,ch in zip(m,center): seeds[cell]=ch
        a,b=pair if rng.random()<.5 else pair[::-1]
        bad=False
        for cell,ch in list(zip(x,a))+list(zip(y,b)):
            if seeds.get(cell,ch)!=ch: bad=True
            seeds[cell]=ch
        if bad: continue
        try: res=fill([list(r) for r in g],seeds,rng,time.time()+1.5)
        except TimeoutError: continue
        if res:
            ws=[w for _,w in res]
            if any(a!=b and b.startswith(a) and len(b)-len(a)<=2 for a in ws for b in ws): continue
            sc=score(res)
            if not best or sc>best[0]: best=(sc,[list(r) for r in g],res)
    print('cands',len(cands),'tried',n,file=sys.stderr)
    return best
# ---- larger grids (12x12): patterns are grown on the fly instead of read from pats.json ----
def runs_ok(g):
    for line in [''.join(r) for r in g]+[''.join(g[r][c] for r in range(N)) for c in range(N)]:
        if any(len(x)<3 for x in re.findall(r'\.+',line)): return False
    return True
def grow(rng,L,maxl=8):
    """A symmetric pattern made by cutting over-long slots until none is longer than maxl."""
    g=[['.']*N for _ in range(N)]; target=rng.randint(26,34)
    for _ in range(600):
        sl=slots_of(g); nb=sum(r.count('#') for r in g)
        long_=[s for s in sl if len(s)>maxl]
        if not long_ and nb>=target: break
        cand=long_ or [s for s in sl if len(s)>=6]
        if not cand: break
        s=rng.choice(cand); n=len(s)
        ps=[p for p in range(n) if (p==0 or p>=3) and (n-1-p==0 or n-1-p>=3)]
        if not ps: continue
        r,c=s[rng.choice(ps)]; r2,c2=N-1-r,N-1-c
        if g[r][c]=='#': continue
        g[r][c]=g[r2][c2]='#'
        if not runs_ok(g): g[r][c]=g[r2][c2]='.'
    sl=slots_of(g); nb=sum(r.count('#') for r in g)
    if any(len(s)>maxl for s in sl) or not 24<=nb<=36: return None
    if sum(len(s)>=7 for s in sl)>8 or sum(len(s)==3 for s in sl)>22: return None
    if any(all(ch=='#' for ch in r) for r in g): return None
    if not any(len(s)==L and s[0][0]==s[-1][0] for s in sl): return None
    wh=[(r,c) for r in range(N) for c in range(N) if g[r][c]!='#']; seen={wh[0]}; st=[wh[0]]
    while st:
        r,c=st.pop()
        for dr,dc in((1,0),(-1,0),(0,1),(0,-1)):
            x=(r+dr,c+dc)
            if 0<=x[0]<N and 0<=x[1]<N and g[x[0]][x[1]]!='#' and x not in seen: seen.add(x); st.append(x)
    return g if len(seen)==len(wh) else None
def make_big(pair,seed,tlimit=150,per=3.0):
    """Best fill found in tlimit seconds for an NxN grid with the two theme entries placed symmetrically, across."""
    rng=random.Random(seed); L=len(pair[0]); best=None; t0=time.time(); tried=0
    while time.time()-t0<tlimit:
        g=grow(rng,L)
        if not g: continue
        sl=slots_of(g)
        prs=[(x,rot(x)) for x in sl if len(x)==L and x<rot(x) and x[0][0]==x[-1][0] and 0<x[0][0]<N-1]
        if not prs: continue
        x,y=rng.choice(prs); a,b=pair if rng.random()<.5 else pair[::-1]
        seeds=dict(list(zip(x,a))+list(zip(y,b))); tried+=1
        try: res=fill([list(r) for r in g],seeds,rng,time.time()+per)
        except TimeoutError: continue
        if res:
            ws=[w for _,w in res]
            if any(p!=q and q.startswith(p) and len(q)-len(p)<=2 for p in ws for q in ws): continue
            # prefer everyday words, fewer three-letter entries and fewer black squares
            sc=score(res)-.012*sum(len(w)==3 for w in ws)-.01*sum(r.count('#') for r in g)
            if not best or sc>best[0]: best=(sc,g,res)
    print('patterns tried',tried,file=sys.stderr)
    return best
if __name__=='__main__':
    which=[int(x) for x in sys.argv[1].split(',')] if len(sys.argv)>1 else range(len(PUZ))
    OUTF='xw_raw_%s.json'%sys.argv[3]
    out=json.load(open(OUTF)) if __import__('os').path.exists(OUTF) else {}
    for i in which:
        t,c,p=PUZ[i]
        b=make(t,c,p,2000+i+int(sys.argv[2]),tlimit=70,marquee=False)
        if not b: print('FAIL',t); continue
        sc,g,res=b
        G=[row[:] for row in g]
        for s,w in res:
            for (r,cc),ch in zip(s,w): G[r][cc]=ch
        print(f'== {i} {t}  score {sc:.2f} words {len(res)}')
        for row in G: print(' '.join(x.upper() if x!='#' else '#' for x in row))
        print(' '.join(sorted(w for _,w in res)))
        out[str(i)]={'t':t,'g':[''.join(r) for r in G]}
        json.dump(out,open(OUTF,'w'))
