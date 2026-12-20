'use strict';
const D=/*DATA*/null;
D.five=D.five.split(' ');
const $=(s,r=document)=>r.querySelector(s);
const app=$('#app');
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const el=(t,p={},...k)=>{const e=document.createElement(t);for(const a in p){const v=p[a];if(a==='class')e.className=v;else if(a.startsWith('on'))e.addEventListener(a.slice(2),v);else if(v!==false&&v!=null)e.setAttribute(a,v===true?'':v)}for(const c of k.flat(3))if(c!=null&&c!==false&&c!=='')e.append(c.nodeType?c:document.createTextNode(c));return e};
const svg=(t,p={},...k)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',t);for(const a in p)a.startsWith('on')?e.addEventListener(a.slice(2),p[a]):e.setAttribute(a,p[a]);for(const c of k.flat(3))if(c)e.append(c);return e};
const plural=(n,w)=>n+' '+w+(n===1?'':'s');

/* ---------- days and seeded draws ---------- */
const dayNum=d=>Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5);
const EPOCH=dayNum(new Date(2026,11,3));
let TODAY=dayNum(new Date());
const dkey=n=>new Date(n*864e5).toISOString().slice(0,10);
const num=d=>d-EPOCH+1;
function rng(str){let h=1779033703^str.length;for(let i=0;i<str.length;i++){h=Math.imul(h^str.charCodeAt(i),3432918353);h=h<<13|h>>>19}let a=(h^h>>>16)>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function perm(n,seed){const r=rng(seed),p=[...Array(n).keys()];for(let j=n-1;j>0;j--){const k=Math.floor(r()*(j+1));[p[j],p[k]]=[p[k],p[j]]}return p}
/* Each bank is reshuffled once per cycle, so nothing repeats until the whole bank has been used. */
function pick(bank,day,salt){const n=bank.length,cyc=Math.floor(day/n),i=((day%n)+n)%n;return bank[perm(n,salt+cyc)[i]]}
/* The crossword bank grew from 14 to 28 on day 2. Earlier days keep their original draw;
   the next 14 days serve the new grids, then all 28 are reshuffled every cycle. */
/* Weekly batches live in puzzles/<friday>.json and reach the site by merged pull request.
   A dated entry replaces that day's draw from the rotation. Weeks run Friday to Thursday from 18 Dec 2026. */
const BATCH0=EPOCH+15,BX={xw:{},st:{},gt:{}},bSeen={};
const weekOf=d=>BATCH0+7*Math.floor((d-BATCH0)/7);
const okXw=x=>x&&x.d&&x.t&&x.c&&Array.isArray(x.g)&&(x.g.length===9||x.g.length===12)&&x.g.every(r=>typeof r==='string'&&r.length===x.g.length);
const okGt=x=>x&&x.d&&Array.isArray(x.g)&&x.g.length===4&&x.g.every(q=>q&&q.n&&Array.isArray(q.w)&&q.w.length===4);
const okSt=x=>x&&x.d&&x.c&&x.s&&typeof x.g==='string'&&x.g.length===48&&Array.isArray(x.w)&&x.w.length>2;
function loadBatches(){const ws=[...new Set([TODAY,TODAY-1].filter(d=>d>=BATCH0).map(weekOf))].filter(w=>!bSeen[w]);
  return Promise.all(ws.map(w=>fetch('puzzles/'+dkey(w)+'.json').then(r=>{if(r.ok)return r.json();if(r.status===404)bSeen[w]=1;return null}).then(b=>{if(!b)return;bSeen[w]=1;
    for(const x of b.crosswords||[])if(okXw(x))BX.xw[x.d]=x;for(const x of b.boards||[])if(okSt(x))BX.st[x.d]=x;for(const x of b.groups||[])if(okGt(x))BX.gt[x.d]=x}).catch(()=>{})))}
function midPick(day){const b=BX.xw[dkey(day)];if(b)return b;if(day<=EPOCH)return pick(D.xw.slice(0,14),day,'mid');
  const k=day-EPOCH-1,n=D.xw.length;
  if(k<14)return D.xw[14+perm(14,'mid-new')[k]];
  const j=k-14,c=Math.floor(j/n);return D.xw[perm(n,'mid-all'+c)[j%n]]}
const groupPick=day=>BX.gt[dkey(day)]||pick(D.gt,day,'group');
function looseBoard(day){const b=BX.st[dkey(day)];if(b)return b;const n=D.st.length/3,cyc=Math.floor(day/n),i=((day%n)+n)%n;return D.st[perm(n,'loose'+cyc)[i]*3+((cyc%3)+3)%3]}

/* ---------- saved state (this browser only) ---------- */
const KEY='heavy-mental-v1';
const S=(()=>{let s={};try{s=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}s.settings=Object.assign({theme:'auto',cb:false,hard:false},s.settings);s.stats=s.stats||{};s.days=s.days||{};s.seen=s.seen||{};for(const k in s.days)if(k<dkey(TODAY-2))delete s.days[k];return s})();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const G=id=>{const k=dkey(TODAY),d=S.days[k]||(S.days[k]={});return d[id]||(d[id]={})};
const stat=id=>S.stats[id]||(S.stats[id]={played:0,wins:0,streak:0,max:0,dist:{}});
function record(id,won,bucket){const s=stat(id);if(s.lastPlayed===TODAY)return;s.lastPlayed=TODAY;s.played++;if(won){s.wins++;s.streak=s.lastWin===TODAY-1?s.streak+1:1;s.lastWin=TODAY;s.max=Math.max(s.max,s.streak);if(bucket!=null){s.dist[bucket]=(s.dist[bucket]||0)+1;s.lastBucket=bucket}}else s.streak=0;save()}
const hostTheme=document.documentElement.getAttribute('data-theme');
function applySettings(){const r=document.documentElement,t=S.settings.theme;if(t==='auto'){hostTheme?r.setAttribute('data-theme',hostTheme):r.removeAttribute('data-theme')}else r.setAttribute('data-theme',t);S.settings.cb?r.setAttribute('data-cb','1'):r.removeAttribute('data-cb')}

/* ---------- dictionary ---------- */
let VALID=null,COMMON=null,dictP=null;
function loadDict(){return dictP||(dictP=fetch('words.csv').then(r=>{if(!r.ok)throw new Error('dictionary');return r.text()}).then(t=>{const v=new Set(),c=new Set(),L=t.split('\n');for(let i=1;i<L.length;i++){const l=L[i],k=l.indexOf(',');if(k<1)continue;const w=l.slice(0,k);v.add(w);if(l.charCodeAt(k+1)===49)c.add(w)}VALID=v;COMMON=c}).then(loadBatches).catch(e=>{dictP=null;throw e}))}

/* ---------- small UI parts ---------- */
let cur={},toastT;
function toast(m,ms=1900){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),ms)}
function closeSheet(){const s=cur.sheet;if(!s)return;cur.sheet=null;s.classList.remove('on');setTimeout(()=>s.remove(),reduce?0:280)}
function sheet(title,body){if(cur.sheet){cur.sheet.remove();cur.sheet=null}const s=el('div',{class:'sheet',role:'dialog','aria-modal':'true','aria-label':title},el('div',{class:'sheet-back',onclick:closeSheet}),el('div',{class:'sheet-panel'},el('div',{class:'sheet-head'},el('h2',{},title),el('button',{class:'x',onclick:closeSheet},'Close')),el('div',{class:'sheet-body'},body)));document.body.append(s);cur.sheet=s;s.offsetWidth;s.classList.add('on')}
const toggle=(on,fn,label)=>{const b=el('button',{class:'tog','aria-pressed':String(!!on),'aria-label':label,onclick:()=>{const v=b.getAttribute('aria-pressed')!=='true';if(fn(v)===false)return;b.setAttribute('aria-pressed',String(v))}});return b};
const armBtn=(label,armed,fn,cls='warn')=>{let a=false;const b=el('button',{class:cls,onclick:()=>{if(a)return fn();a=true;b.textContent=armed}},label);return b};
const swash=cls=>svg('svg',{class:cls,viewBox:'0 0 240 14','aria-hidden':'true'},svg('path',{d:'M3 9 C 36 1, 62 14, 98 7 S 168 2, 196 8 S 226 11, 237 5',pathLength:'1'}));
function copy(text,btn){const label=btn.textContent;const ok=()=>{btn.textContent='Copied';setTimeout(()=>btn.textContent=label,1500)};const fail=()=>{const ta=el('textarea',{class:'copybox',id:'copybox',readonly:true,rows:Math.min(9,text.split('\n').length+1),'aria-label':'Result text to copy'});ta.value=text;btn.replaceWith(ta);ta.focus();ta.select()};try{navigator.clipboard.writeText(text).then(ok,fail)}catch(e){fail()}}
function kbd(on,enter='Enter'){const keys={};const k=el('div',{class:'kbd'},['qwertyuiop','asdfghjkl','+zxcvbnm-'].map(r=>el('div',{class:'krow'},[...r].map(c=>{const name=c==='+'?'Enter':c==='-'?'Backspace':c;const b=el('button',{class:'key'+(name.length>1?' wide':''),'aria-label':c==='+'?enter:c==='-'?'Delete':c,onpointerdown:e=>e.preventDefault(),onclick:()=>on(name)},c==='+'?enter:c==='-'?'⌫':c);keys[c]=b;return b}))));k.keys=keys;return k}
const fmt=t=>`${t/60|0}:${String(t%60).padStart(2,'0')}`;

/* ---------- 1. Fiver ---------- */
const fscore=(g,a)=>{const r=Array(5).fill('a'),c={};for(let i=0;i<5;i++)if(g[i]===a[i])r[i]='c';else c[a[i]]=(c[a[i]]||0)+1;for(let i=0;i<5;i++)if(r[i]!=='c'&&c[g[i]]>0){r[i]='p';c[g[i]]--}return r};
const fiver={id:'fiver',name:'Fiver',blurb:'Five letters, six guesses, zero mercy.',
  isOver:()=>!!G('fiver').done,
  status(){const s=G('fiver');if(s.done)return s.done==='won'?{s:'done',t:`Solved in ${s.g.length}`}:{s:'lost',t:'Missed'};return s.g&&s.g.length?{s:'going',t:`${s.g.length} of 6 used`}:{s:'new',t:''}},
  rules:()=>el('div',{class:'prose'},
    el('p',{},'Guess the five-letter word in six tries. Each guess has to be a real word, which rules out most of what you were about to type.'),
    el('p',{},el('span',{class:'sw c'}),'Green: right letter, right spot.'),
    el('p',{},el('span',{class:'sw p'}),'Yellow: right letter, wrong spot.'),
    el('p',{},el('span',{class:'sw a'}),'Grey: not in the word. Stop trying it.'),
    el('p',{},'Letters can repeat, because English is like that.'),
    el('p',{},el('b',{},'Hint'),' names a letter the word contains. You get two a day, and the scorecard will tell on you.'),
    el('p',{},el('b',{},'Hard mode'),' (in Settings) makes you actually use what you have learned.')),
  answers:d=>el('div',{class:'prose'},el('p',{class:'bigword'},pick(D.five,d,'fiver').toUpperCase())),
  dist:{order:['1','2','3','4','5','6'],label:'Guesses'},
  mount(stage,api){
    const ans=pick(D.five,TODAY,'fiver'),st=G('fiver');st.g=st.g||[];st.h=st.h||[];
    let w='',busy=false;const tiles=[];
    const grid=el('div',{class:'fgrid'},Array.from({length:6},(_,r)=>{const row=el('div',{class:'frow'});tiles[r]=Array.from({length:5},()=>{const t=el('div',{class:'tile'});row.append(t);return t});return row}));
    const hintLine=el('p',{class:'hintline'}),kb=kbd(key);
    stage.append(el('div',{class:'boardwrap'},el('div',{class:'fwrap'},grid)),hintLine,kb);
    const rank={a:1,p:2,c:3};
    function paint(){
      for(let r=0;r<6;r++){const g=st.g[r]||(r===st.g.length&&!st.done?w:''),sc=st.g[r]?fscore(st.g[r],ans):null;for(let i=0;i<5;i++){const t=tiles[r][i];t.textContent=(g[i]||'').toUpperCase();t.className='tile'+(sc?' '+sc[i]:g[i]?' on':'')}}
      const best={};for(const g of st.g){const sc=fscore(g,ans);for(let i=0;i<5;i++)if((rank[sc[i]]||0)>(rank[best[g[i]]]||0))best[g[i]]=sc[i]}
      for(const c in kb.keys)if(c>='a'&&c<='z')kb.keys[c].className='key'+(best[c]?' '+best[c]:'');
      hintLine.textContent=st.h.length?'Hint: '+st.h.join(' · '):S.settings.hard&&!st.done?'Hard mode is on. Good luck.':''}
    function key(k){if(st.done||busy)return;if(k==='Enter')return submit();if(k==='Backspace'){w=w.slice(0,-1);return paint()}if(/^[a-z]$/.test(k)&&w.length<5){w+=k;paint();tiles[st.g.length][w.length-1].classList.add('pop')}}
    function bad(msg){toast(msg);const row=grid.children[st.g.length];row.classList.remove('shake');row.offsetWidth;row.classList.add('shake')}
    function submit(){
      if(w.length<5)return bad("Five letters. It's in the name.");
      if(!VALID.has(w))return bad('Not in our dictionary. Ours is the one that counts.');
      if(S.settings.hard)for(const g of st.g){const sc=fscore(g,ans);for(let i=0;i<5;i++){if(sc[i]==='c'&&w[i]!==g[i])return bad(`Hard mode: letter ${i+1} must be ${g[i].toUpperCase()}.`);if(sc[i]==='p'&&!w.includes(g[i]))return bad(`Hard mode: you have to use the ${g[i].toUpperCase()}.`)}}
      const r=st.g.length,guess=w,sc=fscore(guess,ans);st.g.push(guess);w='';busy=true;save();
      tiles[r].forEach((t,i)=>{t.textContent=guess[i].toUpperCase();t.className='tile on';setTimeout(()=>{t.classList.add('flip');setTimeout(()=>{t.className='tile '+sc[i]+' flipin'},reduce?0:160)},reduce?0:i*170)});
      setTimeout(()=>{busy=false;paint();if(guess===ans){st.done='won';record('fiver',true,String(st.g.length));save();grid.children[r].classList.add('wave');api.finish(result())}else if(st.g.length===6){st.done='lost';record('fiver',false);save();api.finish(result())}},reduce?40:5*170+280)}
    function result(){const won=st.done==='won',n=st.g.length,sq=S.settings.cb?{c:'🟧',p:'🟦',a:'⬜'}:{c:'🟩',p:'🟨',a:'⬜'},hn=st.h.length;
      return{won,head:won?['Suspicious.','Showoff.','Clean.','Solid.','Fine. Good, even.','By a hair.'][n-1]:'Not today.',
        sub:won?`${ans.toUpperCase()} in ${n} of 6${hn?', with '+plural(hn,'hint'):''}.`:`The word was ${ans.toUpperCase()}. Tomorrow's will be kinder. Probably.`,
        share:`Heavy Mental · Fiver No. ${num(TODAY)} · ${won?n:'X'}/6${S.settings.hard?'*':''}${hn?' (+'+plural(hn,'hint')+')':''}\n`+st.g.map(g=>fscore(g,ans).map(x=>sq[x]).join('')).join('\n')}}
    function hint(){if(st.h.length>=2)return toast('Two hints is the limit. Dignity matters.');
      const known=new Set(st.g.flatMap(g=>[...g].filter(c=>ans.includes(c)))),pool=[...new Set(ans)].filter(c=>!known.has(c)&&!st.h.includes('contains '+c.toUpperCase()));let h;
      if(pool.length)h='contains '+pool[Math.floor(rng('fh'+TODAY+st.h.length)()*pool.length)].toUpperCase();
      else{const i=[0,1,2,3,4].find(i=>!st.g.some(g=>g[i]===ans[i])&&!st.h.includes(`letter ${i+1} is ${ans[i].toUpperCase()}`));if(i==null)return toast("You have every letter placed. I can't want it more than you do.");h=`letter ${i+1} is ${ans[i].toUpperCase()}`}
      st.h.push(h);save();paint();toast('Hint: '+h+'.')}
    paint();
    return{key,hint,result,giveUp(){st.done='lost';record('fiver',false);save();paint()}}}};

