import re, collections, math
from lists import *
ALL=open('dict_all.txt').read().split(); BASE=set(open('dict_base.txt').read().split())
T=set(open('common.txt').read().split())
VOW=set('aeiouy')
def junk(w):
    if not (set(w)&VOW): return True
    if ROMAN.match(w) and w!='mix': return True
    return False
ALLS=set(ALL)
print('missing five:',[w for w in FIVE if w not in ALLS], 'dups', [w for w,c in collections.Counter(FIVE).items() if c>1])
print('missing three:',[w for w in THREE if w not in ALLS])
valid=[w for w in ALL if not junk(w) and w not in RUDE]
valid=sorted(set(valid)|set(FIVE)|{'axe','axes','axed','tuque','tuques'})
common=set(w for w in valid if w in T and w not in BLOCK4 and w not in {'contrib','facture'} and len(w)>=4) | set(FIVE) | set(THREE)
df={}
for l in open('df.txt'):
    w,c=l.split(); df[w]=int(c)
with open('/home/claude/site/words.csv','w') as o:
    o.write('word,common\n')
    for w in valid: o.write(f'{w},{1 if w in common else 0}\n')
open('valid.txt','w').write('\n'.join(valid)); open('common2.txt','w').write('\n'.join(sorted(common)))
print(len(valid),len(common))
import os; print(os.path.getsize('/home/claude/site/words.csv')/1e6,'MB')
