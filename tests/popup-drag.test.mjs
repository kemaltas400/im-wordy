import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const source=readFileSync(new URL('../extension/content.js',import.meta.url),'utf8');
const settle=()=>new Promise(resolve=>setImmediate(resolve));

// Exercise the real content script with a small DOM and Chrome-message double.
// Pointer capture and layout dimensions are simulated; this is not a browser UI test.
function harness({pageImage=false,pageText=""}={}){
  const pending=[],observers=[],windowEvents={};
  let message,viewWidth=900,viewHeight=700,height=250,host;
  class Node{
    constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.style={};this.className='';this.listeners={};this.attrs={};this.captures=new Set();
      this.classList={add:c=>{this.className+=' '+c;},remove:c=>{this.className=this.className.split(' ').filter(x=>x!==c).join(' ');}};
    }
    get isConnected(){return this.tagName==='HTML'||!!this.parent?.isConnected;}
    append(...items){for(const n of items){n.parent=this;this.children.push(n);}}
    remove(){if(this.parent){this.parent.children=this.parent.children.filter(n=>n!==this);this.parent=null;}}
    replaceChildren(...items){for(const n of [...this.children])n.remove();this.append(...items);}
    attachShadow(){const shadow=new Node('shadow');shadow.parent=this;this.shadow=shadow;host=this;return shadow;}
    addEventListener(name,cb){(this.listeners[name]??=[]).push(cb);}
    setAttribute(k,v){this.attrs[k]=v;}
    getBoundingClientRect(){const left=parseFloat(this.style.left)||0,top=parseFloat(this.style.top)||0;return {left,top,width:Math.min(350,viewWidth-24),height:Math.min(height,viewHeight-24)};}
    querySelector(sel){for(const n of this.children){if(sel.startsWith('.')&&n.className.split(' ').includes(sel.slice(1)))return n;const inner=n.querySelector(sel);if(inner)return inner;}return null;}
    closest(sel){return this.tagName===sel.toUpperCase()?this:this.parent?.closest(sel)??null;}
    setPointerCapture(id){this.captures.add(id);}
    hasPointerCapture(id){return this.captures.has(id);}
    releasePointerCapture(id){this.captures.delete(id);}
    focus(){}
    select(){}
    emit(name,props={}){const e={pointerId:1,isPrimary:true,button:0,clientX:0,clientY:0,target:this,preventDefault(){this.prevented=true;},stopPropagation(){},...props};for(const cb of this.listeners[name]??[])cb(e);return e;}
  }
  const html=new Node('html');
  const window={getSelection:()=>({toString:()=>'',rangeCount:0,removeAllRanges(){}}),addEventListener:(name,cb)=>{windowEvents[name]=cb;}};
  const box={left:10,top:20,right:150,bottom:60,width:140,height:40};
  const textParent={tagName:'SPAN',innerText:pageText,closest:()=>null,getBoundingClientRect:()=>box};
  const picture={tagName:'IMG',getBoundingClientRect:()=>({left:0,top:0,right:900,bottom:700,width:900,height:700})};
  const textNode={parentElement:textParent,nodeValue:pageText};
  const document={documentElement:html,createElement:t=>new Node(t),addEventListener(){},
    createTreeWalker:()=>{let used=false;return {nextNode:()=>{if(used||!pageText)return null;used=true;return textNode;}};},
    createRange:()=>({selectNodeContents(){},setStart(){},setEnd(){},getClientRects:()=>[box]}),
    elementFromPoint:()=>textParent,
    elementsFromPoint:()=>pageImage?[textParent,picture]:pageText?[textParent]:[]};
  const chrome={runtime:{onMessage:{addListener:fn=>{message=fn;}},sendMessage:req=>new Promise(resolve=>pending.push({req,resolve}))}};
  class ResizeObserver{constructor(fn){this.fn=fn;observers.push(this);}observe(){this.active=true;}disconnect(){this.active=false;}}
  const context={window,document,chrome,ResizeObserver,getComputedStyle:()=>({visibility:'visible',display:'block',opacity:'1',backgroundImage:'none'}),NodeFilter:{SHOW_TEXT:4},requestAnimationFrame:fn=>setImmediate(fn),
    get innerWidth(){return viewWidth;},get innerHeight(){return viewHeight;}};
  vm.runInNewContext(source,context);
  const find=sel=>host.shadow.querySelector(sel);
  const respond=(type,data)=>{const i=pending.findIndex(x=>x.req.type===type);assert.ok(i>=0,'Expected '+type);pending.splice(i,1)[0].resolve({ok:true,data});};
  return {activate:(selection='different')=>message({type:'activate',selection}),progress:percent=>message({type:'ocr-progress',percent}),
    find,respond,html,connected:()=>host.isConnected,
    resize:(w,h,newHeight=height)=>{viewWidth=w;viewHeight=h;height=newHeight;windowEvents.resize();for(const observer of observers)if(observer.active)observer.fn();},
    contentResize:newHeight=>{height=newHeight;for(const observer of observers)if(observer.active)observer.fn();},
    drag(x,y){const p=find('.panel'),top=find('.top'),r=p.getBoundingClientRect();top.emit('pointerdown',{clientX:r.left+20,clientY:r.top+15});top.emit('pointermove',{clientX:x+20,clientY:y+15});top.emit('pointerup');return p;},
    pos:()=>{const p=find('.panel');return [parseFloat(p.style.left),parseFloat(p.style.top)];}};
}
const translated={kind:'text',word:'different people',meaning:'farklı insanlar',source:'Chrome Translator API'};