/* ---------- 2. Hive Mind ---------- */
const RANKS=[[0,'Blank Slate'],[2,'Warming Up'],[5,'Lukewarm'],[8,'Getting Ideas'],[15,'Articulate'],[25,'Well-Read'],[40,'Sharp'],[50,'Formidable'],[70,'Heavy Mental'],[100,'Walking Dictionary']];
const beeCache={};
function bee(L){if(beeCache[L])return beeCache[L];const set=new Set(L),c=L[0],ans=[],deep=new Set();
  for(const w of VALID){if(w.length<4||!w.includes(c))continue;let ok=true;for(let i=0;i<w.length;i++)if(!set.has(w[i])){ok=false;break}if(ok)COMMON.has(w)?ans.push(w):deep.add(w)}
  ans.sort();const pang=w=>new Set(w).size===7,pts=w=>(w.length===4?1:w.length)+(pang(w)?7:0),total=ans.reduce((s,w)=>s+pts(w),0);
  return beeCache[L]={L,c,ans,deep,pang,pts,total,need:RANKS.map(([p])=>Math.round(total*p/100))}}
const hive={id:'hive-mind',name:'Hive Mind',blurb:'Seven letters. How many words can you wring out?',
  isOver:()=>{const s=G('hive');return !!(s.over||s.all)},
  status(){const s=G('hive');if(s.won)return{s:'done',t:RANKS[s.rk||8][1]};if(s.over)return{s:'lost',t:'Closed'};return s.f&&s.f.length?{s:'going',t:plural(s.f.length,'word')}:{s:'new',t:''}},
  rules:()=>el('div',{class:'prose'},
    el('p',{},'Make words of four or more letters from the seven in the hive. Every word must use the center letter. Letters can be reused as often as you like.'),
    el('p',{},'Four-letter words score 1. Longer words score their length. A ',el('b',{},'pangram'),' uses all seven letters and earns 7 extra, plus a feeling.'),
    el('p',{},'Proper nouns and hyphens are out. Obscure-but-real words are accepted as ',el('b',{},'deep cuts'),': acknowledged, unpaid.'),
    el('p',{},'Reach the rank of ',el('b',{},'Heavy Mental'),' (70% of the points) to win the day. ',el('b',{},'Walking Dictionary'),' means you found everything, and should be studied.'),
    el('p',{},el('b',{},'Hint'),' shows what is left by first letter and length. The thinking remains your job.')),
  answers(d){const box=el('div',{class:'prose'},el('p',{class:'fine'},'Fetching the list…'));
    loadDict().then(()=>{const P=bee(pick(D.bee,d,'hive')),mine=d===TODAY?(G('hive').f||[]):null;
      box.replaceChildren(el('p',{},`Letters: ${P.L.toUpperCase().split('').join(' ')} (center ${P.c.toUpperCase()}). ${P.ans.length} words, ${P.total} points.`+(mine?` You found ${mine.length}.`:'')),
        el('div',{class:'words'},P.ans.map(w=>el('div',{class:(P.pang(w)?'pg':'')+(mine&&!mine.includes(w)?' no':'')},w))),
        el('p',{class:'fine'},'Pangrams in bold.'+(mine?' Grey ones got away.':'')))},()=>box.replaceChildren(el('p',{},"The dictionary didn't load. Try again in a moment.")));
    return box},
  dist:{order:RANKS.slice(8).map(r=>r[1]),label:'Best rank'},
  mount(stage,api){
    const P=bee(pick(D.bee,TODAY,'hive')),st=G('hive');st.f=st.f||[];st.x=st.x||[];st.o=st.o||[...P.L.slice(1)];
    let w='';
    const over=()=>!!(st.over||st.all);
    const score=()=>st.f.reduce((s,x)=>s+P.pts(x),0),rankOf=s=>{let r=0;P.need.forEach((n,i)=>{if(s>=n)r=i});return r};
    const rankName=el('b'),pts=el('span',{class:'pts'}),track=el('span',{class:'track'},RANKS.slice(0,9).map(()=>el('i',{class:'tick'})));
    const rankBtn=el('button',{class:'rank','aria-label':'Show ranks',onclick:ranks},rankName,track,pts);
    const word=el('div',{class:'hword','aria-live':'polite'});
    const hexes=Array.from({length:7},(_,i)=>el('button',{class:'hex h'+i,onpointerdown:e=>e.preventDefault(),onclick:()=>key(i?st.o[i-1]:P.c)}));
    const comb=el('div',{class:'comb'},hexes);
    const sum=el('summary'),words=el('div',{class:'words'}),deepLine=el('p',{class:'deep'});
    stage.append(el('div',{class:'hive'},rankBtn,word,comb,
      el('div',{class:'ctl'},el('button',{class:'pill',onclick:()=>key('Backspace')},'Delete'),el('button',{class:'pill','aria-label':'Shuffle letters',onclick:shuffle},'Shuffle'),el('button',{class:'pill pri',onclick:()=>key('Enter')},'Enter')),
      el('details',{class:'found'},sum,words,deepLine)));
    function paint(){const s=score(),r=rankOf(s);st.rk=r;rankName.textContent=RANKS[r][1];pts.textContent=s;
      [...track.children].forEach((d,i)=>d.className='tick'+(i<=r?' on':'')+(i===Math.min(r,8)?' now':''));
      word.className='hword'+(over()?'':' live');
      word.replaceChildren(...(w?[...w].map(ch=>el('span',{class:ch===P.c?'c':''},ch)):[el('span',{class:'ph'},over()?'The hive is closed for the day.':'Type or tap')]));
      hexes.forEach((h,i)=>h.textContent=i?st.o[i-1]:P.c);
      sum.textContent=st.f.length?`${plural(st.f.length,'word')} found`:'No words yet. The hive waits.';
      words.replaceChildren(...[...st.f].sort().map(x=>el('div',{class:P.pang(x)?'pg':''},x)));
      deepLine.textContent=st.x.length?'Deep cuts, no points: '+st.x.join(', '):''}
    function shuffle(){comb.classList.add('shuf');setTimeout(()=>{for(let j=5;j>0;j--){const k=Math.floor(Math.random()*(j+1));[st.o[j],st.o[k]]=[st.o[k],st.o[j]]}save();paint();comb.classList.remove('shuf')},reduce?0:160)}
    function key(k){if(over())return;if(k==='Enter')return submit();if(k==='Backspace'){w=w.slice(0,-1);return paint()}if(k.length===1&&P.L.includes(k)&&w.length<19){w+=k;paint()}}
    function submit(){const x=w;w='';
      if(!x){paint();return}
      if(x.length<4)toast('Too short. Four letters minimum.');
      else if(!x.includes(P.c))toast('Missing the center letter.');
      else if(st.f.includes(x))toast('Already found.');
      else if(P.ans.includes(x)){const before=rankOf(score());st.f.push(x);const p=P.pts(x),after=rankOf(score());
        toast(P.pang(x)?`Pangram! +${p}`:after>before?`+${p}. New rank: ${RANKS[after][1]}.`:`${p>=7?'Lovely.':p>=5?'Nice.':'Good.'} +${p}`);
        if(after>=8&&!st.won){st.won=true;record('hive-mind',true,RANKS[after][1]);comb.classList.add('won');save();paint();api.finish(result());return}
        if(score()===P.total&&!st.all){st.all=true;save();paint();api.finish(result());return}}
      else if(P.deep.has(x)){if(!st.x.includes(x))st.x.push(x);toast('A real word, technically. No points for showing off.')}
      else toast('Not in the word list.');
      save();paint()}
    function ranks(){const s=score(),r=rankOf(s);sheet('Ranks',el('div',{class:'prose'},el('p',{},`You have ${s} of ${P.total} points.`),el('div',{class:'ranks'},RANKS.map(([p,n],i)=>[el('span',{class:i===r?'me':''},n),el('span',{class:i===r?'me':''},P.need[i])])),el('p',{class:'fine'},'Points needed for each rank today.')))}
    function hint(){const left=P.ans.filter(x=>!st.f.includes(x));if(!left.length)return toast('Nothing left to hint at.');
      const lens=[...new Set(left.map(x=>x.length))].sort((a,b)=>a-b),firsts=[...new Set(left.map(x=>x[0]))].sort(),two={};left.forEach(x=>two[x.slice(0,2)]=(two[x.slice(0,2)]||0)+1);
      sheet("What's left",el('div',{class:'prose'},
        el('p',{},`${plural(left.length,'word')} and ${left.reduce((a,x)=>a+P.pts(x),0)} points still out there. Pangrams remaining: ${left.filter(P.pang).length}.`),
        el('div',{class:'scroll'},el('table',{class:'hgrid'},el('tr',{},el('th'),lens.map(l=>el('th',{},String(l))),el('th',{},'All')),firsts.map(f=>el('tr',{},el('th',{},f.toUpperCase()),lens.map(l=>el('td',{},String(left.filter(x=>x[0]===f&&x.length===l).length||'·'))),el('td',{class:'sum'},String(left.filter(x=>x[0]===f).length)))))),
        el('p',{class:'two'},Object.keys(two).sort().map(k=>el('span',{},`${k.toUpperCase()}-${two[k]}`))),
        el('p',{class:'fine'},'Rows are first letters, columns are word lengths, and the last line counts two-letter openings.')))}
    function result(){const s=score(),r=rankOf(s);return{won:!!st.won,head:st.all?'Walking Dictionary.':st.won?'Heavy Mental.':'Hive closed.',
      sub:`${st.f.length} of ${plural(P.ans.length,'word')}, ${s} of ${P.total} points. Rank: ${RANKS[r][1]}.`+(st.won&&!over()?' Keep going if you like; the hive stays open.':''),
      share:`Heavy Mental · Hive Mind No. ${num(TODAY)}\n${RANKS[r][1]} · ${s} pts · ${plural(st.f.length,'word')}`}}
    paint();
    return{key,hint,result,hasResult:()=>!!st.won,giveUp(){st.over=true;record('hive-mind',false);save();w='';paint()}}}};

