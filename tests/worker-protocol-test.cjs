// Runs the actual extension worker script in a Node worker with a thin
// importScripts/postMessage emulation. Not a real Chrome integration test.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
if(!isMainThread){
  const vm=require('node:vm');
  globalThis.self=globalThis;
  globalThis.importScripts=(...paths)=>{for(const p of paths)vm.runInThisContext(fs.readFileSync(path.join(workerData,p),'utf8'),{filename:p});};
  globalThis.addEventListener=(event,fn)=>{if(event==='message')parentPort.on('message',data=>fn({data}));};
  globalThis.postMessage=data=>parentPort.postMessage(data);
  // WASM binary is supplied directly in the message, no local URL fetch.
  globalThis.require=require;globalThis.__filename=path.join(workerData,'ocr-worker.js');globalThis.__dirname=workerData;
  vm.runInThisContext(fs.readFileSync(path.join(workerData,'ocr-worker.js'),'utf8'),{filename:'ocr-worker.js'});
}else (async()=>{
 const ext=path.resolve(__dirname,'../extension'),vendor=path.join(ext,'vendor');
 const worker=new Worker(__filename,{workerData:ext});
 let id=0;
 function run(type,data){return new Promise((resolve,reject)=>{
   const requestId=++id,timer=setTimeout(()=>reject(Error('timeout: '+type)),12000);
   const cb=msg=>{if(msg.id!==requestId)return;clearTimeout(timer);worker.off('message',cb);if(msg.ok)resolve(msg.data);else reject(Error(msg.error));};
   worker.on('message',cb);worker.postMessage({id:requestId,type,...data});
 });}
 try {
   await run('init',{wasm:fs.readFileSync(path.join(vendor,'tesseract-core-lstm.wasm')),model:zlib.gunzipSync(fs.readFileSync(path.join(vendor,'eng.traineddata.gz')))});
   console.log('PASS | worker initialized with actual packaged WASM and model bytes');
   for(const word of ['curious','whisper','glance']){
     const r=await run('recognize',{png:fs.readFileSync(path.join(__dirname,'fixtures',word+'.png')),mode:7});
     assert.equal(r.text.toLowerCase(),word);console.log('PASS | worker recognized '+word+' ('+r.confidence+'%)');
   }
   await assert.rejects(run('recognize',{png:Buffer.from('bad file'),mode:7}));console.log('PASS | worker returned a rejection for invalid picture');
 }finally{await worker.terminate();}
})().catch(e=>{console.error(e);process.exitCode=1;});
