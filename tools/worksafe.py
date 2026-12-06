#!/usr/bin/env python3
"""Keep the games work-safe.

Two tiers of word, both defined by the patterns below:

  BLOCK  slurs, strong profanity and sexually explicit slang. Not a word as far as the games are
         concerned: removed from docs/words.csv, so a player cannot even enter one.
  SOFT   anatomy, mild swearing, drug names, sexual and violent-crime vocabulary, and words with a
         second, crude meaning. Still accepted when a player types one (they are real words), but
         flagged uncommon so no game ever shows one, scores one, or uses one as an answer.

Neither tier may appear as an answer, grid entry, theme word, clue word or category in any puzzle.

  python3 tools/worksafe.py scan      check every bank, batch and the dictionary; exit 1 on a hit
  python3 tools/worksafe.py apply     rewrite docs/words.csv (drop BLOCK, mark SOFT uncommon)
  python3 tools/worksafe.py list      print every dictionary word each tier catches

batch.py and the grid filler import level() from here, so a new puzzle cannot bring one in.
"""
import re, os, sys, json, glob
T=os.path.dirname(os.path.abspath(__file__)); R=os.path.dirname(T)
INF=r'(?:s|es|ed|d|ing|er|ers|y|ier|iest|ily|iness|ish|ly)?'

BLOCK=[
 # slurs: race, ethnicity, religion
 r'nigg(?:er|a|ah)\w*',  # also catches NIGGARDLY on purpose: innocent, but nobody wants it on a work screen
 r'nig(?:s|nog\w*)?', r'kikes?', r'gooks?', r'spics?', r'wetbacks?', r'wops?', r'dago(?:s|es)?', r'wogs?',
 r'golliwogs?', r'yids?', r'coolies?', r'dark(?:y|ie|ies)', r'redskins?', r'halfbreeds?', r'mulatto(?:s|es)?', r'negroid\w*', r'negress\w*',
 r'squaws?', r'injuns?', r'jew(?:ed|ing)?', r'gyp(?:s|ped|ping|per|pers|ster|sters)?', r'honk(?:y|ey|ie|ies)', r'whiteys?', r'gringos?',
 r'chinam[ae]n', r'kaffirs?', r'polacks?', r'krauts?', r'pickaninn\w*', r'sambos?', r'jigaboos?', r'ragheads?', r'towelheads?', r'peckerwoods?',
 r'mongoloids?', r'mongolism', r'mong',
 # slurs: sexuality, gender, disability
 r'fag(?:s|ged|ging|got|gots|goty|gotry)?', r'dykes?', r'homos?', r'poof(?:s|ter|ters)?', r'lezz\w*', r'lesbos?', r'trann(?:y|ies)', r'shemales?',
 r'retards?', r'spaz\w*', r'tards?',
 # strong profanity
 r'\w*fuck\w*', r'(?!mishit)\w*shit\w*', r'shite\w*', r'\w*bitch\w*', r'cunt\w*', r'twats?', r'\w*whore\w*', r'slut\w*', r'cocksuck\w*', r'cockteas\w*',
 r'dickhead\w*', r'puss(?:y|ies|ier|iest)', r'wank\w*', r'piss\w*', r'arse(?:s|d|hole|holes)?', r'\w*asshole\w*', r'ass(?:hat|hats|wipe|wipes)',
 r'(?:bad|dumb|smart|hard|kick|fat|lard|wise|candy|jack)ass(?:es|ed|ery)?', r'bugger(?:s|ed|ing|y|ies)?', r'bollock\w*', r'bollix\w*',
 r'crap(?:s|ped|per|pers|pier|piest|ping|py)?', r'turds?', r'goddam\w*', r'toss(?:er|ers)', r'bellends?', r'minges?', r'douchebag\w*', r'feck(?:s|ing|er|ers)?',
 r'effing', r'frig(?:s|ged|ging)?',
 # sexually explicit slang
 r'porn\w*', r'dildo\w*', r'blowjobs?', r'handjobs?', r'rimjobs?', r'jizz\w*', r'jism\w*', r'jissom\w*', r'cum(?:s|med|ming)', r'clits?', r'titt(?:y|ies)',
 r'milfs?', r'schlongs?', r'nutsacks?', r'ballsacks?', r'buttholes?', r'skanks?', r'bimbos?', r'cuck(?:s|ed|ing)?',
]

