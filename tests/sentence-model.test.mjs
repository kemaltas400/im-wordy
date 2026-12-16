import test from 'node:test';
import assert from 'node:assert/strict';
import {createSentenceModel} from '../extension/sentence-model.js';
import {parseAnalysis,literalSpan,nounSpan,fallbackAnalysis,likelySentence,RESPONSE_SCHEMA} from '../extension/sentence-analysis.js';
const text='I have a pencil.';
const analysis={isSentence:true,vocabulary:[{text:'pencil',kind:'noun',gloss:'writing instrument'}]};
test('AI noun-only JSON returns pencil, not articles, pronouns or auxiliaries',()=>{
 assert.deepEqual(parseAnalysis(JSON.stringify(analysis),text),analysis);
 const dirty={...analysis,vocabulary:[...analysis.vocabulary,{text:'I',kind:'noun',gloss:'person'},{text:'have',kind:'noun',gloss:'own'},{text:'a',kind:'noun',gloss:'one'},{text:'pencil',kind:'noun',gloss:'duplicate'},{text:'pencils',kind:'noun',gloss:'invented'},{text:'a pencil',kind:'noun_phrase',gloss:'article'},{text:'have a pencil',kind:'noun_phrase',gloss:'verb phrase'},{text:'pencil',kind:'verb',gloss:'wrong category'}]};
 assert.deepEqual(parseAnalysis(JSON.stringify(dirty),text),analysis);
 assert.equal(nounSpan(text,'have','noun'),null);
});
test('literal noun phrases, inflections and source capitalization are preserved',()=>{
 const source='She gave up her old habits and found a TIME MACHINE.';
 const output=parseAnalysis(JSON.stringify({isSentence:true,vocabulary:[{text:'gave up',kind:'noun_phrase',gloss:'stop'},{text:'habit',kind:'noun',gloss:'partial'},{text:'habits',kind:'noun',gloss:'regular behaviors'},{text:'time machine',kind:'noun_phrase',gloss:'device for traveling through time'}]}),source);
 assert.deepEqual(output.vocabulary.map(v=>v.text),['habits','TIME MACHINE']);
 assert.equal(literalSpan(source,'habit'),null);
});
test('AI can classify a noun phrase as not a sentence and sentences without nouns have no guesses',()=>{
 assert.deepEqual(parseAnalysis(JSON.stringify({isSentence:false,vocabulary:[]}), 'million people'),{isSentence:false,vocabulary:[]});
 assert.deepEqual(parseAnalysis(JSON.stringify({isSentence:true,vocabulary:[]}), 'I am tired.'),{isSentence:true,vocabulary:[]});
});
test('malformed AI response is rejected and unavailable AI does not show all words',()=>{
 assert.throws(()=>parseAnalysis('unstructured',text));
 assert.throws(()=>parseAnalysis(JSON.stringify({isSentence:true,parts:[]}),text));
 const basic=fallbackAnalysis(text,'AI unavailable');assert.equal(basic.mode,'unavailable');assert.equal(basic.isSentence,true);assert.deepEqual(basic.vocabulary,[]);assert.equal(basic.words,undefined);
 assert.equal(likelySentence('million people'),false);assert.equal(likelySentence('million people.'),false);assert.equal(likelySentence('Stay curious.'),true);
});
test('real adapter requests English-only structured output, destroys each session',async()=>{
  let calls=[],destroy=0;
  const api={availability:async opts=>{calls.push(['availability',opts]);return 'available';},create:async opts=>{calls.push(['create',opts]);return {prompt:async(prompt,options)=>{assert.ok(prompt.includes(text));assert.deepEqual(options.responseConstraint,RESPONSE_SCHEMA);return JSON.stringify(analysis);},destroy(){destroy++;}};}};
  const engine=createSentenceModel({api});assert.deepEqual(await engine.analyze(text),analysis);
  assert.deepEqual(calls[0][1].expectedInputs,[{type:'text',languages:['en']}]);assert.deepEqual(calls[1][1].expectedOutputs,[{type:'text',languages:['en']}]);assert.equal(destroy,1);
});
test('explicit setup invokes create synchronously and receives model progress',async()=>{
  let called=false,progress=0;
  const api={availability:async()=>{throw Error('must not await before create');},create:async opts=>{called=true;opts.monitor({addEventListener:(name,fn)=>fn({loaded:.5})});return {prompt:async()=>JSON.stringify(analysis),destroy(){}};}};
  const promise=createSentenceModel({api}).analyze(text,{allowDownload:true,onProgress:value=>progress=value});
  assert.equal(called,true);await promise;assert.equal(progress,.5);
});
test('without user setup model download is not triggered automatically',async()=>{
  const api={availability:async()=> 'downloadable',create:async()=>{throw Error('must not auto download');}};
  await assert.rejects(createSentenceModel({api}).analyze(text),/hazır değil/);
});
test('unavailable model and oversized selection reject instead of inventing analysis',async()=>{
  const api={availability:async()=> 'available',create:async()=>{throw Error('unavailable');}};
  await assert.rejects(createSentenceModel({api}).analyze('a '.repeat(500)),/800/);
  await assert.rejects(createSentenceModel({api}).analyze(text),/unavailable/);
});