test('header drag moves the popup, not the text body; release ends drag',()=>{
  const h=harness();h.activate();
  assert.deepEqual(h.pos(),[538,16]);
  h.drag(110,140);assert.deepEqual(h.pos(),[110,140]);
  h.find('.top').emit('pointermove',{clientX:500,clientY:400});
  h.find('.panel-body').emit('pointerdown');h.find('.panel-body').emit('pointermove',{clientX:300,clientY:400});
  assert.deepEqual(h.pos(),[110,140]);
});
test('loading to translation preserves placement and an in-progress drag',async()=>{
  const h=harness();h.activate('different people');
  const panel=h.find('.panel'),top=h.find('.top');
  top.emit('pointerdown',{clientX:558,clientY:31});
  top.emit('pointermove',{clientX:120,clientY:115});
  assert.deepEqual(h.pos(),[100,100]);assert.ok(top.hasPointerCapture(1));
  h.respond('lookup',translated);await settle();
  assert.equal(h.find('.panel'),panel);assert.equal(h.find('.top'),top);assert.deepEqual(h.pos(),[100,100]);
  assert.equal(h.find('.text-meaning').textContent,'farklı insanlar');
  top.emit('pointermove',{clientX:150,clientY:155});assert.deepEqual(h.pos(),[130,140]);
  top.emit('pointerup');assert.equal(top.hasPointerCapture(1),false);
});
test('clamps drag to each viewport edge and readjusts on resize and content growth',()=>{
  const h=harness();h.activate();
  h.drag(-900,-900);assert.deepEqual(h.pos(),[12,12]);
  h.drag(9999,9999);assert.deepEqual(h.pos(),[538,438]);
  h.contentResize(520);assert.deepEqual(h.pos(),[538,168]);
  h.resize(500,400);assert.deepEqual(h.pos(),[138,12]);
});
test('close button is not a drag handle; fresh activation restores anchor position',()=>{
  const h=harness();h.activate();h.drag(40,50);
  const top=h.find('.top'),close=h.find('.close');
  const e=top.emit('pointerdown',{target:close,clientX:75,clientY:80});
  assert.equal(e.prevented,undefined);
  top.emit('pointermove',{clientX:300,clientY:100});assert.deepEqual(h.pos(),[40,50]);
  close.emit('click');assert.equal(h.connected(),false);
  h.activate();assert.deepEqual(h.pos(),[538,16]);
});
test('non-primary buttons, other pointers and cancel cannot continue a drag',()=>{
  const h=harness();h.activate();const top=h.find('.top');
  top.emit('pointerdown',{button:2});top.emit('pointermove',{clientX:200,clientY:200});assert.deepEqual(h.pos(),[538,16]);
  top.emit('pointerdown',{clientX:558,clientY:31});
  top.emit('pointermove',{pointerId:2,clientX:100,clientY:200});assert.deepEqual(h.pos(),[538,16]);
  top.emit('pointercancel');top.emit('pointermove',{clientX:200,clientY:200});assert.deepEqual(h.pos(),[538,16]);
});
test('OCR progress refresh, OCR result and translation preserve dragged position',async()=>{
  const h=harness();h.activate('');
  const shade=h.find('.shade');
  shade.emit('pointerdown',{clientX:10,clientY:20});
  shade.emit('pointerup',{clientX:120,clientY:70});
  await settle();await settle();h.progress(20);
  const top=h.find('.top');h.drag(70,150);
  h.progress(70);assert.equal(h.find('.top'),top);assert.deepEqual(h.pos(),[70,150]);
  h.respond('capture',{text:'different people',confidence:95});await settle();
  assert.equal(h.find('.top'),top);assert.deepEqual(h.pos(),[70,150]);
  h.respond('lookup',translated);await settle();
  assert.equal(h.find('.text-meaning').textContent,'farklı insanlar');assert.deepEqual(h.pos(),[70,150]);
  const score=h.find('.meta');assert.equal(score.textContent,'Güven skoru: %95');
  assert.match(score.title,/çeviri doğruluğunu ölçmez/);
  assert.match(score.attrs['aria-label'],/Görseldeki metnin okunma güvenini/);
});
test('word card editing preserves position and close remains functional',async()=>{
  const h=harness();h.activate('different');h.drag(80,110);
  h.respond('lookup',{kind:'word',word:'different',meaning:'farklı',source:'Chrome Translator API'});
  await settle();h.respond('save-card',{card:{id:'123'},duplicate:false});await settle();
  const top=h.find('.top'),actions=h.find('.inline');
  actions.children[0].emit('click');
  assert.equal(h.find('.top'),top);assert.deepEqual(h.pos(),[80,110]);assert.equal(h.find('.field').value,'different');
  h.find('.close').emit('click');assert.equal(h.connected(),false);
});

