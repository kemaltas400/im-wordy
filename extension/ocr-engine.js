/* Low-level OCR adapter. It is shared by the extension worker and Node tests.
 * Uses the bundled Apache-2.0 Tesseract WASM core and local English model. */
globalThis.ImWordyOCR = {
  async create(coreFactory, wasmBinary, trainedData) {
    if (typeof coreFactory !== 'function') throw new Error('OCR çekirdeği bulunamadı.');
    const core = await coreFactory({wasmBinary:new Uint8Array(wasmBinary)});
    core.FS.writeFile('/eng.traineddata',new Uint8Array(trainedData));
    const api = new core.TessBaseAPI();
    // Absolute data directory makes initialization independent of worker URL / cwd.
    if(api.Init('/', 'eng', 1) !== 0) {
      if(typeof core.destroy === "function")core.destroy(api);
      throw new Error('İngilizce OCR modeli başlatılamadı.');
    }
    return {
      recognize(pngBytes, mode=7) {
        core.FS.writeFile('/input', new Uint8Array(pngBytes));
        try{
          api.SetVariable('tessedit_pageseg_mode',String(mode));
          api.SetVariable('user_defined_dpi','300');
          api.SetVariable('preserve_interword_spaces','0');
          if(api.SetImageFile(1,0)===1)throw new Error('Görsel OCR tarafından açılamadı.');
          api.Recognize(null);
          const raw = api.GetUTF8Text().trim();
          const lines=raw.split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
          const text = raw.replace(/\s+/g,' ');
          const confidence = Math.max(0,Math.min(100,Math.round(api.MeanTextConf()||0)));
          return {text,confidence,lines:lines.length};
        } finally {
          api.Clear();
          core.FS.unlink('/input');
        }
      },
      close() { api.End();if(typeof core.destroy === "function")core.destroy(api); }
    };
  }
};
