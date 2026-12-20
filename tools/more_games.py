#!/usr/bin/env python3
"""Build the banks for Step Change, Flyweight and Mixed Signals.

  python3 tools/more_games.py ladder   -> src/data/ladder_bank.json   (word ladders)
  python3 tools/more_games.py mini     -> src/data/mini_bank.json     (5x5 crosswords; takes a few minutes)
  python3 tools/more_games.py mix      -> src/data/mix_bank.json      (anagram chains)
  python3 tools/more_games.py all

Step Change   A start word, an end word, and the shortest route between them through everyday words (grade 3
              in tools/data/grades.txt), 3 to 6 steps. Pairs in tools/data/ladder_pairs.txt are tried first;
              random pairs fill the bank to --ladders.
Flyweight     5x5 grids in which at least 85 letters in 100 are crossed, filled only with words that already have a
              hand-written clue in the Middleweight bank or a weekly batch, and clued with those clues.
Mixed Signals From tools/data/mix_themes.txt. A final word of 5 or 6 letters from the theme, and one more theme
              word for each of its letters, scrambled, with the square that feeds the final word marked.

Under Wraps needs no tool: its lines are src/data/crypt_lines.txt, one a line.
Standard library only. Run python3 src/build.py afterwards.
"""
import os, sys, re, json, glob, random, time, argparse, collections
T=os.path.dirname(os.path.abspath(__file__)); R=os.path.dirname(T); sys.path.insert(0,T)
import worksafe
D=os.path.join(T,'data'); OUT=os.path.join(R,'src','data')
def valid(): return {l.split(',')[0] for l in open(os.path.join(R,'docs','words.csv'),encoding='utf-8')}
def grades(): return dict(l.split() for l in open(os.path.join(D,'grades.txt')))
def dump(name,bank):
    with open(os.path.join(OUT,name),'w',encoding='utf-8') as f:
        f.write('[\n'+',\n'.join(json.dumps(p,separators=(',',':'),ensure_ascii=False) for p in bank)+'\n]\n')

# ---------------- Step Change ----------------
def ladder(a):
    rnd=random.Random(a.seed); G=grades(); V=valid()
    ok=lambda w,g: w in V and G.get(w) in g and not worksafe.level(w) and w not in ('lice','vile','slay','slew','gore')
    words={n:[w for w in G if len(w)==n and ok(w,'3')] for n in (4,5)}
    def graph(n,extra=()):
        b=collections.defaultdict(list)
        for w in set(words[n])|set(extra):
            for i in range(n): b[w[:i]+'_'+w[i+1:]].append(w)
        return b
    def path(b,s,t):
        prev={s:None}; q=collections.deque([s])
        while q:
            w=q.popleft()
            if w==t:
                p=[]
                while w: p.append(w); w=prev[w]
                return p[::-1]
            for i in range(len(w)):
                for x in b[w[:i]+'_'+w[i+1:]]:
                    if x not in prev: prev[x]=w; q.append(x)
    bank=[]; seen=set()
    for ln in open(os.path.join(D,'ladder_pairs.txt')):
        if ln.startswith('#') or not ln.strip(): continue
        s,t=ln.split()
        if len(s)!=len(t) or len(s) not in (4,5) or not ok(s,'23') or not ok(t,'23') or s in seen or t in seen: continue
        p=path(graph(len(s),(s,t)),s,t)
        if p and 3<=len(p)-1<=6: bank.append(p); seen|={s,t}
    hand=len(bank); b4=graph(4); pool=[w for w in words[4] if not w.endswith('s')]; tries=0
    while len(bank)<a.ladders and tries<200000:
        tries+=1; s,t=rnd.sample(pool,2)
        if s in seen or t in seen or sum(x!=y for x,y in zip(s,t))<4: continue
        p=path(b4,s,t)
        if p and 4<=len(p)-1<=5: bank.append(p); seen|={s,t}
    rnd.shuffle(bank); dump('ladder_bank.json',bank)
    print('ladders:',len(bank),'of which hand-picked',hand,'; steps',collections.Counter(len(p)-1 for p in bank))

# ---------------- Flyweight ----------------
def clues():
    c=collections.defaultdict(list)
    src=[json.load(open(os.path.join(OUT,'xw_bank.json'),encoding='utf-8'))]
    for f in sorted(glob.glob(os.path.join(R,'docs','puzzles','*.json'))): src.append(json.load(open(f,encoding='utf-8')).get('crosswords',[]))
    for ps in src:
        for p in ps:
            for w,cl in p['c'].items():
                if cl not in c[w]: c[w].append(cl)
    return c

