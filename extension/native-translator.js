// Window-only Chrome Translator API adapter, used by the setup page and offscreen document.
// Only model readiness metadata is persisted; selected text is not cached here.
// Legacy marker intentionally retained for existing installations.
export const MODEL_KEY='lexora.chrome.en-tr.ready';
export const LANGUAGES=Object.freeze({sourceLanguage:'en',targetLanguage:'tr'});
export const nativeError=error=>error?.message||String(error||'Chrome çeviri modeli çalıştırılamadı.');
export function createNativeTranslator({api=globalThis.Translator,storage=globalThis.localStorage}={}){
  let instance=null,loading=null;
  const readyMarker=()=>{try{return storage?.getItem(MODEL_KEY)==='1';}catch{return false;}};
  const remember=value=>{try{if(value)storage?.setItem(MODEL_KEY,'1');else storage?.removeItem(MODEL_KEY);}catch{}};
  async function availability(){
    if(!api||typeof api.create!=='function'||typeof api.availability!=='function')return 'unavailable';
    try{return await api.availability(LANGUAGES);}catch{return 'unavailable';}
  }
  async function prepare({allowDownload=false,onProgress=()=>{}}={}){
    if(instance)return instance;
    if(loading)return loading;
    if(!api||typeof api.create!=='function')throw Error('Chrome Translator API bu belge veya tarayıcıda kullanılamıyor. Chrome 138+ masaüstü gerekir.');
    if(!allowDownload&&!readyMarker())throw Error('İngilizce–Türkçe modelini önce I\'m Wordy kurulum ekranından hazırla.');
    // On a real setup button click, call create before any await so Chrome retains user activation.
    const options={...LANGUAGES,monitor(monitor){monitor.addEventListener('downloadprogress',e=>{if(Number.isFinite(e.loaded))onProgress(Math.max(0,Math.min(1,e.loaded)));});}};
    const task=(async()=>{
      try{
        if(!allowDownload&&await availability()==='unavailable')throw Error('Chrome çeviri modeli bu cihazda kullanılamıyor.');
        instance=await api.create(options);
        if(!instance||typeof instance.translate!=='function')throw Error('Chrome modeli hazır değil.');
        remember(true);
        return instance;
      }catch(e){instance=null;throw e;}
    })();
    loading=task;
    return task.then(result=>{if(loading===task)loading=null;return result;},error=>{if(loading===task)loading=null;throw error;});
  }
  async function translatePart(translator,text,depth=0){
    if(!text.trim())return '';
    if(depth>20)throw Error('Metin Chrome çeviri modelinin giriş sınırını aşıyor.');
    if(Number.isFinite(translator.inputQuota)&&typeof translator.measureInputUsage==='function'){
      const size=await translator.measureInputUsage(text);
      if(size>translator.inputQuota){
        // Always split at an actual word boundary. If a single token cannot
        // fit the native limit, return an error so a fallback provider can try.
        const chars=Array.from(text);let cut=Math.floor(chars.length/2),closest=-1,distance=Infinity;
        for(let i=1;i<chars.length-1;i++)if(/\s/.test(chars[i])&&Math.abs(i-cut)<distance){closest=i;distance=Math.abs(i-cut);}
        if(closest<0)throw Error('Bir sözcük Chrome çeviri giriş sınırını aşıyor.');
        const a=await translatePart(translator,chars.slice(0,closest).join('').trim(),depth+1);
        const b=await translatePart(translator,chars.slice(closest).join('').trim(),depth+1);
        return [a,b].filter(Boolean).join(' ');
      }
    }
    const value=await translator.translate(text);
    if(typeof value!=='string'||!value.trim())throw Error('Chrome modeli boş çeviri döndürdü.');
    return value.trim();
  }
  async function translate(text){const input=String(text??'').trim();if(!input)throw Error('Çevrilecek metin boş.');const translator=await prepare();return translatePart(translator,input);}
  function reset(){if(instance&&typeof instance.destroy==='function')instance.destroy();instance=null;loading=null;}
  return {availability,prepare,translate,reset,readyMarker,remember};
}
