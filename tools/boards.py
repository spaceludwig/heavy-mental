#!/usr/bin/env python3
"""Lay out Loose Ends boards (6 wide, 8 tall) from themes.

  python3 tools/boards.py work/themes.json work/boards.json [--seed N]

themes.json is a list of {"c": "theme title", "s": "THROUGHLINE", "pool": ["word", ...]}.
The through-line needs 6+ letters; give 10 to 14 pool words of 4+ letters so a subset can
total exactly 48 letters with it. One board is produced per theme.
"""
import sys, os, json, time, random
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import boardgen as B
import worksafe as B_safe
src,dst=sys.argv[1],sys.argv[2]; seed=int(sys.argv[sys.argv.index('--seed')+1]) if '--seed' in sys.argv else 7
rng=random.Random(seed); out=[]
for th in json.load(open(src)):
    span=th['s'].upper().replace(' ',''); pool=[w.upper() for w in th['pool']]
    bad=[w for w in pool+[span] if not w.isalpha() or len(w)<4]
    rude=[w for w in pool+[span] if B_safe.level(w)]+B_safe.text_hits(th['c'])
    if rude: sys.exit(f'{th["c"]}: not work-safe: {rude}')
    if bad or len(span)<6: sys.exit(f'{th["c"]}: bad words {bad} (letters only, 4+; through-line 6+)')
    subs=B.subsets(span,pool,rng,k=1)
    if not subs: sys.exit(f'{th["c"]}: no subset of the pool totals {48-len(span)} letters; add or swap words')
    for attempt in range(400):
        try:
            g,p=B.gen(span,subs[0],rng,time.time()+1.5); break
        except B.Fail: g=None
    if not g: sys.exit(f'{th["c"]}: could not lay out the board; try another --seed')
    out.append({'c':th['c'],'s':span,'g':''.join(g),'w':[[w,pp] for w,pp in p]})
    print(th['c'],'|',span,'|',' '.join(w for w,_ in p[1:]))
    for r in range(8): print('  '+' '.join(out[-1]['g'][r*6:r*6+6]))
json.dump(out,open(dst,'w')); print('wrote',dst)