def mini(a):
    import kids_fill as K
    K.N=5; N=5; rnd=random.Random(a.seed); C=clues()
    words=[w for w in C if 3<=len(w)<=5 and not worksafe.level(w)]
    by=collections.defaultdict(list)
    for w in words: by[len(w)].append(w)
    print('clued words of 3 to 5 letters:',len(words))
    def pattern():
        g=[['.']*N for _ in range(N)]
        for _ in range(rnd.randint(1,5)):
            r,c=rnd.randrange(N),rnd.randrange(N); g[r][c]='#'; g[N-1-r][N-1-c]='#'
        white=[(r,c) for r in range(N) for c in range(N) if g[r][c]!='#']
        if len(white)<16: return None
        seen={white[0]}; st=[white[0]]
        while st:
            r,c=st.pop()
            for rr,cc in ((r+1,c),(r-1,c),(r,c+1),(r,c-1)):
                if 0<=rr<N and 0<=cc<N and g[rr][cc]!='#' and (rr,cc) not in seen: seen.add((rr,cc)); st.append((rr,cc))
        if len(seen)!=len(white): return None
        slots=[]; cover=collections.Counter()
        for d,run in K.runs(g):
            if len(run)==2: return None
            if len(run)>=3:
                slots.append(run)
                for x in run: cover[x]+=1
        if any(cover[x]==0 for x in white) or sum(cover[x]==2 for x in white)<a.crossed*len(white) or len(slots)<8: return None
        return g,slots
    uses=collections.Counter(); bank=[]; seen=set(); stop=time.time()+60*a.minutes
    weight=lambda w: 2*uses[w]-0.3*len(w)
    while len(bank)<a.minis and time.time()<stop:
        p=pattern()
        if not p: continue
        g,slots=p
        by2={n:[w for w in ws if uses[w]<a.reuse] for n,ws in by.items()}
        res=K.fill(g,slots,None,by2,rnd,weight,time.time()+0.2)
        if not res: continue
        rows,ws=res; key=''.join(rows)
        if key in seen: continue
        cl={w:C[w][(uses[w]+len(bank))%len(C[w])] for w in ws}
        text={w:set(re.findall(r'[a-z]+',cl[w].lower())) for w in ws}
        if any(v in text[w] for w in ws for v in ws): continue
        seen.add(key); bank.append({'g':rows,'c':cl})
        for w in ws: uses[w]+=1
    if len(bank)<a.minis: sys.exit(f'only {len(bank)} minis; raise --minutes or --reuse')
    dump('mini_bank.json',bank)
    print('minis:',len(bank),';',len(uses),'different words;',collections.Counter(sum(r.count('#') for r in p['g']) for p in bank),'black squares')

# ---------------- Mixed Signals ----------------
def mix(a):
    rnd=random.Random(a.seed); V=valid(); bank=[]
    def scramble(w):
        for _ in range(200):
            s=''.join(rnd.sample(w,len(w)))
            if s!=w and s not in V and not worksafe.level(s) and s[:2]!=w[:2] and sum(x==y for x,y in zip(s,w))<=1: return s
    for ln in open(os.path.join(D,'mix_themes.txt'),encoding='utf-8'):
        if ln.startswith('#') or '|' not in ln: continue
        label,ws=ln.split('|'); label=label.strip(); ws=ws.split()
        gone=[w for w in ws if w not in V]; ws=[w for w in ws if w in V]
        if gone: print('not in docs/words.csv, left out:',label,gone)
        for w in ws:
            if not (w.isalpha() and w.islower() and 4<=len(w)<=9): sys.exit('bad word '+w)
            if worksafe.level(w): sys.exit('not work-safe: '+w)
        if worksafe.text_hits(label): sys.exit('not work-safe label: '+label)
        made=0; finals=[w for w in ws if len(w) in (5,6)]; rnd.shuffle(finals)
        for F in finals:
            if made>=a.variants: break
            for _ in range(60):
                rest=[w for w in ws if w!=F and 5<=len(w)<=8]; rnd.shuffle(rest); rows=[]; used=set()
                for ch in F:
                    w=next((w for w in rest if w not in used and ch in w),None)
                    if not w: break
                    used.add(w); s=scramble(w)
                    if not s: break
                    rows.append([w,s,rnd.choice([i for i,x in enumerate(w) if x==ch])])
                if len(rows)==len(F):
                    rnd.shuffle(rows)
                    if ''.join(w[i] for w,_,i in rows)!=F:
                        bank.append({'t':label,'f':F,'w':rows}); made+=1; break
        if not made: print('no puzzle for:',label)
    rnd.shuffle(bank)
    # keep the two variants of one theme well apart in the file (the page shuffles by date anyway)
    dump('mix_bank.json',bank)
    print('anagram chains:',len(bank),'from',len({p['t'] for p in bank}),'themes')

ap=argparse.ArgumentParser(); ap.add_argument('what',choices=['ladder','mini','mix','all']); ap.add_argument('--seed',type=int,default=1)
ap.add_argument('--ladders',type=int,default=240); ap.add_argument('--minis',type=int,default=60); ap.add_argument('--reuse',type=int,default=4)
ap.add_argument('--minutes',type=float,default=6); ap.add_argument('--crossed',type=float,default=.85); ap.add_argument('--variants',type=int,default=2)
a=ap.parse_args()
if a.what in ('ladder','all'): ladder(a)
if a.what in ('mix','all'): mix(a)
if a.what in ('mini','all'): mini(a)
