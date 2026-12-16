// OCR now runs entirely in the extension service worker, with a JS PNG raster pipeline.
import factory from './vendor/tesseract-core-module.js';
import './ocr-engine.js';
import {decodePNG,dataURLBytes,cropRaster,encodeGrayPNG,contrastRaster,cleanLettering,letteringLines,isolateLightBubble} from './png.js';
let enginePromise=null;
async function assets(path){const r=await fetch(chrome.runtime.getURL(path),{signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('OCR dosyası yüklenemedi: '+path);return r.arrayBuffer();}
async function getEngine(progress){
  if(!enginePromise)enginePromise=(async()=>{
    progress('Yerel OCR modeli yükleniyor…',38);
    const [wasm,modelGzip]=await Promise.all([assets('vendor/tesseract-core-lstm.wasm'),assets('vendor/eng.traineddata.gz')]);
    const model=await new Response(new Blob([modelGzip]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    progress('OCR motoru başlatılıyor…',55);
    return globalThis.ImWordyOCR.create(factory,wasm,model);
  })().catch(e=>{enginePromise=null;throw e;});
  return enginePromise;
}
// High confidence on only one or two words must not beat a complete
// multi-line bubble solely because the partial reading was easier.
const words=text=>String(text||'').match(/[A-Za-z]+(?:['’\-][A-Za-z]+)*/g)||[];
const clean=text=>String(text||'').replace(/(^|\s)[\\|_~]+(?=\s|$)/g,' ').replace(/\s+/g,' ').trim();
export function rankOCR(r,expectedLines=0){
  const ws=words(r?.text);
  if(!ws.length)return -Infinity;
  const text=clean(r.text);
  const symbols=(text.match(/[^A-Za-z0-9\s.,!?;:'’"“”()\-…]/g)||[]).length;
  const coverage=expectedLines>1?Math.min(expectedLines,r.lines||1)*5:0;
  return (Number(r.confidence)||0)+Math.min(ws.length,25)*2.2+coverage-Math.min(18,symbols*3);
}
let queue=Promise.resolve();
export function recognizeScreenshot(image,rect,progress=()=>{}){
  const task=queue.then(async()=>{
    progress('Ekran görüntüsü çözülüyor…',12);
    const src=await decodePNG(dataURLBytes(image));
    progress('Seçilen metin büyütülüyor…',24);
    const raster=cropRaster(src,rect);
    const engine=await getEngine(progress);
    const balloon=isolateLightBubble(raster);
    const binary=cleanLettering(contrastRaster(balloon||raster,true));
    const lines=letteringLines(binary);
    const mode=lines.length>1||rect.h>29?6:7;
    const candidates=[];
    const read=async(r,m)=>{
      const result=engine.recognize(await encodeGrayPNG(r),m);
      result.text=clean(result.text);candidates.push(result);return result;
    };
    const choose=()=>candidates.reduce((best,r)=>rankOCR(r,lines.length)>rankOCR(best,lines.length)?r:best,null);
    progress('Görseldeki metin okunuyor…',68);
    const plain=await read(raster,mode);
    // Multi-line selections always get an independent cleaned reading, even
    // when the first (possibly truncated) result has high confidence.
    if(lines.length>1||rect.h>29||plain.confidence<86){
      progress('Kontrastlı okuma deneniyor…',78);
      await read(binary,mode);
      if(balloon)await read(balloon,mode);
    }
    if(lines.length>1){
      progress('Satırlar ayrı ayrı okunuyor…',88);
      const results=[];
      for(const line of lines){
        const result=engine.recognize(await encodeGrayPNG(line),7);
        result.text=clean(result.text);
        if(words(result.text).length&&result.confidence>=35)results.push(result);
      }
      if(results.length>=2){
        const total=results.reduce((n,r)=>n+words(r.text).length,0);
        const confidence=Math.round(results.reduce((n,r)=>n+r.confidence*words(r.text).length,0)/total);
        candidates.push({text:results.map(r=>r.text).join(' '),confidence,lines:results.length});
      }
    }
    let best=choose();
    if(!best||best.confidence<75||(lines.length>1&&(best.lines||1)<lines.length)){
      progress('Alternatif düzen deneniyor…',94);
      await read(contrastRaster(raster,false),11);
      best=choose();
    }
    if(!best)return {text:'',confidence:0,method:'ocr'};
    const reviewRecommended=lines.length>1&&(best.lines||1)<lines.length;
    const alternatives=[];
    if(best.confidence<80||reviewRecommended){
      const seen=new Set([best.text.toLowerCase()]);
      for(const candidate of [...candidates].sort((a,b)=>rankOCR(b,lines.length)-rankOCR(a,lines.length))){
        const value=candidate.text?.trim();if(!value||value.length>800||seen.has(value.toLowerCase()))continue;
        seen.add(value.toLowerCase());alternatives.push({text:value,confidence:candidate.confidence});if(alternatives.length>=4)break;
      }
    }
    return {...best,method:'ocr',reviewRecommended,...(alternatives.length?{alternatives}:{})};
  });
  queue=task.catch(()=>{});return task;
}
