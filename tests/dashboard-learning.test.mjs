import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeCard,schedule} from '../extension/core.js';
import {recordStudy} from '../extension/activity.js';
import {appendDemoCards} from '../extension/demo-cards.js';

const html=readFileSync(new URL('../extension/dashboard.html',import.meta.url),'utf8');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
// DOM double for the dashboard's actual event wiring and Chrome message flow.
// No browser rendering, native APIs or model execution are implied by this test.
function setup(initialCards){
 let stored=structuredClone(initialCards),dailyGoal=10;const messages=[],nodes={};
 class Node{
   constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.className='';this.style={};this.attrs={};this.dataset={};this.listeners={};this.value='';this.hidden=false;this.disabled=false;
     this.classList={add:c=>{this.className+=' '+c;},remove:c=>{this.className=this.className.split(' ').filter(x=>x!==c).join(' ');},toggle:(c,v)=>{if(v)this.classList.add(c);else this.classList.remove(c);}};
   }
   set textContent(v){this.own=String(v??'');this.children=[];}
   get textContent(){return (this.own||'')+this.children.map(c=>c.textContent).join('');}
   append(...nodes){this.children.push(...nodes);}
   replaceChildren(...nodes){this.own='';this.children=[...nodes];}
   setAttribute(key,value){this.attrs[key]=String(value);}
   getAttribute(key){return this.attrs[key]??null;}
   addEventListener(name,cb){(this.listeners[name]??=[]).push(cb);}
   focus(){document.activeElement=this;}
   emit(name,props={}){const e={target:this,preventDefault(){},...props};for(const cb of this.listeners[name]??[])cb(e);this['on'+name]?.(e);}
   click(){if(!this.disabled)this.emit('click');}
   querySelectorAll(sel){const match=n=>sel.startsWith('.')?n.className.split(' ').includes(sel.slice(1)):n.tagName===sel.toUpperCase();const results=[];for(const c of this.children){if(match(c))results.push(c);results.push(...c.querySelectorAll(sel));}return results;}
 }
 for(const m of html.matchAll(/<([a-z][a-z0-9]*)\b[^>]*\bid="([^"]+)"/gi))nodes[m[2]]=new Node(m[1]);
 nodes.filter.value='all';
 const navs=['home','vault','review','settings'].map(view=>{const n=new Node('button');n.className='nav';n.dataset.view=view;return n;});
 globalThis.document={activeElement:null,getElementById:id=>nodes[id],createElement:t=>new Node(t),querySelectorAll:sel=>sel==='.nav'?navs:[]};
 globalThis.window={scrollTo(){}};globalThis.location={hash:''};globalThis.history={replaceState(state,title,url){globalThis.location.hash=url;}};
 globalThis.confirm=()=>true;
 globalThis.chrome={
  storage:{local:{get:async()=>({dailyGoal,onlineEnabled:false}),set:async o=>{if(o.dailyGoal!==undefined)dailyGoal=o.dailyGoal;}},onChanged:{addListener(){}}},
  permissions:{contains:async()=>true},
  runtime:{sendMessage:async msg=>{
   messages.push(msg);
   if(msg.type==='get-cards')return {ok:true,data:structuredClone(stored)};
   if(msg.type==='add-demo-cards')return {ok:true,data:appendDemoCards(stored)};
   if(msg.type==='native-model-status'||msg.type==='sentence-model-status')return {ok:true,data:{ready:msg.type==='native-model-status'}};
   const i=stored.findIndex(c=>c.id===msg.id);
   if(i>=0&&msg.type==='review'){stored[i]=schedule(stored[i],msg.quality);return {ok:true,data:structuredClone(stored[i])};}
   if(i>=0&&msg.type==='practice-study'){stored[i]=recordStudy(stored[i]);return {ok:true,data:structuredClone(stored[i])};}
   throw Error('Unexpected message '+msg.type);
  }}
 };
 const area=nodes.reviewArea;
 const byText=(t,tag='button')=>{const n=area.querySelectorAll(tag).find(n=>n.textContent===t);assert.ok(n,'Missing '+t);return n;};
 const mode=name=>{const n=area.querySelectorAll('.mode-card').find(n=>n.querySelectorAll('strong')[0]?.textContent===name);assert.ok(n);n.click();};
 const select=(label,value)=>{const n=area.querySelectorAll('select').find(n=>n.getAttribute('aria-label')===label);assert.ok(n);n.value=value;n.emit('change');};
 const type=value=>{const form=area.querySelectorAll('form')[0],input=form.querySelectorAll('input')[0];input.value=value;form.emit('submit');};
 return {nodes,area,messages,byText,mode,select,type,cards:()=>stored,review:()=>navs[2].click(),navs};
}
test('dashboard: typing, missed retry, summary, goal, practice and flashcard fallback wiring',async()=>{
 const now=Date.now()-10000;
 const cards=[['curious','meraklı'],['truth','gerçek'],['hope','umut'],['brave','cesur']].map(([word,meaning],i)=>makeCard({word,meaning},now+i));
 const h=setup(cards);await import('../extension/dashboard.js?learning-ui');await tick();
 assert.equal(h.nodes.metricTotal.textContent,'4');
 h.review();h.mode('Yazarak öğren');h.byText('Çalışmaya başla').click();
 h.type('wrong');h.byText('Devam et').click();await tick();
 for(const word of ['truth','hope','brave']){h.type(word);h.byText('Hatırladım').click();await tick();}
 assert.match(h.area.textContent,/Yeniden deneme/);h.type('curious');h.byText('Hatırladım').click();await tick();
 assert.match(h.area.textContent,/Oturum tamamlandı/);assert.match(h.area.textContent,/%75/);
 assert.equal(h.messages.filter(m=>m.type==='review').length,4);assert.equal(h.cards()[0].reviews,1);assert.equal(h.cards()[0].lapses,1);assert.equal(h.cards()[0].repetitions,0);
 assert.equal(h.nodes.dailyDone.textContent,'4');assert.equal(h.nodes.weekChart.children.length,7);
 h.nodes.dailyGoal.value='4';h.nodes.dailyGoal.emit('change');await tick();assert.match(h.nodes.goalMessage.textContent,/tamamlandı/);
 h.byText('Yeni oturum').click();h.mode('Çoktan seçmeli');h.select('Kart grubu','all');h.byText('Çalışmaya başla').click();
 const prompt=h.area.querySelectorAll('.review-word')[0].textContent;const selected=h.cards().find(c=>c.word===prompt);
 h.byText(selected.meaning).click();h.byText('Hatırladım').click();await tick();assert.equal(h.messages.filter(m=>m.type==='practice-study').length,1);
 assert.equal(h.cards().find(c=>c.word===prompt).reviews,1);assert.equal(h.nodes.dailyDone.textContent,'4');
 h.byText('Oturumu bitir').click();h.byText('Yeni oturum').click();h.mode('Flashcard');h.byText('Çalışmaya başla').click();
 h.byText('Cevabı göster').click();assert.ok(h.byText('Bilemedim'));assert.ok(h.byText('Hatırladım'));
});
test('dashboard: small deck transparently falls back from multiple choice to flashcard',async()=>{
 const h=setup([makeCard({word:'curious',meaning:'meraklı'},Date.now()-10000)]);
 await import('../extension/dashboard.js?small-ui');await tick();h.review();h.mode('Çoktan seçmeli');h.byText('Çalışmaya başla').click();
 assert.match(h.area.textContent,/En az 4 farklı anlam/);h.byText('Cevabı göster').click();assert.ok(h.byText('Hatırladım'));
});

