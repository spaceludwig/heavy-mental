#!/usr/bin/env python3
"""Assemble, check and render a weekly batch of Heavy Mental puzzles.

  python3 tools/batch.py assemble --start 2026-12-18 --xw work/xw/a.json work/xw/b.json ... \
        --clues work/clues.txt --boards work/boards.json --groups work/groups.json
  python3 tools/batch.py check  docs/puzzles/2026-12-18.json
  python3 tools/batch.py review docs/puzzles/2026-12-18.json > work/REVIEW.md
  python3 tools/batch.py used      (titles, themes and weeks already taken)

assemble writes docs/puzzles/<start>.json (seven crosswords in the order given, one per day,
and up to seven boards), then runs check. check exits non-zero on any error.

clues.txt holds one section per crossword:
    # Title Exactly As Filled
    word|Clue text
"""
import sys, os, re, json, glob, argparse, datetime as dt
T=os.path.dirname(os.path.abspath(__file__)); R=os.path.dirname(T)
sys.path.insert(0,T)
import worksafe
SIZES=(9,12); BIG=12; ANCHOR=dt.date(2026,12,18); BOARD_DAYS=[0,2,4,6,1,3,5]
rd=lambda p: open(p,encoding='utf-8').read()

def entries(g):
    """Numbered entries in solving order: [(number, 'a'|'d', word)]."""
    out=[]; n=0; N=len(g)
    for r in range(N):
        for c in range(N):
            if g[r][c]=='#': continue
            sa=(c==0 or g[r][c-1]=='#') and c+1<N and g[r][c+1]!='#'
            sd=(r==0 or g[r-1][c]=='#') and r+1<N and g[r+1][c]!='#'
            if sa or sd: n+=1
            if sa:
                x=c; w=''
                while x<N and g[r][x]!='#': w+=g[r][x]; x+=1
                out.append((n,'a',w))
            if sd:
                y=r; w=''
                while y<N and g[y][c]!='#': w+=g[y][c]; y+=1
                out.append((n,'d',w))
    return sorted(out,key=lambda e:(e[1],e[0]))

def used(skip=None):
    titles=set(); themes=set(); lines=set(); cats=set()
    gb=os.path.join(R,'src','data','groups_bank.json')
    if os.path.exists(gb):
        for p in json.loads(rd(gb)): cats|={q['n'].lower() for q in p['g']}
    for p in json.loads(rd(os.path.join(R,'src','data','xw_bank.json'))): titles.add(p['t'].lower())
    for b in json.loads(rd(os.path.join(R,'src','data','strands_bank.json'))): themes.add(b['c'].lower()); lines.add(b['s'])
    for f in glob.glob(os.path.join(R,'docs','puzzles','*.json')):
        if skip and os.path.abspath(f)==os.path.abspath(skip): continue
        b=json.loads(rd(f))
        for p in b.get('crosswords',[]): titles.add(p['t'].lower())
        for x in b.get('boards',[]): themes.add(x['c'].lower()); lines.add(x['s'])
        for p in b.get('groups',[]): cats|={q['n'].lower() for q in p['g']}
    return titles,themes,lines,cats

