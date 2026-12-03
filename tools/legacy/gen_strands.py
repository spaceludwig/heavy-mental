import random, json, sys, time, itertools
R,Cc=8,6
THEMES=[
("Rise and grind","COFFEESHOP","latte mocha espresso barista grinder roast decaf americano cortado crema filter steam"),
("Shop class","WOODWORKING","chisel lathe plane router clamp dovetail sander mallet veneer mortise tenon bandsaw joint"),
("Pit crew","ORCHESTRA","violin cello oboe flute harp tuba timpani viola bassoon trumpet clarinet piccolo"),
("Shelf awareness","BOOKSTORE","novel memoir poetry atlas thriller fiction essay fable mystery romance satire biography"),
("Space, the vinyl frontier","SOLARSYSTEM","mercury venus earth mars jupiter saturn uranus neptune comet asteroid moon pluto"),
("Knead to know","BAKERY","croissant baguette scone muffin bagel brioche pretzel danish sourdough focaccia eclair strudel"),
("Check, please","CHESSBOARD","pawn rook bishop knight queen king castle gambit endgame stalemate fork tempo"),
("Under the weather","FORECAST","drizzle thunder blizzard sleet monsoon cyclone hail frost squall humid breeze gale flurry"),
("Elementary, my dear","PERIODICTABLE","helium neon carbon iron zinc gold argon radon copper silver sodium cobalt nickel xenon"),
("Pasta la vista","PASTASHAPES","penne fusilli rigatoni orzo ravioli linguine farfalle ziti gnocchi macaroni lasagna tortellini"),
("Nailed it","TOOLBOX","hammer wrench pliers level drill chisel screwdriver hacksaw mallet ratchet crowbar tape"),
("Key players","KEYBOARD","shift enter escape space control delete return option caps arrow backspace insert home"),
("It's all Greek to me","ALPHABET","alpha beta gamma delta epsilon theta lambda sigma omega kappa iota zeta omicron upsilon"),
("Full stop","PUNCTUATION","comma colon period hyphen bracket ellipsis apostrophe slash dash semicolon asterisk ampersand tilde"),
("Getting warmer","SPICERACK","cumin paprika saffron nutmeg cinnamon clove turmeric cardamom oregano thyme cayenne ginger sumac"),
("Thinking caps","HEADWEAR","beret fedora beanie bowler turban bonnet stetson trilby helmet visor tiara sombrero tuque"),
("Deep thoughts","SEACREATURES","octopus squid dolphin whale shark urchin lobster jellyfish seahorse anemone manatee walrus otter coral"),
("Mind games","BRAINTEASER","riddle puzzle cipher maze anagram sudoku crossword rebus enigma logic trivia jigsaw acrostic"),
("I think, therefore","DEEPTHINKERS","plato kant hume locke sartre camus hegel socrates nietzsche descartes aristotle spinoza"),
("Turn it up to eleven","HEAVYMETAL","riff amplifier distortion guitar drummer headbang leather anthem mosh shred encore feedback solo volume"),
("Board meeting","GAMENIGHT","checkers chess dominoes backgammon charades cribbage bridge poker dice trivia rummy bingo"),
("Lettuce begin","VEGETABLEPATCH","carrot radish lettuce tomato zucchini pepper onion garlic spinach kale beet squash turnip leek"),
("It's all relative","FAMILYTREE","uncle aunt cousin niece nephew sibling grandma parent daughter brother sister mother father twin"),
("Fine print","TYPOGRAPHY","serif kerning font italic glyph ligature baseline bold margin leading typeface ascender tracking"),
("Roll credits","FILMGENRES","comedy drama horror western musical thriller noir romance fantasy mystery documentary action heist"),
("Cold comfort","WINTERSPORTS","hockey curling skiing luge bobsled skating biathlon snowboard slalom sledding"),
("Bone to pick","SKELETON","femur tibia skull pelvis spine clavicle sternum patella radius ulna fibula humerus scapula"),
("Legal tender","CURRENCY","dollar euro peso rupee franc krona pound dinar shekel ruble yuan lira rand"),
("Order, order","COURTROOM","judge jury verdict witness gavel bailiff plaintiff objection appeal lawyer docket oath trial"),
("Night shift","CONSTELLATION","orion lyra draco cygnus pegasus gemini taurus scorpius andromeda hydra aquila perseus cassiopeia"),
("Break a leg","STAGECRAFT","props script curtain spotlight costume rehearsal understudy matinee encore backdrop wings scenery"),
("Paper trail","STATIONERY","pencil eraser stapler envelope notebook marker ruler folder binder scissors paperclip pushpin tape"),
("Take a hike","GREATOUTDOORS","tent compass canteen summit backpack campfire lantern boots ridge trail hammock kindling"),
("Bug report","INSECTS","beetle mantis cricket hornet firefly ladybug termite weevil cicada earwig dragonfly mosquito aphid moth gnat"),
("Shape up","GEOMETRY","circle square triangle rhombus hexagon pentagon ellipse trapezoid octagon sphere cone cube prism oval"),
("Period piece","ARTMOVEMENTS","cubism dada baroque rococo realism fauvism surrealism minimalism futurism bauhaus gothic romanticism"),
]
N8=[(-1,-1),(-1,0),(-1,1),(0,-1),(0,1),(1,-1),(1,0),(1,1)]
def nb(i):
    r,c=divmod(i,Cc)
    for dr,dc in N8:
        rr,cc=r+dr,c+dc
        if 0<=rr<R and 0<=cc<Cc: yield rr*Cc+cc
