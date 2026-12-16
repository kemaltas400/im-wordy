import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeCard} from '../extension/core.js';
const html=readFileSync(new URL('../extension/popup.html',import.meta.url),'utf8');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function harness({native=true,sentence=false,captureFails=false}={}){
 const nodes={},messages=[];let closes=0;
 class MockNode{constructor(){this.hidden=true;this.disabled=false;this.listeners={};this.textContent='';this.className='';}addEventListener(name,fn){this.listeners[name]=fn;}click(){if(!this.disabled)this.listeners.click?.();}}
 for(const m of html.matchAll(/\bid="([^"]+)"/g))nodes[m[1]]=new MockNode();
 globalThis.document={getElementById:id=>nodes[id]};
 globalThis.window={close(){closes++;}};
 globalThis.chrome={runtime:{sendMessage:async msg=>{
   messages.push(msg);
   switch(msg.type){
    case 'get-cards':return {ok:true,data:[makeCard({word:'curious',meaning:'meraklı'},Date.now()-1000)]};
    case 'native-model-status':return {ok:true,data:{ready:native}};
    case 'sentence-model-status':return {ok:true,data:{ready:sentence}};
    case 'activate-tab':return captureFails?{ok:false,error:'restricted page'}:{ok:true};
    default:return {ok:true,data:{}};
   }
 } }};
 return {nodes,messages,closes:()=>closes};
}
test('toolbar: real card counts, independent model indicators and direct navigation',async()=>{
 const h=harness();await import('../extension/popup.js?polish');await tick();
 assert.equal(h.nodes.total.textContent,1);assert.equal(h.nodes.due.textContent,1);
 assert.equal(h.nodes.nativeLabel.textContent,'Kuruldu');assert.equal(h.nodes.sentenceLabel.textContent,'Hazırla →');
 for(const id of ['dashboardBtn','reviewBtn','settingsBtn','nativeBtn','sentenceBtn']){h.nodes[id].click();await tick();}
 assert.deepEqual(h.messages.slice(-5),[{type:'open-dashboard',view:'vault'},{type:'open-dashboard',view:'review'},{type:'open-dashboard',view:'settings'},{type:'open-translator-setup'},{type:'open-sentence-setup'}]);assert.equal(h.closes(),5);
});
test('toolbar: failed capture is visible and does not close popup; user can retry',async()=>{
 const h=harness({captureFails:true});await import('../extension/popup.js?failure');await tick();
 h.nodes.captureBtn.click();await tick();
 assert.match(h.nodes.error.textContent,/Bu sayfada seçim yapılamıyor/);assert.equal(h.nodes.error.hidden,false);assert.equal(h.nodes.captureBtn.disabled,false);assert.equal(h.closes(),0);
});

test('toolbar has an explicit intrinsic width and no large promotional area',()=>{
 const css=readFileSync(new URL('../extension/style.css',import.meta.url),'utf8');
 assert.match(html,/<html[^>]*class="toolbar-page"/);
 assert.match(css,/html\.toolbar-page\s*\{[^}]*width:\s*320px;[^}]*min-width:\s*320px;[^}]*max-width:\s*none/);
 assert.match(css,/body\.popup\s*\{[^}]*width:\s*320px;[^}]*min-width:\s*320px;[^}]*max-width:\s*none/);
 assert.doesNotMatch(html,/class="popup-capture"/);
});
