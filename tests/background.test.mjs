import test from 'node:test';
import assert from 'node:assert/strict';
let handler;let installed;let store={};
let permitted=false;
globalThis.chrome={
 storage:{local:{get:async k=>({[k]:store[k]}),set:async data=>Object.assign(store,data)}},
 permissions:{contains:async()=>permitted},
 runtime:{onInstalled:{addListener(fn){installed=fn;}},onMessage:{addListener(fn){handler=fn;}}},
 commands:{onCommand:{addListener(){}}},
 contextMenus:{onClicked:{addListener(){}},removeAll(fn){fn();},create(){}}
};
await import('../extension/background.js');
const message=(type,data={})=>new Promise(resolve=>handler({type,...data},{},resolve));
test('background: local lookup without network and example',async()=>{let r=await message('lookup',{word:'curious'});assert.equal(r.ok,true);assert.equal(r.data.meaning,'meraklı');assert.ok(r.data.example);});
test('background: unknown word requires consent or manual entry',async()=>{let r=await message('lookup',{word:'inconspicuous'});assert.equal(r.ok,true);assert.equal(r.data.meaning,'');});
test('background: explicit consent + mock online results',async()=>{store.onlineEnabled=true;permitted=true;const original=globalThis.fetch;globalThis.fetch=async url=>({ok:true,json:async()=>String(url).includes('mymemory')?{responseStatus:200,responseData:{translatedText:'göze çarpmayan'}}:[{meanings:[{definitions:[{example:'He wore an inconspicuous jacket.'}]}]}]});try{const r=await message('lookup',{word:'inconspicuous'});assert.equal(r.data.meaning,'göze çarpmayan');assert.equal(r.data.example,'He wore an inconspicuous jacket.');}finally{globalThis.fetch=original;store.onlineEnabled=false;permitted=false;}});
test('background: sequential saves deduplicate, edit review and delete',async()=>{store.cards=[];const data={card:{word:'curious',meaning:'meraklı',example:'I am curious.'}};const [a,b]=await Promise.all([message('save-card',data),message('save-card',data)]);assert.equal(a.data.duplicate,false);assert.equal(b.data.duplicate,true);assert.equal(store.cards.length,1);const id=a.data.card.id;const edited=await message('edit-card',{id,card:{...data.card,example:'Stay curious.'}});assert.equal(edited.data.example,'Stay curious.');const review=await message('review',{id,quality:4});assert.equal(review.data.interval,1);await message('delete-card',{id});assert.equal(store.cards.length,0);});
test('background: rejects empty meaning',async()=>{const r=await message('save-card',{card:{word:'hope',meaning:''}});assert.equal(r.ok,false);});
test('background: "million people" translates without creating a flashcard',async()=>{store.cards=[];const r=await message('lookup',{word:'million people'});assert.equal(r.data.meaning,'milyon insan');assert.equal(r.data.kind,'text');assert.equal(store.cards.length,0);});
test('background: opt-in plus long online sentence is not cut to 180 chars',async()=>{store.onlineEnabled=false;permitted=true;const enabled=await message('enable-online');assert.equal(enabled.ok,true);assert.equal(store.onlineEnabled,true);
 const original=globalThis.fetch;let inputs=[];
 globalThis.fetch=async url=>{const u=new URL(url);const text=u.searchParams.get('q');inputs.push(text);return {ok:true,json:async()=>({responseStatus:200,responseData:{translatedText:'çeviri '+text}})};};
 try{const word=Array(18).fill('Every journey starts with a curious mind.').join(' ');const r=await message('lookup',{word});assert.equal(r.ok,true);assert.equal(r.data.kind,'text');assert.equal(r.data.word,word);assert.equal(r.data.canSave,false);assert.ok(r.data.meaning.length>180);assert.equal(inputs.join(' '),word);assert.ok(inputs.every(x=>new TextEncoder().encode(x).length<=450));}
 finally{globalThis.fetch=original;store.onlineEnabled=false;permitted=false;}
});
test('background: screenshot word "different" immediately returns translation and example with no network',async()=>{
 const original=globalThis.fetch;globalThis.fetch=async()=>{throw Error('Network must not be used for local entry');};
 try{store={};permitted=false;const r=await message('lookup',{word:'different'});assert.equal(r.ok,true);assert.equal(r.data.kind,'word');assert.equal(r.data.meaning,'farklı');assert.equal(r.data.example,'We have different ideas.');}
 finally{globalThis.fetch=original;}
});
test('background: new installation automatically queries remote provider for unknown word',async()=>{
 store={};permitted=true;const original=globalThis.fetch;let calls=0;
 globalThis.fetch=async url=>{calls++;return {ok:true,json:async()=>String(url).includes('mymemory')?{responseStatus:200,responseData:{translatedText:'öngörülemeyen'}}:[{meanings:[{definitions:[{example:'The weather was unpredictable.'}]}]}]};};
 try{const r=await message('lookup',{word:'unpredictable'});assert.equal(r.ok,true);assert.equal(r.data.meaning,'öngörülemeyen');assert.equal(r.data.example,'The weather was unpredictable.');assert.equal(calls,2);}
 finally{globalThis.fetch=original;permitted=false;}
});
test('background: explicit offline-only setting prevents outgoing requests',async()=>{
 store={onlineEnabled:false};permitted=true;const original=globalThis.fetch;
 globalThis.fetch=async()=>{throw Error('Do not send any text in offline mode');};
 try{const r=await message('lookup',{word:'unpredictable'});assert.equal(r.data.meaning,'');assert.equal(r.data.onlineNeeded,true);}
 finally{globalThis.fetch=original;permitted=false;}
});
test('background: saved custom word can be reused offline',async()=>{store={onlineEnabled:false,cards:[{word:'unpredictable',meaning:'tahmin edilemez',example:'Life is unpredictable.'}]};const r=await message('lookup',{word:'Unpredictable'});assert.equal(r.data.meaning,'tahmin edilemez');assert.equal(r.data.source,'Kelime kasan');});
test('background: translation works without dictionary provider permission',async()=>{
 const originalContains=chrome.permissions.contains,originalFetch=globalThis.fetch;
 store={};chrome.permissions.contains=async({origins})=>origins[0].includes('mymemory');
 globalThis.fetch=async url=>{assert.ok(String(url).includes('mymemory'));return {ok:true,json:async()=>({responseStatus:200,responseData:{translatedText:'tahmin edilemez'}})};};
 try{const r=await message('lookup',{word:'unpredictable',context:'The weather is unpredictable.'});assert.equal(r.data.meaning,'tahmin edilemez');assert.equal(r.data.example,'The weather is unpredictable.');}
 finally{chrome.permissions.contains=originalContains;globalThis.fetch=originalFetch;}
});
test('background: Chrome is first provider even for a curated word and never calls cloud on native success',async()=>{
 store={chromeModelReady:true};permitted=true;const oldFetch=globalThis.fetch,oldURL=chrome.runtime.getURL,oldContexts=chrome.runtime.getContexts,oldSend=chrome.runtime.sendMessage;
 globalThis.fetch=async()=>{throw Error('Cloud must not be called when Chrome succeeds.');};
 chrome.runtime.getURL=p=>'chrome-extension://test/'+p;chrome.runtime.getContexts=async()=>[{contextType:'OFFSCREEN_DOCUMENT'}];
 chrome.runtime.sendMessage=async msg=>{assert.equal(msg.target,'native-offscreen');assert.equal(msg.text,'different');return {ok:true,meaning:'farklı (Chrome test)',mode:'offscreen'};};
 try{const r=await message('lookup',{word:'different'});assert.equal(r.ok,true);assert.equal(r.data.meaning,'farklı (Chrome test)');assert.equal(r.data.source,'Chrome Translator API · Cihaz içi');assert.equal(r.data.example,'We have different ideas.');}
 finally{globalThis.fetch=oldFetch;chrome.runtime.getURL=oldURL;chrome.runtime.getContexts=oldContexts;chrome.runtime.sendMessage=oldSend;store={};permitted=false;}
});
test('background: native Chrome sentence translation stays outside the flashcard save path',async()=>{
 store={chromeModelReady:true,cards:[]};const oldURL=chrome.runtime.getURL,oldContexts=chrome.runtime.getContexts,oldSend=chrome.runtime.sendMessage;
 chrome.runtime.getURL=p=>'chrome-extension://test/'+p;chrome.runtime.getContexts=async()=>[{contextType:'OFFSCREEN_DOCUMENT'}];chrome.runtime.sendMessage=async()=>({ok:true,meaning:'Yeni bir dil öğrenmek zaman alır.',mode:'offscreen'});
 try{const r=await message('lookup',{word:'Learning a new language takes time.'});assert.equal(r.data.kind,'text');assert.equal(r.data.meaning,'Yeni bir dil öğrenmek zaman alır.');assert.equal(store.cards.length,0);}
 finally{chrome.runtime.getURL=oldURL;chrome.runtime.getContexts=oldContexts;chrome.runtime.sendMessage=oldSend;store={};}
});
test('background: native failure retains explicit local fallback and setup control',async()=>{
 store={chromeModelReady:true};const oldURL=chrome.runtime.getURL,oldContexts=chrome.runtime.getContexts,oldSend=chrome.runtime.sendMessage;
 chrome.runtime.getURL=p=>'chrome-extension://test/'+p;chrome.runtime.getContexts=async()=>[{contextType:'OFFSCREEN_DOCUMENT'}];chrome.runtime.sendMessage=async()=>({ok:false,error:'model unavailable'});
 try{const r=await message('lookup',{word:'different'});assert.equal(r.data.meaning,'farklı');assert.equal(r.data.source,'Yerel sözlük');assert.equal(r.data.nativeNeedsSetup,true);}
 finally{chrome.runtime.getURL=oldURL;chrome.runtime.getContexts=oldContexts;chrome.runtime.sendMessage=oldSend;store={};}
});
test('sentence analysis without setup is honestly basic; noun phrase has no sentence UI',async()=>{
 store={cards:[]};
 const a=await message('analyze-sentence',{text:'She gave up her old habits.'});
 assert.equal(a.ok,true);assert.equal(a.data.mode,'unavailable');assert.deepEqual(a.data.vocabulary,[]);assert.equal(a.data.isSentence,true);assert.equal(a.data.needsSetup,true);
 const b=await message('analyze-sentence',{text:'million people'});assert.equal(b.data.isSentence,false);assert.equal(store.cards.length,0);
});
test('Gemini sentence result is returned without saving cards; clicked contextual word alone is saved with source sentence',async()=>{
 store={chromeSentenceReady:true,chromeModelReady:true,cards:[]};
 const oldURL=chrome.runtime.getURL,oldContexts=chrome.runtime.getContexts,oldSend=chrome.runtime.sendMessage;
 chrome.runtime.getURL=p=>'chrome-extension://test/'+p;chrome.runtime.getContexts=async()=>[{contextType:'OFFSCREEN_DOCUMENT'}];
 chrome.runtime.sendMessage=async msg=>{
  if(msg.type==='sentence-analyze')return {ok:true,mode:'offscreen',analysis:{isSentence:true,vocabulary:[{text:'pencil',kind:'noun',gloss:''},{text:'have',kind:'noun',gloss:'bad suggestion'}]}};
  assert.equal(msg.text,'pencil');return {ok:true,meaning:'kalem',mode:'offscreen'};
 };
 try{
  const text='I have a pencil.';
  const a=await message('analyze-sentence',{text});assert.equal(a.data.mode,'ai');assert.deepEqual(a.data.vocabulary.map(v=>v.text),['pencil']);assert.equal(a.data.parts,undefined);assert.equal(store.cards.length,0);
  const data={text,term:'pencil',kind:'noun',gloss:''};
  const r=await message('save-sentence-word',data);assert.equal(r.ok,true);assert.equal(r.data.card.word,'pencil');assert.equal(r.data.card.meaning,'kalem');assert.equal(r.data.card.example,text);assert.equal(store.cards.length,1);
  assert.equal((await message('save-sentence-word',data)).data.duplicate,true);assert.equal(store.cards.length,1);
  assert.equal((await message('save-sentence-word',{text,term:'imaginary',kind:'noun'})).ok,false);
  assert.equal((await message('save-sentence-word',{text,term:text,kind:'noun_phrase'})).ok,false);
  assert.equal((await message('save-sentence-word',{text,term:'have',kind:'noun'})).ok,false);
  assert.equal((await message('save-sentence-word',{text,term:'I',kind:'noun'})).ok,false);
  assert.equal((await message('save-sentence-word',{text:'She gave up.',term:'She gave up',kind:'noun_phrase'})).ok,false);
 }finally{chrome.runtime.getURL=oldURL;chrome.runtime.getContexts=oldContexts;chrome.runtime.sendMessage=oldSend;store={};}
});
test('noun suggestion without gloss can use existing dictionary',async()=>{
 store={cards:[],onlineEnabled:false};permitted=false;
 const r=await message('save-sentence-word',{text:'Stay curious, my friend.',term:'friend',kind:'noun'});
 assert.equal(r.ok,true);assert.equal(r.data.card.word,'friend');assert.equal(r.data.card.example,'Stay curious, my friend.');assert.equal(store.cards.length,1);
});
test('scheduled practice records once per day, retry queue never must call review for a repeated card',async()=>{
 store={cards:[]};const created=(await message('save-card',{card:{word:'curious',meaning:'meraklı'}})).data.card;
 const rated=await message('review',{id:created.id,quality:1,expectedDueAt:created.dueAt});
 assert.equal(rated.ok,true);assert.equal(rated.data.reviews,1);assert.equal(rated.data.lapses,1);
 assert.equal((await message('review',{id:created.id,quality:5,expectedDueAt:created.dueAt})).ok,false);
 const practiced=(await message('practice-study',{id:created.id})).data;
 assert.equal(practiced.reviews,1);assert.equal(practiced.dueAt,rated.data.dueAt);assert.equal(practiced.studyDays.length,1);
 const practicedAgain=(await message('practice-study',{id:created.id})).data;assert.equal(practicedAgain.studyDays.length,1);assert.equal(practicedAgain.correct,0);
});
test('background: dashboard deep links are restricted to the four internal pages',async()=>{
 const oldUrl=chrome.runtime.getURL,oldTabs=chrome.tabs;const urls=[];
 chrome.runtime.getURL=p=>'chrome-extension://test/'+p;chrome.tabs={create:async({url})=>{urls.push(url);return {id:1,url};}};
 try{
  for(const view of ['vault','review','settings','home','https://example.com'])assert.equal((await message('open-dashboard',{view})).ok,true);
  assert.deepEqual(urls,['chrome-extension://test/dashboard.html#vault','chrome-extension://test/dashboard.html#review','chrome-extension://test/dashboard.html#settings','chrome-extension://test/dashboard.html#home','chrome-extension://test/dashboard.html']);
 }finally{chrome.runtime.getURL=oldUrl;chrome.tabs=oldTabs;}
});
test('background: native and sentence model readiness markers are independent',async()=>{
 store={chromeModelReady:true,chromeSentenceReady:false};
 assert.equal((await message('native-model-status')).data.ready,true);assert.equal((await message('sentence-model-status')).data.ready,false);
 store={chromeModelReady:false,chromeSentenceReady:true};
 assert.equal((await message('native-model-status')).data.ready,false);assert.equal((await message('sentence-model-status')).data.ready,true);
});
test('verb forms: sentence suggestions include auxiliary, noun and main verb; only clicked term is stored with validated forms',async()=>{
 store={chromeSentenceReady:true,chromeModelReady:true,cards:[]};
 const oldURL=chrome.runtime.getURL,oldContexts=chrome.runtime.getContexts,oldSend=chrome.runtime.sendMessage;
 chrome.runtime.getURL=p=>'chrome-extension://test/'+p;chrome.runtime.getContexts=async()=>[{contextType:'OFFSCREEN_DOCUMENT'}];
 chrome.runtime.sendMessage=async msg=>{
  if(msg.type==='sentence-analyze')return {ok:true,mode:'offscreen',analysis:{isSentence:true,vocabulary:[
    {text:'has',kind:'auxiliary',gloss:'',lemma:'have',past:'had',participle:'had'},
    {text:'written',kind:'verb',gloss:'',lemma:'write',past:'wrote',participle:'written'},
    {text:'letter',kind:'noun',gloss:''}]}};
  assert.equal(msg.text,'to write');return {ok:true,meaning:'yazmak',mode:'offscreen'};
 };
 try{
  const text='She has written a letter.';
  const a=await message('analyze-sentence',{text});assert.equal(a.ok,true);
  assert.deepEqual(a.data.vocabulary.map(t=>t.text),['has','written','letter']);
  assert.equal(a.data.vocabulary[0].verbForms.v1,'have');assert.equal(store.cards.length,0);
  const term=a.data.vocabulary[1],r=await message('save-sentence-word',{text,term:term.text,kind:term.kind,gloss:term.gloss,verbForms:term.verbForms});
  assert.equal(r.ok,true);assert.equal(r.data.card.word,'written');assert.equal(r.data.card.meaning,'yazmak');
  assert.deepEqual(r.data.card.verbForms,{v1:'write',v2:'wrote',v3:'written',modal:false});
  assert.equal(store.cards.length,1);
  const e=await message('edit-card',{id:r.data.card.id,card:{word:'written',meaning:'yazmak',example:text}});
  assert.deepEqual(e.data.verbForms,r.data.card.verbForms);
  const changed=await message('edit-card',{id:r.data.card.id,card:{word:'letter',meaning:'mektup',example:text}});
  assert.equal(changed.data.verbForms,undefined);
 }finally{chrome.runtime.getURL=oldURL;chrome.runtime.getContexts=oldContexts;chrome.runtime.sendMessage=oldSend;store={};}
});
test('standalone verb form in lookup and saving is local, adds metadata to duplicate without creating another card',async()=>{
 store={cards:[],onlineEnabled:false};permitted=false;
 const initial=await message('save-card',{card:{word:'write',meaning:'yazmak'}});
 const lookup=await message('lookup',{word:'write'});assert.equal(lookup.ok,true);
 const forms=lookup.data.verbForms;assert.deepEqual(forms,{v1:'write',v2:'wrote',v3:'written',modal:false});
 const saved=await message('save-card',{card:{word:'write',meaning:'yazmak',verbForms:forms}});
 assert.equal(saved.data.duplicate,true);assert.equal(saved.data.card.id,initial.data.card.id);
 assert.deepEqual(store.cards[0].verbForms,forms);assert.equal(store.cards.length,1);
});
test('directly selected short phrasal verb also returns forms without waiting for AI',async()=>{
 store={cards:[],onlineEnabled:false};permitted=false;
 const r=await message('lookup',{word:'gave up'});
 assert.equal(r.ok,true);assert.deepEqual(r.data.verbForms,{v1:'give up',v2:'gave up',v3:'given up',modal:false});
});