/* ---------- 3. Loose Ends ---------- */
const loose={id:'loose-ends',name:'Loose Ends',blurb:'A board of letters with a theme and a secret.',
  isOver:()=>{const s=G('loose');return !!(s.done||s.over)},
  status(){const s=G('loose');if(s.done)return{s:'done',t:s.hu?`Solved, ${plural(s.hu,'hint')}`:'Solved clean'};if(s.over)return{s:'lost',t:'Revealed'};return(s.f&&s.f.length)||(s.n&&s.n.length)?{s:'going',t:plural((s.f||[]).length,'word')}:{s:'new',t:''}},
  rules:()=>el('div',{class:'prose'},
    el('p',{},'Every letter on the board belongs to exactly one theme word. Find them all and nothing is left over.'),
    el('p',{},'Tap letters in order, moving to any neighbor, diagonals included. Tap the last letter again to submit. Or drag through the word in one go.'),
    el('p',{},'One answer, the ',el('b',{},'through-line'),', names the theme and stretches from one edge of the board to the opposite edge. It turns ochre.'),
    el('p',{},'Stuck? Any other real word of four or more letters earns a credit. Three credits buy a ',el('b',{},'Hint'),', which rings the letters of a theme word. Spend three more and it shows you where the word starts.')),
  answers(d){const B=looseBoard(d);return el('div',{class:'prose'},el('p',{},'Theme: ',el('b',{},B.c)),el('p',{},'Through-line: ',el('b',{},B.s)),el('p',{},B.w.slice(1).map(x=>x[0]).join(', ')))},
  dist:{order:['0','1','2','3+'],label:'Hints used'},
  mount(stage,api){
    const B=looseBoard(TODAY),st=G('loose');st.f=st.f||[];st.n=st.n||[];st.c=st.c||0;st.hu=st.hu||0;st.log=st.log||[];if(st.ah===undefined)st.ah=null;
    const total=B.w.length;let sel=[],drag=null;
    const over=()=>!!(st.done||st.over);
    const xy=i=>[(i%6)+.5,(i/6|0)+.5];
    const line=(p,cls)=>svg('polyline',{class:'pw '+cls,points:(p.length===1?[p[0],p[0]]:p).map(i=>xy(i).join(',')).join(' ')});
    const layer=svg('svg',{viewBox:'0 0 6 8','aria-hidden':'true'});
    const board=el('div',{class:'lboard',role:'group','aria-label':'Letter board'},layer,[...B.g].map((ch,i)=>el('div',{class:'lc',style:`--d:${(i/6|0)+i%6}`},ch)));
    const lcs=[...board.querySelectorAll('.lc')];
    const str=el('div',{class:'lstr','aria-live':'polite'}),count=el('div',{class:'count'}),credit=el('span');
    stage.append(el('div',{class:'theme'},el('div',{},el('small',{},"Today's theme"),el('b',{},B.c)),count),str,el('div',{class:'boardwrap'},board),
      el('div',{class:'lfoot'},credit,el('button',{class:'link',onclick:()=>{sel=[];paint()}},'Clear selection')));
    const owned=i=>st.f.some(k=>B.w[k][1].includes(i));
    const adj=(a,b)=>Math.max(Math.abs((a/6|0)-(b/6|0)),Math.abs(a%6-b%6))===1;
    function paint(){const own=Array(48).fill('');st.f.forEach(k=>B.w[k][1].forEach(i=>own[i]=B.w[k][0]===B.s?'s':'t'));
      layer.replaceChildren();
      B.w.forEach(([x,p],k)=>{if(st.f.includes(k))layer.append(line(p,x===B.s?'s':'t'));else if(st.over)layer.append(line(p,'rev'))});
      if(st.ah!=null&&!st.f.includes(st.ah)&&!st.over)B.w[st.ah][1].forEach((i,j)=>{const[x,y]=xy(i);layer.append(svg('circle',{class:'ring'+(st.ahs&&j===0?' first':''),cx:x,cy:y,r:.37}))});
      if(sel.length)layer.append(line(sel,'sel'));
      lcs.forEach((c,i)=>c.className='lc'+(own[i]?' '+own[i]:''));
      str.textContent=sel.length?sel.map(i=>B.g[i]).join(''):st.done?'All tied up.':st.over?'Revealed.':'';
      count.textContent=`${st.f.length} of ${total} found`;
      credit.replaceChildren('Hint credit',el('span',{class:'pips'},[0,1,2].map(i=>el('i',{class:i<Math.min(st.c,3)?'on':''}))),st.c>3?` +${st.c-3}`:'')}
    function at(e,strict){const r=board.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*6,y=(e.clientY-r.top)/r.height*8;if(x<0||y<0||x>=6||y>=8)return -1;const c=x|0,rr=y|0;if(strict&&Math.hypot(x-c-.5,y-rr-.5)>.4)return -1;return rr*6+c}
    board.addEventListener('pointerdown',e=>{if(over())return;const i=at(e);if(i<0)return;e.preventDefault();try{board.setPointerCapture(e.pointerId)}catch(_){}
      drag={moved:false,submit:false};const last=sel[sel.length-1],k=sel.indexOf(i);
      if(sel.length&&i===last)drag.submit=true;else if(k>=0)sel=sel.slice(0,k+1);else if(owned(i))sel=[];else if(sel.length&&adj(last,i))sel.push(i);else sel=[i];paint()});
    board.addEventListener('pointermove',e=>{if(!drag||!sel.length)return;const i=at(e,true);if(i<0)return;const last=sel[sel.length-1];if(i===last)return;
      if(i===sel[sel.length-2])sel.pop();else if(!sel.includes(i)&&!owned(i)&&adj(last,i))sel.push(i);else return;drag.moved=true;drag.submit=false;paint()});
    const up=()=>{if(!drag)return;const d=drag;drag=null;if((d.moved&&sel.length>1)||d.submit)submit()};
    board.addEventListener('pointerup',up);board.addEventListener('pointercancel',()=>{drag=null});
    function submit(){const cells=sel.join(),x=sel.map(i=>B.g[i]).join('');sel=[];
      const k=B.w.findIndex(([wd,p],j)=>!st.f.includes(j)&&wd===x&&p.join()===cells);
      if(k>=0){const span=x===B.s;st.f.push(k);st.log.push(span?'s':st.ah===k?'h':'w');if(st.ah===k){st.ah=null;st.ahs=0}
        if(st.f.length===total){st.done=true;record('loose-ends',true,st.hu>=3?'3+':String(st.hu));save();paint();board.classList.add('won');api.finish(result());return}
        toast(span?'The through-line. Now it all makes sense.':['Yes.','That one.','Tidy.','Got it.'][st.f.length%4])}
      else if(B.w.some(([wd],j)=>!st.f.includes(j)&&wd===x))toast('Right word, wrong letters. Try another route.');
      else if(x.length<4)toast('Too short. Four letters or more.');
      else if(st.n.includes(x))toast('Already cashed that one in.');
      else if(VALID.has(x.toLowerCase())){st.n.push(x);st.c++;toast(st.c>=3?'Not a theme word, but that earns a hint.':`Not a theme word, but it counts. ${3-st.c} more for a hint.`)}
      else toast('Not a word we recognize.');
      save();paint()}
    function hint(){
      if(st.c<3)return toast(`Find ${plural(3-st.c,'more non-theme word')} to earn a hint.`);
      if(st.ah!=null&&!st.f.includes(st.ah)){if(st.ahs)return toast('The hint is already showing. Start at the solid ring.');st.ahs=1;st.c-=3;save();paint();return toast('The solid ring is where it starts.')}
      const left=B.w.map((x,k)=>k).filter(k=>!st.f.includes(k)),pool=left.filter(k=>B.w[k][0]!==B.s);
      const from=pool.length?pool:left;st.ah=from[Math.floor(rng('lh'+TODAY+st.hu)()*from.length)];st.ahs=0;st.c-=3;st.hu++;save();paint();toast('Those ringed letters make a theme word.')}
    function result(){return st.done?{won:true,head:st.hu?'Tied up.':'No loose ends.',sub:`“${B.c}” was ${B.s}. ${st.hu?plural(st.hu,'hint')+' used.':'No hints needed.'}`,
      share:`Heavy Mental · Loose Ends No. ${num(TODAY)}\n“${B.c}”\n`+st.log.map(x=>({s:'🟡',h:'💡',w:'🔵'})[x]).join('')}:{won:false,head:'Unraveled.',sub:`“${B.c}” was ${B.s}. The dashed lines show what was hiding.`}}
    paint();
    return{hint,result,giveUp(){st.over=true;sel=[];record('loose-ends',false);save();paint()}}}};

/* ---------- 4. Square Deal ---------- */
const square={id:'square-deal',name:'Square Deal',blurb:'Twelve letters on a box. Use every one.',
  isOver:()=>{const s=G('square');return !!(s.done||s.over)},
  status(){const s=G('square');if(s.done)return{s:'done',t:`In ${plural(s.w.length,'word')}`};if(s.over)return{s:'lost',t:'Revealed'};return s.w&&(s.w.length||s.cur)?{s:'going',t:plural(s.w.length,'word')}:{s:'new',t:''}},
  rules:()=>el('div',{class:'prose'},
    el('p',{},'Spell words by hopping between the letters on the square. Consecutive letters must come from ',el('b',{},'different sides'),'.'),
    el('p',{},'Each new word starts with the last letter of the one before it. Words need three letters or more.'),
    el('p',{},'Use all twelve letters to finish. Fewer words is better: five is par, and there is always a way to do it in two.'),
    el('p',{},el('b',{},'Delete'),' backs up as far as you like, even into earlier words. ',el('b',{},'Hint'),' leaks our own solution a little at a time.')),
  answers(d){const P=pick(D.lb,d,'square');return el('div',{class:'prose'},el('p',{},'Sides: '+P.s.map(x=>x.toUpperCase()).join(' · ')),el('p',{},'Our two-word solution:'),el('p',{class:'bigword',style:'font-size:34px'},P.a.join(' – ').toUpperCase()),el('p',{class:'fine'},'Yours may well have been better.'))},
  dist:{order:['1','2','3','4','5','6+'],label:'Words used'},
  mount(stage,api){
    const P=pick(D.lb,TODAY,'square'),st=G('square');st.w=st.w||[];st.cur=st.cur||'';st.h=st.h||0;
    const pos={},side={},letters=P.s.join('');
    P.s.forEach((s,si)=>[...s].forEach((c,i)=>{const t=[83.3,150,216.7][i],p=[[t,50],[250,t],[t,250],[50,t]][si],o=[[0,-27],[27,0],[0,27],[-27,0]][si];pos[c]={x:p[0],y:p[1],lx:p[0]+o[0],ly:p[1]+o[1]};side[c]=si}));
    const gl=svg('g'),dots={},labels={};
    const sq=svg('svg',{class:'sq',viewBox:'0 0 300 300',role:'group','aria-label':'Letter square'},svg('rect',{class:'box',x:50,y:50,width:200,height:200}),gl,
      [...letters].map(c=>{const p=pos[c];dots[c]=svg('circle',{class:'dot',cx:p.x,cy:p.y,r:7});labels[c]=svg('text',{class:'lt',x:p.lx,y:p.ly},document.createTextNode(c.toUpperCase()));return svg('g',{},dots[c],labels[c],svg('circle',{class:'hit',cx:(p.x+p.lx)/2,cy:(p.y+p.ly)/2,r:27,onclick:()=>key(c)}))}));
    const word=el('div',{class:'sword','aria-live':'polite'}),trail=el('div',{class:'strail'}),info=el('p',{class:'hintline'}),hintLine=el('p',{class:'hintline'});
    stage.append(el('div',{class:'sdeal'},word,trail,el('div',{class:'boardwrap'},sq),info,hintLine,
      el('div',{class:'ctl'},el('button',{class:'pill',onclick:restart},'Restart'),el('button',{class:'pill',onclick:()=>key('Backspace')},'Delete'),el('button',{class:'pill pri',onclick:()=>key('Enter')},'Enter'))));
    const over=()=>!!(st.done||st.over);
    const usedSet=()=>new Set([...st.w.join(''),...st.cur]);
    function paint(){const used=usedSet(),last=st.cur.slice(-1);gl.replaceChildren();
      const pl=(x,cls)=>{if(x.length>1)gl.append(svg('polyline',{class:'ln '+cls,pathLength:'1',points:[...x].map(c=>pos[c].x+','+pos[c].y).join(' ')}))};
      st.w.forEach(x=>pl(x,'past'));pl(st.cur,'cur');
      for(const c of letters){dots[c].setAttribute('class','dot'+(c===last?' last':used.has(c)?' used':''));labels[c].setAttribute('class','lt'+(used.has(c)?' used':''))}
      word.textContent=st.cur.toUpperCase()||' ';trail.textContent=st.w.map(x=>x.toUpperCase()).join(' – ');
      info.textContent=st.done?`Solved in ${plural(st.w.length,'word')}.`:st.over?`Ours: ${P.a.join(' – ').toUpperCase()}`:`${plural(12-used.size,'letter')} to go. Par is five words.`;
      const a=P.a[0];hintLine.textContent=over()||!st.h?'':st.h===1?`Hint: our first word starts with ${a[0].toUpperCase()} and runs ${a.length} letters.`:`Hint: our first word is ${a.toUpperCase()}.`}
    function key(k){if(over())return;
      if(k==='Enter')return enter();
      if(k==='Backspace'){if(st.cur.length>1||!st.w.length)st.cur=st.cur.slice(0,-1);else st.cur=st.w.pop();save();return paint()}
      if(k.length!==1||!letters.includes(k))return;
      const last=st.cur.slice(-1);if(last&&side[last]===side[k])return toast(last===k?'No doubling up.':'Same side. Hop to another one.');
      st.cur+=k;save();paint()}
    function enter(){const x=st.cur;
      if(x.length<3)return toast('Three letters minimum.');
      if(!VALID.has(x))return toast('Not a word. Or not one we know.');
      if(st.w.includes(x))return toast('You already played that.');
      st.w.push(x);st.cur=x.slice(-1);
      if(usedSet().size===12){st.cur='';st.done=true;const n=st.w.length;record('square-deal',true,n>=6?'6+':String(n));save();paint();sq.classList.add('won');return api.finish(result())}
      save();paint()}
    function restart(){if(st.over)return;st.w=[];st.cur='';st.done=false;sq.classList.remove('won');save();paint();api.refresh()}
    function hint(){if(st.h>=2)return toast('That is all you get. The second word starts where the first one ends.');st.h++;save();paint()}
    function result(){const n=st.w.length;return st.done?{won:true,head:n<=2?'Outrageous.':n===3?'Elegant.':n<=5?'Par for the course.':'The scenic route.',
      sub:`${st.w.map(x=>x.toUpperCase()).join(' – ')}. ${plural(n,'word')}${st.h?', '+plural(st.h,'hint'):''}. Ours was ${P.a.join(' – ').toUpperCase()}.`,
      share:`Heavy Mental · Square Deal No. ${num(TODAY)} · ${plural(n,'word')}`}:{won:false,head:'Boxed in.',sub:`Our solution: ${P.a.join(' – ').toUpperCase()}.`}}
    paint();
    return{key,hint,result,giveUp(){st.over=true;st.cur='';record('square-deal',false);save();paint()}}}};

/* ---------- 5. Middleweight ---------- */
function xw(p){const N=p.g.length,sol=p.g.join(''),nums={},ents=[],of=Array.from({length:N*N},()=>({}));let n=0;
  for(let r=0;r<N;r++)for(let c=0;c<N;c++){const i=r*N+c;if(sol[i]==='#')continue;
    const sa=(c===0||sol[i-1]==='#')&&c<N-1&&sol[i+1]!=='#',sd=(r===0||sol[i-N]==='#')&&r<N-1&&sol[i+N]!=='#';
    if(sa||sd)nums[i]=++n;
    if(sa){const cells=[];for(let x=c;x<N&&sol[r*N+x]!=='#';x++)cells.push(r*N+x);ents.push({n,dir:'a',cells})}
    if(sd){const cells=[];for(let y=r;y<N&&sol[y*N+c]!=='#';y++)cells.push(y*N+c);ents.push({n,dir:'d',cells})}}
  ents.sort((a,b)=>a.dir===b.dir?a.n-b.n:a.dir<b.dir?-1:1);
  ents.forEach((e,k)=>{e.word=e.cells.map(i=>sol[i]).join('');e.clue=p.c[e.word];e.cells.forEach(i=>of[i][e.dir]=k)});
  return{t:p.t,N,sol,nums,ents,of}}
