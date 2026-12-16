// Text translation is separate from the 180-character flashcard model.
import {lookupLocal} from './lexicon.js';
export const MAX_TEXT=2500;
export const cleanText=text=>String(text??'').trim().replace(/\s+/g,' ');
export function classify(text){
  const clean=cleanText(text),tokens=clean.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g)||[];
  const isWord=tokens.length===1&&/^[^A-Za-z0-9]*[A-Za-z]+(?:['’-][A-Za-z]+)*[^A-Za-z0-9]*$/.test(clean);
  return {kind:isWord?'word':'text',canSave:isWord||(tokens.length>=2&&tokens.length<=5&&clean.length<=180&&!/[.!?;:]\s*(?:$|\s)/.test(clean)),tokens:tokens.length};
}
// Curated phrase entries, not a general offline machine translator.
const phrases={'million people':'milyon insan','good morning':'günaydın','thank you':'teşekkür ederim','how are you':'nasılsın','i love you':'seni seviyorum','english language':'İngilizce dili','in the world':'dünyada','at the same time':'aynı zamanda','of course':'elbette','for example':'örneğin','at least':'en az','as well as':'yanı sıra','a lot of':'çok sayıda','in order to':'amacıyla','i do not know':'bilmiyorum','good luck':'iyi şanslar','see you later':'sonra görüşürüz','stay curious':'meraklı kal'};
export function offlineLookup(text,classification){
  if(classification.kind==='word'){const local=lookupLocal(text);return local?{...local,...classification}:null;}
  const key=text.toLowerCase().replace(/[.!?,;:]+$/,'').trim(),meaning=Object.hasOwn(phrases,key)?phrases[key]:null;
  return meaning?{word:text,meaning,example:'',source:'Yerel ifade sözlüğü',...classification}:null;
}
const encoder=new TextEncoder();
export function splitText(text,maxBytes=450){
  const tokens=text.match(/\S+\s*/g)||[];const chunks=[];let current='';
  for(const token of tokens){
    if(encoder.encode(token).length>maxBytes)throw Error('Tek bir metin parçası çeviri hizmeti sınırını aşıyor.');
    if(current&&encoder.encode(current+token).length>maxBytes){chunks.push(current.trim());current='';}
    current+=token;
    // Prefer sentence boundaries while keeping requests reasonably large.
    if(/[.!?]\s*$/.test(token)&&encoder.encode(current).length>=maxBytes*.65){chunks.push(current.trim());current='';}
  }
  if(current.trim())chunks.push(current.trim());
  return chunks;
}
