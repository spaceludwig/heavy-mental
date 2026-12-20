#!/usr/bin/env python3
"""Bundle src/ into docs/index.html. Run from anywhere: python3 src/build.py [--debug OUT.html]"""
import json, re, sys, os
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.dirname(H); D=os.path.join(H,'data')
rd=lambda *p: open(os.path.join(*p),encoding='utf-8').read()
five=rd(D,'five.txt').split()
xw=json.loads(rd(D,'xw_bank.json')); st=json.loads(rd(D,'strands_bank.json'))
for p in xw:
    N=len(p['g']); assert N in (9,12),p['t']
    ws=[]
    for lines in (p['g'],[''.join(p['g'][r][c] for r in range(N)) for c in range(N)]):
        for l in lines: ws+=re.findall(r'[a-z]+',l)
    assert len(set(ws))==len(ws) and set(ws)==set(p['c']),p['t']
assert len(st)%3==0 and all(st[i]['c']==st[i+1]['c']==st[i+2]['c'] for i in range(0,len(st),3))
for b in st: assert sorted(c for w,pth in b['w'] for c in pth)==list(range(48)) and b['w'][0][0]==b['s']
gt=json.loads(rd(D,'groups_bank.json'))
for p in gt: assert len(p['g'])==4 and len({w for q in p['g'] for w in q['w']})==16,p
kx=json.loads(rd(D,'kids_bank.json'))
for p in kx:
    ws=[]
    for lines in (p['g'],[''.join(p['g'][r][c] for r in range(6)) for c in range(6)]):
        for l in lines: ws+=[w for w in re.findall(r'[a-z]+',l) if len(w)>1]
    assert len(p['g'])==6 and len(set(ws))==len(ws) and set(ws)==set(p['c']),p['g']
kb=json.loads(rd(D,'kids_bee.json'))
for p in kb:
    L=p['L']; assert len(L)==7 and len(set(L))==7 and 's' not in L and len(set(p['w']))==len(p['w'])>=14,L
    for w in p['w']: assert len(w)>=3 and L[0] in w and set(w)<=set(L),(L,w)
lad=json.loads(rd(D,'ladder_bank.json'))
for p in lad:
    assert 4<=len(p)<=7 and len({len(w) for w in p})==1,p
    for a,b in zip(p,p[1:]): assert sum(x!=y for x,y in zip(a,b))==1,p
mini=json.loads(rd(D,'mini_bank.json'))
for p in mini:
    ws=[]
    for lines in (p['g'],[''.join(p['g'][r][c] for r in range(5)) for c in range(5)]):
        for l in lines: ws+=[w for w in re.findall(r'[a-z]+',l) if len(w)>1]
    assert len(p['g'])==5 and len(set(ws))==len(ws) and set(ws)==set(p['c']) and min(map(len,ws))>=3,p['g']
mix=json.loads(rd(D,'mix_bank.json'))
for p in mix:
    assert sorted(w[i] for w,s,i in p['w'])==sorted(p['f']) and all(sorted(w)==sorted(s) and w!=s for w,s,i in p['w']),p
cr=[l.strip() for l in rd(D,'crypt_lines.txt').split('\n') if l.strip()]
for l in cr: assert 28<=len(l)<=92 and len(set(c for c in l.lower() if c.isalpha()))>=12 and max(map(len,l.split()))<=13,l
assert len(set(cr))==len(cr)
DATA={'logo':json.loads(rd(D,'logo.json')),'gt':gt,'five':' '.join(five),'bee':json.loads(rd(D,'bee_bank.json')),'lb':json.loads(rd(D,'lb_bank.json')),'st':st,'xw':xw,'kx':kx,'kb':kb,'lad':lad,'mini':mini,'mix':mix,'cr':cr}
js=rd(H,'app.js').replace('/*DATA*/null',json.dumps(DATA,separators=(',',':'),ensure_ascii=False))
out=os.path.join(R,'docs','index.html')
if '--debug' in sys.argv:
    out=sys.argv[sys.argv.index('--debug')+1]
    js=js.replace('/*DEBUG*/','window.__hm={pick,kidPick,kbeePick,ladPick,flyPick,mixPick,crPick,crKey,midPick,groupPick,D,looseBoard,bee,xw,BX,loadBatches,get TODAY(){return TODAY},set TODAY(v){TODAY=v}};')
html=rd(H,'app.html').replace('/*CSS*/',rd(H,'app.css')).replace('/*JS*/',js)
open(out,'w',encoding='utf-8').write(html)
print('built',out,len(html),'bytes;',len(xw),'crosswords,',len(st),'boards,',len(gt),'word grids,',len(kx),'kids grids,',len(kb),'kids hives,',len(lad),'ladders,',len(mini),'minis,',len(mix),'anagram chains,',len(cr),'lines')