const mkXw=o=>({id:o.id,name:o.name,blurb:o.blurb,hintLabel:'Assist',
  isOver:()=>!!G(o.k).done,
  status(){const s=G(o.k);if(s.done==='won')return{s:'done',t:fmt(s.t)};if(s.done)return{s:'lost',t:'Revealed'};const n=s.f?s.f.filter(Boolean).length:0;return n?{s:'going',t:fmt(s.t||0)}:{s:'new',t:''}},
  rules:o.rules,
  answers(d){const p=o.pick(d);return el('div',{class:'prose'},p.t&&el('p',{},'“'+p.t+'”'),el('div',{class:'xgrid mini',style:`--n:${p.g.length}`},[...p.g.join('')].map(ch=>el('div',{class:'xc'+(ch==='#'?' blk':'')},ch==='#'?'':ch))))},
  dist:{order:['Clean','With help'],label:'Solves'},
  extraStats(){const s=stat(o.id);return s.tn?`Best time ${fmt(s.best)}. Average ${fmt(Math.round(s.tsum/s.tn))}.`:''},
  mount(stage,api){
    const P=xw(o.pick(TODAY)),N=P.N,NN=N*N,st=G(o.k);if(!st.f||st.f.length!==NN){st.f=Array(NN).fill('');st.m=Array(NN).fill(0)}st.t=st.t||0;
    let pos=P.ents[0].cells.find(i=>!st.f[i])??P.ents[0].cells[0],dir='a',paused=false,warned=false;const ttl=P.t?'“'+P.t+'”':'No. '+num(TODAY),Q=o.pace||1;
    const all=[...Array(NN).keys()].filter(i=>P.sol[i]!=='#'),cells=[];
    const grid=el('div',{class:'xgrid',style:`--n:${N}`});
    for(let i=0;i<NN;i++){const blk=P.sol[i]==='#',c=el(blk?'div':'button',{class:'xc'+(blk?' blk':''),style:`--d:${(i/N|0)+i%N}`,onpointerdown:e=>e.preventDefault()});
      if(!blk){c.append(el('i',{},P.nums[i]?String(P.nums[i]):''),el('span'));c.addEventListener('click',()=>{if(paused)return togglePause();if(st.done)return;if(i===pos)dir=dir==='a'?'d':'a';else pos=i;paint()})}
      cells.push(c);grid.append(c)}
    const timeBtn=el('button',{class:'xtime',onclick:togglePause,'aria-label':'Pause or resume the timer'});
    const clueTxt=el('button',{class:'txt',onclick:()=>{dir=dir==='a'?'d':'a';paint()}});
    stage.append(el('div',{class:'xhead'},el('b',{},ttl),el('button',{class:'link',onclick:clueList},'All clues'),timeBtn),el('div',{class:'boardwrap'},grid),
      el('div',{class:'xclue'},el('button',{class:'nav',onclick:()=>step(-1),'aria-label':'Previous clue'},'‹'),clueTxt,el('button',{class:'nav',onclick:()=>step(1),'aria-label':'Next clue'},'›')),kbd(key,'Next'));
    const ent=()=>P.ents[P.of[pos][dir]],locked=i=>st.m[i]>=2;
    /* A Flyweight square can sit in one word only; never leave the cursor facing a way it has no word. */
    function paint(){if(P.of[pos][dir]==null)dir=dir==='a'?'d':'a';const e=ent(),inw=new Set(e.cells);
      cells.forEach((c,i)=>{if(P.sol[i]==='#')return;c.lastChild.textContent=st.f[i];c.className='xc'+(st.done?'':i===pos?' sel':inw.has(i)?' word':'')+(st.m[i]===1?' wrong':st.m[i]===2?' rev':st.m[i]===3?' ok':'')});
      clueTxt.replaceChildren(el('b',{},e.n+(dir==='a'?'A':'D')),paused?'Paused. The clues are hiding too.':e.clue);
      timeBtn.textContent=(paused?'Resume ':'')+fmt(st.t);grid.classList.toggle('paused',paused)}
    function step(d,emptyOnly){let k=P.of[pos][dir];const L=P.ents.length;for(let n=0;n<L;n++){k=(k+d+L)%L;const e=P.ents[k],empty=e.cells.find(i=>!st.f[i]);if(emptyOnly&&empty==null)continue;dir=e.dir;pos=empty!=null?empty:e.cells[0];break}paint()}
    function key(k){if(st.done)return;if(paused)return togglePause();
      if(k==='Enter')return step(1);
      if(k===' '){dir=dir==='a'?'d':'a';return paint()}
      if(k==='Backspace'){if(st.f[pos]&&!locked(pos)){st.f[pos]='';st.m[pos]=0}else{const e=ent(),j=e.cells.indexOf(pos);if(j>0){pos=e.cells[j-1];if(!locked(pos)){st.f[pos]='';st.m[pos]=0}}}save();return paint()}
      if(k.startsWith('Arrow')){const ax=k==='ArrowLeft'||k==='ArrowRight'?'a':'d',dl={ArrowLeft:-1,ArrowRight:1,ArrowUp:-N,ArrowDown:N}[k];if(ax!==dir&&P.of[pos][ax]!=null){dir=ax;return paint()}
        let j=pos;for(;;){const r=j/N|0;j+=dl;if(j<0||j>=NN||(ax==='a'&&(j/N|0)!==r))break;if(P.sol[j]!=='#'){pos=j;break}}return paint()}
      if(!/^[a-z]$/.test(k))return;
      if(!locked(pos)){st.f[pos]=k;st.m[pos]=st.auto?(k===P.sol[pos]?3:1):0}
      /* Typing stays inside the highlighted word: on to its next square, filled or not (only locked squares
         are skipped), and it stops at the end. It never hops to another word; Next does that. */
      const e=ent(),j=e.cells.indexOf(pos),nx=e.cells.slice(j+1).find(i=>!locked(i));
      if(nx!=null)pos=nx;
      save();paint();checkDone()}
    function checkDone(){if(st.done)return;if(all.some(i=>!st.f[i])){warned=false;return}
      if(all.every(i=>st.f[i]===P.sol[i])){st.done=st.revAll?'rev':'won';const s=stat(o.id);
        if(st.done==='won'){record(o.id,true,st.help?'With help':'Clean');s.best=Math.min(s.best||1e9,st.t);s.tsum=(s.tsum||0)+st.t;s.tn=(s.tn||0)+1;grid.classList.add('won')}else record(o.id,false);
        save();paint();api.finish(result())}
      else if(!warned){warned=true;toast('Full, but not right. Something is off.')}}
    const iv=setInterval(()=>{if(!st.done&&!paused&&!document.hidden&&!cur.sheet){st.t++;timeBtn.textContent=fmt(st.t);if(st.t%5===0)save()}},1000);
    function togglePause(){if(st.done)return;paused=!paused;paint()}
    function clueList(){const sec=(d,label)=>[el('h3',{},label),P.ents.filter(e=>e.dir===d).map(e=>el('button',{class:e.cells.every(i=>st.f[i])?'fill':'',onclick:()=>{closeSheet();dir=d;pos=e.cells.find(i=>!st.f[i])??e.cells[0];paint()}},el('b',{},String(e.n)),el('span',{},e.clue)))];
      sheet(ttl,el('div',{class:'clist'},sec('a','Across'),sec('d','Down')))}
    const chk=cs=>{st.help=true;cs.forEach(i=>{if(st.f[i]&&st.m[i]!==2)st.m[i]=st.f[i]===P.sol[i]?3:1})};
    const rev=cs=>{st.help=true;cs.forEach(i=>{if(st.m[i]<2){st.m[i]=st.f[i]===P.sol[i]?3:2;st.f[i]=P.sol[i]}})};
    const clr=cs=>cs.forEach(i=>{if(!locked(i)){st.f[i]='';st.m[i]=0}});
    function hint(){const e=ent(),act=(label,fn)=>el('button',{onclick:()=>{closeSheet();fn();save();paint();checkDone()}},label);
      sheet('Assistance',el('div',{class:'menu'},el('p',{class:'fine'},'No judgment. Some judgment.'),
        act('Check this square',()=>chk([pos])),act('Check this word',()=>chk(e.cells)),act('Check the whole puzzle',()=>chk(all)),
        act('Reveal this square',()=>rev([pos])),act('Reveal this word',()=>rev(e.cells)),
        armBtn('Reveal the whole puzzle','Sure? That ends the puzzle. Tap again.',()=>{closeSheet();giveUp()}),
        act('Clear this word',()=>clr(e.cells)),act('Clear the puzzle',()=>clr(all)),
        el('div',{class:'opt'},el('span',{},'Autocheck as I type',el('small',{},'Marks every letter right or wrong immediately.')),toggle(st.auto,v=>{st.auto=v;if(v)chk(all);save();paint()},'Autocheck'))))}
    function giveUp(){st.revAll=true;rev(all);save();paint();checkDone()}
    function result(){const t=st.t;return st.done==='won'?{won:true,head:st.help?'Done, with a little help.':t<180*Q?'Blistering.':t<360*Q?'Brisk.':t<720*Q?'Unhurried.':'Thorough.',
      sub:`${ttl} in ${fmt(t)}${st.help?', assisted':''}.`,share:`Heavy Mental · ${o.name} No. ${num(TODAY)} · ${fmt(t)}${st.help?' (assisted)':''}`}:{won:false,head:'Revealed.',sub:`${ttl} gave up its secrets. Tomorrow's won't go so quietly.`}}
    paint();
    return{key,hint,result,giveUp,destroy:()=>clearInterval(iv)}}});
const mid=mkXw({id:'middleweight',name:'Middleweight',blurb:'A themed crossword. 9×9 most days, 12×12 on Fridays.',k:'mid',pick:d=>midPick(d),rules:()=>el('div',{class:'prose'},
    el('p',{},'A crossword with a title that winks at a couple of the answers. It is 9×9 most days and 12×12 on Fridays.'),
    el('p',{},'Mondays are gentle. The clues get sneakier each day through Thursday, and Friday is the big one.'),
    el('p',{},'Tap a square to select it. Tap it again to switch between across and down. The arrows on the clue bar step through the clues, and tapping the clue flips direction.'),
    el('p',{},'Typing moves along the highlighted word, writing over anything already there, and stops at its last square. ',el('b',{},'Next'),' takes you to the next clue.'),
    el('p',{},el('b',{},'Assist'),' can check or reveal a square, a word, or the whole thing, and turn on autocheck. The scorecard will note that you asked.'),
    el('p',{},'Tap the timer to pause. It does not pause for self-doubt.'))});
/* Flyweight: a 5×5 in which most letters are crossed. Same board, same Assist, a quarter of the time. */
const flyPick=d=>pick(D.mini,d,'fly');
const fly=mkXw({id:'flyweight',name:'Flyweight',blurb:'A 5×5 crossword. Two minutes, if you are feeling sharp.',k:'fly',pick:flyPick,pace:.25,rules:()=>el('div',{class:'prose'},
    el('p',{},'A small crossword against the clock: five by five, no theme to hide behind. Most letters are crossed; a few have to stand on their own clue.'),
    el('p',{},'Tap a square to select it. Tap it again to switch between across and down. The arrows on the clue bar step through the clues.'),
    el('p',{},el('b',{},'Assist'),' can check or reveal a square, a word, or the lot. The scorecard will note that you asked.'),
    el('p',{},'Under 45 seconds is blistering. Tap the timer to pause.'))});