test('direct text translation does not display an invented confidence score',async()=>{
  const h=harness();h.activate('different people');
  h.respond('lookup',translated);await settle();
  assert.equal(h.find('.meta').textContent,translated.source);
  assert.ok(!h.find('.panel-body').children.some(n=>n.textContent?.includes('Güven skoru')));
});
test('sentence shows full translation and only noun chips, no grammar or all-words switch',async()=>{
 const h=harness();const word='I have a pencil.';
 h.activate(word);
 h.respond('lookup',{kind:'text',word,meaning:'Bir kalemim var.',source:'Chrome Translator API',sentenceHint:true});await settle();
 assert.equal(h.find('.text-meaning').textContent,'Bir kalemim var.');
 assert.equal(h.find('.sentence-lab').hidden,false);
 h.respond('analyze-sentence',{isSentence:true,mode:'ai',vocabulary:[{text:'pencil',kind:'noun',gloss:'writing instrument'}]});await settle();
 assert.equal(h.find('.sentence-role'),null);assert.equal(h.find('.parts-toggle'),null);assert.equal(h.find('.term-more'),null);
 assert.equal(h.find('.sentence-chips').children.length,1);
 const chip=h.find('.term-chip');assert.equal(chip.children[0].textContent,'pencil');assert.equal(chip.children[2].textContent,'+');
 h.respond('preview-sentence-word',{word:'pencil',meaning:'kalem'});await settle();assert.equal(chip.children[1].textContent,'kalem');chip.emit('click');
 assert.equal(chip.disabled,true);
 h.respond('save-sentence-word',{duplicate:false,card:{word:'pencil',meaning:'kalem'}});await settle();
 assert.equal(chip.children[2].textContent,'✓');assert.equal(chip.children[1].textContent,'kalem');assert.match(h.find('.sentence-feedback').textContent,/Kasaya eklendi/);
});
test('noun phrase does not display sentence-only suggestions',async()=>{
 const h=harness();h.activate('million people');h.respond('lookup',{...translated,word:'million people',canSave:true});await settle();
 h.respond('analyze-sentence',{isSentence:false,mode:'ai',vocabulary:[]});await settle();
 assert.equal(h.find('.sentence-lab').hidden,true);assert.equal(h.find('.term-chip'),null);
});
test('AI unavailable shows setup but no indiscriminate word list',async()=>{
 const h=harness();h.activate('I have a pencil.');
 h.respond('lookup',{kind:'text',word:'I have a pencil.',meaning:'Bir kalemim var.',source:'Chrome Translator API',sentenceHint:true});await settle();
 h.respond('analyze-sentence',{isSentence:true,mode:'unavailable',vocabulary:[],needsSetup:true});await settle();
 assert.equal(h.find('.term-chip'),null);
 assert.ok(h.find('.sentence-lab').children.some(n=>n.textContent==='AI kelime modelini hazırla'));
});
test('AI returns no noun: translation stays and empty suggestions disappear',async()=>{
 const h=harness();h.activate('I am tired.');
 h.respond('lookup',{kind:'text',word:'I am tired.',meaning:'Yorgunum.',source:'Chrome Translator API',sentenceHint:true});await settle();
 h.respond('analyze-sentence',{isSentence:true,mode:'ai',vocabulary:[]});await settle();
 assert.equal(h.find('.sentence-lab').hidden,true);assert.equal(h.find('.text-meaning').textContent,'Yorgunum.');
});

