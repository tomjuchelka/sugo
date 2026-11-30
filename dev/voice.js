// Vyrobí nahrávky hlasu přes ElevenLabs pro všechny texty, které hra říká nahlas.
//
//   ELEVENLABS_API_KEY=... node dev/voice.js          vygeneruje, co chybí
//   node dev/voice.js --dry                           jen vypíše, co by se generovalo (klíč není potřeba)
//
// Klíč lze místo proměnné uložit do souboru dev/.elevenlabs-key (je v .gitignore, do repozitáře se nedostane).
// Volitelně: ELEVENLABS_VOICE_ID (jinak první hlas z účtu), ELEVENLABS_MODEL (výchozí eleven_multilingual_v2).
// Nahrávky jdou do voice/<jazyk>/<otisk textu>.mp3 a seznam do voice/manifest.json; hra si je najde sama.
// Když se text ve hře změní, změní se otisk: stačí skript pustit znovu, stará nahrávka se smaže.
const fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'..'),out=path.join(root,'voice');
const src=fs.readFileSync(path.join(root,'index.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const window={__TEST__:true},store={};
const ctx={window,console,Date,Math,JSON,localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v},removeItem:k=>{delete store[k]}}};
vm.createContext(ctx);vm.runInContext(src,ctx);
const G=window.G,dry=process.argv.includes('--dry');
const jobs=[];
for(const lang of Object.keys(G.LANGS)){G.setLang(lang);for(const text of G.speakList())jobs.push({lang,text,key:G.voiceKey(lang,text)})}
const have=k=>{try{return fs.statSync(path.join(out,k+'.mp3')).size>500}catch(e){return false}};
const todo=jobs.filter(j=>!have(j.key));
const chars=a=>a.reduce((s,j)=>s+j.text.length,0);
console.log('Textů celkem: '+jobs.length+' ('+chars(jobs)+' znaků), chybí nahrát: '+todo.length+' ('+chars(todo)+' znaků).');
function finish(){
  fs.mkdirSync(out,{recursive:true});
  const keys=jobs.map(j=>j.key).filter(have),keep=new Set(keys);
  let removed=0;
  for(const lang of fs.readdirSync(out)){
    const d=path.join(out,lang);if(!fs.statSync(d).isDirectory())continue;
    for(const f of fs.readdirSync(d))if(f.endsWith('.mp3')&&!keep.has(lang+'/'+f.slice(0,-4))){fs.unlinkSync(path.join(d,f));removed++}
  }
  fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(keys));
  console.log('Hotových nahrávek: '+keys.length+' z '+jobs.length+(removed?', smazáno starých: '+removed:'')+'. Seznam: voice/manifest.json');
  return keys.length===jobs.length;
}
(async()=>{
  if(dry){for(const j of todo)console.log('  '+j.key+'  '+j.text);return}
  let key=process.env.ELEVENLABS_API_KEY||'';
  if(!key)try{key=fs.readFileSync(path.join(__dirname,'.elevenlabs-key'),'utf8').trim()}catch(e){}
  if(!key){console.error('Chybí klíč ElevenLabs. Nastav ELEVENLABS_API_KEY nebo ho ulož do dev/.elevenlabs-key.');finish();process.exit(2)}
  const api='https://api.elevenlabs.io/v1',model=process.env.ELEVENLABS_MODEL||'eleven_multilingual_v2';
  let voice=process.env.ELEVENLABS_VOICE_ID;
  if(!voice&&todo.length){
    const r=await fetch(api+'/voices',{headers:{'xi-api-key':key}});
    if(!r.ok){console.error('Nepodařilo se načíst hlasy: HTTP '+r.status+' '+(await r.text()).slice(0,300));process.exit(1)}
    const v=(await r.json()).voices||[];
    if(!v.length){console.error('Na účtu není žádný hlas. Nastav ELEVENLABS_VOICE_ID.');process.exit(1)}
    voice=v[0].voice_id;console.log('Hlas: '+v[0].name+' ('+voice+'). Jiný vybereš přes ELEVENLABS_VOICE_ID. Dostupné: '+v.slice(0,12).map(x=>x.name).join(', '));
  }
  let n=0;
  for(const j of todo){
    const body={text:j.text,model_id:model};
    if(/v2_5|_v3/.test(model))body.language_code=j.lang; // jen modely, které vynucení jazyka umí
    let res,err='';
    for(let a=0;a<4;a++){
      res=await fetch(api+'/text-to-speech/'+voice+'?output_format=mp3_44100_128',{method:'POST',headers:{'xi-api-key':key,'Content-Type':'application/json',Accept:'audio/mpeg'},body:JSON.stringify(body)});
      if(res.ok)break;
      err='HTTP '+res.status+' '+(await res.text()).slice(0,300);
      if(res.status!==429&&res.status<500)break;
      await new Promise(r=>setTimeout(r,2000*(a+1)));
    }
    if(!res.ok){console.error('Selhalo u „'+j.text.slice(0,50)+'“: '+err);break}
    const f=path.join(out,j.key+'.mp3');fs.mkdirSync(path.dirname(f),{recursive:true});
    fs.writeFileSync(f,Buffer.from(await res.arrayBuffer()));
    console.log('  '+(++n)+'/'+todo.length+'  '+j.key+'  '+j.text.slice(0,60));
  }
  process.exit(finish()?0:1);
})();