/* ---------- 6. Group Think ---------- */
const GSQ=['🟨','🟩','🟦','🟪'];
const group={id:'group-think',name:'Group Think',blurb:'Sixteen words, four groups, several traps.',
  isOver:()=>!!G('group').done,
  status(){const s=G('group');if(s.done==='won')return{s:'done',t:s.miss?plural(s.miss,'mistake'):'Flawless'};if(s.done)return{s:'lost',t:'Missed'};return s.log&&s.log.length?{s:'going',t:`${s.f.length} of 4 found`}:{s:'new',t:''}},
  rules:()=>el('div',{class:'prose'},
    el('p',{},'Sixteen words hide four groups of four. Each group shares something: a category, a missing word, a trick of spelling or sound.'),
    el('p',{},'Pick four words and press ',el('b',{},'Submit'),'. Right, and the group is named and set aside. Wrong, and you lose one of your four chances.'),
    el('p',{},'Plenty of words look at home in more than one group. That is the game. There is exactly one way to sort all sixteen.'),
    el('p',{},'Find three groups and the last four words are left standing, unnamed. Work out what unites them, then tap to check yourself.'),
    el('p',{},el('span',{class:'sw g0'}),el('span',{class:'sw g1'}),el('span',{class:'sw g2'}),el('span',{class:'sw g3'}),'Groups run from plain to sneaky, in that order.'),
    el('p',{},el('b',{},'Hint'),' names one group without saying who is in it. Two a day, and the scorecard will mention it.')),
  answers(d){const P=groupPick(d);return el('div',{class:'prose'},P.g.map((q,k)=>el('p',{},el('span',{class:'sw g'+k}),el('b',{},q.n),': '+q.w.join(', '))))},
  dist:{order:['0','1','2','3'],label:'Mistakes'},
  mount(stage,api){
    const P=groupPick(TODAY),st=G('group');st.f=st.f||[];st.log=st.log||[];st.miss=st.miss||0;st.h=st.h||[];st.tried=st.tried||[];
    const W=P.g.flatMap((q,k)=>q.w.map(w=>({w,k})));
    if(!st.o||st.o.length!==16)st.o=perm(16,'group-o'+TODAY);
    let sel=[],busy=false;
    const board=el('div',{class:'gboard',role:'group','aria-label':'Word grid'}),lives=el('span',{class:'glives'}),hintLine=el('p',{class:'hintline'});
    const bSub=el('button',{class:'pill pri',onclick:submit},'Submit'),bClr=el('button',{class:'pill',onclick:()=>{sel=[];paint()}},'Deselect'),bShuf=el('button',{class:'pill','aria-label':'Shuffle words',onclick:shuffle},'Shuffle');
    stage.append(el('div',{class:'lfoot'},lives,el('span',{},'Find four groups of four')),el('div',{class:'boardwrap'},board),hintLine,el('div',{class:'ctl'},bShuf,bClr,bSub));
    const mine=k=>st.done!=='lost'||st.f.indexOf(k)<(st.n??4);
    /* The last group is never named for you: its four words wait, unnamed, until the player asks. */
    const ask=j=>st.done==='won'&&j===3&&!st.rv;
    /* Shrink any label that is wider than its box, measured in the real font, until it fits. */
    function fit(){for(const s of board.querySelectorAll('.gt>span,.gband>b,.gband>span')){s.style.fontSize='';const max=s.parentNode.clientWidth-(s.parentNode.classList.contains('gt')?8:16);if(max<=0)continue;let fs=parseFloat(getComputedStyle(s).fontSize);while(s.offsetWidth>max&&fs>6){fs-=.5;s.style.fontSize=fs+'px'}}}
    function reveal(){if(st.rv)return;st.rv=1;save();paint(st.f[3]);board.classList.add('won');api.finish(result())}
    addEventListener('resize',fit);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);
    function paint(fresh){
      board.replaceChildren(
        ...st.f.map((k,j)=>ask(j)?el('button',{class:'gband ask',style:`--d:${j}`,'aria-label':'Reveal what unites the last four words',onclick:reveal},el('b',{},'What unites these? Tap to check.'),el('span',{},P.g[k].w.join(', '))):
          el('div',{class:'gband g'+k+(mine(k)?'':' rev')+(fresh===k?' in':''),style:`--d:${j}`},el('b',{},P.g[k].n),el('span',{},P.g[k].w.join(', ')))),
        ...st.o.filter(i=>!st.f.includes(W[i].k)).map(i=>el('button',{class:'gt'+(sel.includes(i)?' on':''),style:`--n:${Math.max(5,W[i].w.length)}`,'aria-pressed':String(sel.includes(i)),onpointerdown:e=>e.preventDefault(),onclick:()=>tap(i)},el('span',{},W[i].w))));
      fit();
      lives.replaceChildren('Chances',el('span',{class:'pips'},[0,1,2,3].map(i=>el('i',{class:i<4-st.miss?'on':''}))));
      const hs=st.h.filter(k=>!st.f.includes(k));hintLine.textContent=st.done?'':hs.length?'Hint: one group is “'+hs.map(k=>P.g[k].n).join('” and another is “')+'”.':'';
      bSub.disabled=!!st.done||sel.length!==4;bClr.disabled=!!st.done||!sel.length;bShuf.disabled=!!st.done}
    function tap(i){if(st.done||busy)return;const j=sel.indexOf(i);if(j>=0)sel.splice(j,1);else if(sel.length<4)sel.push(i);else return toast('Four at a time. Drop one first.');paint()}
    function shuffle(){if(st.done)return;for(let j=15;j>0;j--){const k=Math.floor(Math.random()*(j+1));[st.o[j],st.o[k]]=[st.o[k],st.o[j]]}save();paint()}
    function end(won){st.n=st.f.length;st.done=won?'won':'lost';[0,1,2,3].forEach(k=>{if(!st.f.includes(k))st.f.push(k)});sel=[];record('group-think',won,String(st.miss));save();paint();api.refresh()}
    function submit(){if(st.done||busy||sel.length!==4)return;
      const key=[...sel].sort((a,b)=>a-b).join(),ks=sel.map(i=>W[i].k),cnt=[0,1,2,3].map(k=>ks.filter(x=>x===k).length),top=Math.max(...cnt);
      if(st.tried.includes(key))return toast('You already tried those four.');
      st.tried.push(key);st.log.push(ks);
      if(top===4){const k=ks[0];st.f.push(k);sel=[];
        if(st.f.length===3){const last=[0,1,2,3].find(x=>!st.f.includes(x));st.f.push(last);st.log.push([last,last,last,last])}
        if(st.f.length===4){end(true);return toast('Three found. Now, what unites the last four?',3200)}
        save();paint(k);return toast(['Yes.','That is one.','Tidy.'][st.f.length-1]||'Yes.')}
      st.miss++;save();busy=true;board.classList.add('shake');toast(st.miss>=4?'Out of chances.':top===3?'One away.':'Not a group.');
      setTimeout(()=>{busy=false;board.classList.remove('shake');if(st.miss>=4){end(false);api.finish(result())}else paint()},reduce?0:420);paint()}
    function hint(){if(st.h.length>=2)return toast('Two hints is the limit. The rest is on you.');
      const k=[0,1,2,3].find(k=>!st.f.includes(k)&&!st.h.includes(k));if(k==null)return toast('Nothing left to hint at.');
      st.h.push(k);save();paint();toast('One group: '+P.g[k].n+'.',2600)}
    function result(){const won=st.done==='won',hn=st.h.length;return{won,head:won?['Flawless.','Sharp.','Sorted.','By a thread.'][st.miss]:'Scattered.',
      sub:won?`${st.rv?'The last group: '+P.g[st.f[3]].n+'. ':''}Four groups, ${st.miss?plural(st.miss,'mistake'):'no mistakes'}${hn?', '+plural(hn,'hint'):''}.`:`${st.n} of 4 groups found. The dashed ones got away.`,
      share:`Heavy Mental · Group Think No. ${num(TODAY)}${hn?' (+'+plural(hn,'hint')+')':''}\n`+st.log.map(r=>r.map(k=>GSQ[k]).join('')).join('\n')}}
    paint();
    return{hint,result,giveUp(){if(st.done)return;end(false)},destroy:()=>removeEventListener('resize',fit)}}};

/* ---------- 7. Featherweight: a 6×6 for a brand-new reader ---------- */
/* Its own small list under the main games: it does not count toward their tally. No timer, nothing to lose.
   A word that is spelled right turns pink and locks, so finished work cannot be rubbed out by accident. */
const kidPick=day=>pick(D.kx,day,'feather');
const feather={id:'featherweight',name:'Featherweight',blurb:'A little 6×6 crossword for brand-new readers.',hintLabel:'Help',kid:true,
  isOver:()=>!!G('kid').done,
  status(){const s=G('kid');if(s.done==='won')return{s:'done',t:s.help?'Solved':'All by myself'};if(s.done)return{s:'lost',t:'Shown'};const n=s.f?s.f.filter(Boolean).length:0;return n?{s:'going',t:'Started'}:{s:'new',t:''}},
  rules:()=>el('div',{class:'prose kidprose'},
    el('p',{},'Read the clue. Think of the word. Type it in the boxes!'),
    el('p',{},'Tap a box to pick it. Tap it again to go the other way.'),
    el('p',{},'When a word is right, it turns pink and stays put.'),
    el('p',{},'Stuck? Tap ',el('b',{},'Help'),'. It can show you a letter.'),
    el('p',{},'There is no clock. Take all the time you like.')),
  answers(d){const p=kidPick(d);return el('div',{class:'prose'},el('div',{class:'xgrid mini',style:'--n:6'},[...p.g.join('')].map(ch=>el('div',{class:'xc'+(ch==='#'?' blk':'')},ch==='#'?'':ch))))},
  dist:{order:['All by myself','With help'],label:'Solves'},
  mount(stage,api){
    const P=xw(kidPick(TODAY)),N=P.N,NN=N*N,st=G('kid');if(!st.f||st.f.length!==NN){st.f=Array(NN).fill('');st.m=Array(NN).fill(0)}
    const all=[...Array(NN).keys()].filter(i=>P.sol[i]!=='#'),cells=[],has=(i,d)=>P.of[i][d]!=null,locked=i=>st.m[i]>=2;
    const right=e=>e.cells.every(i=>st.f[i]===P.sol[i]),open=()=>P.ents.find(e=>!right(e))||P.ents[0];
    let dir=open().dir,pos=open().cells.find(i=>!locked(i))??open().cells[0];
    const grid=el('div',{class:'xgrid kid',style:`--n:${N}`});
    for(let i=0;i<NN;i++){const blk=P.sol[i]==='#',c=el(blk?'div':'button',{class:'xc'+(blk?' blk':''),style:`--d:${(i/N|0)+i%N}`,onpointerdown:e=>e.preventDefault()});
      if(!blk){c.append(el('i',{},P.nums[i]?String(P.nums[i]):''),el('span'));c.addEventListener('click',()=>{if(st.done)return;if(i===pos)flip();else{pos=i;const o=dir==='a'?'d':'a';if(!has(pos,dir)||(has(pos,o)&&right(P.ents[P.of[pos][dir]])&&!right(P.ents[P.of[pos][o]])))dir=o}paint()})}
      cells.push(c);grid.append(c)}
    const clueTxt=el('button',{class:'txt',onclick:()=>{flip();paint()}}),count=el('span',{class:'kcount'});
    stage.append(el('div',{class:'xhead'},el('b',{},'No. '+num(TODAY)),count,el('button',{class:'link',onclick:clueList},'All clues')),el('div',{class:'boardwrap'},grid),
      el('div',{class:'xclue kclue'},el('button',{class:'nav',onclick:()=>step(-1),'aria-label':'Previous clue'},'‹'),clueTxt,el('button',{class:'nav',onclick:()=>step(1),'aria-label':'Next clue'},'›')),kbd(key,'Next'));
    const ent=()=>P.ents[P.of[pos][dir]];
    function flip(){const o=dir==='a'?'d':'a';if(has(pos,o))dir=o}
    function paint(){const e=ent(),inw=new Set(e.cells),got=P.ents.filter(right).length;
      cells.forEach((c,i)=>{if(P.sol[i]==='#')return;c.lastChild.textContent=st.f[i];c.className='xc'+(st.done?'':i===pos?' sel':inw.has(i)?' word':'')+(st.m[i]===1?' wrong':st.m[i]===2?' rev':st.m[i]===3?' ok':'')});
      clueTxt.replaceChildren(el('b',{},e.n+(dir==='a'?' Across':' Down')),e.clue);
      count.textContent=`${got} of ${P.ents.length} words`}
    function step(d,openOnly){let k=P.of[pos][dir];const L=P.ents.length;for(let n=0;n<L;n++){k=(k+d+L)%L;const e=P.ents[k];if(openOnly&&right(e))continue;dir=e.dir;pos=e.cells.find(i=>!st.f[i])??e.cells.find(i=>!locked(i))??e.cells[0];break}paint()}
    /* Lock every word that is now spelled right. Returns true if one of them runs through square i. */
    function settle(i){let hit=false;for(const e of P.ents)if(right(e)){if(e.cells.includes(i)&&e.cells.some(j=>st.m[j]<2))hit=true;e.cells.forEach(j=>{if(st.m[j]<2)st.m[j]=3})}return hit}
    function key(k){if(st.done)return;
      if(k==='Enter')return step(1);
      if(k===' '){flip();return paint()}
      if(k==='Backspace'){if(st.f[pos]&&!locked(pos)){st.f[pos]='';st.m[pos]=0}else{const e=ent(),j=e.cells.indexOf(pos);if(j>0){pos=e.cells[j-1];if(!locked(pos)){st.f[pos]='';st.m[pos]=0}}}save();return paint()}
      if(k.startsWith('Arrow')){const ax=k==='ArrowLeft'||k==='ArrowRight'?'a':'d',dl={ArrowLeft:-1,ArrowRight:1,ArrowUp:-N,ArrowDown:N}[k];
        let j=pos;for(;;){const r=j/N|0;j+=dl;if(j<0||j>=NN||(ax==='a'&&(j/N|0)!==r))break;if(P.sol[j]!=='#'){pos=j;break}}
        if(has(pos,ax))dir=ax;else if(!has(pos,dir))flip();return paint()}
      if(!/^[a-z]$/.test(k))return;
      /* She may type the whole word or only the missing letters. On a pink square, its own letter just
         moves on one; any other letter goes into the next square that is still open. */
      const e=ent();let j=e.cells.indexOf(pos);
      if(locked(pos)){if(k===st.f[pos]){if(j<e.cells.length-1)pos=e.cells[j+1];return paint()}
        const nx=e.cells.slice(j+1).find(i=>!locked(i));if(nx==null)return;pos=nx;j=e.cells.indexOf(pos)}
      st.f[pos]=k;st.m[pos]=0;
      const hit=settle(pos);
      if(j<e.cells.length-1)pos=e.cells[j+1];
      save();
      if(all.every(i=>st.f[i]===P.sol[i]))return checkDone();
      if(hit&&right(e))return step(1,true);
      paint();
      if(!hit&&e.cells.every(i=>st.f[i])){grid.classList.remove('shake');grid.offsetWidth;grid.classList.add('shake');toast('Not quite. Try again!')}}
    function checkDone(){if(st.done||!all.every(i=>st.f[i]===P.sol[i]))return paint();
      st.done=st.revAll?'rev':'won';
      if(st.done==='won'){record('featherweight',true,st.help?'With help':'All by myself');grid.classList.add('won')}else record('featherweight',false);
      save();paint();api.finish(result())}
    function clueList(){const sec=(d,label)=>[el('h3',{},label),P.ents.filter(e=>e.dir===d).map(e=>el('button',{class:right(e)?'fill':'',onclick:()=>{closeSheet();dir=d;pos=e.cells.find(i=>!st.f[i])??e.cells[0];paint()}},el('b',{},String(e.n)),el('span',{},e.clue)))];
      sheet('All the clues',el('div',{class:'clist kclist'},sec('a','Across'),sec('d','Down')))}
    const chk=cs=>{st.help=true;cs.forEach(i=>{if(st.f[i]&&st.m[i]<2)st.m[i]=st.f[i]===P.sol[i]?0:1})};
    const rev=cs=>{st.help=true;cs.forEach(i=>{if(st.m[i]<2){st.m[i]=st.f[i]===P.sol[i]?3:2;st.f[i]=P.sol[i]}})};
    const clr=cs=>cs.forEach(i=>{if(!locked(i)){st.f[i]='';st.m[i]=0}});
    function hint(){const e=ent(),act=(label,fn)=>el('button',{onclick:()=>{closeSheet();fn();settle(-1);save();checkDone()}},label);
      sheet('Help',el('div',{class:'menu kmenu'},el('p',{class:'fine'},'Everybody needs a little help sometimes.'),
        act('Show me one letter',()=>rev([locked(pos)?e.cells.find(i=>!locked(i))??pos:pos])),
        act('Check my word',()=>chk(e.cells)),
        act('Show me this word',()=>rev(e.cells)),
        act('Rub out this word',()=>clr(e.cells))))}
    function giveUp(){if(st.done)return;st.revAll=true;rev(all);save();checkDone()}
    function result(){const n=P.ents.length;return st.done==='won'?{won:true,head:st.help?'You did it!':'All by yourself!',
      sub:st.help?`All ${n} words, with a little help. Nice work.`:`All ${n} words, and no help at all. Wow.`,share:`Heavy Mental · Featherweight No. ${num(TODAY)} · ${n} words ${st.help?'⭐':'🌟'}`}:{won:false,head:'Here are the words.',sub:'A new puzzle comes tomorrow.'}}
    settle(-1);paint();
    return{key,hint,result,giveUp}}};

