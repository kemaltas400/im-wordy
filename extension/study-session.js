// Deterministic review session logic; repeated mistakes are practice, not
// additional SM-2 updates. Persist only first attempts in the scheduled mode.
import {dueCards,shuffle,optionsFor,normalize} from './core.js';
export const MODES=['flashcard','choice','typing'];
export const SCOPES=['due','all','difficult'];
export function isDifficult(card){return (card.lapses||0)>0||card.lastQuality===3;}
export function cardsForScope(cards,scope='due',now=Date.now()){
  if(scope==='due')return dueCards(cards,now);
  if(scope==='difficult')return cards.filter(isDifficult).sort((a,b)=>(b.lapses||0)-(a.lapses||0)||a.createdAt-b.createdAt);
  return [...cards];
}
export function createSession(cards,{mode='flashcard',scope='due',limit=10,now=Date.now(),rng=Math.random}={}){
  if(!MODES.includes(mode)||!SCOPES.includes(scope))throw Error('Geçersiz çalışma ayarı.');
  if(limit!==Infinity&&(!Number.isInteger(limit)||limit<1))throw Error('Geçersiz kart sayısı.');
  let pool=cardsForScope(cards,scope,now);
  if(scope==='all')pool=shuffle(pool,rng);
  const items=pool.slice(0,limit);
  return {mode,scope,practice:scope!=='due',total:items.length,queue:items.map(card=>({card,retry:0})),cursor:0,
    firstDone:0,firstCorrect:0,missed:0,recovered:0,unresolved:[],attempts:0,
    choice:null,typed:'',revealed:false,options:null,questionMode:null};
}
export const currentQuestion=s=>s.queue[s.cursor]||null;
export function questionOptions(card,cards,rng=Math.random){
  // An identical headword can have several valid meanings; don't present an
  // alternate sense of the exact same word as a knowingly wrong distractor.
  return optionsFor(card,cards.filter(c=>normalize(c.word)!==normalize(card.word)),rng);
}
export function normalizeTyped(text){
  return String(text??'').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[‐‑–—]/g,'-')
    .trim().replace(/^[\"“”.,!?;:()\s]+|[\"“”.,!?;:()\s]+$/g,'').replace(/\s+/g,' ');
}
export function typedCorrect(input,word){const typed=normalizeTyped(input);return !!typed&&typed===normalizeTyped(word);}
export function advanceSession(s,quality){
  const item=currentQuestion(s),q=Number(quality);
  if(!item||!Number.isInteger(q)||q<0||q>5)throw Error('Geçersiz çalışma cevabı.');
  const correct=q>=3;
  if(item.retry===0){
    s.firstDone++;
    if(correct)s.firstCorrect++;
    else{s.missed++;s.queue.push({card:item.card,retry:1});}
  }else{
    if(correct)s.recovered++;
    else s.unresolved.push(item.card);
  }
  s.attempts++;s.cursor++;s.choice=null;s.typed='';s.revealed=false;s.options=null;s.questionMode=null;
  return s;
}
export function sessionSummary(s){return {total:s.total,firstDone:s.firstDone,correct:s.firstCorrect,missed:s.missed,recovered:s.recovered,
  unresolved:s.unresolved.length,pendingRetries:s.queue.slice(s.cursor).filter(x=>x.retry>0).length,
  accuracy:s.firstDone?Math.round(s.firstCorrect/s.firstDone*100):null,attempts:s.attempts};}
