import {createNativeTranslator,nativeError} from './native-translator.js';
const engine=createNativeTranslator();
chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
  if(msg.target!=='native-offscreen'||msg.type!=='native-translate')return;
  engine.translate(msg.text).then(meaning=>respond({ok:true,meaning,mode:'offscreen'})).catch(error=>respond({ok:false,error:nativeError(error)}));
  return true;
});

import {createSentenceModel} from './sentence-model.js';
const sentenceModel=createSentenceModel();
chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
  if(msg.target!=='native-offscreen'||msg.type!=='sentence-analyze')return;
  sentenceModel.analyze(msg.text).then(analysis=>respond({ok:true,analysis,mode:'offscreen'})).catch(error=>respond({ok:false,error:nativeError(error)}));
  return true;
});

chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
  if(msg.target!=='native-offscreen'||msg.type!=='ocr-correct')return;
  sentenceModel.correct(msg.text,msg.alternatives).then(correction=>respond({ok:true,correction})).catch(error=>respond({ok:false,error:nativeError(error)}));
  return true;
});