/* ---------- 8. Busy Bee: Hive Mind for a brand-new reader ---------- */
/* Words of three letters or more, and the answers are only words a seven-year-old knows (the bank carries
   them, so the game works without the big dictionary). Every answer shows as a row of blanks, so she can see
   how many are left and how long they are. Other real words are welcomed as bonus words, never required. */
const KRANKS=[[0,'New Bee'],[.15,'Buzzing'],[.3,'Busy Bee'],[.5,'Honey Maker'],[.75,'Super Bee'],[1,'Queen Bee']],KWIN=3;
const kbeePick=day=>pick(D.kb,day,'busybee');
const kneed=P=>KRANKS.map(([f],i)=>i?Math.max(i,Math.ceil(P.w.length*f)):0);
const krank=(P,n)=>{let r=0;kneed(P).forEach((x,i)=>{if(n>=x)r=i});return r};
const busy={id:'busy-bee',name:'Busy Bee',blurb:'Seven letters. Find the little words hiding in the hive.',hintLabel:'Help',kid:true,cls:'kid bee',
  isOver:()=>{const s=G('kbee');return !!(s.over||s.all)},
  status(){const s=G('kbee'),n=s.f?s.f.length:0;if(s.won)return{s:'done',t:KRANKS[krank(kbeePick(TODAY),n)][1]};if(s.over)return{s:'lost',t:'Shown'};return n?{s:'going',t:plural(n,'word')}:{s:'new',t:''}},
  rules:()=>el('div',{class:'prose kidprose'},
    el('p',{},'Make words with the letters in the hive. Tap the letters, then tap ',el('b',{},'Enter'),'.'),
    el('p',{},'Every word needs the letter in the middle. Words can be three letters or more.'),
    el('p',{},'You can use a letter more than once.'),
    el('p',{},'The blanks show the words that are hiding. Find half of them to be a ',el('b',{},'Honey Maker'),'!'),
    el('p',{},'Stuck? Tap ',el('b',{},'Help'),' to see a first letter.')),
  answers(d){const P=kbeePick(d),mine=d===TODAY?(G('kbee').f||[]):null;return el('div',{class:'prose'},
    el('p',{},`Letters: ${P.L.toUpperCase().split('').join(' ')} (middle ${P.L[0].toUpperCase()}). ${P.w.length} words.`+(mine?` You found ${mine.length}.`:'')),
    el('div',{class:'words'},P.w.map(w=>el('div',{class:(new Set(w).size===7?'pg':'')+(mine&&!mine.includes(w)?' no':'')},w))))},
  dist:{order:['All by myself','With help'],label:'Honey Maker or better'},
  mount(stage,api){
    const P=kbeePick(TODAY),c=P.L[0],N=P.w.length,need=kneed(P),st=G('kbee');st.f=st.f||[];st.b=st.b||[];st.h=st.h||[];st.o=st.o||[...P.L.slice(1)];
    let w='';loadDict().catch(()=>{});
    const over=()=>!!(st.over||st.all),rk=()=>krank(P,st.f.length),full=x=>new Set(x).size===7;
    const rankName=el('b'),pts=el('span',{class:'pts'}),track=el('span',{class:'track'},KRANKS.map(()=>el('i',{class:'tick'})));
    const rankBtn=el('button',{class:'rank','aria-label':'Show badges',onclick:ranks},rankName,track,pts);
    const word=el('div',{class:'hword','aria-live':'polite'});
    const hexes=Array.from({length:7},(_,i)=>el('button',{class:'hex h'+i,onpointerdown:e=>e.preventDefault(),onclick:()=>key(i?st.o[i-1]:c)}));
    const comb=el('div',{class:'comb'},hexes),board=el('div',{class:'kboard'}),bonus=el('p',{class:'deep'});
    stage.append(el('div',{class:'hive'},rankBtn,word,comb,
      el('div',{class:'ctl'},el('button',{class:'pill',onclick:()=>key('Backspace')},'Rub out'),el('button',{class:'pill','aria-label':'Mix up the letters',onclick:shuffle},'Mix'),el('button',{class:'pill pri',onclick:()=>key('Enter')},'Enter')),
      board,bonus));
    const lens=[...new Set(P.w.map(x=>x.length))];
    function paint(){const r=rk();rankName.textContent=KRANKS[r][1];pts.textContent=`${st.f.length} of ${N}`;
      [...track.children].forEach((d,i)=>d.className='tick'+(i<=r?' on':'')+(i===r?' now':''));
      word.className='hword'+(over()?'':' live');
      word.replaceChildren(...(w?[...w].map(ch=>el('span',{class:ch===c?'c':''},ch)):[el('span',{class:'ph'},st.all?'You found every word!':over()?'Here are all the words.':'Tap the letters')]));
      hexes.forEach((h,i)=>h.textContent=i?st.o[i-1]:c);
      board.replaceChildren(...lens.map(l=>el('div',{class:'kbrow'},el('span',{class:'klen'},l+' letters'),el('div',{class:'kws'},P.w.filter(x=>x.length===l).map(x=>{
        const got=st.f.includes(x),show=got||st.over;return el('span',{class:'kw'+(got?' got':st.over?' miss':''),'aria-label':show?x:`${l} letters, not found yet`},[...x].map((ch,i)=>el('i',{},show||(i===0&&st.h.includes(x))?ch:'')))})))));
      bonus.textContent=st.b.length?'Bonus words: '+st.b.join(', '):''}
    function shuffle(){comb.classList.add('shuf');setTimeout(()=>{for(let j=5;j>0;j--){const k=Math.floor(Math.random()*(j+1));[st.o[j],st.o[k]]=[st.o[k],st.o[j]]}save();paint();comb.classList.remove('shuf')},reduce?0:160)}
    function key(k){if(over())return;if(k==='Enter')return submit();if(k==='Backspace'){w=w.slice(0,-1);return paint()}if(k.length===1&&P.L.includes(k)&&w.length<12){w+=k;paint()}}
    function add(x,quiet){const before=rk();st.f.push(x);const after=rk();
      if(!quiet)toast(full(x)?'Super word! You used every letter!':after>before?`New badge: ${KRANKS[after][1]}!`:['Yes!','Nice one!','Buzz, buzz!','You got it!','Good spelling!'][st.f.length%5]);
      if(after>=KWIN&&!st.won){st.won=true;record('busy-bee',true,st.help?'With help':'All by myself');comb.classList.add('won');if(st.f.length===N)st.all=true;save();paint();api.finish(result());return true}
      if(st.f.length===N&&!st.all){st.all=true;save();paint();api.finish(result());return true}
      return false}
    function submit(){const x=w;w='';
      if(!x){paint();return}
      if(x.length<3)toast('Too short. Three letters or more.');
      else if(!x.includes(c))toast(`Use the middle letter, ${c.toUpperCase()}!`);
      else if(st.f.includes(x)||st.b.includes(x))toast('You found that one already.');
      else if(P.w.includes(x)){if(add(x))return}
      else if(COMMON&&COMMON.has(x)){st.b.push(x);toast('A bonus word! Clever.')}
      else toast("That's not one of my words. Try another!");
      save();paint()}
    function ranks(){const r=rk();sheet('Badges',el('div',{class:'prose kidprose'},el('p',{},`You found ${st.f.length} of ${N} words.`),el('div',{class:'ranks'},KRANKS.map(([f,n],i)=>[el('span',{class:i===r?'me':''},n),el('span',{class:i===r?'me':''},plural(need[i],'word'))]))))}
    function hint(){const left=P.w.filter(x=>!st.f.includes(x));if(!left.length)return toast('Nothing left to find!');
      const cold=left.filter(x=>!st.h.includes(x)),act=(label,fn)=>el('button',{onclick:()=>{closeSheet();st.help=true;fn();save();paint()}},label);
      sheet('Help',el('div',{class:'menu kmenu'},el('p',{class:'fine'},'Everybody needs a little help sometimes.'),
        cold.length>0&&act('Show me a first letter',()=>st.h.push(cold[0])),
        act('Show me a whole word',()=>{add((left.find(x=>st.h.includes(x))||left[0]),true)})))}
    function result(){const r=rk();return{won:!!st.won,head:st.all?'Queen Bee!':st.won?KRANKS[r][1]+'!':'Here are the words.',
      sub:st.won?`${st.f.length} of ${N} words${st.help?', with a little help':''}.`+(st.all?'':' Keep going if you like!'):'A new hive comes tomorrow.',
      share:`Heavy Mental · Busy Bee No. ${num(TODAY)}\n${KRANKS[r][1]} · ${st.f.length} of ${N} words 🐝`}}
    paint();
    return{key,hint,result,hasResult:()=>!!st.won,giveUp(){st.over=true;if(!st.won)record('busy-bee',false);save();w='';paint()}}}};

/* ---------- 9. Step Change ---------- */
/* A word ladder. The bank holds one route through everyday words; that route's length is par. Any dictionary
   word is a legal step, so par can be beaten. */
const ladPick=d=>pick(D.lad,d,'step');
const LB=['Under par','Par','+1','+2','+3 or more'];
const stepc={id:'step-change',name:'Step Change',blurb:'Turn one word into another, one letter at a time.',
  isOver:()=>!!G('step').done,
  status(){const s=G('step'),n=s.w?s.w.length:0;if(s.done==='won')return{s:'done',t:plural(n,'step')};if(s.done)return{s:'lost',t:'Shown'};return n?{s:'going',t:plural(n,'step')}:{s:'new',t:''}},
  rules:()=>el('div',{class:'prose'},
    el('p',{},'Get from the top word to the bottom word. Each step changes exactly one letter, and every step has to be a real word.'),
    el('p',{},'A letter turns green when it matches the word you are heading for. It is allowed to stop matching later; ladders are like that.'),
    el('p',{},el('b',{},'Par'),' is the shortest route through everyday words. Obscure words are legal, and occasionally faster.'),
    el('p',{},el('b',{},'Undo a step'),' is free. ',el('b',{},'Hint'),' names a good next word, and the scorecard will mention it.')),
  answers(d){const p=ladPick(d);return el('div',{class:'prose'},el('p',{class:'bigword lpath'},p.map(w=>w.toUpperCase()).join(' → ')),el('p',{class:'fine'},`One route, in ${plural(p.length-1,'step')}. Yours may differ.`))},
  dist:{order:LB,label:'Steps against par'},
  mount(stage,api){
    const P=ladPick(TODAY),a=P[0],b=P[P.length-1],n=a.length,par=P.length-1,st=G('step');st.w=st.w||[];st.h=st.h||0;
    let w='';const cur=()=>st.w.length?st.w[st.w.length-1]:a,off=(x,y)=>{let k=0;for(let i=0;i<n;i++)if(x[i]!==y[i])k++;return k};
    const list=el('div',{class:'lad',style:`--n:${n}`}),info=el('p',{class:'hintline'}),kb=kbd(key),undoBtn=el('button',{class:'pill',onclick:undo},'Undo a step');
    stage.append(el('div',{class:'ladwrap'},list),info,el('div',{class:'ctl'},undoBtn),kb);
    const row=(x,cls)=>el('div',{class:'frow lrow '+cls},Array.from({length:n},(_,i)=>el('div',{class:'tile'+(x[i]?x[i]===b[i]?' c':' on':'')},(x[i]||'').toUpperCase())));
    function paint(){const lost=st.done==='lost',rows=lost?P.map((x,i)=>row(x,i?'':'fixed')):[row(a,'fixed'),...st.w.map(x=>row(x,''))];
      if(!st.done){const c=row(w,'now');rows.push(c,el('div',{class:'lgap'},'⋮'),row(b,'fixed goal'));setTimeout(()=>c.scrollIntoView({block:'nearest'}),0)}
      list.replaceChildren(...rows);undoBtn.disabled=!!st.done||!st.w.length;
      info.textContent=st.done==='won'?`${a.toUpperCase()} to ${b.toUpperCase()} in ${plural(st.w.length,'step')}. Par was ${par}.`:lost?`One route, in ${plural(par,'step')}.`:`Par ${par}. Steps so far: ${st.w.length}.`+(st.h?` Hints: ${st.h}.`:'')}
    function key(k){if(st.done)return;if(k==='Enter')return submit();if(k==='Backspace'){w=w.slice(0,-1);return paint()}if(/^[a-z]$/.test(k)&&w.length<n){w+=k;paint()}}
    function bad(m){toast(m);const r=list.querySelector('.now');if(r){r.classList.remove('shake');r.offsetWidth;r.classList.add('shake')}}
    function submit(){const x=w;
      if(x.length<n)return bad(`${n===4?'Four':'Five'} letters, like the others.`);
      if(off(x,cur())!==1)return bad('Change exactly one letter.');
      if(x===a||st.w.includes(x))return bad('You have been there already.');
      if(!VALID.has(x))return bad('Not in our dictionary. Ours is the one that counts.');
      st.w.push(x);w='';
      if(x===b){st.done='won';record('step-change',true,LB[Math.max(0,Math.min(4,st.w.length-par+1))]);save();paint();list.lastChild.classList.add('wave');return api.finish(result())}
      save();paint()}
    function undo(){if(st.done||!st.w.length)return;st.w.pop();w='';save();paint()}
    let dist=null,buck=null;
    function hint(){if(st.done)return;
      if(!dist){buck={};dist={[b]:0};for(const x of COMMON)if(x.length===n)for(let i=0;i<n;i++)(buck[x.slice(0,i)+'_'+x.slice(i+1)]||(buck[x.slice(0,i)+'_'+x.slice(i+1)]=[])).push(x);
        const q=[b];for(let h=0;h<q.length;h++){const x=q[h];for(let i=0;i<n;i++)for(const y of buck[x.slice(0,i)+'_'+x.slice(i+1)]||[])if(dist[y]==null){dist[y]=dist[x]+1;q.push(y)}}}
      const c=cur();let best=null;for(let i=0;i<n;i++)for(const y of buck[c.slice(0,i)+'_'+c.slice(i+1)]||[])if(y!==c&&dist[y]!=null&&y!==a&&!st.w.includes(y)&&(best==null||dist[y]<dist[best]))best=y;
      if(best==null)return toast('No way through from here that I can see. Undo a step.');
      st.h++;save();paint();toast(`Try ${best.toUpperCase()}. ${dist[best]?plural(dist[best],'step')+' after that.':'That is the last step.'}`,3200)}
    function result(){const k=st.w.length,d=k-par;return st.done==='won'?{won:true,head:d<0?'Under par. Show-off.':d===0?'Par. Tidy.':d===1?'One over. Respectable.':d===2?'Two over. Scenic.':'The long way round.',
      sub:`${a.toUpperCase()} to ${b.toUpperCase()} in ${plural(k,'step')}; par was ${par}${st.h?', with '+plural(st.h,'hint'):''}.`,
      share:`Heavy Mental · Step Change No. ${num(TODAY)}\n${a.toUpperCase()} → ${b.toUpperCase()} · ${plural(k,'step')} (par ${par})${st.h?' · '+plural(st.h,'hint'):''}`}:{won:false,head:'Shown the way.',sub:`${a.toUpperCase()} to ${b.toUpperCase()} takes ${plural(par,'step')}. Tomorrow's ladder has fresh rungs.`}}
    paint();
    return{key,hint,result,giveUp(){st.done='lost';record('step-change',false);save();w='';paint()}}}};