test('dashboard: direct vault link, live search empty state, reset filters, model setting status',async()=>{
 const h=setup([makeCard({word:'curious',meaning:'meraklı'},Date.now()-10000)]);
 globalThis.location.hash='#vault';
 await import('../extension/dashboard.js?polish-navigation');await tick();
 assert.equal(h.nodes.vault.hidden,false);assert.equal(h.nodes.home.hidden,true);
 assert.equal(h.nodes.vaultResults.textContent,'1 / 1 kart');
 h.nodes.search.value='nonexistent';h.nodes.search.emit('input');
 assert.equal(h.nodes.vaultResults.textContent,'0 / 1 kart');assert.match(h.nodes.vaultList.textContent,/Eşleşen kart yok/);
 assert.equal(h.nodes.clearFilters.hidden,false);h.nodes.clearFilters.click();assert.equal(h.nodes.vaultResults.textContent,'1 / 1 kart');assert.equal(h.nodes.clearFilters.hidden,true);
 h.navs[3].click();await tick();assert.equal(h.nodes.nativeStatus.textContent,'Kurulum kaydı var');assert.equal(h.nodes.sentenceStatus.textContent,'Kurulum gerekiyor');
 assert.equal(globalThis.location.hash,'#settings');
});
test('dashboard: empty homepage has no invented example card; hero routes to vault',async()=>{
 const h=setup([]);await import('../extension/dashboard.js?polish-empty');await tick();
 assert.equal(h.nodes.heroWord,undefined);assert.match(h.nodes.recent.textContent,/İlk kelimeni keşfet/);assert.equal(h.nodes.heroTitle.textContent,'İlk kelimeni keşfet.');
 h.nodes.heroReview.click();assert.equal(h.nodes.vault.hidden,false);assert.equal(h.nodes.home.hidden,true);
});
test('vault shows and searches verb forms; review reveals forms only after answering',async()=>{
 const forms={v1:'write',v2:'wrote',v3:'written',modal:false};
 const h=setup([makeCard({word:'written',meaning:'yazmak',verbForms:forms},Date.now()-10000)]);
 await import('../extension/dashboard.js?verbs');await tick();
 h.navs[1].click();assert.match(h.nodes.vaultList.textContent,/V1 write · V2 wrote · V3 written/);
 h.nodes.search.value='wrote';h.nodes.search.emit('input');assert.equal(h.nodes.vaultResults.textContent,'1 / 1 kart');
 h.review();h.mode('Flashcard');h.byText('Çalışmaya başla').click();
 assert.equal(h.area.querySelectorAll('.review-verbs').length,0);
 h.byText('Cevabı göster').click();assert.equal(h.area.querySelectorAll('.review-verbs').length,1);
 assert.match(h.area.querySelectorAll('.review-verbs')[0].textContent,/V1writeV2wroteV3written/);
});

test('dashboard: sample button fills the vault with labeled demo cards and reports actual additions',async()=>{
 const h=setup([]);await import('../extension/dashboard.js?demo-vault');await tick();
 h.navs[3].click();await tick();h.nodes.sampleBtn.click();await tick();
 assert.equal(h.nodes.metricTotal.textContent,'50');
 assert.equal(h.nodes.metricDue.textContent,'50');
 assert.match(h.nodes.toast.textContent,/50 örnek kart eklendi/);
 assert.equal(h.nodes.sampleBtn.disabled,false);
 h.nodes.sampleBtn.click();await tick();
 assert.match(h.nodes.toast.textContent,/tamamı zaten kasanda/);
 assert.equal(h.cards().length,50);
 h.navs[1].click();assert.match(h.nodes.vaultList.textContent,/Örnek kart/);
});