NB=[list(nb(i)) for i in range(R*Cc)]
def diag_key(a,b):
    ra,ca=divmod(a,Cc); rb,cb=divmod(b,Cc)
    if ra!=rb and ca!=cb:
        return (min(ra,rb),min(ca,cb), (ra<rb)==(ca<cb))
    return None
def comps(grid):
    seen=set(); out=[]
    for i in range(R*Cc):
        if grid[i] is None and i not in seen:
            st=[i]; seen.add(i); n=0
            while st:
                x=st.pop(); n+=1
                for y in NB[x]:
                    if grid[y] is None and y not in seen: seen.add(y); st.append(y)
            out.append(n)
    return out
def feasible(grid,lens):
    cs=comps(grid)
    if not cs: return not lens
    sums={0}
    for l in lens: sums|={s+l for s in sums}
    return all(c in sums for c in cs)
class Fail(Exception): pass
def gen(spangram,words,rng,deadline):
    grid=[None]*(R*Cc); diags=set(); paths=[]
    def free_deg(i): return sum(1 for y in NB[i] if grid[y] is None)
    def walk(start,L,endtest,budget):
        # yield self-avoiding paths of length L from start
        path=[start]; grid[start]='#'; dstack=[]
        cnt=[0]
        def rec():
            if time.time()>deadline: raise Fail()
            if len(path)==L:
                if endtest(path[-1]): yield list(path)
                return
            cur=path[-1]
            opts=[y for y in NB[cur] if grid[y] is None]
            rng.shuffle(opts); opts.sort(key=lambda y:free_deg(y)+rng.random()*1.5)
            for y in opts:
                dk=diag_key(cur,y)
                if dk and (dk[0],dk[1],not dk[2]) in diags: continue
                if dk: diags.add(dk)
                grid[y]='#'; path.append(y)
                yield from rec()
                path.pop(); grid[y]=None
                if dk: diags.discard(dk)
                cnt[0]+=1
                if cnt[0]>budget: return
        yield from rec()
        grid[start]=None
    def commit(path,word):
        for i,ch in zip(path,word): grid[i]=ch
        for a,b in zip(path,path[1:]):
            dk=diag_key(a,b)
            if dk: diags.add(dk)
    def uncommit(path):
        for i in path: grid[i]=None
        for a,b in zip(path,path[1:]):
            dk=diag_key(a,b)
            if dk: diags.discard(dk)
    # spangram
    L=len(spangram)
    horiz = True if L<8 else rng.random()<0.5
    starts=[r*Cc for r in range(R)] if horiz else list(range(Cc))
    rng.shuffle(starts)
    endtest=(lambda i:i%Cc==Cc-1) if horiz else (lambda i:i//Cc==R-1)
    rest=list(words)
    def fill(rem):
        if not rem: return True
        empties=[i for i in range(R*Cc) if grid[i] is None]
        c=min(empties,key=lambda i:(free_deg(i),rng.random()))
        lens=sorted(set(len(w) for w in rem),key=lambda _:rng.random())
        for Ln in lens:
            w=next(x for x in rem if len(x)==Ln)
            rem2=list(rem); rem2.remove(w)
            ls=[len(x) for x in rem2]
            tried=0
            for p in walk(c,Ln,lambda i:True,60):
                p=list(p)
                wd=w if rng.random()<0.5 else w[::-1]
                commit(p,wd)
                if feasible(grid,ls):
                    paths.append((w,p if wd==w else p[::-1]))
                    if fill(rem2): return True
                    paths.pop()
                uncommit(p); grid[c]='#'
                tried+=1
                if tried>6: break
            grid[c]=None
        return False
    for s in starts:
        k=0
        for p in walk(s,L,endtest,400):
            p=list(p); commit(p,spangram)
            if feasible(grid,[len(w) for w in rest]):
                paths.append((spangram,p))
                if fill(rest): return grid,paths
                paths.pop()
            uncommit(p); grid[s]='#'
            k+=1
            if k>4: break
        grid[s]=None
    raise Fail()
def subsets(span,pool,rng,k=3):
    need=R*Cc-len(span); res=[]
    pool=list(pool)
    for _ in range(4000):
        rng.shuffle(pool); tot=0; pick=[]
        for w in pool:
            if tot+len(w)<=need and need-(tot+len(w))!=1 and need-(tot+len(w)) not in (2,3): pick.append(w); tot+=len(w)
            if tot==need: break
        if tot==need and 5<=len(pick)<=9 and sorted(pick) not in [sorted(r) for r in res]:
            res.append(pick)
            if len(res)==k: break
    return res
out=[]; rng=random.Random(4242)
for clue,span,pool in THEMES:
    span=span.upper(); pool=[w.upper() for w in pool.split()]
    subs=subsets(span,pool,rng)
    if not subs: print('NO SUBSET',clue); continue
    for sub in subs:
        ok=False
        for attempt in range(300):
            try:
                g,p=gen(span,sub,rng,time.time()+1.5)
                assert all(x is not None and x!='#' for x in g)
                out.append({'c':clue,'s':span,'g':''.join(g),'w':[[w,pp] for w,pp in p]}); ok=True; break
            except Fail: pass
        if not ok: print('FAILED',clue,sub)
    print(clue,len(subs),flush=True)
json.dump(out,open('strands_bank.json','w'),separators=(',',':'))
print(len(out))
g=out[0]
for r in range(R): print(' '.join(g['g'][r*Cc:(r+1)*Cc]))
print(g['w'])
