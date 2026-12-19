#!/usr/bin/env python3
"""Build the Featherweight bank: 6x6 crosswords for a brand-new reader.

  python3 tools/kids_fill.py [--count 60] [--seed 1] [--minutes 12] [--out src/data/kids_bank.json]

It takes a few minutes: most patterns cannot be filled from so small a word list.

Words and clues come from tools/data/kids.txt (word|clue; a leading * marks a favourite). Nothing else is
ever used, so every answer is a word a seven-year-old knows and every clue is hand-written.

A grid is a 6x6 with black squares placed in half-turn symmetry. Every run of letters is a word of three or
more letters from the list; a square may sit in only one word. Rules each grid must pass:

  - at least 8 words, at least two of them favourites, no word twice, no word beside its own plural
  - at least three fifths of the letters are crossed (they sit in an across word and a down word)
  - no answer appears in a clue of the same grid
  - across the bank, no word is used more than --reuse times

Standard library only. After changing kids.txt, run this and then python3 src/build.py.
"""
import os, sys, re, json, random, argparse, time
T=os.path.dirname(os.path.abspath(__file__)); R=os.path.dirname(T); sys.path.insert(0,T)
import worksafe
N=6

def load():
    words={}; fav=set()
    for ln in open(os.path.join(T,'data','kids.txt'),encoding='utf-8'):
        ln=ln.strip()
        if not ln or ln.startswith('#'): continue
        w,clue=ln.split('|',1); f=w.startswith('*'); w=w.lstrip('*')
        assert w.isalpha() and w.islower() and 3<=len(w)<=N, w
        assert w not in words, 'twice: '+w
        assert len(clue)<=48, 'long clue: '+w
        assert not re.search(r'\b'+w+r'\b',clue.lower()), 'answer in its own clue: '+w
        assert not worksafe.level(w), 'not work-safe: '+w
        for t in re.findall(r"[a-z]+",clue.lower()): assert not worksafe.level(t), 'not work-safe clue: '+w
        words[w]=clue
        if f: fav.add(w)
    return words,fav

def runs(g):
    """All maximal runs of white squares, as lists of (r,c), across then down."""
    out=[]
    for d in (0,1):
        for a in range(N):
            run=[]
            for b in range(N+1):
                r,c=(a,b) if d==0 else (b,a)
                if b<N and g[r][c]!='#': run.append((r,c))
                else:
                    if run: out.append((d,run))
                    run=[]
    return out

def pattern(rnd):
    g=[['.']*N for _ in range(N)]
    for _ in range(rnd.randint(3,7)):
        r,c=rnd.randrange(N),rnd.randrange(N); g[r][c]='#'; g[N-1-r][N-1-c]='#'
    white=[(r,c) for r in range(N) for c in range(N) if g[r][c]!='#']
    if len(white)<22: return None
    seen={white[0]}; st=[white[0]]
    while st:
        r,c=st.pop()
        for rr,cc in ((r+1,c),(r-1,c),(r,c+1),(r,c-1)):
            if 0<=rr<N and 0<=cc<N and g[rr][cc]!='#' and (rr,cc) not in seen: seen.add((rr,cc)); st.append((rr,cc))
    if len(seen)!=len(white): return None
    slots=[]; cover={}
    for d,run in runs(g):
        if len(run)==2: return None
        if len(run)>=3:
            slots.append(run)
            for x in run: cover[x]=cover.get(x,0)+1
    if any(x not in cover for x in white): return None
    if sum(1 for x in white if cover[x]==2)*5<len(white)*3: return None
    if len(slots)<8: return None
    return g,slots

def stem(w): return w[:-1] if w.endswith('s') and len(w)>3 else w

def fill(g,slots,words,by,rnd,weight,deadline):
    cell={}; used=set(); stems=set()
    def cands(s):
        pat=[cell.get(x) for x in s]
        return [w for w in by[len(s)] if w not in used and stem(w) not in stems and all(p is None or p==ch for p,ch in zip(pat,w))]
    def go(left):
        if time.time()>deadline: return False
        if not left: return True
        best=None
        for s in left:
            cs=cands(s)
            if not cs: return False
            if best is None or len(cs)<len(best[1]): best=(s,cs)
        s,cs=best; rest=[x for x in left if x is not s]
        cs.sort(key=lambda w: weight(w)+rnd.random())
        for w in cs[:12]:
            new=[x for x,ch in zip(s,w) if x not in cell]
            for x,ch in zip(s,w): cell[x]=ch
            used.add(w); stems.add(stem(w))
            if go(rest): return True
            used.discard(w); stems.discard(stem(w))
            for x in new: del cell[x]
        return False
    if not go(list(slots)): return None
    return [''.join(cell.get((r,c),'#') for c in range(N)) for r in range(N)], sorted(used)

def main():
    ap=argparse.ArgumentParser(); ap.add_argument('--count',type=int,default=60); ap.add_argument('--seed',type=int,default=1)
    ap.add_argument('--reuse',type=int,default=5); ap.add_argument('--minutes',type=float,default=12); ap.add_argument('--out',default=os.path.join(R,'src','data','kids_bank.json'))
    a=ap.parse_args(); rnd=random.Random(a.seed)
    words,fav=load(); by={}
    for w in words: by.setdefault(len(w),[]).append(w)
    print(len(words),'words,',len(fav),'favourites')
    uses={}; bank=[]; seen=set(); tries=0; stop=time.time()+60*a.minutes
    weight=lambda w: 1.5*uses.get(w,0)-(1.2 if w in fav else 0)-0.25*len(w)
    while len(bank)<a.count and time.time()<stop:
        tries+=1
        p=pattern(rnd)
        if not p: continue
        g,slots=p
        by2={n:[w for w in ws if uses.get(w,0)<a.reuse] for n,ws in by.items()}
        if any(len(s) not in by2 for s in slots): continue
        res=fill(g,slots,words,by2,rnd,weight,time.time()+0.15)
        if not res: continue
        rows,ws=res
        if sum(w in fav for w in ws)<2: continue
        key=''.join(rows)
        if key in seen: continue
        text={w:set(re.findall(r'[a-z]+',words[w].lower())) for w in ws}
        if any(v in text[w] for w in ws for v in ws): continue
        seen.add(key); bank.append({'g':rows,'c':{w:words[w] for w in ws}})
        for w in ws: uses[w]=uses.get(w,0)+1
    if len(bank)<a.count: sys.exit(f'only {len(bank)} grids after {tries} tries; add words to kids.txt or raise --reuse')
    with open(a.out,'w',encoding='utf-8') as f:
        f.write('[\n'+',\n'.join(json.dumps(p,separators=(',',':'),ensure_ascii=False) for p in bank)+'\n]\n')
    print('wrote',a.out,len(bank),'grids from',tries,'patterns;',len(uses),'different words used;',
          'average',round(sum(len(p['c']) for p in bank)/len(bank),1),'words a grid')
if __name__=='__main__': main()
