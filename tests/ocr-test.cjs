// Optional local test. Install tesseract.js@7.0.0 or set TESSERACT_MODULE.
const path=require('node:path'),fs=require('node:fs');
const {createWorker}=require(process.env.TESSERACT_MODULE||'tesseract.js');
(async()=>{
 const vendor=path.resolve(__dirname,'../extension/vendor');
 const w=await createWorker('eng',1,{langPath:vendor,cacheMethod:'none',gzip:true});
 try {
 await w.setParameters({tessedit_pageseg_mode:'7'});
 let pass=0,total=0;
 for(const file of fs.readdirSync(path.join(__dirname,'fixtures')).filter(f=>f.endsWith('.png'))){
  const expected=path.basename(file,'.png'),{data}=await w.recognize(path.join(__dirname,'fixtures',file));
  const result=data.text.trim().toLowerCase(),success=result===expected;
  console.log((success?'PASS':'FAIL')+' | '+expected+' | '+result+' | confidence '+Math.round(data.confidence));pass+=Number(success);total++;
 }
 console.log('Exact match: '+pass+'/'+total+' = '+(100*pass/total)+'% (synthetic clean-text fixtures only)');
 process.exitCode=pass===total?0:1;
 }finally{await w.terminate();}
})().catch(e=>{console.error(e);process.exitCode=1;});
