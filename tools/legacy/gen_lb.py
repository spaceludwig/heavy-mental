import random, collections, json, itertools
random.seed(77)
df={l.split()[0]:int(l.split()[1]) for l in open('df.txt')}
BASE=set(open('dict_base.txt').read().split())
C=[w for w in open('common2.txt').read().split() if 5<=len(w)<=9 and w in BASE and df.get(w,0)>=4 and len(set(w))==len(w)]
# words with all-distinct letters keeps boards clean; adjacent repeats impossible anyway
byfirst=collections.defaultdict(list)
for w in C: byfirst[w[0]].append(w)
pairs=[]
for a in C:
    sa=set(a)
    for b in byfirst[a[-1]]:
        if len(a)+len(b)-1==12 and len(sa|set(b))==12: pairs.append((a,b))
print(len(C),len(pairs))
random.shuffle(pairs)
def arrange(a,b):
    letters=sorted(set(a+b)); adj=set()
    for w in (a,b):
        for x,y in zip(w,w[1:]): adj.add((x,y)); adj.add((y,x))
    for _ in range(400):
        random.shuffle(letters)
        sides=[letters[i*3:i*3+3] for i in range(4)]
        if all((x,y) not in adj for s in sides for x,y in itertools.combinations(s,2)):
            return [''.join(s) for s in sides]
out=[]; used=collections.Counter()
for a,b in pairs:
    if used[a]>=1 or used[b]>=1: continue
    s=arrange(a,b)
    if s: out.append({'s':s,'a':[a,b]}); used[a]+=1; used[b]+=1
    if len(out)>=400: break
print(len(out)); print(out[:8])
json.dump(out,open('lb_bank.json','w'))