/* ---------- 10. Under Wraps ---------- */
/* A cryptogram: one dry line, every letter swapped for another. The swap is drawn from the date and never
   maps a letter to itself. A guess applies to every square carrying the same coded letter. */
const crPick=d=>pick(D.cr,d,'wraps');
function crKey(d){for(let k=0;;k++){const p=perm(26,'wraps-key'+d+'/'+k);if(p.every((v,i)=>v!==i))return p}}
const wraps={id:'under-wraps',name:'Under Wraps',blurb:'One line in a letter-for-letter code. Crack it.',hintLabel:'Assist',
  isOver:()=>!!G('wraps').done,
  status(){const s=G('wraps');if(s.done==='won')return{s:'done',t:fmt(s.t||0)};if(s.done)return{s:'lost',t:'Revealed'};return s.m&&Object.keys(s.m).length?{s:'going',t:fmt(s.t||0)}:{s:'new',t:''}},
  rules:()=>el('div',{class:'prose'},
    el('p',{},'A sentence has been put into code: each letter of the alphabet stands in for another, the same way throughout. No letter stands for itself.'),
    el('p',{},'Tap a square and type your guess. It fills every square with the same coded letter, which is either very satisfying or very wrong.'),
    el('p',{},'Start with the short words and the punctuation. One-letter words have few options, and apostrophes give a great deal away.'),
    el('p',{},'A guess used for two different coded letters is marked, because one of them is lying.'),
    el('p',{},el('b',{},'Assist'),' can reveal a letter or clear out the wrong ones. The scorecard will note that you asked.')),
  answers(d){return el('div',{class:'prose'},el('p',{class:'quote'},crPick(d)))},
  dist:{order:['Clean','With help'],label:'Solves'},
  extraStats(){const s=stat('under-wraps');return s.tn?`Best time ${fmt(s.best)}. Average ${fmt(Math.round(s.tsum/s.tn))}.`:''},
  mount(stage,api){
    const text=crPick(TODAY),K=crKey(TODAY),enc=ch=>String.fromCharCode(97+K[ch.charCodeAt(0)-97]),st=G('wraps');st.m=st.m||{};st.l=st.l||[];st.t=st.t||0;
    const cells=[],board=el('div',{class:'crypt'});
    for(const word of text.split(' ')){const wd=el('span',{class:'cw'});
      for(const ch of word){const lo=ch.toLowerCase();if(lo>='a'&&lo<='z'){const k=cells.length,c=enc(lo),e=el('button',{class:'cc',onpointerdown:ev=>ev.preventDefault(),onclick:()=>{if(st.done)return;sel=k;paint()}},el('b'),el('i',{},c));cells.push({e,c,p:lo});wd.append(e)}else wd.append(el('span',{class:'cp'},ch))}
      board.append(wd)}
    const codes=[...new Set(cells.map(x=>x.c))],plain={};cells.forEach(x=>plain[x.c]=x.p);
    let sel=Math.max(0,cells.findIndex(x=>!st.m[x.c]));
    const timeEl=el('span',{class:'xtime'}),left=el('span',{class:'kcount'}),kb=kbd(key,'Next');
    stage.append(el('div',{class:'xhead'},el('b',{},'No. '+num(TODAY)),left,timeEl),el('div',{class:'cryptwrap'},board),kb);
    const locked=c=>st.l.includes(c);
    function paint(){const cnt={};codes.forEach(c=>{const g=st.m[c];if(g)cnt[g]=(cnt[g]||0)+1});const sc=cells[sel].c;
      cells.forEach((x,k)=>{const g=st.m[x.c]||'';x.e.firstChild.textContent=g;x.e.className='cc'+(st.done?'':k===sel?' sel':x.c===sc?' same':'')+(locked(x.c)?' lock':'')+(g&&cnt[g]>1?' dup':'')});
      for(const c in kb.keys)if(c>='a'&&c<='z')kb.keys[c].className='key'+(cnt[c]?' a':'');
      left.textContent=st.done?'':`${codes.filter(c=>!st.m[c]).length} letters to go`;timeEl.textContent=fmt(st.t)}
    function next(){for(let n=1;n<=cells.length;n++){const k=(sel+n)%cells.length;if(!st.m[cells[k].c]){sel=k;return}}}
    function key(k){if(st.done)return;const c=cells[sel].c;
      if(k==='Enter'){next();return paint()}
      if(k==='ArrowLeft'||k==='ArrowRight'){sel=(sel+(k==='ArrowLeft'?-1:1)+cells.length)%cells.length;return paint()}
      if(k==='Backspace'){if(st.m[c]&&!locked(c))delete st.m[c];else sel=(sel-1+cells.length)%cells.length;save();return paint()}
      if(!/^[a-z]$/.test(k))return;
      if(locked(c)){next();return paint()}
      if(k===c)return toast('No letter stands for itself.');
      st.m[c]=k;next();save();paint();checkDone()}
    function checkDone(){if(st.done||!codes.every(c=>st.m[c]===plain[c]))return;
      st.done=st.rev?'rev':'won';const s=stat('under-wraps');
      if(st.done==='won'){record('under-wraps',true,st.help?'With help':'Clean');s.best=Math.min(s.best||1e9,st.t);s.tsum=(s.tsum||0)+st.t;s.tn=(s.tn||0)+1;board.classList.add('won')}else record('under-wraps',false);
      save();paint();api.finish(result())}
    const iv=setInterval(()=>{if(!st.done&&!document.hidden&&!cur.sheet){st.t++;timeEl.textContent=fmt(st.t);if(st.t%5===0)save()}},1000);
    const reveal=cs=>{st.help=true;cs.forEach(c=>{st.m[c]=plain[c];if(!locked(c))st.l.push(c)})};
    function hint(){const c=cells[sel].c,act=(label,fn)=>el('button',{onclick:()=>{closeSheet();fn();save();paint();checkDone()}},label);
      sheet('Assistance',el('div',{class:'menu'},el('p',{class:'fine'},'Codebreakers have always had help. Usually a whole hut of it.'),
        act('Reveal this letter',()=>reveal([c])),
        act('Clear my wrong letters',()=>{st.help=true;codes.forEach(x=>{if(st.m[x]&&st.m[x]!==plain[x])delete st.m[x]})}),
        act('Clear everything',()=>{codes.forEach(x=>{if(!locked(x))delete st.m[x]})}),
        armBtn('Reveal the whole line','Sure? That ends the puzzle. Tap again.',()=>{closeSheet();giveUp()})))}
    function giveUp(){if(st.done)return;st.rev=true;reveal(codes);save();checkDone()}
    function result(){const t=st.t;return st.done==='won'?{won:true,head:st.help?'Cracked, with a little help.':t<120?'Enigmatic.':t<300?'Cracked.':'Patiently decoded.',
      sub:`Decoded in ${fmt(t)}${st.help?', assisted':''}.`,share:`Heavy Mental · Under Wraps No. ${num(TODAY)} · ${fmt(t)}${st.help?' (assisted)':''}`}:{won:false,head:'Declassified.',sub:"The line gave itself up. Tomorrow's is still under wraps."}}
    paint();
    return{key,hint,result,giveUp,destroy:()=>clearInterval(iv)}}};

/* ---------- 11. Mixed Signals ---------- */
/* An anagram chain. Each scrambled word belongs to the day's theme; one marked square in each feeds the last
   word, which belongs to it too. The marked letters arrive out of order, so the last word is its own anagram. */
const mixPick=d=>pick(D.mix,d,'mixed');
const mixg={id:'mixed-signals',name:'Mixed Signals',blurb:'Unscramble the words. Their marked letters spell one more.',
  isOver:()=>!!G('mix').done,
  status(){const s=G('mix');if(s.done==='won')return{s:'done',t:fmt(s.t||0)};if(s.done)return{s:'lost',t:'Revealed'};return s.r&&s.r.some(Boolean)?{s:'going',t:fmt(s.t||0)}:{s:'new',t:''}},
  rules:()=>el('div',{class:'prose'},
    el('p',{},'Every scrambled word fits the theme at the top. Tap a row and type the word it should have been.'),
    el('p',{},'One square in each row is marked. When the row is right, its marked letter drops into the tray.'),
    el('p',{},'The tray letters, rearranged, spell the last word, which fits the theme too. Solve that and the day is won; you may guess it early if you are feeling lucky.'),
    el('p',{},el('b',{},'Hint'),' places the next letter of the row you are on. The scorecard keeps count.')),
  answers(d){const p=mixPick(d);return el('div',{class:'prose'},el('p',{},'“'+p.t+'”'),el('div',{class:'words'},p.w.map(([x])=>el('div',{},x))),el('p',{class:'bigword'},p.f.toUpperCase()))},
  dist:{order:['Clean','With help'],label:'Solves'},
  extraStats(){const s=stat('mixed-signals');return s.tn?`Best time ${fmt(s.best)}. Average ${fmt(Math.round(s.tsum/s.tn))}.`:''},
  mount(stage,api){
    const P=mixPick(TODAY),R=P.w.length,st=G('mix');st.r=st.r||Array(R+1).fill('');st.k=st.k||Array(R+1).fill(0);st.h=st.h||0;st.t=st.t||0;
    const ans=i=>i<R?P.w[i][0]:P.f,ok=i=>st.r[i]===ans(i);
    let sel=[...Array(R+1).keys()].find(i=>!ok(i))??R;
    const rows=[],tray=el('div',{class:'mtray'}),timeEl=el('span',{class:'xtime'});
    const list=el('div',{class:'mix'});
    for(let i=0;i<=R;i++){const slots=Array.from({length:ans(i).length},(_,j)=>el('i',{class:'ms'+(i<R&&j===P.w[i][2]?' mk':'')}));
      const r=el('button',{class:'mrow'+(i===R?' fin':''),onpointerdown:e=>e.preventDefault(),onclick:()=>{if(st.done)return;sel=i;paint()}},el('span',{class:'mscr'},i<R?P.w[i][1]:'The last word'),el('span',{class:'mslots'},slots));
      rows.push({r,slots});if(i===R)list.append(el('div',{class:'mtrayrow'},el('span',{class:'mscr'},'From the marked squares'),tray));list.append(r)}
    const kb=kbd(key,'Next');
    stage.append(el('div',{class:'xhead'},el('b',{},'“'+P.t+'”'),timeEl),el('div',{class:'mixwrap'},list),kb);
    function paint(){rows.forEach(({r,slots},i)=>{r.className='mrow'+(i===R?' fin':'')+(ok(i)?' ok':'')+(!st.done&&i===sel?' sel':'');slots.forEach((s,j)=>{s.textContent=st.r[i][j]||'';s.classList.toggle('hk',j<st.k[i])})});
      tray.replaceChildren(...P.w.map(([x,,m],i)=>el('i',{class:'ms'+(ok(i)?' got':'')},ok(i)?x[m]:'')));timeEl.textContent=fmt(st.t);
      if(!st.done)setTimeout(()=>rows[sel].r.scrollIntoView({block:'nearest'}),0)}
    function next(){for(let n=1;n<=R+1;n++){const i=(sel+n)%(R+1);if(!ok(i)){sel=i;return}}}
    function key(k){if(st.done)return;
      if(k==='Enter'||k==='ArrowDown'){next();return paint()}
      if(k==='ArrowUp'){for(let n=1;n<=R+1;n++){const i=(sel-n+R+1)%(R+1);if(!ok(i)){sel=i;break}}return paint()}
      if(ok(sel))return;
      if(k==='Backspace'){if(st.r[sel].length>st.k[sel])st.r[sel]=st.r[sel].slice(0,-1);save();return paint()}
      if(!/^[a-z]$/.test(k)||st.r[sel].length>=ans(sel).length)return;
      st.r[sel]+=k;save();settle()}
    function settle(){const i=sel;
      if(ok(R)){st.done=st.rev?'rev':'won';const s=stat('mixed-signals');
        if(st.done==='won'){record('mixed-signals',true,st.h?'With help':'Clean');s.best=Math.min(s.best||1e9,st.t);s.tsum=(s.tsum||0)+st.t;s.tn=(s.tn||0)+1;list.classList.add('won')}else record('mixed-signals',false);
        save();paint();return api.finish(result())}
      if(ok(i)){next();return paint()}
      paint();if(st.r[i].length===ans(i).length){const r=rows[i].r;r.classList.remove('shake');r.offsetWidth;r.classList.add('shake');toast(i===R?'Not the word. Shuffle the tray in your head again.':'Not quite. Those letters, another order.')}}
    const iv=setInterval(()=>{if(!st.done&&!document.hidden&&!cur.sheet){st.t++;timeEl.textContent=fmt(st.t);if(st.t%5===0)save()}},1000);
    function hint(){if(st.done)return;if(ok(sel))next();const i=sel,a=ans(i);let k=0;while(k<a.length&&st.r[i][k]===a[k])k++;
      st.k[i]=Math.max(st.k[i],k+1);st.r[i]=a.slice(0,st.k[i]);st.h++;save();toast(`Letter ${st.k[i]} is ${a[st.k[i]-1].toUpperCase()}.`);settle()}
    function giveUp(){if(st.done)return;st.rev=true;for(let i=0;i<=R;i++)st.r[i]=ans(i);sel=R;save();settle()}
    function result(){const t=st.t,n=[...Array(R).keys()].filter(ok).length;return st.done==='won'?{won:true,head:st.h?'Untangled, with a nudge.':n<R?'A lucky guess. They all count.':t<90?'Crystal clear.':t<240?'Untangled.':'Signal received, eventually.',
      sub:`“${P.t}” in ${fmt(t)}${st.h?', with '+plural(st.h,'hint'):''}. The last word was ${P.f.toUpperCase()}.`,share:`Heavy Mental · Mixed Signals No. ${num(TODAY)} · ${fmt(t)}${st.h?' (+'+plural(st.h,'hint')+')':''}`}:{won:false,head:'Unscrambled for you.',sub:`The last word was ${P.f.toUpperCase()}. Tomorrow's signals will be just as mixed.`}}
    paint();
    return{key,hint,result,giveUp,destroy:()=>clearInterval(iv)}}};

