import test from 'node:test';
import assert from 'node:assert/strict';
import {appendDemoCards,DEMO_WORDS,DEMO_SOURCE} from '../extension/demo-cards.js';
import {makeCard,schedule,stats,dueCards} from '../extension/core.js';
import {createSession,currentQuestion,questionOptions} from '../extension/study-session.js';
test('demo deck: 50 unique, complete, immediately due cards without fabricated learning activity',()=>{
 const cards=[],now=Date.now();
 assert.deepEqual(appendDemoCards(cards,now),{added:50,skipped:0,total:50});
 assert.equal(DEMO_WORDS.length,50);
 assert.equal(new Set(cards.map(c=>c.word)).size,50);
 assert.equal(new Set(cards.map(c=>c.meaning)).size,50);
 assert.equal(new Set(cards.map(c=>c.id)).size,50);
 assert.ok(cards.every(c=>c.word&&c.meaning&&c.example&&c.source===DEMO_SOURCE));
 assert.equal(dueCards(cards,now).length,50);
 assert.deepEqual(stats(cards,now),{total:50,due:50,learned:0,reviews:0,accuracy:null});
 assert.ok(cards.some(c=>c.verbForms?.v2&&c.verbForms?.v3));
 for(const word of ['curious','inform','surrender','pencil'])assert.ok(!DEMO_WORDS.includes(word));
});
test('demo deck: existing words and their different translations or review data are never overwritten or duplicated',()=>{
 const old=schedule(makeCard({word:'ABANDON,',meaning:'vazgeçmek',example:'My sentence.',source:'Manuel giriş'},1000),4,2000);
 const other=makeCard({word:'curious',meaning:'meraklı'},1000);
 const cards=[old,other],before=structuredClone(cards);
 assert.deepEqual(appendDemoCards(cards,3000),{added:49,skipped:1,total:51});
 assert.deepEqual(cards.slice(0,2),before);
 assert.deepEqual(appendDemoCards(cards,4000),{added:0,skipped:50,total:51});
});
test('demo deck: all 50 questions support 4-option recall and normal review modes',()=>{
 const cards=[],now=Date.now();appendDemoCards(cards,now);
 const session=createSession(cards,{mode:'choice',scope:'due',limit:Infinity,now});
 assert.equal(session.total,50);
 assert.ok(currentQuestion(session));
 for(const card of cards){
   const options=questionOptions(card,cards);
   assert.equal(options.length,4);assert.equal(new Set(options).size,4);
   assert.ok(options.includes(card.meaning));
 }
 for(const mode of ['flashcard','typing'])assert.equal(createSession(cards,{mode,limit:10,scope:'due',now}).total,10);
});
