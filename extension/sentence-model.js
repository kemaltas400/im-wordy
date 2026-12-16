import {analysisPrompt,parseAnalysis,RESPONSE_SCHEMA,MAX_ANALYSIS,isMultiword} from './sentence-analysis.js';
import {correctionInput,correctionPrompt,parseCorrection,CORRECTION_SCHEMA} from './ocr-correction.js';
const modalities={expectedInputs:[{type:'text',languages:['en']}],expectedOutputs:[{type:'text',languages:['en']}]};
export function createSentenceModel({api=globalThis.LanguageModel}={}){
  async function availability(){
    if(typeof api?.availability!=='function'||typeof api?.create!=='function')return 'unavailable';
    try{return await api.availability(modalities);}catch{return 'unavailable';}
  }
  async function run(prompt,schema,{allowDownload=false,onProgress=()=>{}}={}){
    if(!api||typeof api.create!=='function')throw Error('Gemini Nano / Chrome Prompt API bu cihazda veya belge bağlamında kullanılamıyor.');
    // In the explicit setup click, call create immediately to preserve user activation.
    if(!allowDownload&&await availability()!=='available')throw Error('AI modeli hazır değil. Önce I\'m Wordy AI kurulumunu aç.');
    const controller=new AbortController();
    const timer=allowDownload?null:setTimeout(()=>controller.abort(),18000);
    let session;
    try{
      session=await api.create({...modalities,signal:controller.signal,monitor(m){m.addEventListener('downloadprogress',e=>{if(Number.isFinite(e.loaded))onProgress(Math.max(0,Math.min(1,e.loaded)));});}});
      return await session.prompt(prompt,{responseConstraint:schema,signal:controller.signal});
    }finally{if(timer)clearTimeout(timer);try{session?.destroy();}catch{}}
  }
  async function analyze(text,options={}){
    if(!isMultiword(text)||text.length>MAX_ANALYSIS)throw Error('Kelime önerileri için en fazla '+MAX_ANALYSIS+' karakter seç.');
    return parseAnalysis(await run(analysisPrompt(text),RESPONSE_SCHEMA,options),text);
  }
  async function correct(text,alternatives=[]){
    const input=correctionInput(text,alternatives);
    return parseCorrection(await run(correctionPrompt(input),CORRECTION_SCHEMA),input);
  }
  return {availability,analyze,correct};
}
