import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCard,schedule,DAY} from '../extension/core.js';
import {createSession,currentQuestion,advanceSession,sessionSummary,questionOptions,typedCorrect,normalizeTyped,cardsForScope,isDifficult} from '../extension/study-session.js';
const now=new Date(2026,11,16,12).getTime();
const card=(word,meaning)=>makeCard({word,meaning},now);
const a=card('curious','meraklı'),b=card('truth','gerçek'),c=card('hope','umut'),d=card('brave','cesur');
test('scheduled session includes only due cards, honors length and mode',()=>{
 const future=schedule(d,4,now);
 const s=createSession([a,b,c,future],{scope:'due',mode:'typing',limit:2,now});
 assert.equal(s.total,2);assert.equal(s.practice,false);assert.equal(s.mode,'typing');assert.deepEqual(s.queue.map(x=>x.card.id),[a.id,b.id]);
});
test('practice includes future cards, difficult scope prioritizes historical lapses',()=>{
 const missed=schedule(a,1,now),hard=schedule(b,3,now),known=schedule(c,4,now);
 assert.equal(isDifficult(missed),true);assert.equal(isDifficult(hard),true);assert.equal(isDifficult(known),false);
 assert.deepEqual(cardsForScope([known,hard,missed],'difficult').map(c=>c.id),[a.id,b.id]);
 assert.equal(createSession([known],{scope:'all',mode:'choice',now}).practice,true);
});
test('wrong answer returns at end, recovery cannot inflate first-attempt accuracy',()=>{
 const s=createSession([a,b,c],{scope:'due',now});
 advanceSession(s,1);assert.equal(currentQuestion(s).card.id,b.id);
 advanceSession(s,4);advanceSession(s,4);assert.equal(currentQuestion(s).card.id,a.id);assert.equal(currentQuestion(s).retry,1);
 advanceSession(s,4);assert.equal(currentQuestion(s),null);
 const result=sessionSummary(s);assert.deepEqual(result,{total:3,firstDone:3,correct:2,missed:1,recovered:1,unresolved:0,pendingRetries:0,accuracy:67,attempts:4});
});
test('second failure is bounded, even with a one-card deck',()=>{
 const s=createSession([a],{scope:'due',now});advanceSession(s,1);advanceSession(s,1);
 assert.equal(currentQuestion(s),null);assert.equal(sessionSummary(s).unresolved,1);assert.equal(sessionSummary(s).accuracy,0);assert.equal(s.queue.length,2);
});
test('typing supports case, punctuation, whitespace and curly apostrophes without fuzzy false positives',()=>{
 assert.equal(typedCorrect('  GAVE   UP. ','gave up'),true);
 assert.equal(typedCorrect('DON’T',"don't"),true);
 assert.equal(typedCorrect('patienc','patience'),false);assert.equal(typedCorrect('','curious'),false);
 assert.equal(normalizeTyped('“well‑known”'),'well-known');
});
test('choice avoids alternate sense of the same headword and falls back if fewer than 3 distinct distractors',()=>{
 const alt=card('CURIOUS','tuhaf');
 const opts=questionOptions(a,[a,b,c,d,alt],()=>.5);
 assert.equal(opts.length,4);assert.ok(opts.includes('meraklı'));assert.ok(!opts.includes('tuhaf'));
 assert.deepEqual(questionOptions(a,[a,b,alt]),[]);
});
test('session question state resets on advance and unfinished retry remains measurable',()=>{
 const s=createSession([a,b],{now});s.choice='wrong';s.typed='x';s.revealed=true;s.options=['x'];s.questionMode='choice';
 advanceSession(s,1);assert.equal(s.choice,null);assert.equal(s.typed,'');assert.equal(s.revealed,false);assert.equal(s.options,null);assert.equal(sessionSummary(s).pendingRetries,1);
 assert.throws(()=>advanceSession(s,8));assert.throws(()=>createSession([a],{mode:'fake'}));
});
