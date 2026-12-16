/* Dedicated, classic, extension-origin worker: no CDN, blob URL, or fetch from WASM. */
importScripts('vendor/tesseract-core-lstm.js','ocr-engine.js');
let engine=null;
self.addEventListener('message',async ({data:msg})=>{
  try {
    if(msg.type==='init'){
      if(engine)engine.close();
      engine=await ImWordyOCR.create(TesseractCore,msg.wasm,msg.model);
      self.postMessage({id:msg.id,ok:true});
    }else if(msg.type==='recognize'){
      if(!engine)throw new Error('OCR motoru henüz hazır değil.');
      const result=engine.recognize(msg.png,msg.mode);
      self.postMessage({id:msg.id,ok:true,data:result});
    }
  }catch(error){
    self.postMessage({id:msg.id,ok:false,error:error?.message||String(error)});
  }
});
