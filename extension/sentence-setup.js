import {createSentenceModel} from './sentence-model.js';
const engine=createSentenceModel();
const $=id=>document.getElementById(id);
const status=(text,error=false)=>{$('status').textContent=text;$('status').classList.toggle('problem',error);};
let ready=false,busy=false;
const sample='I have a pencil.';
function onProgress(value){$('downloadWrap').hidden=false;$('download').value=Math.round(value*100);$('downloadText').textContent=value>=1?'Kelime önerileri deneniyor…':'AI modeli indiriliyor: %'+Math.round(value*100);}
async function checkBackground(){
  $('backgroundTest').disabled=true;$('done').hidden=true;
  status('AI arka plan bağlantısı kontrol ediliyor…');
  try{
    const r=await chrome.runtime.sendMessage({type:'test-sentence-model'});
    if(!r?.ok||!r.data?.ok||!r.data.isSentence||!r.data.vocabulary?.some(v=>v.text.toLowerCase()==='pencil')||!r.data.vocabulary?.some(v=>v.text.toLowerCase()==='have'&&v.verbForms?.v1==='have'))throw Error(r?.data?.error||r?.error||'Arka plan testi sonuç vermedi.');
    $('done').hidden=false;
    if(r.data.documentMode==='offscreen'){
      status('AI kelime önerileri hazır.');$('done').textContent='✓ Arka planda gerçek Gemini Nano analizi doğrulandı. Bu sekmeyi kapatıp bir cümle seçebilirsin.';
    }else{
      status('AI modeli bu sekmede hazır.');$('done').textContent='✓ Model çalışıyor. Bu tarayıcıda gizli belge bağlantısı kullanılamadı; analiz yaparken bu sekmeyi açık tut.';
    }
  }catch(e){status('Arka plan testi başarısız: '+e.message,true);$('done').hidden=false;$('done').textContent='Bu sekmeyi açık bırakarak tekrar dene. Normal çeviri ve tek kelime seçimi çalışmaya devam eder.';}
  finally{$('backgroundTest').disabled=false;}
}
chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
  if(msg.target!=='native-sentence-visible'||msg.type!=='sentence-analyze'||!ready)return;
  engine.analyze(msg.text).then(analysis=>respond({ok:true,analysis,mode:'visible'})).catch(error=>respond({ok:false,error:error.message}));
  return true;
});
chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
  if(msg.target!=='native-sentence-visible'||msg.type!=='ocr-correct'||!ready)return;
  engine.correct(msg.text,msg.alternatives).then(correction=>respond({ok:true,correction})).catch(error=>respond({ok:false,error:error.message}));
  return true;
});
$('installModel').addEventListener('click',async()=>{
  if(busy)return;busy=true;$('installModel').disabled=true;$('downloadWrap').hidden=false;
  $('download').value=0;$('downloadText').textContent='AI modeli hazırlanıyor…';status('Bu sekmeyi açık tut.');
  try{
    const result=await engine.analyze(sample,{allowDownload:true,onProgress});
    if(!result.isSentence||!result.vocabulary.some(v=>v.text.toLowerCase()==='pencil')||!result.vocabulary.some(v=>v.text.toLowerCase()==='have'&&v.verbForms?.v1==='have'))throw Error('Model beklenen isim ve fiil önerilerini döndürmedi. Yeniden dene.');
    ready=true;await chrome.storage.local.set({chromeSentenceReady:true});
    $('download').value=100;$('downloadText').textContent='Model hazır.';$('testResult').hidden=false;
    $('result').textContent=result.vocabulary.map(p=>p.verbForms?p.text+' ('+[p.verbForms.v1,p.verbForms.v2||'—',p.verbForms.v3||'—'].join(' / ')+')':p.text).join(' · ');
    $('installModel').textContent='AI modeli hazır';$('backgroundTest').hidden=false;
    await checkBackground();
  }catch(e){ready=false;await chrome.storage.local.set({chromeSentenceReady:false}).catch(()=>{});status('AI modeli başlatılamadı: '+e.message,true);$('downloadWrap').hidden=true;$('installModel').textContent='Yeniden dene';$('installModel').disabled=false;}
  finally{busy=false;}
});
$('backgroundTest').addEventListener('click',checkBackground);
(async()=>{
  const state=await engine.availability();
  if(state==='unavailable'){status('Chrome Prompt API / Gemini Nano bu cihazda kullanılamıyor. Yeterli disk alanı, RAM veya GPU ve güncel Chrome gerekir. Normal çeviri etkilenmez.',true);return;}
  status(state==='available'?'AI modeli kullanılabilir. Kelime önerilerini sınamak için düğmeye bas.':'AI modeli ilk kullanımda indirilebilir. Hazırlamak için düğmeye bas.');
  $('installModel').disabled=false;
})().catch(e=>status(e.message,true));
