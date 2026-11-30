// Kouřový test UI s falešným DOM: odhalí překlepy v kreslení a panelech. node dev/ui-smoke.js
const fs=require('fs'),vm=require('vm'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const any=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:any(),apply:()=>any(),set:()=>true});
const els={},handlers={};
const el=id=>els[id]=els[id]||{id,innerHTML:'',textContent:'',style:{},dataset:{},children:[],firstChild:null,
  classList:{toggle(){},add(){},remove(){}},appendChild(){},remove(){},
  addEventListener(t,f){handlers[id+':'+t]=f},setPointerCapture(){},
  getBoundingClientRect:()=>({left:0,top:0,width:1280,height:720}),getContext:()=>any(),toDataURL:()=>'data:,',click(){},width:0,height:0};
let raf=null,now=0;const store={};
const window={addEventListener(t,f){handlers['win:'+t]=f},devicePixelRatio:1.5};
const audio={paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true}};
const spoken=[];const mkAudio=function(src){if(src&&String(src).startsWith('voice/')){spoken.push(src);return {play(){return Promise.resolve()},pause(){}}}return audio};
window.speechSynthesis={speak(u){spoken.push(u.lang+':'+u.text);},cancel(){}};window.SpeechSynthesisUtterance=function(x){this.text=x};
const ctx={Audio:mkAudio,fetch:()=>Promise.reject(new Error('offline')),window,console,Date,Math,JSON,setTimeout:()=>0,confirm:()=>true,
  document:{documentElement:{},getElementById:el,createElement:()=>el('tmp'+Math.random()),addEventListener(){},hidden:false},
  performance:{now:()=>now},requestAnimationFrame:f=>{raf=f},
  localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v},removeItem:k=>{delete store[k]}}};
vm.createContext(ctx);vm.runInContext(src,ctx);
const G=window.G;let S=G.S;
const frames=n=>{for(let i=0;i<n;i++){now+=50;const f=raf;f(now)}};
const ev=(x,y,o)=>Object.assign({clientX:x,clientY:y,pointerId:1,button:0,pointerType:'mouse',preventDefault(){}},o);
frames(10);
// světové → obrazovkové souřadnice
const sc=(wx,wy)=>[(wx-S.view.x)*S.view.z+640,(wy-S.view.y)*S.view.z+360];
const [a,b]=S.nodes;
// tažení drátu z antény do archivu
handlers['cv:pointerdown'](ev(...sc(a.x+190,a.y+46)));frames(2);
handlers['cv:pointermove'](ev(...sc(b.x-40,b.y+46)));frames(2);
handlers['cv:pointerup'](ev(...sc(b.x,b.y+46)));frames(5);
if(S.wires.length!==1)throw new Error('drát se myší nevytvořil');
// klepnutí na anténu, výběr, panel
handlers['cv:pointerdown'](ev(...sc(a.x+80,a.y+40)));handlers['cv:pointerup'](ev(...sc(a.x+80,a.y+40)));frames(10);
if(!els.pHead.innerHTML.includes('Anténa'))throw new Error('panel uzlu se nevykreslil');
// tažení uzlu
handlers['cv:pointerdown'](ev(...sc(a.x+80,a.y+40)));handlers['cv:pointermove'](ev(...sc(a.x+80,a.y+140)));handlers['cv:pointerup'](ev(...sc(a.x+80,a.y+140)));
// výběr drátu a jeho panel
S.cr=1e9;S.rp=1e9;
for(const t of Object.keys(G.TYPES)){if(G.TYPES[t].req)G.research(G.TYPES[t].req);G.buy(t)}
frames(30);
if(!els.palette.innerHTML.includes('Kontakt'))throw new Error('lišta neobsahuje všechny uzly');
handlers['bTech:click']&&0;els.bTech.onclick();frames(6);
if(!els.modalBox.innerHTML.includes('Přetaktování'))throw new Error('výzkum se nevykreslil');
handlers['modal:click']({target:{closest:()=>({dataset:{a:'tech',k:'sens'}})}});
els.bSave.onclick();frames(3);
if(!els.modalBox.innerHTML.includes('Pozice 3'))throw new Error('ukládací okno se nevykreslilo');
const clk=d=>handlers['modal:click']({target:{closest:()=>({dataset:d})}});
clk({a:'ssave',i:'2'});clk({a:'savenow'});
if(!els.modalBox.innerHTML.includes('Načíst'))throw new Error('pozice 2 se neuložila');
clk({a:'sload',i:'2'});frames(3);clk({a:'sdel',i:'2'});
handlers['win:keydown']({key:'s',ctrlKey:true,preventDefault(){}});
S=G.S;if(audio.paused)throw new Error('hudba po prvním klepnutí nehraje');
els.bMus.onclick();frames(6);if(!audio.paused||S.mus!==false)throw new Error('hudba nejde vypnout');
els.bMus.onclick();frames(6);if(audio.paused)throw new Error('hudba nejde zapnout');
els.bLang.onclick();frames(3);
if(!els.modalBox.innerHTML.includes('Deutsch'))throw new Error('okno jazyka se nevykreslilo');
clk({a:'lang',k:'en'});frames(6);
if(!els.palette.innerHTML.includes('Antenna')||!els.bTech.textContent.includes('Research')||!els.mission.innerHTML.match(/[A-Za-z]{4}/))throw new Error('přepnutí do angličtiny');
if(!spoken.some(x=>x.startsWith('en-US:')))throw new Error('hlas nemluví anglicky');
clk({a:'voice'});const n0=spoken.length;clk({a:'lang',k:'de'});frames(6);
if(spoken.length!==n0)throw new Error('vypnutý hlas mluví');
if(!els.palette.innerHTML.includes('Antenne'))throw new Error('přepnutí do němčiny');
clk({a:'voice'});clk({a:'lang',k:'cs'});frames(6);clk({a:'close'});
if(!spoken.some(x=>x.startsWith('cs-CZ:')))throw new Error('hlas nemluví česky');
els.bHelp.onclick();frames(3);els.bHome.onclick();els.bSnd.onclick();
handlers['cv:wheel'](ev(600,300,{deltaY:-200}));
handlers['win:keydown']({key:'Escape'});handlers['win:keydown']({key:' ',preventDefault(){}});
// pravé tlačítko na drát
const w=S.wires[0],A=G.node(w.a),B=G.node(w.b);
handlers['cv:pointerdown'](ev(...sc(A.x+190+2,A.y+46),{button:2}));handlers['cv:pointerup'](ev(0,0));
// dvojí dotyk (pinch)
handlers['cv:pointerdown'](ev(100,100,{pointerId:5,pointerType:'touch'}));handlers['cv:pointerdown'](ev(300,300,{pointerId:6,pointerType:'touch'}));
handlers['cv:pointermove'](ev(350,350,{pointerId:6,pointerType:'touch'}));
handlers['cv:pointerup'](ev(350,350,{pointerId:6}));handlers['cv:pointerup'](ev(100,100,{pointerId:5}));
S.sent=199.99;for(const n of S.nodes)n.off=false;
now+=5000;frames(200);
console.log('vět řečeno:',spoken.length);console.log('UI kouřový test prošel · uzlů',S.nodes.length,'· drátů',S.wires.length,'· zoom',S.view.z.toFixed(2));
