#!/usr/bin/env python3
"""Build the Busy Bee bank: Hive Mind for a brand-new reader.

  python3 tools/kids_hive.py [--count 120] [--seed 1] [--out src/data/kids_bee.json]

A hive is seven letters (never S), one of them in the middle. Its answers are the words of three or more
letters that use only those letters and include the middle one, taken from tools/data/kids_hive.txt plus the
Featherweight words in tools/data/kids.txt. Nothing else is an answer, so every word to find is one a
seven-year-old knows. Each answer must also be in docs/words.csv and pass the work-safe check.

Every hive has 14 to 28 answers, at least five of three letters, at least three of five or more and one of
six or more, and every letter is used by at least two answers. Hives whose letters spell a whole word ("rainbow") are preferred. No two hives share more than
five letters with the same middle.

Standard library only. After changing either word list, run this and then python3 src/build.py.
"""
import os, sys, re, json, random, argparse, itertools
T=os.path.dirname(os.path.abspath(__file__)); R=os.path.dirname(T); sys.path.insert(0,T)
import worksafe
A='abcdefghijklmnopqrtuvwxyz'  # no s

def words():
    ws=set()
    for ln in open(os.path.join(T,'data','kids_hive.txt'),encoding='utf-8'):
        if not ln.startswith('#'): ws.update(ln.split())
    for ln in open(os.path.join(T,'data','kids.txt'),encoding='utf-8'):
        if '|' in ln and not ln.startswith('#'): ws.add(ln.split('|')[0].lstrip('*'))
    valid={l.split(',')[0] for l in open(os.path.join(R,'docs','words.csv'),encoding='utf-8')}
    out=[]; missing=[]
    for w in sorted(ws):
        if not (w.isalpha() and w.islower()): sys.exit('bad word: '+w)
        if len(w)<3 or 's' in w: continue
        if worksafe.level(w): sys.exit('not work-safe: '+w)
        if w not in valid: missing.append(w); continue
        out.append(w)
    if missing: print('not in docs/words.csv, left out:',' '.join(missing))
    return out

def main():
    ap=argparse.ArgumentParser(); ap.add_argument('--count',type=int,default=120); ap.add_argument('--seed',type=int,default=1)
    ap.add_argument('--out',default=os.path.join(R,'src','data','kids_bee.json'))
    a=ap.parse_args(); rnd=random.Random(a.seed)
    ws=words(); bit={c:1<<i for i,c in enumerate(A)}
    mask={w:sum(bit[c] for c in set(w)) for w in ws}
    print(len(ws),'words')
    sets=set()
    for w in ws:
        d=sorted(set(w))
        if not 5<=len(d)<=7: continue
        rest=[c for c in A if c not in d]
        for extra in itertools.combinations(rest,7-len(d)): sets.add(''.join(sorted(d+list(extra))))
    print(len(sets),'letter sets to try')
    cands=[]
    for L in sets:
        if sum(c in 'aeiou' for c in L)<2 or sum(c in 'jqxz' for c in L)>1: continue
        m=sum(bit[c] for c in L); inn=[w for w in ws if mask[w]&~m==0]
        if len(inn)<14: continue
        full=[w for w in inn if mask[w]==m]
        for c in L:
            ans=[w for w in inn if c in w]
            if not 14<=len(ans)<=28: continue
            if sum(len(w)==3 for w in ans)<5 or sum(len(w)>=5 for w in ans)<3 or max(map(len,ans))<6: continue
            if any(sum(x in w for w in ans)<2 for x in L): continue
            cands.append((bool(full) and any(c in w for w in full),L,c,ans))
    print(len(cands),'hives pass')
    rnd.shuffle(cands); cands.sort(key=lambda x:-x[0])
    bank=[]; per={}
    for full,L,c,ans in cands:
        if len(bank)>=a.count: break
        if per.get(c,0)>=max(6,a.count//8): continue
        if any(len(set(L)&set(b['L']))>(5 if b['L'][0]==c else 6) for b in bank): continue
        per[c]=per.get(c,0)+1
        bank.append({'L':c+''.join(rnd.sample([x for x in L if x!=c],6)),'w':sorted(ans,key=lambda w:(len(w),w))})
    if len(bank)<a.count: sys.exit(f'only {len(bank)} hives; add words or loosen the rules')
    rnd.shuffle(bank)
    with open(a.out,'w',encoding='utf-8') as f:
        f.write('[\n'+',\n'.join(json.dumps(p,separators=(',',':')) for p in bank)+'\n]\n')
    n=[len(b['w']) for b in bank]
    print('wrote',a.out,len(bank),'hives;',sum(any(len(set(w))==7 for w in b['w']) for b in bank),'spell a whole word;',
          'answers',min(n),'to',max(n),'average',round(sum(n)/len(n),1),'; middles',dict(sorted(per.items())))
if __name__=='__main__': main()
