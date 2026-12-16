import {makeCard,uniqueMatch,schedule,safeInput,normalize} from './core.js';
import {recordStudy} from './activity.js';
import {cleanText,classify,offlineLookup,splitText,MAX_TEXT} from './translation.js';
import {recognizeScreenshot} from './ocr-service.js';
import {translateWithChrome,analyzeWithChrome,correctWithChrome} from './native-bridge.js';
import {MAX_ANALYSIS,isMultiword,fallbackAnalysis,vocabularySpan,VERB_KINDS,likelySentence,parseAnalysis} from './sentence-analysis.js';
import {knownVerbForms,resolveVerbForms,sanitizeVerbForms} from './verb-forms.js';
import {correctionInput,parseCorrection} from './ocr-correction.js';
import {appendDemoCards} from './demo-cards.js';
const get = async () => (await chrome.storage.local.get('cards')).cards || [];
let queue=Promise.resolve();
function mutate(fn){const task=queue.then(async()=>{const cards=await get();const result=fn(cards);await chrome.storage.local.set({cards});return result;});queue=task.catch(()=>{});return task;}
const translationOrigins=['https://api.mymemory.translated.net/*'];
const dictionaryOrigins=['https://api.dictionaryapi.dev/*'];
const decode = s => String(s||'').replace(/&(?:amp|quot|apos|lt|gt|#39|#x27);/g,x=>({'&amp;':'&','&quot;':'"','&apos;':"'",'&lt;':'<','&gt;':'>','&#39;':"'",'&#x27;':"'"})[x]||x);
async function request(url,timeout=10000) {const r=await fetch(url,{signal:AbortSignal.timeout(timeout)});if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}
async function lookupBase(word,context='',nativeText=''){
  word=cleanText(word);
  if(!word||!/[a-z]/i.test(word))throw Error('Çevirmek için İngilizce metin gir.');
  if(word.length>MAX_TEXT)throw Error('Bir seferde en fazla '+MAX_TEXT+' karakter seçebilirsin. Metni birkaç parçaya ayır.');
  const classification={...classify(word),sentenceHint:likelySentence(word)},local=offlineLookup(word,classification);
  // The Chrome on-device model is the primary translation provider, even
  // when the same word is present in our hand-curated fallback dictionary.
  const native=await translateWithChrome(nativeText||word);
  if(native.ok)return {word,meaning:native.meaning,example:classification.kind==='word'?safeInput(local?.example||context):'',source:'Chrome Translator API · Cihaz içi',...classification,nativeMode:native.mode};
  const fallbackMeta={nativeNeedsSetup:!!native.needsSetup,nativeNotice:native.error||'Chrome modeli kullanılamadı.'};
  if(local)return {...local,...fallbackMeta};
  if(classification.kind==='word'){
    // Reuse a single previously saved meaning, even when offline.
    const key=normalize(word).replace(/^[^a-z]+|[^a-z]+$/g,'');
    const saved=(await get()).filter(c=>normalize(c.word).replace(/^[^a-z]+|[^a-z]+$/g,'')===key);
    if(saved.length===1)return {word,meaning:saved[0].meaning,example:saved[0].example,source:'Kelime kasan',...classification,...fallbackMeta};
  }
  const settings=await chrome.storage.local.get('onlineEnabled');
  // Translation is the primary action: default to online for unknown entries,
  // but respect a deliberate offline-only preference and Chrome host access.
  const allowed=await chrome.permissions.contains({origins:translationOrigins});
  const enabled=settings.onlineEnabled!==false&&allowed;
  if(!enabled)return {word,meaning:'',example:'',source:'Yerel sözlük',...classification,...fallbackMeta,onlineNeeded:true,notice:allowed?'Çevrimiçi çeviri ayarlardan kapatılmış. Bu metin için çevrimiçi çeviriyi açabilirsin.':'Çeviri hizmetinin alan adı izni eksik. Chrome eklenti ayrıntılarındaki site erişimini kontrol et.'};
  const parts=splitText(word);
  const translatePart=async part=>{
    const url=new URL('https://api.mymemory.translated.net/get');url.search=new URLSearchParams({q:part,langpair:'en|tr'});
    const data=await request(url);
    const result=cleanText(decode(data?.responseData?.translatedText));
    if(Number(data?.responseStatus)!==200||!result||/^MYMEMORY WARNING/i.test(result))throw Error('Çeviri hizmeti sonuç döndürmedi veya kota sınırına ulaştı. Biraz sonra tekrar dene.');
    return result;
  };
  const dictAllowed=classification.kind==='word'&&await chrome.permissions.contains({origins:dictionaryOrigins});
  const dictPromise=dictAllowed?request('https://api.dictionaryapi.dev/api/v2/entries/en/'+encodeURIComponent(word.toLowerCase().replace(/^[^a-z]+|[^a-z]+$/gi,'')),3500).catch(()=>null):Promise.resolve(null);
  try{
    const translated=[];
    for(let i=0;i<parts.length;i+=3)translated.push(...await Promise.all(parts.slice(i,i+3).map(translatePart)));
    const meaning=translated.join(' ');
    const dict=await dictPromise;
    const example=classification.kind==='word'&&Array.isArray(dict)?dict.flatMap(x=>x.meanings||[]).flatMap(x=>x.definitions||[]).find(x=>x.example)?.example||'':'';
    return {word,meaning,example:classification.kind==='word'?safeInput(example||context):'',source:'MyMemory · Yedek çeviri',...classification,...fallbackMeta,notice:'Otomatik çeviri; bağlama göre değişebilir.'};
  }catch(e){return {word,meaning:'',example:'',source:'Çevrimiçi çeviri',...classification,...fallbackMeta,onlineError:true,notice:e?.message||'Çeviri hizmetine ulaşılamadı.'};}
}
async function lookup(word,context='',nativeText=''){
 const data=await lookupBase(word,context,nativeText);
 // For an isolated homograph, label the forms conditional ("as a verb").
 // Do not delay translation or guess an unseen irregular verb.
 const verbForms=data.kind==='word'||data.canSave&&!data.sentenceHint?knownVerbForms(data.word):null;
 return verbForms?{...data,verbForms}:data;
}
function withForms(existing,forms){
 if(forms&&!existing.verbForms)existing.verbForms=forms;
 return existing;
}
async function analyzeSentence(text){
  text=cleanText(text);
  if(!isMultiword(text))return {isSentence:false,vocabulary:[],mode:'none'};
  if(text.length>MAX_ANALYSIS)return fallbackAnalysis(text,'AI analizi için daha kısa bir cümle seç (en fazla '+MAX_ANALYSIS+' karakter).');
  const result=await analyzeWithChrome(text);
  if(!result.ok)return {...fallbackAnalysis(text,result.error),needsSetup:result.needsSetup};
  return {...parseAnalysis(JSON.stringify(result),text),mode:result.mode,documentMode:result.documentMode};
}
// Translation previews are ephemeral, bounded and reused by explicit save.
// No card is written while merely showing a meaning.
const previewCache=new Map();
async function resolveSentenceTerm({text,term,kind,gloss,verbForms}){
  text=cleanText(text);
  const word=vocabularySpan(text,term,kind);
  if(!isMultiword(text)||!word||text.length>MAX_ANALYSIS)throw Error('Cümleden önerilen bir isim veya fiil seç.');
  const forms=VERB_KINDS.includes(kind)?resolveVerbForms(word,{lemma:verbForms?.v1,past:verbForms?.v2,participle:verbForms?.v3,kind,modal:verbForms?.modal}):null;
  const contextual=safeInput(gloss);
  const target=forms&&!forms.modal&&!/n['’]t$/i.test(word)?forms.v1:word;
  const usedGloss=!!contextual&&normalize(contextual)!==normalize(word);
  const cacheKey=JSON.stringify([text,word,kind,contextual,forms]);
  const cached=previewCache.get(cacheKey),now=Date.now();
  if(cached&&now-cached.time<120000)return cached.promise;
  const work=(async()=>{
    let viaGloss=usedGloss;
    // Use the same translation path for preview and save, with the verb's
    // base form and contextual synonym (if needed). No full page is sent.
    const inf=(word)=>forms&&!forms.modal&&['verb','verb_phrase'].includes(kind)&&!/n['’]t$/i.test(term)&&!/^to\s/i.test(word)?'to '+word:'';
    let data=await lookup(contextual||target,text,inf(contextual||target));
    if(!data.meaning&&viaGloss){data=await lookup(target,text,inf(target));viaGloss=false;}
    if(!data.meaning&&target!==word)data=await lookup(word,text);
    if(!data.meaning)throw Error(data.notice||'Kelimenin anlamı bulunamadı; daha sonra yeniden dene.');
    if(data.meaning.length>180)throw Error('Anlam çok uzun; daha kısa bir kelime seç.');
    return {text,word,meaning:data.meaning,forms,source:viaGloss?'Gemini Nano · Bağlam / '+data.source:data.source};
  })();
  previewCache.set(cacheKey,{time:now,promise:work});
  if(previewCache.size>128)previewCache.delete(previewCache.keys().next().value);
  try{return await work;}catch(e){if(previewCache.get(cacheKey)?.promise===work)previewCache.delete(cacheKey);throw e;}
}
async function sentencePreview(input){
  const r=await resolveSentenceTerm(input);
  return {word:r.word,meaning:r.meaning,verbForms:r.forms,source:r.source};
}
async function sentenceCard(input){
  const {text,word,meaning,forms,source}=await resolveSentenceTerm(input),confidence=input.confidence;
  return mutate(cards=>{
    const existing=uniqueMatch(cards,word,meaning);
    if(existing)return {card:withForms(existing,forms),duplicate:true};
    const begin=Math.max(0,text.toLowerCase().indexOf(word.toLowerCase())-80);
    const example=text.length<=180?text:text.slice(begin,begin+180);
    const card=makeCard({word,meaning,example,source,confidence,verbForms:forms});
    cards.push(card);return {card,duplicate:false};
  });
}
async function suggestOcrCorrection({text,alternatives}){
 const input=correctionInput(text,alternatives);
 const result=await correctWithChrome(input.original,input.readings);
 if(!result.ok)return result;
 return {ok:true,...parseCorrection(JSON.stringify(result),input)};
}
async function capture(sender,rect){
  const tab=sender.tab;if(!tab?.id)throw Error('Etkin sekme yok.');
  if(![rect.x,rect.y,rect.w,rect.h,rect.vw,rect.vh].every(Number.isFinite)||rect.w<4||rect.h<4||rect.vw<=0||rect.vh<=0)throw Error('Geçersiz ekran seçimi.');
  const active=(await chrome.tabs.query({active:true,windowId:tab.windowId}))[0];
  if(active?.id!==tab.id)throw Error('Sekme değişti; yeniden seç.');
  const screenshot=await chrome.tabs.captureVisibleTab(tab.windowId,{format:'png'});
  const stillActive=(await chrome.tabs.query({active:true,windowId:tab.windowId}))[0];
  if(stillActive?.id!==tab.id)throw Error('Sekme değişti; yeniden seç.');
  const progress=(label,percent)=>chrome.tabs.sendMessage(tab.id,{type:'ocr-progress',label,percent}).catch(()=>{});
  let watchdog;
  return Promise.race([
    recognizeScreenshot(screenshot,rect,progress),
    new Promise((_,reject)=>{watchdog=setTimeout(()=>reject(Error('OCR işlemi zaman aşımına uğradı; daha küçük bir bölge seç.')),35000);})
  ]).finally(()=>clearTimeout(watchdog));
}
async function activate(tab,selection){
  if(!tab?.id)throw Error('Etkin sekme bulunamadı.');
  await chrome.scripting.executeScript({target:{tabId:tab.id},files:['content.js']});
  await chrome.tabs.sendMessage(tab.id,{type:'activate',selection});
}
chrome.commands.onCommand.addListener(async(command,tab)=>{
  if(command!=='capture-word')return;
  try {await activate(tab||(await chrome.tabs.query({active:true,currentWindow:true}))[0]);}
  catch {if(tab?.id){await chrome.action.setBadgeText({tabId:tab.id,text:'!'});await chrome.action.setBadgeBackgroundColor({tabId:tab.id,color:'#b04c3b'});}}
});
chrome.runtime.onInstalled.addListener(details=>{
  chrome.contextMenus.removeAll(()=>chrome.contextMenus.create({id:'imwordy-select',title:'I\'m Wordy ile çevir',contexts:['selection']}));
  // Fresh presentation installs start with real, due sample cards. Updates
  // never add data silently to an existing (even deliberately empty) vault.
  if(details?.reason==='install')mutate(cards=>cards.length?null:appendDemoCards(cards)).catch(e=>console.error('Örnek kartlar yüklenemedi:',e));
});
chrome.contextMenus.onClicked.addListener((info,tab)=>{if(info.menuItemId==='imwordy-select')activate(tab,info.selectionText).catch(()=>{});});
chrome.runtime.onMessage.addListener((msg,sender,sendResponse)=>{
  if(!msg.type||msg.target)return;
  (async()=>{
    switch(msg.type){
      case 'activate-tab': return activate((await chrome.tabs.query({active:true,currentWindow:true}))[0]);
      case 'capture': return capture(sender,msg.rect);
      case 'suggest-ocr-correction': return suggestOcrCorrection(msg);
      case 'lookup': return lookup(msg.word,safeInput(msg.context));
      case 'open-translator-setup': return chrome.tabs.create({url:chrome.runtime.getURL('translator-setup.html')});
      case 'analyze-sentence': return analyzeSentence(msg.text);
      case 'preview-sentence-word': return sentencePreview(msg);
      case 'save-sentence-word': return sentenceCard(msg);
      case 'open-sentence-setup': return chrome.tabs.create({url:chrome.runtime.getURL('sentence-setup.html')});
      case 'test-sentence-model': return analyzeWithChrome('I have a pencil.',{force:true});
      case 'test-native': return translateWithChrome('Learning a new language takes practice.',{force:true});
      case 'native-model-status': return {ready:(await chrome.storage.local.get('chromeModelReady')).chromeModelReady===true};
      case 'sentence-model-status': return {ready:(await chrome.storage.local.get('chromeSentenceReady')).chromeSentenceReady===true};
      case 'enable-online':
        if(!await chrome.permissions.contains({origins:translationOrigins}))throw Error('Çeviri izni eksik. Chrome eklenti ayrıntılarında site erişimini kontrol et.');
        await chrome.storage.local.set({onlineEnabled:true});return true;
      case 'get-cards': await queue;return get();
      case 'add-demo-cards': return mutate(cards=>appendDemoCards(cards));
      case 'save-card': return mutate(cards=>{
        const data=msg.card||{}, word=safeInput(data.word),meaning=safeInput(data.meaning);
        if(!word||!meaning)throw Error('Kelime ve anlam zorunlu.');
        const forms=sanitizeVerbForms(data.verbForms);
        if(data.verbForms&&!forms)throw Error('Fiil çekimleri geçersiz.');
        const existing=uniqueMatch(cards,word,meaning);
        if(existing)return {card:withForms(existing,forms),duplicate:true};
        const card=makeCard({...data,word,meaning});cards.push(card);return {card,duplicate:false};
      });
      case 'edit-card': return mutate(cards=>{
        const i=cards.findIndex(c=>c.id===msg.id);if(i===-1)throw Error('Kart bulunamadı.');
        const word=safeInput(msg.card.word),meaning=safeInput(msg.card.meaning);
        if(!word||!meaning)throw Error('Kelime ve anlam zorunlu.');
        if(uniqueMatch(cards.filter(c=>c.id!==msg.id),word,meaning))throw Error('Bu kelime ve anlam zaten var.');
        const previous=cards[i];
        cards[i]={...previous,word,meaning,example:safeInput(msg.card.example)};
        if(Object.hasOwn(msg.card,'verbForms')||normalize(previous.word)!==normalize(word)){
          const forms=sanitizeVerbForms(msg.card.verbForms);
          if(msg.card.verbForms&&!forms)throw Error('Fiil çekimleri geçersiz.');
          if(forms)cards[i].verbForms=forms;else delete cards[i].verbForms;
        }
        return cards[i];
      });
      case 'delete-card': return mutate(cards=>{const i=cards.findIndex(c=>c.id===msg.id);if(i>=0)cards.splice(i,1);return true;});
      case 'review': return mutate(cards=>{
        const i=cards.findIndex(c=>c.id===msg.id);if(i<0)throw Error('Kart bulunamadı.');
        // A dashboard can stay open in another tab: reject stale scheduled
        // attempts rather than increment SM-2 twice for the same due card.
        if(msg.expectedDueAt!==undefined&&(cards[i].dueAt!==msg.expectedDueAt||cards[i].dueAt>Date.now()))throw Error('Kartın tekrar tarihi değişti. Oturumu yeniden başlat.');
        cards[i]=schedule(cards[i],msg.quality);return cards[i];
      });
      case 'practice-study': return mutate(cards=>{
        const i=cards.findIndex(c=>c.id===msg.id);if(i<0)throw Error('Kart bulunamadı.');
        cards[i]=recordStudy(cards[i]);return cards[i];
      });
      case 'open-dashboard': {
        const view=['home','vault','review','settings'].includes(msg.view)?'#'+msg.view:'';
        return chrome.tabs.create({url:chrome.runtime.getURL('dashboard.html')+view});
      }
      default: throw Error('Bilinmeyen işlem.');
    }
  })().then(data=>sendResponse({ok:true,data})).catch(e=>sendResponse({ok:false,error:e.message||String(e)}));
  return true;
});
