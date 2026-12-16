const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),vm=require('node:vm');
const assert=require('node:assert/strict');
const vendor=path.join(__dirname,'../extension/vendor');
(async()=>{
  // Import the exact extension-bundled JS core without package resolution.
  const core=(await import(path.join(vendor,'tesseract-core-lstm.js'))).default;
  let factory=core;
  if(typeof factory!=='function'){
    // The extension package is type:module, but the vendor core is a classic JS script.
    const code=fs.readFileSync(path.join(vendor,'tesseract-core-lstm.js'),'utf8');
    const cjs={exports:{}};new Function('module','exports','require','__filename','__dirname',code)(cjs,cjs.exports,require,path.join(vendor,'tesseract-core-lstm.js'),vendor);factory=cjs.exports;
  }
  vm.runInThisContext(fs.readFileSync(path.join(__dirname,'../extension/ocr-engine.js'),'utf8'));
  const engine=await globalThis.ImWordyOCR.create(factory,fs.readFileSync(path.join(vendor,'tesseract-core-lstm.wasm')),zlib.gunzipSync(fs.readFileSync(path.join(vendor,'eng.traineddata.gz'))));
  let pass=0,total=0;
  try{
    for(const file of fs.readdirSync(path.join(__dirname,'fixtures')).filter(f=>f.endsWith('.png'))){
      const expected=path.basename(file,'.png');
      const result=engine.recognize(fs.readFileSync(path.join(__dirname,'fixtures',file)),7);
      const ok=result.text.toLowerCase()===expected;console.log((ok?'PASS':'FAIL')+' | '+expected+' | '+result.text+' | confidence '+result.confidence);pass+=Number(ok);total++;
    }
    console.log('Direct bundled WASM exact match: '+pass+'/'+total);
    assert.equal(pass,total);
  }finally{engine.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