SOFT=[
 # second meanings and milder slurs
 r'chinks?', r'gyps(?:y|ies|yish)', r'queer\w*', r'midgets?', r'cripple\w*', r'spastics?', r'lynch\w*', r'limeys?', r'micks?', r'shiksas?',
 r'papooses?', r'gimps?', r'orientals?', r'rednecks?', r'hillbill\w+', r'pygm(?:y|ies)', r'retard(?:ed|ation|ations)', r'cretin\w*',
 r'cocks?', r'dicks?', r'tits?', r'ass(?:es)?', r'boob(?:s|y|ies|ed|ing)?', r'prick(?:s)?', r'peckers?', r'dongs?', r'fann(?:y|ies)',
 r'slags?', r'slappers?', r'schmuck\w*', r'shmuck\w*', r'putz\w*', r'huss(?:y|ies)', r'strumpets?', r'trollops?', r'floozy|floozies', r'harlot\w*',
 r'hos', r'bastard(?:s|ly|y)?', r'pimp(?:s|ed|ing)?', r'pervs?', r'pervert\w*', r'nook(?:ie|y|ies)', r'knockers', r'hooters',
 r'boners?', r'horn(?:y|ier|iest|iness|inesses)', r'shag(?:ged|ging)', r'humping', r'kink(?:y|ier|iest|ily|iness)',
 # mild swearing and bathroom words
 r'damn\w*', r'hell', r'helluva', r'hellholes?', r'fart(?:s|ed|ing|y)?', r'poop\w*', r'pee(?:s|d|ing)?',
 r'feces', r'excrement\w*', r'excreta', r'defecat\w+', r'urinat\w+', r'enemas?', r'douche\w*',
 # anatomy and sex
 r'penis\w*', r'vagina\w*', r'vulva\w*', r'labia', r'anus(?:es)?', r'anal(?:ly)?', r'scrot\w+', r'testic\w+', r'genital\w*', r'phall\w+',
 r'clitor\w+', r'hymen(?:s|al)?', r'pubic', r'pubes', r'crotch(?:es)?', r'nipples?', r'semen', r'sperm(?:s)?', r'smut(?:s|ty|tier|tiest|tiness)?',
 r'(?:cyber|over|under)?sex(?:es|ed|ing|y|ier|iest|ily|iness|pot|pots|ploitation|t|ts|ted|ting|capade|capades)?', r'(?:auto|homo)?erotic\w*',
 r'fetish\w*', r'strippers?', r'orgasm\w*', r'orgast\w+', r'postorgasmic', r'masturbat\w+', r'ejaculat\w+', r'erecti(?:on|ons|le)', r'cum',
 r'sodom\w+', r'fornicat\w+', r'org(?:y|ies)', r'orgiast\w*', r'condoms?', r'dominatri\w+', r'nympho\w*', r'prostitut\w+', r'brothels?',
 r'coit(?:us|al)', r'copulat\w+', r'fellatio', r'cunnilingus', r'bestiality', r'necrophil\w+', r'pederast\w*', r'pedophil\w+', r'incest\w*',
 r'molest\w*', r'rap(?:e|ed|es|ing|er|ers|ist|ists)', r'suicid\w+', r'nude(?:r|st|s)?', r'nudi(?:e|es|st|sts|sm|ty)',
 # illicit drugs
 r'heroins?', r'cocaine', r'meth', r'methamphetamines?', r'amphetamines?', r'crackheads?', r'opium\w*', r'hashish', r'stoners?', r'bongs?',
 r'dope(?:s|d|r|rs|ster|sters|head|heads)?', r'junkies?', r'narcs?', r'marijuana', r'cannabis', r'ganja', r'reefers?', r'doobies?', r'spliffs?',
 r'tok(?:e|ed|es|ing)', r'druggies?', r'potheads?', r'cokeheads?', r'mescaline', r'peyote', r'quaaludes?', r'methaqualones?',
]
_B=re.compile('(?:'+'|'.join(BLOCK)+')$'); _S=re.compile('(?:'+'|'.join(SOFT)+')$')