test('meaning previews translate verb infinitives, reuse exact meaning on explicit save and do not pre-save cards',async()=>{
 store={chromeModelReady:true,cards:[]};
 const oldURL=chrome.runtime.getURL,oldContexts=chrome.runtime.getContexts,oldSend=chrome.runtime.sendMessage;
 const translations=[];
 chrome.runtime.getURL=p=>'chrome-extension://test/'+p;chrome.runtime.getContexts=async()=>[{contextType:'OFFSCREEN_DOCUMENT'}];
 chrome.runtime.sendMessage=async msg=>{translations.push(msg.text);assert.equal(msg.type,'native-translate');return {ok:true,meaning:msg.text==='to surrender'?'teslim olmak':'bilgilendirmek',mode:'offscreen'};};
 try{
  const text='I intend to inform you that I will surrender.';
  const surrender={text,term:'surrender',kind:'verb',gloss:''};
  const inform={text,term:'inform',kind:'verb',gloss:''};
  const first=await message('preview-sentence-word',surrender),second=await message('preview-sentence-word',inform);
  assert.equal(first.data.meaning,'teslim olmak');assert.equal(second.data.meaning,'bilgilendirmek');
  assert.equal(first.data.verbForms.v3,'surrendered');assert.equal(second.data.verbForms.v3,'informed');
  assert.deepEqual(translations,['to surrender','to inform']);assert.equal(store.cards.length,0);
  const saved=await message('save-sentence-word',surrender);
  assert.equal(saved.data.card.meaning,first.data.meaning);assert.equal(store.cards.length,1);
  assert.deepEqual(translations,['to surrender','to inform']);
 }finally{chrome.runtime.getURL=oldURL;chrome.runtime.getContexts=oldContexts;chrome.runtime.sendMessage=oldSend;store={};}
});
test('OCR AI review is optional, text-only and does not save cards',async()=>{
 store={cards:[],chromeSentenceReady:false};
 const payload={text:"IT'LL HANDLE --",alternatives:[{text:"I'LL HANDLE --",confidence:24}]};
 let r=await message('suggest-ocr-correction',payload);assert.equal(r.data.needsSetup,true);
 store.chromeSentenceReady=true;
 const oldURL=chrome.runtime.getURL,oldContexts=chrome.runtime.getContexts,oldSend=chrome.runtime.sendMessage;
 chrome.runtime.getURL=p=>'chrome-extension://test/'+p;chrome.runtime.getContexts=async()=>[{contextType:'OFFSCREEN_DOCUMENT'}];
 chrome.runtime.sendMessage=async msg=>{assert.equal(msg.type,'ocr-correct');assert.equal(msg.text,payload.text);return {ok:true,correction:{suggestion:"I'LL HANDLE --"}};};
 try{
  r=await message('suggest-ocr-correction',payload);assert.equal(r.data.suggestion,"I'LL HANDLE --");assert.equal(r.data.basis,'alternate');assert.equal(store.cards.length,0);
 }finally{chrome.runtime.getURL=oldURL;chrome.runtime.getContexts=oldContexts;chrome.runtime.sendMessage=oldSend;store={};}
});

test('background: fresh installation creates 50 ready demo cards, but update does not refill a cleared vault',async()=>{
 store={};installed({reason:'install'});
 let r=await message('get-cards');assert.equal(r.ok,true);assert.equal(r.data.length,50);
 assert.ok(r.data.every(c=>c.source==='Örnek kart'&&c.reviews===0&&c.dueAt<=Date.now()));
 store.cards=[];installed({reason:'update'});
 r=await message('get-cards');assert.equal(r.data.length,0);
});
test('background: add-demo-cards merges once and never replaces the learner’s own translation',async()=>{
 store.cards=[];
 const existing=(await message('save-card',{card:{word:'abandon',meaning:'vazgeçmek',example:'My own note',source:'Manuel giriş'}})).data.card;
 const [a,b]=await Promise.all([message('add-demo-cards'),message('add-demo-cards')]);
 assert.equal(a.ok,true);assert.equal(a.data.added,49);assert.equal(b.data.added,0);assert.equal(store.cards.length,50);
 assert.deepEqual(store.cards[0],existing);
});
