import test from 'node:test';
import assert from 'node:assert/strict';
import {correctionInput,parseCorrection,correctionPrompt,CORRECTION_SCHEMA} from '../extension/ocr-correction.js';
import {createSentenceModel} from '../extension/sentence-model.js';
const raw="IT'LL HANDLE --",alternative="I'LL HANDLE --";
const input=correctionInput(raw,[{text:alternative,confidence:24},{text:raw,confidence:27},{text:alternative,confidence:40}]);
test('OCR alternative suggestion preserves source interruption and is not a verified reading',()=>{
 assert.equal(input.original,raw);assert.equal(input.readings.length,1);
 assert.deepEqual(parseCorrection(JSON.stringify({suggestion:alternative}),input),{suggestion:alternative,basis:'alternate'});
 assert.deepEqual(parseCorrection(JSON.stringify({suggestion:raw}),input),{suggestion:'',basis:'none'});
 assert.match(correctionPrompt(input),/cannot see the image/);
});
test('small OCR typo edits are only suggestions; completing a sentence or changing number is rejected',()=>{
 const original=correctionInput('SURRENOER --');
 assert.deepEqual(parseCorrection(JSON.stringify({suggestion:'SURRENDER --'}),original),{suggestion:'SURRENDER --',basis:'minor-edit'});
 for(const suggestion of ['SURRENDER NOW, I WILL NOT FIGHT.','SURRENDER.','SURRENDER -- AND LEAVE'])assert.equal(parseCorrection(JSON.stringify({suggestion}),original).suggestion,'');
 assert.equal(parseCorrection(JSON.stringify({suggestion:'I HAVE 3.'}),correctionInput('I HAVE 2.')).suggestion,'');
 assert.throws(()=>parseCorrection('not json',original));
});
test('real adapter uses English structured correction schema and destroys the session, no auto-download',async()=>{
 let destroyed=0;
 const engine=createSentenceModel({api:{availability:async()=> 'available',create:async()=>({prompt:async(prompt,opts)=>{assert.match(prompt,/OCR review/);assert.deepEqual(opts.responseConstraint,CORRECTION_SCHEMA);return JSON.stringify({suggestion:alternative});},destroy(){destroyed++;}})}});
 assert.deepEqual(await engine.correct(raw,input.readings),{suggestion:alternative,basis:'alternate'});assert.equal(destroyed,1);
 const unavailable=createSentenceModel({api:{availability:async()=> 'downloadable',create:()=>{throw Error('Do not start download');}}});
 await assert.rejects(unavailable.correct(raw,input.readings),/hazır değil/);
});
