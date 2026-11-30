// Test herní logiky bez prohlížeče: node dev/sim.js
const fs=require('fs'),vm=require('vm'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const src=html.match(/<script>([\s\S]*?)<\/script>/)[1];
fs.writeFileSync(path.join(__dirname,'game.js'),src);
const store={};
const window={__TEST__:true};
const ctx={window,console,Date,Math,JSON,localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v},removeItem:k=>{delete store[k]}}};
vm.createContext(ctx);vm.runInContext(src,ctx);
const G=window.G;let fails=0;
const ok=(c,m)=>{console.log((c?'  ok  ':'FAIL  ')+m);if(!c)fails++};
const near=(a,b,t)=>Math.abs(a-b)<=t;
const run=s=>{for(let i=0;i<s*20;i++)G.step(.05)};
const finite=()=>[G.S.cr,G.S.rp,...G.S.nodes.flatMap(n=>[n.ob,...Object.values(n.ib)])].every(x=>Number.isFinite(x)&&x>=-1e-6);

G.newGame();let S=G.S;
const [ant,arch]=S.nodes;
ok(S.nodes.length===2&&S.cr===40,'nová hra: anténa + archiv, 40 ₭');
run(5);ok(S.earned===0&&near(ant.ob,4,.01),'bez drátu se nic neprodá, výstup antény se zaplní');
ok(!G.connect(arch.id,ant.id,0),'archiv nemá výstup');
ok(G.connect(ant.id,arch.id,0)&&!G.connect(ant.id,arch.id,0),'spojení jde, duplicitní ne');
const c0=S.earned;run(20);
ok(near(S.earned-c0,20+4,1.5),'1 šum/s = ~1 ₭/s (vyděláno '+(S.earned-c0).toFixed(1)+')');
run(10);ok(S.mis===2,'úkoly 1 a 2 splněny (mis='+S.mis+')');
ok(G.buy('dek')===null,'dekodér je zamčený výzkumem');
S.cr=1e4;
const a2=G.buy('ant'),fil=G.buy('fil');
ok(a2&&fil&&G.costNew('ant')===Math.round(15*1.25*1.25),'nákup a rostoucí cena');
G.unwire(S.wires[0]);
G.connect(ant.id,fil.id,0);G.connect(a2.id,fil.id,0);G.connect(fil.id,arch.id,0);
run(5);
ok(near(G.R.dem,6,1e-9)&&G.R.sat===1,'spotřeba 6/6 ⚡');
const s0=S.made.sig||0;run(20);
ok(near((S.made.sig||0)-s0,20,.6),'2 antény → filtr = 1 signál/s');
// energie
const lab=G.buy('lab');run(2);
ok(G.R.sat<1&&near(G.R.sat,6/10,1e-9),'přetížení zpomalí (sat='+G.R.sat.toFixed(2)+')');
G.buy('sol');run(1);ok(G.R.sat===1,'solární panel to spraví');
// dělení výstupu
G.connect(fil.id,lab.id,0);const r0=S.rpTot,e0=S.earned;run(30);
ok(near(S.rpTot-r0,30*.5*5*.2,1.5)&&near(S.earned-e0,30*.5*5,6),'výstup se dělí půl na půl (archiv/laboratoř)');
// vylepšení
const lv=fil.l;ok(G.upgrade(fil)&&fil.l===lv+1&&near(G.rateOf(fil),2,1e-9),'vylepšení zdvojnásobí rychlost');
// výzkum
S.rp=1e9;ok(!G.research('opt')&&G.research('dek')&&G.research('opt'),'výzkum respektuje předpoklady');
ok(G.research('price')&&G.research('price')&&S.tech.price===2,'opakovatelný výzkum');
ok(G.buy('dek')!==null,'dekodér odemčen');
// uložení
G.save();const snap=JSON.stringify({n:S.nodes.length,w:S.wires.length,t:S.tech});
G.newGame();ok(G.load(),'načtení');S=G.S;
ok(JSON.stringify({n:S.nodes.length,w:S.wires.length,t:S.tech})===snap,'uložení a načtení sedí');
ok(S.wires.every(w=>G.node(w.a)&&G.node(w.b)),'dráty po načtení vedou na existující uzly');
// prodej
const n0=S.nodes.length,w0=S.wires.length;G.sell(S.nodes.find(n=>n.t==='fil'));
ok(S.nodes.length===n0-1&&S.wires.length<w0,'prodej uzlu odstraní i dráty');