const GAMES=[fiver,hive,loose,square,group,mixg,stepc,wraps,fly,mid],KIDS=[feather,busy];
const NUMW=['no','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'],NG=NUMW[GAMES.length],NGC=NG[0].toUpperCase()+NG.slice(1);
/*DEBUG*/

/* ---------- sheets shared by every game ---------- */
function statNums(g){const s=stat(g.id),streak=s.lastWin>=TODAY-1?s.streak:0;return el('div',{class:'nums'},[[s.played,'Played'],[s.played?Math.round(100*s.wins/s.played):0,'Win %'],[streak,'Streak'],[s.max,'Best streak']].map(([v,l])=>el('div',{},el('b',{},String(v)),el('span',{},l))))}
function statsSheet(g){const s=stat(g.id),d=g.dist,mx=Math.max(1,...d.order.map(k=>s.dist[k]||0)),today=g.status().s==='done';
  sheet(g.name+' statistics',el('div',{class:'prose'},statNums(g),el('p',{class:'fine'},d.label),
    el('div',{class:'dist'},d.order.map(k=>{const v=s.dist[k]||0;return[el('span',{},k),el('div',{},el('div',{class:'b'+(today&&v&&s.lastBucket===k?' hi':''),style:`width:${Math.max(8,100*v/mx)}%`},String(v)))]})),
    g.extraStats&&el('p',{},g.extraStats()),el('p',{class:'fine'},'Kept in this browser only. Clear your site data and it never happened.')))}
function answerSheet(g,day){sheet(`${g.name}, ${day===TODAY?'today':'yesterday'}`,g.answers(day))}
function resultSheet(g,r,fresh){
  sheet(g.name,el('div',{class:'result'+(fresh&&r.won?' fresh':'')},el('h3',{class:'verdict'},r.head),r.won&&swash('vswash'),el('p',{class:'vsub'},r.sub),statNums(g),
    el('div',{class:'ctl'},r.share&&el('button',{class:'pill pri',onclick:e=>copy(r.share,e.currentTarget)},'Copy result'),g.isOver()&&el('button',{class:'pill',onclick:()=>answerSheet(g,TODAY)},"Today's answers"),el('a',{class:'pill',href:'#',onclick:closeSheet},'All games'))))}
function moreSheet(g){const inst=cur.inst,over=g.isOver();
  sheet(g.name,el('div',{class:'menu'},
    inst&&(over||(inst.hasResult&&inst.hasResult()))&&el('button',{onclick:()=>resultSheet(g,inst.result(),false)},"Today's result"),
    el('button',{onclick:()=>statsSheet(g)},'Statistics'),
    el('button',{onclick:()=>answerSheet(g,TODAY-1)},"Yesterday's answers"),
    over?el('button',{onclick:()=>answerSheet(g,TODAY)},"Today's answers"):inst&&armBtn("Give up and see today's answers","Sure? That ends today's game. Tap again.",()=>{inst.giveUp();refreshBar();answerSheet(g,TODAY)}),
    el('button',{onclick:settingsSheet},'Settings')))}
function settingsSheet(){const seg=el('div',{class:'seg',role:'group','aria-label':'Theme'},['auto','light','dark'].map(t=>el('button',{'aria-pressed':String(S.settings.theme===t),onclick:e=>{S.settings.theme=t;save();applySettings();[...seg.children].forEach(b=>b.setAttribute('aria-pressed',String(b===e.currentTarget)))}},t[0].toUpperCase()+t.slice(1))));
  sheet('Settings',el('div',{class:'prose'},
    el('div',{},el('p',{class:'fine'},'Theme'),seg),
    el('div',{class:'opt'},el('span',{},'Color-blind palette',el('small',{},'Orange and blue throughout, in place of Fiver’s green and yellow too.')),toggle(S.settings.cb,v=>{S.settings.cb=v;save();applySettings()},'Color-blind palette')),
    el('div',{class:'opt'},el('span',{},'Fiver hard mode',el('small',{},'Revealed letters must be used in later guesses.')),toggle(S.settings.hard,v=>{const f=G('fiver');if(v&&f.g&&f.g.length&&!f.done){toast('Hard mode can only be switched on before your first guess.');return false}S.settings.hard=v;save()},'Fiver hard mode')),
    el('div',{class:'menu'},armBtn('Reset all statistics','Really erase every streak? Tap again.',()=>{S.stats={};save();closeSheet();toast('Statistics erased. A fresh start.');if(!cur.g)hub()}))))}
function aboutSheet(){sheet('About',el('div',{class:'prose'},
  el('p',{},NGC+' word puzzles, new every midnight by your own clock.'),
  el('p',{},"Each day's set is drawn by date, so everyone who opens this page on the same day gets the same puzzles, and yesterday's answers are always on file under More."),
  el('p',{},'Fiver, Hive Mind and Square Deal draw from banks that take a year or more to repeat. Middleweight, Loose Ends and Group Think get new hand-checked puzzles each week; when a week has none, they fall back on a bank of 28 crosswords, 108 boards and 30 word grids.'),
  el('p',{},'Featherweight is a crossword for small solvers: a 6×6 crossword made only from words a new reader knows, with no clock and no way to lose. It draws from a bank of 60 grids.'),
  el('p',{},'Busy Bee is Hive Mind for the same solver: words of three letters or more, and the words to find are all ones a seven-year-old knows. It draws from a bank of 120 hives.'),
  el('p',{},`Step Change, Under Wraps, Mixed Signals and Flyweight draw by date from banks of ${D.lad.length} ladders, ${D.cr.length} lines, ${D.mix.length} anagram chains and ${D.mini.length} small grids. Flyweight's clues first appeared in Middleweight.`),
  el('p',{},'The word lists are kept work-safe: nothing crude, explicit or insulting is used as an answer, and the worst of it is not accepted at all.'),
  el('p',{},'Progress and statistics are stored in this browser only.'),
  el('p',{class:'fine'},'These are original takes on familiar word-puzzle formats and are not affiliated with any newspaper. Masthead lettering: Pastor of Muppets, a freeware font by Ray Larabie.')))}

/* ---------- hub and routing ---------- */
const QUIPS=[NGC+' small puzzles. No coins, no lives, no confetti cannon.','Exercise for the part of you that owns a dictionary.','Your brain called. It would like a word.','Think of it as stretching, but for vocabulary.','No ads, no loot boxes. Just letters behaving badly.','A daily argument with the alphabet.','Cheaper than a subscription. Harder to brag about.'];
function hub(){document.title='Heavy Mental';
  const sts=GAMES.map(g=>g.status()),allDone=sts.every(s=>s.s==='done'),played=sts.filter(s=>s.s==='done'||s.s==='lost').length;
  const date=new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
  const next=el('span');
  const tick=()=>{const n=new Date(),m=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1),s=Math.max(0,Math.round((m-n)/1000));next.textContent=`New puzzles in ${s/3600|0}:${String((s/60|0)%60).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`};tick();
  cur.iv=setInterval(tick,1000);
  app.replaceChildren(el('div',{class:'hub'},
    el('header',{class:'mast'+(allDone?' all':'')},el('h1',{class:'mark'},svg('svg',{viewBox:D.logo.vb,role:'img','aria-label':'Heavy Mental'},svg('title',{},document.createTextNode('Heavy Mental')),svg('path',{d:D.logo.d}))),allDone&&swash('swash'),el('p',{class:'dateline'},`${date} · No. ${num(TODAY)}`),
      el('p',{class:'tag'},allDone?`${NGC} for ${NG}. Close the tab and go outside.`:played===GAMES.length?`All ${NG} played. The alphabet won a few.`:QUIPS[((TODAY%QUIPS.length)+QUIPS.length)%QUIPS.length])),
    el('nav',{class:'games','aria-label':'Games'},GAMES.map((g,i)=>{const s=sts[i];return el('a',{class:'row '+s.s,href:'#'+g.id},
      svg('svg',{class:'seal',viewBox:'0 0 24 24','aria-hidden':'true'},svg('circle',{cx:12,cy:12,r:10}),s.s==='done'&&svg('path',{d:'M7.5 12.5l3 3 6-6.5'}),s.s==='lost'&&svg('path',{d:'M8 12h8'})),
      el('span',{class:'name'},g.name),el('span',{class:'stat'},s.t||'Unplayed'),el('span',{class:'blurb'},g.blurb))})),
    el('nav',{class:'games small','aria-label':'For small solvers'},el('h2',{class:'smallhead'},'For small solvers'),KIDS.map(g=>{const s=g.status();return el('a',{class:'row '+s.s,href:'#'+g.id},
      svg('svg',{class:'seal',viewBox:'0 0 24 24','aria-hidden':'true'},svg('circle',{cx:12,cy:12,r:10}),s.s==='done'&&svg('path',{d:'M7.5 12.5l3 3 6-6.5'}),s.s==='lost'&&svg('path',{d:'M8 12h8'})),
      el('span',{class:'name'},g.name),el('span',{class:'stat'},s.t||'Unplayed'),el('span',{class:'blurb'},g.blurb))})),
    el('footer',{class:'foot'},next,el('span',{class:'links'},el('button',{class:'link',onclick:settingsSheet},'Settings'),el('button',{class:'link',onclick:aboutSheet},'About')))))}
function refreshBar(){const g=cur.g;if(g&&cur.hintBtn)cur.hintBtn.textContent=g.isOver()?'Result':g.hintLabel||'Hint'}
function openGame(g){document.title=g.name;
  const stage=el('div',{class:'stage'});
  const hintBtn=el('button',{class:'chip',onclick:()=>{const i=cur.inst;if(!i)return;g.isOver()?resultSheet(g,i.result(),false):i.hint()}},g.hintLabel||'Hint');
  app.replaceChildren(el('div',{class:'game'+(g.kid?' '+(g.cls||'kid'):'')},el('div',{class:'bar'},el('a',{class:'back',href:'#','aria-label':'All games'},'‹'),el('h1',{},g.name),
    el('button',{class:'chip',onclick:()=>sheet('How '+g.name+' works',g.rules())},'Rules'),hintBtn,el('button',{class:'chip',onclick:()=>moreSheet(g)},'More')),stage));
  cur.g=g;cur.hintBtn=hintBtn;
  const go=()=>{if(cur.g!==g)return;stage.replaceChildren();
    cur.inst=g.mount(stage,{finish:r=>{refreshBar();setTimeout(()=>{if(cur.g===g)resultSheet(g,r,true)},r.won&&!reduce?1300:450)},refresh:refreshBar});
    refreshBar();if(!S.seen[g.id]){S.seen[g.id]=1;save();sheet('How '+g.name+' works',g.rules())}};
  if(VALID||g.kid)go();else{stage.append(el('p',{class:'loading'},'Sharpening pencils…'));
    loadDict().then(go,()=>{if(cur.g===g)stage.replaceChildren(el('div',{class:'loading'},el('p',{},"The dictionary didn't load. Without it this is just a keyboard."),el('button',{class:'pill',onclick:()=>route()},'Try again')))})}}
function route(){if(cur.sheet){cur.sheet.remove()}if(cur.inst&&cur.inst.destroy)cur.inst.destroy();clearInterval(cur.iv);cur={};
  const g=[...GAMES,...KIDS].find(g=>g.id===location.hash.slice(1));g?openGame(g):hub()}
addEventListener('hashchange',route);
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;if(e.key==='Escape'&&cur.sheet)return closeSheet();
  const i=cur.inst;if(cur.sheet||!i||!i.key)return;
  const k=e.key.length===1?e.key.toLowerCase():e.key,ae=document.activeElement;
  if((k==='Enter'||k===' ')&&ae&&ae.matches('button,a')&&!ae.classList.contains('xc'))return;
  if(/^[a-z ]$/.test(k)||k==='Enter'||k==='Backspace'||k.startsWith('Arrow')){e.preventDefault();i.key(k)}});
/* Mouse and touch presses should not park focus on a control, or the next Enter would press it again. */
addEventListener('mousedown',e=>{if(e.target.closest&&e.target.closest('#app button'))e.preventDefault()});
setInterval(()=>{const d=dayNum(new Date());if(d!==TODAY){TODAY=d;toast('Midnight. Fresh puzzles.',3000);loadBatches().then(route)}},30000);
applySettings();route();loadDict().catch(()=>{});
