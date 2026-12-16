// Deterministic learning model, independent of Chrome APIs.
import {recordStudy} from './activity.js';
import {sanitizeVerbForms} from './verb-forms.js';
export const DAY = 86400000;
export const normalize = text => String(text ?? '').trim().replace(/\s+/g,' ').toLowerCase();
export const normalizeMeaning = text => String(text ?? '').trim().replace(/\s+/g,' ').toLocaleLowerCase('tr-TR');
export const safeInput = text => String(text ?? '').trim().replace(/\s+/g,' ').slice(0, 180);
export function makeCard(input, now = Date.now()) {
  const verbForms=sanitizeVerbForms(input.verbForms);
  return {...(verbForms?{verbForms}:{}),id:crypto.randomUUID(), word:safeInput(input.word), meaning:safeInput(input.meaning), example:safeInput(input.example), source:input.source || 'manual', confidence:input.confidence ?? null, createdAt:now, dueAt:now, interval:0, repetitions:0, ease:2.5, lapses:0, reviews:0, correct:0};
}
export function schedule(card, quality, now = Date.now()) {
  const q = Number(quality);
  if (!Number.isInteger(q)||q<0||q>5) throw Error('Geçersiz hatırlama puanı');
  let repetitions = card.repetitions ?? 0, interval;
  const previousEase = card.ease ?? 2.5;
  // SM-2: failed recalls reset the successful repetition count.
  if (q < 3) { repetitions=0; interval=1; }
  else { repetitions++; interval = repetitions===1 ? 1 : repetitions===2 ? 6 : Math.max(1,Math.round((card.interval || 6)*previousEase)); }
  const ease = Math.max(1.3, previousEase + 0.1 - (5-q)*(0.08+(5-q)*0.02));
  return {...recordStudy(card,now),repetitions,interval,ease,dueAt:now+interval*DAY,lastReview:now,lastQuality:q,reviews:(card.reviews||0)+1,correct:(card.correct||0)+(q>=3?1:0),lapses:(card.lapses||0)+(q<3?1:0)};
}
export function dueCards(cards,now=Date.now()) {
  return cards.filter(c=>c.dueAt<=now).sort((a,b)=>a.dueAt-b.dueAt||a.createdAt-b.createdAt);
}
export function uniqueMatch(cards,word,meaning) {
  return cards.find(c=>normalize(c.word)===normalize(word)&&normalizeMeaning(c.meaning)===normalizeMeaning(meaning));
}
export function shuffle(items, rng=Math.random) {
  const result=[...items]; for(let i=result.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[result[i],result[j]]=[result[j],result[i]];} return result;
}
export function optionsFor(card,cards,rng=Math.random) {
  const meanings=[...new Map(cards.filter(c=>normalizeMeaning(c.meaning)!==normalizeMeaning(card.meaning)).map(c=>[normalizeMeaning(c.meaning),c.meaning])).values()];
  return meanings.length<3 ? [] : shuffle([card.meaning,...shuffle(meanings,rng).slice(0,3)],rng);
}
export function stats(cards,now=Date.now()) {
  const reviews=cards.reduce((n,c)=>n+(c.reviews||0),0), correct=cards.reduce((n,c)=>n+(c.correct||0),0);
  return {total:cards.length,due:dueCards(cards,now).length,learned:cards.filter(c=>c.repetitions>=3&&c.interval>=7).length,reviews,accuracy:reviews?Math.round(100*correct/reviews):null};
}
