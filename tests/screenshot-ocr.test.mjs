import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {decodePNG,encodeGrayPNG,cropRaster} from '../extension/png.js';
const dir=path.dirname(fileURLToPath(import.meta.url)),ext=path.resolve(dir,'../extension');
globalThis.require=createRequire(import.meta.url);
globalThis.__dirname=path.join(ext,'vendor');
globalThis.__filename=path.join(ext,'vendor/tesseract-core-module.js');
globalThis.chrome={runtime:{getURL:p=>path.join(ext,p)}};
globalThis.fetch=async p=>new Response(fs.readFileSync(p));
const {recognizeScreenshot}=await import('../extension/ocr-service.js');
const image=(file)=>'data:image/png;base64,'+fs.readFileSync(path.join(dir,'screenshots',file)).toString('base64');
test('PNG decode and encode preserve grayscale pixel values',async()=>{
  const bytes=fs.readFileSync(path.join(dir,'screenshots/phrase.png')),src=await decodePNG(bytes),crop=cropRaster(src,{x:155,y:190,w:172,h:32,vw:1100,vh:650}),round=await decodePNG(await encodeGrayPNG(crop));
  assert.equal(round.width,crop.width);assert.deepEqual(round.gray,crop.gray);
});
test('real bundled WASM reads a phrase selected from a full page screenshot',async()=>{
  const result=await recognizeScreenshot(image('phrase.png'),{x:155,y:195,w:160,h:26,vw:1100,vh:650});
  console.log('OCR phrase:',result);assert.equal(result.text.toLowerCase(),'million people');
});
test('real bundled WASM reads a multi-line comic speech bubble',async()=>{
  const result=await recognizeScreenshot(image('comic-sentence.png'),{x:195,y:185,w:390,h:100,vw:1050,vh:600});
  console.log('OCR sentence:',result);assert.equal(result.text.toLowerCase(),'every journey starts with a curious mind.');
});
test('reject malformed screenshot',async()=>{await assert.rejects(recognizeScreenshot('data:image/png;base64,YWJj',{x:0,y:0,w:100,h:100,vw:100,vh:100}));});
test('bundled OCR reads small three-line stylized white comic balloon',async()=>{
 const result=await recognizeScreenshot(image('tiny-comic-bubble.png'),{x:126,y:85,w:142,h:57,vw:480,vh:260});
 console.log('Small comic:',result);
 assert.equal(result.text.toLowerCase(),'magicians keep a secret in their pockets.');
});
test('bundled OCR reads inverted three-line lettering',async()=>{
 const result=await recognizeScreenshot(image('tiny-comic-inverted.png'),{x:126,y:85,w:142,h:57,vw:480,vh:260});
 console.log('Inverted comic:',result);
 assert.equal(result.text.toLowerCase(),'magicians keep a secret in their pockets.');
});
test('ranking does not prefer a high-confidence two-word fragment over complete multiline result',async()=>{
 const {rankOCR}=await import('../extension/ocr-service.js');
 assert.ok(rankOCR({text:'MAGICIANS KEEP A SECRET IN THEIR POCKETS.',confidence:84,lines:3},3)>rankOCR({text:'MAGICIANS KEEP',confidence:97,lines:1},3));
});
test('very small speech balloon (roughly 8 px letters) stays in reading order',async()=>{
 const result=await recognizeScreenshot(image('very-tiny-comic.png'),{x:82,y:55,w:92,h:37,vw:312,vh:169});
 console.log('Very small comic:',result);
 // At this resolution punctuation is not guaranteed; require every word, in order.
 assert.equal(result.text.toLowerCase().replace(/[.,!?]$/,''),'magicians keep a secret in their pockets');
});
