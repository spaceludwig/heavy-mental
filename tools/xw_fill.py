#!/usr/bin/env python3
"""Fill one themed 9x9 crossword grid.

  python3 tools/xw_fill.py "Title" word1 word2 [--seed N] [--time 70] [--out work/xw]

word1 and word2 are the two theme entries: same length, 5 to 7 letters. The script tries
hundreds of symmetric patterns, keeps the best-scoring fill and writes <out>/<slug>.json.
Words it is unsure about are listed last; if any of them is junk, add it to
tools/data/ban.txt and run again with a different --seed.
"""
import sys, os, json, re, argparse
T=os.path.dirname(os.path.abspath(__file__))
ap=argparse.ArgumentParser(); ap.add_argument('title'); ap.add_argument('w1'); ap.add_argument('w2')
ap.add_argument('--seed',type=int,default=1); ap.add_argument('--time',type=int,default=70); ap.add_argument('--out',default='work/xw')
a=ap.parse_args(); out=os.path.abspath(a.out); os.makedirs(out,exist_ok=True)
w1,w2=a.w1.lower(),a.w2.lower()
if not (len(w1)==len(w2) and 5<=len(w1)<=7 and w1.isalpha() and w2.isalpha()): sys.exit('theme words must be two words of equal length, 5 to 7 letters')
os.chdir(os.path.join(T,'data')); sys.path.insert(0,T)
import gen_xw as X
best=X.make(a.title,'',[w1,w2],a.seed,tlimit=a.time,marquee=False)
if not best: sys.exit('NO FILL: try another --seed, more --time, or a different theme pair')
sc,g,res=best
G=[row[:] for row in g]
for cells,w in res:
    for (r,c),ch in zip(cells,w): G[r][c]=ch
rows=[''.join(r) for r in G]; words=sorted(w for _,w in res)
print(f'"{a.title}"  score {sc:.2f}  {len(words)} entries')
for r in rows: print('  '+' '.join(ch.upper() if ch!='#' else '#' for ch in r))
print('entries:',' '.join(words))
unsure=sorted((X.pool[len(w)].get(w,9),w) for w in words if w not in (w1,w2) and X.pool[len(w)].get(w,9)<2.6)
print('least familiar (check these):',' '.join(w for _,w in unsure) or 'none')
slug=re.sub(r'[^a-z0-9]+','-',a.title.lower()).strip('-')
json.dump({'t':a.title,'g':rows,'theme':[w1,w2]},open(os.path.join(out,slug+'.json'),'w'))
print('wrote',os.path.join(out,slug+'.json'))
