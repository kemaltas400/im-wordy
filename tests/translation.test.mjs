import test from 'node:test';import assert from 'node:assert/strict';
import {classify,splitText,offlineLookup,cleanText} from '../extension/translation.js';
test('word auto-save classification',()=>{assert.equal(classify('curious').kind,'word');assert.equal(classify('curious!').kind,'word');});
test('short phrase optional saving',()=>{assert.deepEqual(classify('million people'),{kind:'text',canSave:true,tokens:2});assert.equal(offlineLookup('million people',classify('million people')).meaning,'milyon insan');});
test('sentence no auto-saving or optional saving',()=>{assert.equal(classify('I like this book.').kind,'text');assert.equal(classify('I like this book.').canSave,false);assert.equal(classify('Every journey starts with a curious mind').canSave,false);});
test('long sentence split does not discard words',()=>{const long=Array(70).fill('Every journey starts with a curious mind.').join(' '),chunks=splitText(long);assert.equal(cleanText(chunks.join(' ')),cleanText(long));assert.ok(chunks.every(c=>new TextEncoder().encode(c).length<=450));});