test('compact word result retains provider, native setup action and essential card controls',async()=>{
 const h=harness();h.activate('changed');
 h.respond('lookup',{kind:'word',word:'changed',meaning:'değiştirildi',source:'MyMemory · Yedek çeviri',nativeNeedsSetup:true,notice:'Otomatik çeviri; bağlama göre değişebilir.'});
 await settle();h.respond('save-card',{card:{id:'123'},duplicate:false});await settle();
 assert.equal(h.find('.source-meta').textContent,'MyMemory · Yedek çeviri');
 assert.match(h.find('.source-meta').title,/bağlama göre/);
 assert.equal(h.find('.setup-line').children[0].textContent,'Chrome modeli hazır değil');
 assert.deepEqual(h.find('.inline').children.map(n=>n.textContent),['Düzenle','Kelime kasam']);
 assert.equal(h.find('.aux-actions').children[0].textContent,'Kaydı geri al');
 h.find('.setup-line').children[1].emit('click');
 h.respond('open-translator-setup',{});await settle();assert.equal(h.connected(),false);
});
test('compact undo action still removes the newly saved card',async()=>{
 const h=harness();h.activate('changed');
 h.respond('lookup',{kind:'word',word:'changed',meaning:'değiştirildi',source:'Chrome Translator API'});
 await settle();h.respond('save-card',{card:{id:'123'},duplicate:false});await settle();
 h.find('.aux-actions').children[0].emit('click');h.respond('delete-card',{});await settle();
 assert.equal(h.connected(),false);
});

