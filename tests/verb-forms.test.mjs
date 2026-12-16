import test from 'node:test';
import assert from 'node:assert/strict';
import {knownVerbForms,resolveVerbForms,sanitizeVerbForms,formsLabel} from '../extension/verb-forms.js';
import {makeCard,schedule} from '../extension/core.js';
import {parseAnalysis,vocabularySpan,analysisPrompt} from '../extension/sentence-analysis.js';
const simple=(v1,v2,v3)=>({v1,v2,v3,modal:false});
test('irregular and auxiliary verbs resolve from base, past, participle and inflection',()=>{
 for(const word of ['go','goes','went','gone','going'])assert.deepEqual(knownVerbForms(word),simple('go','went','gone'));
 for(const word of ['am','is','are','was','were','been','being'])assert.deepEqual(knownVerbForms(word),simple('be','was / were','been'));
 for(const word of ['have','has','had','having'])assert.deepEqual(knownVerbForms(word),simple('have','had','had'));
 for(const word of ['do','does','did','done',"didn't"])assert.deepEqual(knownVerbForms(word),simple('do','did','done'));
 assert.deepEqual(knownVerbForms('written'),simple('write','wrote','written'));
 assert.equal(knownVerbForms('pencil'),null);
});
test('regular spellings and phrasal verbs use the same particle throughout',()=>{
 assert.deepEqual(knownVerbForms('studied'),simple('study','studied','studied'));
 assert.deepEqual(knownVerbForms('stopping'),simple('stop','stopped','stopped'));
 assert.deepEqual(knownVerbForms('liked'),simple('like','liked','liked'));
 assert.deepEqual(knownVerbForms('gave up'),simple('give up','gave up','given up'));
 assert.deepEqual(knownVerbForms('looked after'),simple('look after','looked after','looked after'));
 assert.equal(knownVerbForms('gave the'),null);
});
test('modal verbs have no fabricated ordinary V2/V3',()=>{
 assert.deepEqual(knownVerbForms('can'),{v1:'can',v2:'',v3:'',modal:true,related:'could'});
 assert.deepEqual(knownVerbForms("won't"),{v1:'will',v2:'',v3:'',modal:true,related:'would'});
 assert.equal(knownVerbForms('must').v3,'');
 assert.equal(knownVerbForms('ought to').v1,'ought');
 assert.equal(sanitizeVerbForms({v1:'pencil',modal:true}),null);
 assert.equal(sanitizeVerbForms({v1:'go',v2:'went'}),null);
});
test('ambiguous surface uses provided contextual lemma, known data overrides incorrect AI forms',()=>{
 assert.equal(knownVerbForms('saw'),null);
 assert.deepEqual(resolveVerbForms('saw',{lemma:'see'}),simple('see','saw','seen'));
 assert.deepEqual(resolveVerbForms('saw',{lemma:'saw'}),simple('saw','sawed','sawn / sawed'));
 assert.deepEqual(resolveVerbForms('went',{lemma:'went',past:'wented',participle:'wented'}),simple('go','went','gone'));
 assert.deepEqual(resolveVerbForms('lie',{lemma:'lie',past:'lied',participle:'lied'}),simple('lie','lied','lied'));
});
test('unknown regular AI verbs validate against actual surface and plausible regular spelling; no invented irregular forms',()=>{
 assert.deepEqual(resolveVerbForms('polished',{lemma:'polish',past:'polished',participle:'polished'}),simple('polish','polished','polished'));
 assert.equal(resolveVerbForms('polished',{lemma:'jump',past:'jumped',participle:'jumped'}),null);
 assert.equal(resolveVerbForms('glorp',{lemma:'glorp',past:'glarp',participle:'glurpen'}),null);
});
test('AI picks noun, main, auxiliary and modal verbs without grammar roles; filters pronouns and articles',()=>{
 const text='She has written a letter and can give up.';
 const analysis=parseAnalysis(JSON.stringify({isSentence:true,vocabulary:[
 {text:'She',kind:'verb',gloss:''},{text:'a',kind:'auxiliary',gloss:''},
 {text:'has',kind:'auxiliary',gloss:'',lemma:'have',past:'had',participle:'had'},
 {text:'written',kind:'verb',gloss:'',lemma:'write',past:'wrote',participle:'written'},
 {text:'letter',kind:'noun',gloss:''},{text:'can',kind:'modal',gloss:'',lemma:'can',past:'could',participle:'canned'},
 {text:'give up',kind:'verb_phrase',gloss:'',lemma:'give up',past:'gave up',participle:'given up'}
 ]}),text);
 assert.deepEqual(analysis.vocabulary.map(v=>v.text),['has','written','letter','can','give up']);
 assert.equal(analysis.vocabulary[0].verbForms.v1,'have');
 assert.equal(analysis.vocabulary[1].verbForms.v3,'written');
 assert.equal(analysis.vocabulary[2].verbForms,undefined);
 assert.equal(analysis.vocabulary[3].verbForms.v3,'');
 assert.equal(analysis.vocabulary[4].verbForms.v3,'given up');
 // Re-validation in the background must preserve contextual forms.
 assert.deepEqual(parseAnalysis(JSON.stringify(analysis),text),analysis);
 assert.equal(vocabularySpan(text,'a letter','verb_phrase'),null);
 assert.equal(vocabularySpan(text,'give','noun'),null);
 assert.match(analysisPrompt('I have a pencil.'),/have \(verb, have\/had\/had\), pencil/);
});
test('card forms are optional, survive scheduling and can be exported as JSON',()=>{
 const forms=knownVerbForms('written');
 const card=makeCard({word:'written',meaning:'yazmak',verbForms:forms},1000);
 assert.deepEqual(card.verbForms,forms);
 const reviewed=schedule(card,4,2000);
 assert.deepEqual(reviewed.verbForms,forms);
 assert.deepEqual(JSON.parse(JSON.stringify(reviewed)).verbForms,forms);
 assert.equal(makeCard({word:'pencil',meaning:'kalem'}).verbForms,undefined);
 assert.match(formsLabel(forms),/V1 write · V2 wrote · V3 written/);
});
test('inform and surrender have complete regular forms even when AI provides no forms',()=>{
 assert.deepEqual(knownVerbForms('INFORM'),{v1:'inform',v2:'informed',v3:'informed',modal:false});
 assert.deepEqual(knownVerbForms('SURRENDER'),{v1:'surrender',v2:'surrendered',v3:'surrendered',modal:false});
});