def check(b,path=None):
    E=[]; W=[]
    try: start=dt.date.fromisoformat(b['start'])
    except Exception: return ['start is not an ISO date'],W
    if start<ANCHOR or (start-ANCHOR).days%7: E.append(f'start {start} is not a Friday on the weekly grid that begins {ANCHOR}')
    if path and os.path.basename(path)!=f'{start}.json': E.append('file name must be <start>.json')
    if start<=dt.date.today(): W.append('this week has already begun; changing a live puzzle mid-day confuses players')
    week=[str(start+dt.timedelta(days=i)) for i in range(7)]
    titles,themes,lines,cats=used(path)
    def safe(tag,words=(),texts=()):
        for w in words:
            if worksafe.level(w): E.append(f'{tag}: {w.upper()} is not work-safe')
        for t in texts:
            for w in worksafe.text_hits(t): E.append(f'{tag}: "{t}" contains {w.upper()}, which is not work-safe')
    common=set(rd(os.path.join(T,'data','common2.txt')).split()); ban=set(rd(os.path.join(T,'data','ban.txt')).split())
    gp=os.path.join(T,'data','grades.txt'); grade={l.split()[0]:int(l.split()[1]) for l in rd(gp).splitlines() if l.strip()} if os.path.exists(gp) else {}
    xs=b.get('crosswords',[])
    if [p.get('d') for p in xs]!=week: E.append('crosswords must be exactly seven, dated one per day from start')
    seen=set(); longs={}
    for p in xs:
        t=p.get('t','?'); g=p.get('g',[]); c=p.get('c',{}); tag=f'"{t}"'
        if t.lower() in titles or t.lower() in seen: E.append(f'{tag}: title already used')
        seen.add(t.lower()); safe(tag,c.keys(),[t]+list(c.values()))
        N=len(g)
        if N not in SIZES or any(len(r)!=N or re.sub('[a-z#]','',r) for r in g): E.append(f'{tag}: grid must be 9x9 or 12x12, a-z or #'); continue
        friday=p.get('d')==week[0]
        if friday and N!=BIG: E.append(f'{tag}: Friday\'s crossword must be 12x12 (xw_fill.py --size 12)')
        if not friday and N==BIG: E.append(f'{tag}: only Friday\'s crossword is 12x12')
        flat=''.join(g)
        if any((flat[i]=='#')!=(flat[N*N-1-i]=='#') for i in range(N*N)): E.append(f'{tag}: black squares are not rotationally symmetric')
        lines_=list(g)+[''.join(g[r][k] for r in range(N)) for k in range(N)]
        if any(len(x)<3 for l in lines_ for x in re.findall('[a-z]+',l)): E.append(f'{tag}: an entry is shorter than three letters')
        wh=[i for i in range(N*N) if flat[i]!='#']; got={wh[0]}; st=[wh[0]]
        while st:
            i=st.pop()
            for j in ([i-N,i+N]+([i-1] if i%N else [])+([i+1] if i%N<N-1 else [])):
                if 0<=j<N*N and flat[j]!='#' and j not in got: got.add(j); st.append(j)
        if len(got)!=len(wh): E.append(f'{tag}: white squares are not all connected')
        ws=[w for _,_,w in entries(g)]
        dup=sorted({w for w in ws if ws.count(w)>1})
        if dup: E.append(f'{tag}: repeated entries {dup}')
        miss=[w for w in ws if w not in c]; extra=[w for w in c if w not in ws]
        if miss: E.append(f'{tag}: no clue for {miss}')
        if extra: E.append(f'{tag}: clues for words not in the grid {extra}')
        th=p.get('theme',[])
        if len(th)!=2 or any(w not in ws for w in th): E.append(f'{tag}: "theme" must name the two theme entries in the grid')
        for w in ws:
            cl=c.get(w,'')
            if not cl: continue
            if w in re.findall('[a-z]+',cl.lower()): E.append(f'{tag}: the clue for {w.upper()} contains its answer')
            if len(cl)>95: W.append(f'{tag}: the clue for {w.upper()} is long ({len(cl)} characters)')
            if w in ban: E.append(f'{tag}: {w.upper()} is on the ban list')
            elif w not in common and w not in th: W.append(f'{tag}: {w.upper()} is not in the common-word list')
            elif grade.get(w,3)<2 and w not in th: W.append(f'{tag}: {w.upper()} is graded obscure; replace it unless you are sure')
            if len(w)>=5: longs.setdefault(w,[]).append(t)
    for w,ts in longs.items():
        if len(ts)>1: W.append(f'{w.upper()} appears in more than one crossword this week: {ts}')
    bs=b.get('boards',[])
    if len(bs)>7: E.append('at most seven boards')
    ds=[x.get('d') for x in bs]
    if len(set(ds))!=len(ds) or any(d not in week for d in ds): E.append('boards need distinct dates inside the week')
    for x in bs:
        tag=f'board "{x.get("c","?")}"'; g=x.get('g',''); w=x.get('w',[])
        safe(tag,[wd for wd,_ in w],[x.get('c','')])
        if x.get('c','').lower() in themes: E.append(f'{tag}: theme title already used')
        if x.get('s') in lines: W.append(f'{tag}: through-line {x.get("s")} has been used before')
        themes.add(x.get('c','').lower())
        if len(g)!=48 or not g.isalpha() or g!=g.upper(): E.append(f'{tag}: grid must be 48 capital letters'); continue
        cells=[i for _,p in w for i in p]
        if sorted(cells)!=list(range(48)): E.append(f'{tag}: the words do not cover every square exactly once')
        for wd,p in w:
            if ''.join(g[i] for i in p)!=wd: E.append(f'{tag}: path for {wd} does not spell it')
            if any(max(abs(a//6-c//6),abs(a%6-c%6))!=1 for a,c in zip(p,p[1:])): E.append(f'{tag}: path for {wd} jumps')
            if len(wd)<4: E.append(f'{tag}: {wd} is shorter than four letters')
        if not w or w[0][0]!=x.get('s'): E.append(f'{tag}: the first word must be the through-line'); continue
        p=w[0][1]; cols={i%6 for i in p}; rows={i//6 for i in p}
        if not ({0,5}<=cols or {0,7}<=rows): E.append(f'{tag}: the through-line does not reach two opposite edges')
        if len(w)<5 or len(w)>10: W.append(f'{tag}: {len(w)} words is unusual (6 to 9 is typical)')
    gs=b.get('groups',[])
    if gs and [p.get('d') for p in gs]!=week: E.append('groups must be exactly seven, dated one per day from start (or left out entirely)')
    seenw={}
    for p in gs:
        tag=f'groups {p.get("d","?")}'; q=p.get('g',[])
        if len(q)!=4 or any(not x.get('n') or len(x.get('w',[]))!=4 for x in q): E.append(f'{tag}: needs four named groups of four words'); continue
        ws=[w for x in q for w in x['w']]
        if len(set(ws))!=16: E.append(f'{tag}: a word appears twice')
        for w in ws:
            if not re.fullmatch('[A-Z]{2,10}',w): E.append(f'{tag}: {w} must be one word of 2 to 10 capital letters')
        if len({x['n'].lower() for x in q})!=4: E.append(f'{tag}: two groups share a name')
        safe(tag,ws,[x['n'] for x in q])
        for x in q:
            if x['n'].lower() in cats: W.append(f'{tag}: the category "{x["n"]}" has been used before')
            cats.add(x['n'].lower())
            key=frozenset(x['w'])
            if key in seenw: E.append(f'{tag}: the group {sorted(key)} repeats {seenw[key]}')
            seenw[key]=tag
    return E,W

def dump(b,path):
    line=lambda o: json.dumps(o,separators=(',',':'),ensure_ascii=False)
    s='{"start":"%s",\n"crosswords":[\n%s\n],\n"boards":[\n%s\n],\n"groups":[\n%s\n]}\n'%(b['start'],',\n'.join(line(p) for p in b['crosswords']),',\n'.join(line(x) for x in b['boards']),',\n'.join(line(x) for x in b.get('groups',[])))
    json.loads(s); open(path,'w',encoding='utf-8').write(s)

def review(b):
    start=dt.date.fromisoformat(b['start']); end=start+dt.timedelta(days=6)
    day=lambda d: dt.date.fromisoformat(d).strftime('%a %-d %b')
    o=[f'# Heavy Mental puzzles for {start.strftime("%-d %b")} to {end.strftime("%-d %b %Y")}','',
       'Merging this pull request puts these puzzles live on their dates. Until then the site keeps drawing from its standing bank.','',
       'Clues are listed first with no answers, so you can judge them without spoiling your own solve. **Answers are at the very bottom.**','',
       'To change something, comment here or tell Claude (for example: "Tuesday 14 Across is flat").','','## Middleweight','']
    for p in b['crosswords']:
        es=entries(p['g']); o+=[f'### {day(p["d"])}: "{p["t"]}"','']
        for d,name in (('a','Across'),('d','Down')):
            o+=[f'**{name}**','']+[f'- {n}. {p["c"][w]} ({len(w)})' for n,dd,w in es if dd==d]+['']
    if b['boards']:
        o+=['## Loose Ends','']+[f'- {day(x["d"])}: "{x["c"]}" ({len(x["w"])} words, through-line of {len(x["s"])} letters)' for x in b['boards']]+['']
    if b.get('groups'):
        o+=['## Group Think','','Sixteen words a day, alphabetical here. The groups are with the answers.','']+[f'- {day(p["d"])}: '+', '.join(sorted(w for q in p['g'] for w in q['w'])) for p in b['groups']]+['']
    o+=['---','','## Answers (spoilers from here down)','']
    for p in b['crosswords']:
        o+=[f'**"{p["t"]}"** (theme: {", ".join(w.upper() for w in p.get("theme",[]))})','','```']+[' '.join(ch.upper() if ch!='#' else '#' for ch in r) for r in p['g']]+['```','']
    for x in b['boards']:
        o+=[f'**"{x["c"]}"**: {x["s"]}; '+', '.join(w for w,_ in x['w'][1:]),'']
    for p in b.get('groups',[]):
        o+=[f'**Group Think, {day(p["d"])}** (plain to sneaky)','']+[f'{k+1}. {q["n"]}: '+', '.join(q['w']) for k,q in enumerate(p['g'])]+['']
    return '\n'.join(o)

def main():
    ap=argparse.ArgumentParser(); sub=ap.add_subparsers(dest='cmd',required=True)
    a=sub.add_parser('assemble'); a.add_argument('--start',required=True); a.add_argument('--xw',nargs='+',required=True); a.add_argument('--clues',required=True); a.add_argument('--boards'); a.add_argument('--groups')
    for name in ('check','review'): sub.add_parser(name).add_argument('file')
    sub.add_parser('used')
    A=ap.parse_args()
    if A.cmd=='used':
        t,th,ln,ct=used()
        print('Crossword titles used:',', '.join(sorted(t))); print('Loose Ends themes used:',', '.join(sorted(th))); print('Through-lines used:',', '.join(sorted(ln))); print('Group Think categories used:',', '.join(sorted(ct)))
        ws=sorted(f[:-5] for f in os.listdir(os.path.join(R,'docs','puzzles')) if f.endswith('.json')); print('Weeks on file:',', '.join(ws) or 'none')
        return
    if A.cmd=='assemble':
        sec={}; curr=None
        for l in rd(A.clues).splitlines():
            l=l.strip()
            if not l: continue
            if l.startswith('#'): curr=sec.setdefault(l.lstrip('# ').strip().lower(),{}); continue
            if curr is None or '|' not in l: sys.exit(f'clues.txt: cannot read line: {l}')
            w,c=l.split('|',1); curr[w.strip().lower()]=c.strip()
        start=dt.date.fromisoformat(A.start); xs=[]
        for i,f in enumerate(A.xw):
            p=json.loads(rd(f))
            if p['t'].lower() not in sec: sys.exit(f'clues.txt has no section "# {p["t"]}"')
            xs.append({'d':str(start+dt.timedelta(days=i)),'t':p['t'],'theme':p.get('theme',[]),'g':p['g'],'c':sec[p['t'].lower()]})
        bs=[]
        for i,x in enumerate(json.loads(rd(A.boards)) if A.boards else []):
            bs.append({'d':str(start+dt.timedelta(days=BOARD_DAYS[i])),'c':x['c'],'s':x['s'],'g':x['g'],'w':x['w']})
        gs=[{'d':str(start+dt.timedelta(days=i)),'g':p['g']} for i,p in enumerate(json.loads(rd(A.groups)) if A.groups else [])]
        b={'start':A.start,'crosswords':xs,'boards':bs,'groups':gs}; path=os.path.join(R,'docs','puzzles',A.start+'.json')
        dump(b,path); print('wrote',path)
    else:
        path=A.file; b=json.loads(rd(path))
        if A.cmd=='review': print(review(b)); return
    E,W=check(b,path)
    for w in W: print('warning:',w)
    for e in E: print('ERROR:',e)
    print('check:',('FAILED, %d error(s)'%len(E)) if E else 'passed',f'({len(W)} warning(s))')
    sys.exit(1 if E else 0)

if __name__=='__main__': main()