test('image under text layer goes straight to OCR, not the partial web text',async()=>{
 const h=harness({pageImage:true,pageText:'partial'});
 h.activate('');const shade=h.find('.shade');
 shade.emit('pointerdown',{clientX:5,clientY:10});shade.emit('pointerup',{clientX:160,clientY:70});
 await settle();await settle();
 h.respond('capture',{text:'I have a pencil.',confidence:91,method:'ocr'});await settle();
 h.respond('lookup',{kind:'text',word:'I have a pencil.',meaning:'Bir kalemim var.',source:'Chrome Translator API',sentenceHint:true});await settle();
 assert.equal(h.find('.source-text').textContent,'I have a pencil.');
});
test('web text remains fast and user can force raster OCR on the same region',async()=>{
 const h=harness({pageText:'different people'});
 h.activate('');const shade=h.find('.shade');
 shade.emit('pointerdown',{clientX:5,clientY:10});shade.emit('pointerup',{clientX:160,clientY:70});
 await settle();await settle();h.respond('lookup',translated);await settle();
 assert.equal(h.find('.meta').textContent,'Web metni');
 const retry=h.find('.aux-actions').children.find(n=>n.textContent==='Görselden tekrar oku');assert.ok(retry);retry.emit('click');
 await settle();await settle();h.respond('capture',{text:'different people',confidence:90,method:'ocr'});await settle();
 h.respond('lookup',translated);await settle();assert.equal(h.find('.meta').textContent,'Güven skoru: %90');
});
test('suspected missing OCR lines open correction instead of silently translating',async()=>{
 const h=harness();h.activate('');const shade=h.find('.shade');
 shade.emit('pointerdown',{clientX:5,clientY:10});shade.emit('pointerup',{clientX:160,clientY:70});
 await settle();await settle();h.respond('capture',{text:'MAGICIANS KEEP',confidence:95,reviewRecommended:true,method:'ocr'});await settle();
 assert.equal(h.find('.field').value,'MAGICIANS KEEP');assert.match(h.find('.hint').textContent,/eksik okunmuş/);
});
test('standalone verb forms are available in collapsed disclosure',async()=>{
 const h=harness();h.activate('went');
 const forms={v1:'go',v2:'went',v3:'gone',modal:false};
 h.respond('lookup',{kind:'word',word:'went',meaning:'gitti',source:'Chrome Translator API',verbForms:forms});await settle();
 h.respond('save-card',{card:{id:'1',verbForms:forms},duplicate:false});await settle();
 assert.equal(h.find('.verb-block').hidden,true);h.find('.forms-disclosure').emit('click');assert.equal(h.find('.verb-block').hidden,false);
 const grid=h.find('.verb-grid');assert.equal(grid.children.length,3);
 assert.deepEqual(grid.children.map(c=>c.children[1].textContent),['go','went','gone']);
});
test('sentence shows meanings by default and only verbs in a separate forms tab',async()=>{
 const h=harness();const word='I have a pencil.';h.activate(word);
 h.respond('lookup',{kind:'text',word,meaning:'Bir kalemim var.',source:'Chrome Translator API',sentenceHint:true});await settle();
 h.respond('analyze-sentence',{isSentence:true,mode:'ai',vocabulary:[{text:'have',kind:'verb',gloss:'',verbForms:{v1:'have',v2:'had',v3:'had',modal:false}},{text:'pencil',kind:'noun',gloss:''}]});await settle();
 assert.equal(h.find('.sentence-chips').children.length,2);
 assert.equal(h.find('.sentence-forms').hidden,true);
 h.respond('preview-sentence-word',{word:'have',meaning:'sahip olmak'});h.respond('preview-sentence-word',{word:'pencil',meaning:'kalem'});await settle();
 const rows=h.find('.sentence-chips').children;
 assert.deepEqual(rows.map(c=>c.children[1].textContent),['sahip olmak','kalem']);
 const tabs=h.find('.suggestion-tabs');tabs.children[1].emit('click');
 assert.equal(h.find('.sentence-forms').hidden,false);assert.equal(h.find('.sentence-chips').hidden,true);
 assert.equal(h.find('.sentence-forms').children.length,1);
 assert.deepEqual(h.find('.verb-grid').children.map(c=>c.children[1].textContent),['have','had','had']);
 tabs.children[0].emit('click');assert.equal(h.find('.sentence-forms').hidden,true);
 const chip=h.find('.term-chip');assert.equal(chip.children[0].textContent,'have');chip.emit('click');
 h.respond('save-sentence-word',{duplicate:false,card:{word:'have',meaning:'sahip olmak',verbForms:{v1:'have',v2:'had',v3:'had',modal:false}}});await settle();
 assert.equal(chip.children[2].textContent,'✓');
});
test('low-confidence OCR suggestion never replaces original until user applies it',async()=>{
 const h=harness();h.activate('');const shade=h.find('.shade');
 shade.emit('pointerdown',{clientX:5,clientY:10});shade.emit('pointerup',{clientX:160,clientY:70});
 await settle();await settle();h.respond('capture',{text:"IT'LL HANDLE --",confidence:27,alternatives:[{text:"I'LL HANDLE --",confidence:24}],method:'ocr'});await settle();
 assert.equal(h.find('.field').value,"IT'LL HANDLE --");
 h.respond('suggest-ocr-correction',{ok:true,suggestion:"I'LL HANDLE --",basis:'alternate'});await settle();
 assert.equal(h.find('.field').value,"IT'LL HANDLE --");
 assert.equal(h.find('.ocr-candidate').textContent,"I'LL HANDLE --");
 h.find('.ocr-suggestion').children[2].emit('click');assert.equal(h.find('.field').value,"I'LL HANDLE --");
 const translate=h.find('.panel-body').children.find(n=>n.textContent==='Çevir');translate.emit('click');
 h.respond('lookup',{kind:'text',word:"I'LL HANDLE --",meaning:'Halledeceğim --',source:'Chrome Translator API',sentenceHint:true});await settle();
 assert.equal(h.find('.source-text').textContent,"I'LL HANDLE --");
 assert.equal(h.find('.meta').textContent,'Güven skoru: %27');
});