// celý řetězec až ke kontaktu
G.newGame();S=G.S;S.cr=1e15;S.rp=1e15;
for(const k of ['dek','opt','kor','rea','cas','sup','kon'])G.research(k);
S.nodes.length=0;S.wires.length=0;
const mk=(t,l)=>{const n=G.addNode(t,0,0);n.l=l||1;return n};
const A=[1,2,3,4].map(()=>mk('ant',10)),F=mk('fil',10),F2=mk('fil',10),D=mk('dek',10),T=mk('dal',10),P=mk('spk',10),K=mk('kor',10),X=mk('det',10),U=mk('sup',10),C=mk('kon',10);
for(let i=0;i<8;i++)mk('rea',10);
G.connect(A[0].id,F.id,0);G.connect(A[1].id,F.id,0);G.connect(A[2].id,F2.id,0);G.connect(A[3].id,F2.id,0);
G.connect(F.id,D.id,0);G.connect(F2.id,D.id,0);G.connect(T.id,P.id,0);
G.connect(D.id,K.id,0);G.connect(P.id,K.id,1);G.connect(K.id,U.id,0);G.connect(X.id,U.id,1);G.connect(U.id,C.id,0);const AR=mk('arch',10);G.connect(K.id,AR.id,0);
ok(!G.connect(T.id,K.id,0),'světlo nejde do datového vstupu korelátoru');
ok(G.bestPort(P.id,K.id)===1,'bestPort najde správný vstup');
G.advance(120);
ok(G.R.sat===1,'energie stačí');
ok(near(S.made.obj/120,5,.6),'korelátor ~5 objevů/s ('+(S.made.obj/120).toFixed(2)+')');
ok(S.made.teo>0&&S.sent>0,'teorie tečou do kontaktu ('+S.sent.toFixed(1)+')');
G.advance(3600);
ok(S.won&&S.sent>=200,'výhra po odeslání 200 teorií');
ok(finite(),'žádné NaN ani záporné zásoby');
// zachování hmoty při hrubém kroku (offline)
G.newGame();S=G.S;G.connect(S.nodes[0].id,S.nodes[1].id,0);
const m0=S.earned;G.advance(4000);
ok(near(S.earned-m0,4000,5),'offline krok: 4000 s = ~4000 ₭ ('+(S.earned-m0).toFixed(0)+')');
G.advance(1e9);ok(finite()&&S.play<4000+4*3600+60,'offline je omezený na 4 h');
// ruční pozice a záloha
G.newGame();S=G.S;S.cr=777;G.buy('ant');
ok(G.slotInfo(1)===null,'prázdná pozice');
ok(G.saveSlot(1)&&G.slotInfo(1).n===3&&Math.floor(G.slotInfo(1).cr)===S.cr,'uložení do pozice 1');
const txt=G.serialize();
G.newGame();ok(G.S.nodes.length===2&&G.loadSlot(1)&&G.S.nodes.length===3,'načtení pozice 1');
ok(!G.loadSlot(2),'prázdnou pozici nelze načíst');
G.delSlot(1);ok(G.slotInfo(1)===null,'smazání pozice');
G.newGame();ok(G.importSave(txt)&&G.S.nodes.length===3,'import ze souboru');
ok(!G.importSave('nesmysl')&&!G.importSave('{"a":1}')&&G.S.nodes.length===3,'špatný soubor hru nerozbije');
S=G.S;
// jazyky a hlas
for(const l of Object.keys(G.LANGS)){
  if(l==='cs')continue;
  const miss=Object.keys(G.BASE).filter(k=>G.TR[l][k]===undefined),extra=Object.keys(G.TR[l]).filter(k=>G.BASE[k]===undefined);
  ok(!miss.length&&!extra.length,'překlad '+l+' je úplný'+(miss.length?' – chybí '+miss.join(','):'')+(extra.length?' – navíc '+extra.join(','):''));
  const ph=k=>(String(G.BASE[k]).match(/\{\d\}/g)||[]).sort().join()===(String(G.TR[l][k]).match(/\{\d\}/g)||[]).sort().join();
  ok(Object.keys(G.BASE).every(ph),'překlad '+l+' má stejné zástupné znaky');
}
G.setLang('en');
ok(G.TYPES.fil.n==='Filter'&&G.TYPES.fil.r==='2 Noise → Signal'&&G.MISSIONS[2].t.includes('Antenna')&&G.fmt(1234.5)==='1.23 k','angličtina: názvy, recepty, úkoly, čísla');
G.newGame();ok(G.buy('kor')===null&&G.buy('sup')===null,'hlášky v jádře nespadnou');G.S.cr=0;ok(G.buy('fil')===null,'hláška o kreditech nespadne');
const sl=G.speakList();
ok(sl.length>60&&sl.every(x=>x&&!/[<>₭⚡🔬→]/u.test(x)),'seznam mluvených textů je čistý ('+sl.length+')');
ok(/^en\/[0-9a-f]{8}$/.test(G.voiceKey('en',sl[0]))&&G.voiceKey('en','<b>A</b> ⚡ b')===G.voiceKey('en','A b'),'otisk nahrávky nezávisí na značkách');
G.setLang('de');ok(G.TYPES.sol.n==='Solarmodul'&&G.fmt(2500000)==='2,50 Mio.','němčina');
G.setLang('cs');ok(G.TYPES.fil.r==='2 Šum → Signál'&&G.fmt(1234.5)==='1,23 k'&&G.t('cover',2)==='Přepsat pozici 2 aktuální hrou?','čeština zůstala');
S=G.S;
console.log(fails?'\n'+fails+' TESTŮ SELHALO':'\nvše v pořádku');process.exit(fails?1:0);
