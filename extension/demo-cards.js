// Fixed, local demo vocabulary. No personal data, translation requests or
// model downloads are required to start a presentation or study session.
import {makeCard,normalize} from './core.js';
import {lookupLocal} from './lexicon.js';
import {knownVerbForms} from './verb-forms.js';
export const DEMO_SOURCE='Örnek kart';
export const DEMO_WORDS=Object.freeze([
 'abandon','ability','accurate','achieve','adapt','avoid','aware','benefit',
 'brave','calm','challenge','comfort','confident','consider','courage',
 'discover','effort','escape','evidence','forgive','glance','improve','journey',
 'knowledge','manage','mistake','mysterious','notice','patience','promise',
 'protect','realize','reason','refuse','remind','require','struggle','trust',
 'wander','whisper','delay','deserve','doubt','fear','grateful','imagine',
 'loyal','prevent','survive','threat'
]);
// "curious", "inform", "surrender" and "pencil" are deliberately absent:
// the live translation demo can still create genuinely new cards.
const VERBS=new Set([
 'abandon','achieve','adapt','avoid','consider','discover','escape','forgive',
 'improve','manage','notice','promise','protect','realize','refuse','remind',
 'require','struggle','trust','wander','whisper','deserve','imagine','prevent','survive'
]);
const wordKey=word=>normalize(word).replace(/^[^a-z]+|[^a-z]+$/g,'');
export function appendDemoCards(cards,now=Date.now()){
 const known=new Set(cards.map(c=>wordKey(c.word)));
 let added=0;
 for(const word of DEMO_WORDS){
  if(known.has(word))continue;
  const data=lookupLocal(word);
  if(!data?.meaning||!data.example)throw Error('Örnek kelime verisi eksik: '+word);
  const verbForms=VERBS.has(word)?knownVerbForms(word):null;
  cards.push(makeCard({...data,source:DEMO_SOURCE,verbForms},now));
  known.add(word);added++;
 }
 return {added,skipped:DEMO_WORDS.length-added,total:cards.length};
}
