import {createNativeTranslator,nativeError} from './native-translator.js';
const engine=createNativeTranslator();
const $=id=>document.getElementById(id);
const status=(text,error=false)=>{$('status').textContent=text;$('status').classList.toggle('problem',error);};
const sample='Learning a new language takes practice.';
let modelReady=false,busy=false;
function monitor(value){$('downloadWrap').hidden=false;$('download').value=Math.round(value*100);$('downloadText').textContent=value>=1?'Dil modeli yükleniyor…':'Model indiriliyor: %'+Math.round(value*100);}
async function checkBackground(){
  $('backgroundTest').disabled=true;$('done').hidden=true;
  status('Chrome modeli hazır. Arka plan çevirisi kontrol ediliyor…');
  try{
    const result=await chrome.runtime.sendMessage({type:'test-native'});
    if(!result?.ok||!result.data?.ok)throw Error(result?.error||result?.data?.error||'Arka plan bağlantısı doğrulanamadı.');
    const mode=result.data.mode;
    $('done').hidden=false;
    if(mode==='offscreen'){$('done').textContent='✓ Arka planda gerçek çeviri doğrulandı. Bu sekmeyi kapatabilir, internet sayfasına dönüp kelime seçebilirsin.';status('Chrome çevirisi hazır.');}
    else{$('done').textContent='✓ Gerçek model çalışıyor. Bu tarayıcıda gizli belge bağlantısı kullanılamadı; I\'m Wordy çevirileri sürdürebilsin diye bu sekmeyi açık bırak.';status('Chrome modeli bu sekmede hazır.');}
  }catch(e){status('Model kuruldu, ancak arka plan bağlantısı doğrulanamadı: '+nativeError(e),true);$('done').hidden=false;$('done').textContent='Bu sekmeyi açık tutup çeviriyi dene veya arka plan testini tekrar çalıştır.';}
  finally{$('backgroundTest').disabled=false;}
}
// The visible extension page remains a fallback window for the same on-device model.
chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
  if(msg.target!=='native-visible'||msg.type!=='native-translate'||!modelReady)return;
  engine.translate(msg.text).then(meaning=>respond({ok:true,meaning,mode:'visible'})).catch(e=>respond({ok:false,error:nativeError(e)}));
  return true;
});
$('installModel').addEventListener('click',async()=>{
  if(busy)return;busy=true;$('installModel').disabled=true;
  $('downloadWrap').hidden=false;$('download').value=0;$('downloadText').textContent='Chrome dil modeli hazırlanıyor…';status('Model hazırlanıyor. Bu sekmeyi açık tut.');
  try{
    // prepare calls Translator.create immediately during this real click.
    await engine.prepare({allowDownload:true,onProgress:monitor});
    const meaning=await engine.translate(sample);
    modelReady=true;await chrome.storage.local.set({chromeModelReady:true});
    $('download').value=100;$('downloadText').textContent='Model hazır.';
    $('sourceText').textContent=sample;$('translatedText').textContent=meaning;$('testResult').hidden=false;
    $('installModel').textContent='Model hazır';$('backgroundTest').hidden=false;
    await checkBackground();
  }catch(e){modelReady=false;engine.reset();engine.remember(false);await chrome.storage.local.set({chromeModelReady:false}).catch(()=>{});status('Chrome modeli başlatılamadı: '+nativeError(e),true);$('downloadWrap').hidden=true;$('installModel').textContent='Yeniden dene';$('installModel').disabled=false;}
  finally{busy=false;}
});
$('backgroundTest').addEventListener('click',checkBackground);
(async()=>{
  const state=await engine.availability();
  if(state==='unavailable'){status('Chrome Translator API bu cihazda veya tarayıcıda kullanılamıyor. Masaüstü Chrome 138+ ve uygun cihaz koşulları gerekir; MyMemory yedeğini kullanabilirsin.',true);return;}
  status(state==='available'?'Dil modeli kullanılabilir. Gerçek çeviriyi başlatmak için düğmeye bas.':'Dil modeli ilk kullanımda indirilecek. Hazırlamak için düğmeye bas.');
  $('installModel').disabled=false;
})().catch(e=>status(nativeError(e),true));
