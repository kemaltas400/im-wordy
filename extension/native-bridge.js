// The API is unavailable in extension service workers. Bridge to a same-origin
// document, which shares the setup page's localStorage model readiness marker.
let creating=null;
const filename='native-offscreen.html';
async function ensureOffscreen(){
  const url=chrome.runtime.getURL(filename);
  const existing=await chrome.runtime.getContexts({contextTypes:['OFFSCREEN_DOCUMENT'],documentUrls:[url]});
  if(existing.length)return;
  if(!creating)creating=chrome.offscreen.createDocument({
    url:filename,
    reasons:['LOCAL_STORAGE'],
    justification:'Chrome Translator requires a window context; read the extension-local model readiness marker set by the visible setup page.'
  }).finally(()=>{creating=null;});
  await creating;
}
function withTimeout(promise,ms,message){let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(message)),ms);})]).finally(()=>clearTimeout(timer));}
async function ask(target,text){
  const response=await withTimeout(chrome.runtime.sendMessage({target,type:'native-translate',text}),12000,'Chrome modeli zamanında yanıt vermedi.');
  if(!response?.ok||!String(response.meaning||'').trim())throw Error(response?.error||'Chrome modeli geçerli çeviri döndürmedi.');
  return {meaning:response.meaning.trim(),mode:response.mode||target};
}
export async function translateWithChrome(text,{force=false}={}){
  const pref=await chrome.storage.local.get('chromeModelReady');
  if(!force&&pref.chromeModelReady!==true)return {ok:false,needsSetup:true,error:'Chrome çeviri modeli henüz kurulmadı.'};
  let cause;
  try{await withTimeout(ensureOffscreen(),5000,'Chrome çeviri belgesi açılırken zaman aşımı oluştu.');return {ok:true,...await ask('native-offscreen',text)};}
  catch(e){cause=e;}
  // A visible setup page can serve translations if a browser does not expose
  // the on-device API in its hidden document.
  try{return {ok:true,...await ask('native-visible',text)};}
  catch(e){return {ok:false,needsSetup:true,error:cause?.message||e?.message||'Chrome modeli kullanılamadı.'};}
}

async function askSentence(target,text){
  const response=await withTimeout(chrome.runtime.sendMessage({target,type:'sentence-analyze',text}),20000,'AI kelime önerileri zamanında yanıt vermedi.');
  if(!response?.ok||typeof response.analysis?.isSentence!=='boolean')throw Error(response?.error||'AI geçerli analiz döndürmedi.');
  return {...response.analysis,mode:'ai',documentMode:response.mode||target};
}
export async function analyzeWithChrome(text,{force=false}={}){
  const pref=await chrome.storage.local.get('chromeSentenceReady');
  if(!force&&pref.chromeSentenceReady!==true)return {ok:false,error:'AI kelime modeli henüz kurulmadı.',needsSetup:true};
  let cause;
  try{await withTimeout(ensureOffscreen(),5000,'AI belge bağlantısı açılmadı.');return {ok:true,...await askSentence('native-offscreen',text)};}
  catch(e){cause=e;}
  try{return {ok:true,...await askSentence('native-sentence-visible',text)};}
  catch(e){return {ok:false,error:cause?.message||e?.message||'AI modeli kullanılamadı.',needsSetup:true};}
}

async function askCorrection(target,text,alternatives){
  const response=await withTimeout(chrome.runtime.sendMessage({target,type:'ocr-correct',text,alternatives}),20000,'AI metin kontrolü zamanında yanıt vermedi.');
  if(!response?.ok||typeof response.correction?.suggestion!=='string')throw Error(response?.error||'AI geçerli metin kontrolü döndürmedi.');
  return response.correction;
}
export async function correctWithChrome(text,alternatives){
  const pref=await chrome.storage.local.get('chromeSentenceReady');
  if(pref.chromeSentenceReady!==true)return {ok:false,needsSetup:true,error:'AI kelime modeli henüz kurulmadı.'};
  let cause;
  try{await withTimeout(ensureOffscreen(),5000,'AI belge bağlantısı açılmadı.');return {ok:true,...await askCorrection('native-offscreen',text,alternatives)};}
  catch(e){cause=e;}
  try{return {ok:true,...await askCorrection('native-sentence-visible',text,alternatives)};}
  catch(e){return {ok:false,needsSetup:true,error:cause?.message||e?.message||'AI modeli kullanılamadı.'};}
}