def level(word):
    """'block', 'soft' or None for one word (letters only, any case)."""
    w=re.sub('[^a-z]','',word.lower())
    return 'block' if _B.match(w) else 'soft' if _S.match(w) else None

def text_hits(text):
    """Unsafe words inside a clue, title or category."""
    return sorted({w for w in re.findall("[a-z]+",text.lower()) if level(w)})

def dictionary():
    L=open(os.path.join(R,'docs','words.csv'),encoding='utf-8').read().split('\n')
    return L[0],[l.split(',') for l in L[1:] if ',' in l]

def scan():
    """Every problem found in the shipped puzzles and the dictionary, as a list of strings."""
    out=[]; J=lambda *p: json.load(open(os.path.join(R,*p),encoding='utf-8'))
    def words(where,ws):
        for w in ws:
            if level(w): out.append(f'{where}: {w.upper()} ({level(w)})')
    def text(where,ts):
        for t in ts:
            for w in text_hits(t): out.append(f'{where}: "{t}" contains {w.upper()}')
    D=os.path.join('src','data')
    words('Fiver answers',open(os.path.join(R,D,'five.txt')).read().split())
    for p in J(D,'lb_bank.json'): words('Square Deal solution',p['a'])
    vocab={w for _,rows in [dictionary()] for w,c in rows if c=='1'}
    for L in J(D,'bee_bank.json'):
        s=set(L)
        words(f'Hive Mind {L.upper()}',[w for w in vocab if len(w)>=4 and L[0] in w and set(w)<=s])
    def xw(where,ps):
        for p in ps:
            text(f'{where} title',[p['t']]); words(f'{where} "{p["t"]}"',p['c']); text(f'{where} "{p["t"]}" clue',p['c'].values())
    def st(where,bs):
        for b in bs: text(f'{where} theme',[b['c']]); words(f'{where} "{b["c"]}"',[w for w,_ in b['w']])
    def gt(where,gs):
        for g in gs:
            for grp in g['g']: text(f'{where} category',[grp['n']]); text(f'{where} "{grp["n"]}"',grp['w'])
    xw('Middleweight bank',J(D,'xw_bank.json')); st('Loose Ends bank',J(D,'strands_bank.json'))
    if os.path.exists(os.path.join(R,D,'groups_bank.json')): gt('Group Think bank',J(D,'groups_bank.json'))
    for f in sorted(glob.glob(os.path.join(R,'docs','puzzles','*.json'))):
        b=json.load(open(f,encoding='utf-8')); n=os.path.basename(f)
        xw(n,b.get('crosswords',[])); st(n,b.get('boards',[])); gt(n,b.get('groups',[]))
    for w,c in dictionary()[1]:
        lv=level(w)
        if lv=='block': out.append(f'dictionary still has {w.upper()}')
        elif lv=='soft' and c=='1': out.append(f'dictionary still marks {w.upper()} as common')
    return out

def apply():
    head,rows=dictionary(); keep=[]; dropped=soft=0
    for w,c in rows:
        lv=level(w)
        if lv=='block': dropped+=1; continue
        if lv=='soft' and c=='1': c='0'; soft+=1
        keep.append(w+','+c)
    open(os.path.join(R,'docs','words.csv'),'w',encoding='utf-8').write(head+'\n'+'\n'.join(keep)+'\n')
    print(f'words.csv: removed {dropped}, marked {soft} uncommon, {len(keep)} words remain')

if __name__=='__main__':
    cmd=sys.argv[1] if len(sys.argv)>1 else 'scan'
    if cmd=='apply': apply()
    elif cmd=='list':
        for tier in ('block','soft'): print(tier.upper()+':',' '.join(w for w,_ in dictionary()[1] if level(w)==tier),'\n')
    else:
        hits=scan()
        for h in hits: print(h)
        print(f'work-safe scan: {len(hits)} problem(s)'); sys.exit(1 if hits else 0)
