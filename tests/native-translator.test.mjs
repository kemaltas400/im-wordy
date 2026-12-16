import test from 'node:test';
import assert from 'node:assert/strict';
import {createNativeTranslator,MODEL_KEY,LANGUAGES} from '../extension/native-translator.js';
const fakeStorage=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};};
test('setup invokes the native create API synchronously in the click path, with EN→TR',async()=>{
 const storage=fakeStorage();let called=false,progress=0;
 const api={availability:async()=> 'downloadable',create:async options=>{
   assert.equal(options.sourceLanguage,'en');assert.equal(options.targetLanguage,'tr');called=true;
   options.monitor({addEventListener:(event,callback)=>{assert.equal(event,'downloadprogress');callback({loaded:.6});}});
   return {translate:async()=> 'Farklı fikirlerimiz var.'};
 }};
 const engine=createNativeTranslator({api,storage});const pending=engine.prepare({allowDownload:true,onProgress:p=>progress=p});
 assert.equal(called,true);await pending;assert.equal(progress,.6);assert.equal(storage.getItem(MODEL_KEY),'1');
 assert.equal(await engine.translate('We have different ideas.'),'Farklı fikirlerimiz var.');
});
test('offscreen/native translator initialization requires readiness marker',async()=>{
 const store=fakeStorage();let created=0;const api={availability:async()=> 'available',create:async()=>{created++;return {translate:async text=>'TR:'+text}}};
 const engine=createNativeTranslator({api,storage:store});
 await assert.rejects(engine.translate('Hello'),/önce I'm Wordy/);assert.equal(created,0);
 store.setItem(MODEL_KEY,'1');assert.equal(await engine.translate('Hello'),'TR:Hello');assert.equal(await engine.translate('World'),'TR:World');assert.equal(created,1);
});
test('input quota splitting preserves all words and combines translations',async()=>{
 const storage=fakeStorage();storage.setItem(MODEL_KEY,'1');
 const inputs=[];const engine=createNativeTranslator({storage,api:{availability:async()=> 'available',create:async()=>({inputQuota:12,measureInputUsage:async t=>t.length,translate:async t=>{inputs.push(t);return t.toUpperCase();}})}});
 const text='Learning a new language takes practice.';
 assert.equal(await engine.translate(text),text.toUpperCase());assert.ok(inputs.every(v=>v.length<=12));assert.equal(inputs.join(' '),text);
});
test('unavailable API is detected and fails explicitly',async()=>{
 const engine=createNativeTranslator({api:null,storage:fakeStorage()});assert.equal(await engine.availability(),'unavailable');await assert.rejects(engine.prepare({allowDownload:true}),/kullanılamıyor/);
});
test('rejected and synchronously failing create can be retried',async()=>{
 let attempts=0;const engine=createNativeTranslator({storage:fakeStorage(),api:{create:options=>{if(++attempts===1)throw new Error('download failed');return Promise.resolve({translate:async()=> 'Hazır'});},availability:async()=> 'downloadable'}});
 await assert.rejects(engine.prepare({allowDownload:true}),/download failed/);await engine.prepare({allowDownload:true});assert.equal(await engine.translate('Ready'),'Hazır');
});
test('empty translation is rejected, not passed to card storage',async()=>{
 const engine=createNativeTranslator({storage:fakeStorage(),api:{availability:async()=> 'available',create:async()=>({translate:async()=> '   '})}});await engine.prepare({allowDownload:true});await assert.rejects(engine.translate('something'),/boş çeviri/);
});
