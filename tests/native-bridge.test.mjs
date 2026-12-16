import test from 'node:test';
import assert from 'node:assert/strict';
let ready=false,contextExists=false,created=0,mode='offscreen',calls=[];
globalThis.chrome={
 storage:{local:{get:async()=>({chromeModelReady:ready})}},
 runtime:{
  getURL:p=>'chrome-extension://test/'+p,
  getContexts:async()=>contextExists?[{contextType:'OFFSCREEN_DOCUMENT'}]:[],
  sendMessage:async msg=>{calls.push(msg.target);if(mode==='offscreen'&&msg.target==='native-offscreen')return {ok:true,meaning:'Chrome sonuç',mode:'offscreen'};if(mode==='visible'&&msg.target==='native-visible')return {ok:true,meaning:'Chrome görünür',mode:'visible'};return {ok:false,error:'Native API unavailable'};}
 },
 offscreen:{createDocument:async request=>{assert.equal(request.url,'native-offscreen.html');assert.deepEqual(request.reasons,['LOCAL_STORAGE']);created++;contextExists=true;}}
};
const {translateWithChrome}=await import('../extension/native-bridge.js');
test('no setup: no Chrome document started automatically',async()=>{ready=false;const r=await translateWithChrome('Hello');assert.equal(r.needsSetup,true);assert.equal(created,0);assert.deepEqual(calls,[]);});
test('ready: use offscreen Chrome model and reuse document',async()=>{ready=true;mode='offscreen';const a=await translateWithChrome('One');const b=await translateWithChrome('Two');assert.deepEqual(a,{ok:true,meaning:'Chrome sonuç',mode:'offscreen'});assert.equal(b.mode,'offscreen');assert.equal(created,1);assert.deepEqual(calls,['native-offscreen','native-offscreen']);});
test('visible setup page provides same native model when offscreen unavailable',async()=>{mode='visible';calls=[];const r=await translateWithChrome('Three');assert.equal(r.ok,true);assert.equal(r.mode,'visible');assert.deepEqual(calls,['native-offscreen','native-visible']);});
test('both unavailable: explicit fallback metadata',async()=>{mode='fail';calls=[];const r=await translateWithChrome('Four');assert.equal(r.ok,false);assert.equal(r.needsSetup,true);assert.match(r.error,/unavailable/);});
