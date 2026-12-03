import os, re, collections, sys, time
D=set(open('dict_all.txt').read().split())
rx=re.compile(rb'[A-Za-z]{3,15}')
df=collections.Counter(); n=0; tot=0; t=time.time()
exts=('.md','.rst','.txt','.pod','.html','.htm','.tex','.py','.js','.ts','.pm','.pl','.xml','.sty','.cls','.dtx','.1','.3','.h')
for root in ['/usr/share/doc','/usr/local/lib/python3.13','/opt/node22/lib/node_modules','/usr/share/texlive','/usr/lib/libreoffice','/usr/share/perl','/usr/lib/python3','/usr/include','/usr/share/man']:
    for dp,dn,fn in os.walk(root):
        for f in fn:
            if not f.lower().endswith(exts): continue
            p=os.path.join(dp,f)
            try:
                if os.path.getsize(p)>3_000_000: continue
                b=open(p,'rb').read()
            except Exception: continue
            n+=1; tot+=len(b)
            ws={w.decode().lower() for w in rx.findall(b)}
            df.update(w for w in ws if w in D)
print(n,'files',tot/1e6,'MB',time.time()-t,'s')
with open('df.txt','w') as o:
    for w,c in df.most_common(): o.write(f'{w} {c}\n')
print(len(df))
