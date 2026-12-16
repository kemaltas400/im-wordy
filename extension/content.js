(() => {
  if(window.__lexoraInstalled)return;
  window.__lexoraInstalled=true;
  const css=`
  :host{all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none;font-family:"Segoe UI",Inter,system-ui,Arial,sans-serif;color:#24382e}
  *{box-sizing:border-box}p,h3{margin:0}button,input,textarea{font:inherit}button{cursor:pointer}button:disabled{cursor:default;opacity:.7}[hidden]{display:none!important}
  button:focus-visible,input:focus-visible,textarea:focus-visible{outline:2px solid #75a771;outline-offset:2px}
  .panel{position:absolute;pointer-events:auto;width:min(350px,calc(100vw - 24px));max-height:calc(100vh - 24px);display:flex;flex-direction:column;overflow:hidden;padding:15px 16px 14px;background:#fffefa;border:1px solid #dce3d9;border-radius:13px;box-shadow:0 8px 30px #163b2e2c;font-size:13px;line-height:1.5}
  .top{display:flex;align-items:center;justify-content:space-between;padding-bottom:9px;border-bottom:1px solid #e4e9e1;margin-bottom:12px;flex:none;cursor:grab;touch-action:none;user-select:none}.top.dragging{cursor:grabbing}
  .panel-body{min-height:0;min-width:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#b6c6b2 transparent;padding:0 1px}
  .brand{display:flex;align-items:center;gap:7px;font-weight:720;letter-spacing:-.35px;font-size:15px;color:#173b2e}.mark{display:grid;place-items:center;width:24px;height:24px;background:#153d33;color:#fffdf2;border-radius:6px;font-size:16px;font-weight:850;letter-spacing:-.7px}.grip{width:11px;height:16px;margin-left:auto;margin-right:9px;background-image:radial-gradient(circle,#839287 1.1px,transparent 1.5px);background-size:6px 6px;background-position:center;flex:none}.close{border:0;background:transparent;border-radius:6px;width:27px;height:27px;color:#486554;font-size:20px;line-height:1}.close:hover{background:#edf2e9}
  .kicker{font-size:10px;color:#68796e;font-weight:650;text-transform:uppercase;letter-spacing:.55px;margin:0 0 4px}.word{font-size:26px;font-weight:740;color:#173b2e;line-height:1.17;letter-spacing:-.7px;overflow-wrap:anywhere;margin:0 0 4px}.meaning{font-size:18px;font-weight:650;color:#315d43;overflow-wrap:anywhere;margin:0 0 10px}.source-text{color:#41594a;font-size:13px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere;padding:9px 10px;border:1px solid #e2e8df;background:#f4f6f1;border-radius:7px;margin:0 0 9px}.text-meaning{font-size:15px;font-weight:620;line-height:1.6;color:#214a35;white-space:pre-wrap;overflow-wrap:anywhere;margin:0 0 10px}
  .example{border-left:2px solid #bed2b5;padding:2px 0 2px 10px;margin:3px 0 11px;font-size:12px;color:#415748;line-height:1.55;overflow-wrap:anywhere}.example .kicker{margin-bottom:3px;color:#617565}
  .meta-row{display:flex;align-items:center;gap:4px 8px;flex-wrap:wrap;margin:7px 0;color:#657268;font-size:11px;line-height:1.45}.meta{font-size:11px;color:#657268;margin:0}.source-meta{overflow-wrap:anywhere}.meta-row .meta+.meta::before{content:"· ";color:#91a193}.hint{font-size:12px;line-height:1.5;color:#5c6e60;margin:6px 0;overflow-wrap:anywhere}
  .setup-line{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:11px;line-height:1.5;color:#826531;margin:5px 0 9px;padding:5px 7px;background:#f8f3e7;border-radius:6px}.setup-line .quiet{color:#6e5423;min-height:24px;padding:2px 3px;font-size:11px;white-space:nowrap}
  .status{display:flex;align-items:center;gap:5px;font-size:12px;color:#346342;font-weight:650;margin:7px 0 8px;padding:0;line-height:1.45}.button{display:block;width:100%;border:1px solid transparent;border-radius:8px;padding:8px 10px;min-height:35px;font-size:12px;font-weight:650;background:#244c3c;color:white;margin-top:7px;white-space:normal;overflow-wrap:anywhere}.button.secondary{color:#315340;background:#f0f3ec;border-color:#dce5d8}.button:hover:not(:disabled){filter:brightness(.96)}.inline{display:flex;gap:7px;margin:0}.inline>.button{flex:1;min-width:0;margin-top:0}
  .aux-actions{display:flex;align-items:center;flex-wrap:wrap;gap:2px 12px;margin:8px 0 0;padding-top:7px;border-top:1px solid #e7ebe3}.quiet{background:none;border:0;padding:4px 1px;text-align:left;color:#496753;font-size:11px;font-weight:620;line-height:1.4;min-height:26px;text-decoration:underline;text-underline-offset:3px;white-space:normal;overflow-wrap:anywhere}.quiet:hover:not(:disabled){color:#173b2e}.quiet.danger-link{color:#92604d}.quiet.danger-link:hover{color:#a34432}
  .field{width:100%;border:1px solid #ceddca;background:#fff;border-radius:7px;padding:9px;color:#173f36;margin:5px 0}.field:focus{outline-color:#75a771}.error{color:#a34432;font-size:12px;line-height:1.5;margin:7px 0;overflow-wrap:anywhere}.busy{font-size:14px;font-weight:600;padding:7px 0}.progress{height:5px;background:#e8eee1;border-radius:4px;overflow:hidden;margin:5px 0 8px}.progress>span{display:block;height:100%;background:#78a66b;transition:width .2s}
  .shade{position:absolute;inset:0;pointer-events:auto;cursor:crosshair;background:rgba(8,31,26,.23);touch-action:none;user-select:none}.instruction{position:absolute;pointer-events:none;top:16px;left:50%;transform:translateX(-50%);padding:12px 17px;background:#163f35;color:white;border-radius:10px;font-size:13px;font-weight:650;box-shadow:0 5px 20px #0003;text-align:center;max-width:90vw}.rect{position:absolute;pointer-events:none;border:2px solid #b9f374;background:#b9f37422;box-shadow:0 0 0 9999px #0003}
  .sentence-lab{border-top:1px solid #e2e8df;margin-top:9px;padding-top:10px}.sentence-lab h3{font-size:13px;color:#173b2e;margin:0 0 5px;font-weight:680}.sentence-chips{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0}.term-chip{border:1px solid #d6e2d0;border-radius:7px;padding:6px 8px;font-size:12px;color:#2e543d;background:#f4f7f0;text-align:left;overflow-wrap:anywhere;max-width:100%}.term-chip:hover:not(:disabled){background:#e5eedc}.term-chip.saved{background:#e2efda;color:#2d5a3d;border-color:#a9c79c}.sentence-feedback{font-size:12px;color:#35714d;margin:4px 0;overflow-wrap:anywhere}.sentence-feedback:empty{display:none}.sentence-feedback.error{color:#a84332}
  .verb-block{margin:7px 0 12px;padding:8px 9px;background:#f1f5ef;border:1px solid #e0e9dd;border-radius:8px}.verb-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.verb-cell{min-width:0;font-size:12px;line-height:1.4;color:#244a36;overflow-wrap:anywhere}.verb-cell strong{display:block;font-weight:650}.verb-label{display:block;font-size:10px;font-weight:600;color:#657568}.verb-note{font-size:10px;color:#657568;margin:5px 0 0;line-height:1.4}.term-verb{flex:1 1 100%;min-width:0;display:flex;gap:8px;align-items:center;border-bottom:1px solid #e5ebe2;padding:3px 0 6px}.term-verb .term-chip{flex:none;max-width:46%}.verb-mini{flex:1;min-width:0}.verb-mini .verb-cell{font-size:11px}.verb-edit{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.verb-edit .field{min-width:0}
  .suggestion-tabs{display:flex;gap:3px;padding:3px;background:#eef2eb;border-radius:8px;margin:7px 0 6px}.suggestion-tab{flex:1;border:0;background:none;border-radius:6px;padding:7px 5px;color:#597264;font-size:11px;font-weight:650;line-height:1.35;min-width:0}.suggestion-tab[aria-pressed="true"]{background:#fff;color:#244c3c;box-shadow:0 1px 3px #173b2e13}.sentence-chips{display:flex;flex-direction:column;gap:0;margin:3px 0 6px}.sentence-chips .term-chip{width:100%;display:grid;grid-template-columns:minmax(75px,.95fr) minmax(0,1.25fr) 24px;align-items:center;gap:7px;border:0;border-bottom:1px solid #e5ebe2;border-radius:0;background:transparent;padding:7px 4px;min-height:36px;max-width:none}.sentence-chips .term-chip:hover:not(:disabled){background:#edf3e9}.sentence-chips .term-chip.saved{background:#e9f2e4;opacity:1}.term-word{font-weight:680;color:#244735;font-size:12px;overflow-wrap:anywhere}.term-meaning{color:#4f6557;font-size:12px;line-height:1.35;overflow-wrap:anywhere}.term-add{display:grid;place-items:center;background:#e9efe5;border-radius:6px;width:24px;height:24px;font-size:16px;font-weight:650;color:#366148}.term-chip.saved .term-add{background:#cfe5c7}.sentence-forms{display:grid;gap:0;margin:4px 0}.form-row{display:grid;grid-template-columns:minmax(70px,.8fr) minmax(0,1.6fr);gap:7px;align-items:center;padding:7px 3px;border-bottom:1px solid #e5ebe2}.form-word{color:#244735;font-size:12px;overflow-wrap:anywhere}.forms-disclosure{margin:0 0 7px}.form-row:last-child,.sentence-chips .term-chip:last-child{border-bottom:0}
  .ocr-correction{border:1px solid #e0e7dc;border-radius:8px;background:#f3f6ef;padding:7px 9px;margin:8px 0}.ocr-correction .quiet{min-height:24px;font-size:11px}.ocr-correction .meta{line-height:1.4;margin:3px 0}.ocr-candidate{font-size:13px;color:#214a34;font-weight:650;overflow-wrap:anywhere;margin:6px 0}.ocr-suggestion{border-top:1px solid #dfe8db;padding-top:3px}.ocr-suggestion .button{min-height:31px}
  @media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
  `;
  let host,shadow,generation=0,pendingAnchor=null,activePanel=null,panelBody=null,panelObserver=null;
  function setup(){if(host?.isConnected)return;host=document.createElement('div');host.id='lexora-capture';shadow=host.attachShadow({mode:'closed'});const style=document.createElement('style');style.textContent=css;shadow.append(style);document.documentElement.append(host);}
  function remove(){pendingAnchor=null;generation++;panelObserver?.disconnect();panelObserver=null;activePanel=null;panelBody=null;host?.remove();host=null;shadow=null;}
  function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
  function button(text,fn,secondary=false){const e=element('button','button'+(secondary?' secondary':''),text);e.addEventListener('click',fn);return e;}
  function quiet(text,fn,danger=false){const e=element('button','quiet'+(danger?' danger-link':''),text);e.type='button';e.addEventListener('click',fn);return e;}
  async function send(type,data={}){const r=await chrome.runtime.sendMessage({type,...data});if(!r?.ok)throw Error(r?.error||'I\'m Wordy bağlantısı kurulamadı.');return r.data;}
  // Keep the header alive across loading, OCR progress, result and edit views.
  // This also keeps pointer capture and the user's chosen placement intact.
  function positionPanel(p,x,y){
    const bounds=p.getBoundingClientRect(),margin=12;
    p.style.left=Math.max(margin,Math.min(x,innerWidth-bounds.width-margin))+'px';
    p.style.top=Math.max(margin,Math.min(y,innerHeight-bounds.height-margin))+'px';
  }
  function keepPanelVisible(){
    if(!activePanel?.isConnected)return;
    const r=activePanel.getBoundingClientRect();
    positionPanel(activePanel,r.left,r.top);
  }
  window.addEventListener('resize',keepPanelVisible);
  function makeDraggable(p,top){
    let drag=null;
    function end(e){
      if(!drag||e.pointerId!==drag.id)return;
      drag=null;top.classList.remove('dragging');
      if(top.hasPointerCapture(e.pointerId))top.releasePointerCapture(e.pointerId);
    }
    top.addEventListener('pointerdown',e=>{
      if(drag||!e.isPrimary||e.button!==0||e.target.closest('button'))return;
      const r=p.getBoundingClientRect();
      drag={id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top};
      top.setPointerCapture(e.pointerId);top.classList.add('dragging');
      e.preventDefault();e.stopPropagation();
    });
    top.addEventListener('pointermove',e=>{
      if(!drag||e.pointerId!==drag.id)return;
      positionPanel(p,e.clientX-drag.x,e.clientY-drag.y);
      e.preventDefault();e.stopPropagation();
    });
    top.addEventListener('pointerup',end);
    top.addEventListener('pointercancel',end);
    top.addEventListener('lostpointercapture',end);
  }
  function panel(anchor){
    setup();
    if(activePanel?.isConnected){
      panelBody.replaceChildren();
      panelBody.scrollTop=0;
      return panelBody;
    }
    for(const e of [...shadow.children])if(e.tagName!=='STYLE')e.remove();
    const p=element('section','panel');p.setAttribute('role','dialog');p.setAttribute('aria-label','I\'m Wordy çeviri');
    const top=element('div','top');top.title='Pencereyi taşımak için sürükle';
    const brand=element('div','brand');brand.append(element('span','mark','W'),element('span','','I\'m Wordy'));
    const grip=element('span','grip');grip.setAttribute('aria-hidden','true');
    const close=element('button','close','×');close.title='Kapat';close.setAttribute('aria-label','Kapat');close.addEventListener('click',remove);
    top.append(brand,grip,close);
    const body=element('div','panel-body');p.append(top,body);shadow.append(p);
    activePanel=p;panelBody=body;
    const width=Math.min(350,innerWidth-24);
    const x=anchor?Math.min(innerWidth-width-12,Math.max(12,anchor.right+14)):innerWidth-width-12;
    positionPanel(p,x,anchor?Math.min(Math.max(anchor.top,12),Math.max(12,innerHeight-270)):16);
    makeDraggable(p,top);
    panelObserver=new ResizeObserver(keepPanelVisible);panelObserver.observe(p);
    return body;
  }
  function loading(anchor,text,percent){const p=panel(anchor);const busy=element('div','busy',text);busy.setAttribute('role','status');p.append(busy);if(Number.isFinite(percent)){const progress=element('div','progress'),fill=element('span');fill.style.width=Math.max(0,Math.min(100,percent))+'%';progress.append(fill);p.append(progress);}return p;}
  function error(anchor,message){const p=panel(anchor);const notice=element('p','error',message);notice.setAttribute('role','alert');p.append(notice,button('Yeniden seç',()=>{window.getSelection()?.removeAllRanges();start({});},true));}
  function input(parent,value,placeholder){const e=element('input','field');e.value=value||'';e.placeholder=placeholder;e.setAttribute('aria-label',placeholder);e.maxLength=180;parent.append(e);return e;}
  function verbBlock(forms,compact=false){
    const block=element('div',compact?'verb-mini':'verb-block');
    if(!compact)block.append(element('p','kicker','Fiil olarak · çekimler'));
    const grid=element('div','verb-grid');
    for(const [label,value] of [['V1',forms.v1],['V2',forms.v2],['V3',forms.v3]]){
      const cell=element('div','verb-cell');cell.append(element('span','verb-label',label),element('strong','',value||'—'));grid.append(cell);
    }
    block.append(grid);
    if(forms.modal)block.append(element('p','verb-note','Modal fiil: normal V2/V3 yok.'+(forms.related?' İlişkili: '+forms.related+'.':'')));
    return block;
  }
  function sentenceLab(p,data,ocr){
    const section=element('div','sentence-lab');
    section.hidden=!data.sentenceHint;
    if(data.sentenceHint)section.append(element('p','hint','Kelime önerileri hazırlanıyor…'));
    p.append(section);
    let wholePhrase=null;
    const finish=analysis=>{
      if(!section.isConnected)return;
      if(wholePhrase)wholePhrase.hidden=analysis.isSentence;
      section.replaceChildren();
      section.hidden=!analysis.isSentence;
      if(!analysis.isSentence)return;
      if(analysis.mode!=='ai'){
        section.append(element('p','hint','İsim ve fiil önerileri için AI modeli gerekli.'));
        if(analysis.needsSetup)section.append(quiet('AI kelime modelini hazırla',()=>send('open-sentence-setup').then(remove).catch(e=>{section.append(element('p','error',e.message));})));
        else if(analysis.reason)section.append(element('p','hint',analysis.reason));
        return;
      }
      const terms=analysis.vocabulary||[];
      if(!terms.length){section.hidden=true;return;}
      section.append(element('h3','','İsim ve fiil önerileri'));
      const chips=element('div','sentence-chips'),feedback=element('p','sentence-feedback','');
      feedback.setAttribute('aria-live','polite');
      const verbs=terms.filter(t=>['verb','verb_phrase','auxiliary','modal'].includes(t.kind));
      const formsPanel=element('div','sentence-forms');
      formsPanel.hidden=true;
      if(verbs.length){
        const tabs=element('div','suggestion-tabs');
        tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Kelime önerisi görünümü');
        const meaningsTab=element('button','suggestion-tab','Kelimeler'),formsTab=element('button','suggestion-tab','Fiil çekimleri');
        for(const tab of [meaningsTab,formsTab])tab.type='button';
        const switchTab=showForms=>{
          chips.hidden=showForms;formsPanel.hidden=!showForms;feedback.hidden=showForms;
          meaningsTab.setAttribute('aria-pressed',String(!showForms));formsTab.setAttribute('aria-pressed',String(showForms));
        };
        meaningsTab.addEventListener('click',()=>switchTab(false));formsTab.addEventListener('click',()=>switchTab(true));switchTab(false);
        tabs.append(meaningsTab,formsTab);section.append(tabs);
        for(const term of verbs){
          const row=element('div','form-row');
          row.append(element('strong','form-word',term.text));
          if(term.verbForms)row.append(verbBlock(term.verbForms,true));
          else row.append(element('span','verb-note','Çekimler doğrulanamadı.'));
          formsPanel.append(row);
        }
      }
      section.append(chips,formsPanel,feedback);
      const jobs=[];
      for(const term of terms){
        const details={text:data.word,term:term.text,kind:term.kind,gloss:term.gloss,verbForms:term.verbForms,confidence:ocr?.confidence};
        const chip=element('button','term-chip');
        const head=element('span','term-word',term.text),meaning=element('span','term-meaning','…'),add=element('span','term-add','+');
        meaning.setAttribute('aria-label','Anlam yükleniyor');add.setAttribute('aria-hidden','true');
        chip.type='button';chip.title=term.text+' kelimesini kasaya ekle';chip.setAttribute('aria-label',term.text+' kasaya ekle');
        chip.append(head,meaning,add);
        let savedMeaning='';
        jobs.push(async()=>{
          try{
            const r=await send('preview-sentence-word',details);
            if(!chip.isConnected||savedMeaning)return;
            meaning.textContent=r.meaning;meaning.setAttribute('aria-label',r.meaning);
            chip.setAttribute('aria-label',term.text+' — '+r.meaning+' · kasaya ekle');
            chip.title=r.meaning+' · Kasaya ekle';
          }catch(e){
            if(!chip.isConnected||savedMeaning)return;
            meaning.textContent='Anlam alınamadı';meaning.setAttribute('aria-label','Anlam alınamadı; kaydetmek için yeniden dene');
            meaning.title=e.message;
          }
        });
        chip.addEventListener('click',async()=>{
          if(chip.disabled)return;
          chip.disabled=true;add.textContent='…';
          feedback.textContent='Kasaya ekleniyor…';feedback.classList.remove('error');
          try{
            const saved=await send('save-sentence-word',details);
            savedMeaning=saved.card.meaning;meaning.textContent=savedMeaning;meaning.setAttribute('aria-label',savedMeaning);
            add.textContent='✓';chip.classList.add('saved');
            chip.title=savedMeaning;chip.setAttribute('aria-label',term.text+': '+savedMeaning+' · kaydedildi');
            feedback.textContent=term.text+(saved.duplicate?' · Zaten kasanda':' · Kasaya eklendi');
          }catch(e){
            chip.disabled=false;add.textContent='+';feedback.textContent=e.message;feedback.classList.add('error');
          }
        });
        chips.append(chip);
      }
      // Keep full-sentence translation visible. Three concurrent previews at
      // most; stop scheduling more when the original panel has been closed.
      let cursor=0;
      async function loadNext(){
        while(section.isConnected&&cursor<jobs.length){const job=jobs[cursor++];await job();}
      }
      for(let i=0;i<Math.min(3,jobs.length);i++)loadNext();
    };
    send('analyze-sentence',{text:data.word}).then(finish).catch(()=>{
      if(!section.isConnected)return;
      section.hidden=true;if(wholePhrase)wholePhrase.hidden=!!data.sentenceHint;
    });
    return btn=>{wholePhrase=btn;};
  }
  function resultPanel(data,anchor,ocr,saveInfo){
    const p=panel(anchor),wordMode=data.kind!=='text';
    p.append(element('p','kicker','İngilizce → Türkçe'),element('div',wordMode?'word':'source-text',data.word));
    if(data.meaning)p.append(element('p',wordMode?'meaning':'text-meaning',data.meaning));
    if(data.verbForms){
      const formArea=verbBlock(data.verbForms);formArea.hidden=true;
      const toggle=quiet('Fiil çekimleri ▾',()=>{formArea.hidden=!formArea.hidden;toggle.textContent=formArea.hidden?'Fiil çekimleri ▾':'Fiil çekimleri ▴';toggle.setAttribute('aria-expanded',String(!formArea.hidden));});toggle.className+=' forms-disclosure';toggle.setAttribute('aria-expanded','false');p.append(toggle,formArea);
    }
    if(wordMode&&data.example){
      const ex=element('div','example');ex.append(element('div','kicker','Örnek cümle'),element('div','',data.example));p.append(ex);
    }
    // Compact provenance row. A recognition confidence score is not a
    // translation-quality score; retain the precise explanatory tooltip.
    const meta=element('div','meta-row');
    if(Number.isFinite(ocr?.confidence)&&ocr?.method!=='dom'){
      const label='Güven skoru: %'+ocr.confidence;
      const detail='Görseldeki metnin okunma güvenini gösterir; çeviri doğruluğunu ölçmez.';
      const score=element('span','meta',label);score.title=detail;score.setAttribute('aria-label',label+'. '+detail);meta.append(score);
    }
    const source=element('span','meta source-meta',data.source);
    if(ocr?.edited)meta.append(element('span','meta','Metin düzenlendi'));
    if(ocr?.method==='dom')meta.append(element('span','meta','Web metni'));
    const info=[ocr?.method==='dom'?'Ekran alanından web metni':'',data.meaning?data.notice:''].filter(Boolean).join(' · ');
    if(info){source.title=info;source.setAttribute('aria-label',data.source+'. '+info);}
    meta.append(source);p.append(meta);
    if(!data.meaning&&data.notice)p.append(element('p','hint',data.notice));
    if(data.nativeNeedsSetup){
      const line=element('div','setup-line');
      const modelMessage=element('span','','Chrome modeli hazır değil');
      if(data.nativeNotice)modelMessage.title=data.nativeNotice;
      line.append(modelMessage,quiet('Hazırla →',()=>send('open-translator-setup').then(remove).catch(e=>error(anchor,e.message))));p.append(line);
    }
    const setWholePhrase=!wordMode&&data.meaning?sentenceLab(p,data,ocr):null;
    const extras=element('div','aux-actions');
    if(saveInfo){
      const status=element('p','status','✓ '+(saveInfo.duplicate?'Zaten kasanda':'Kasaya kaydedildi'));status.setAttribute('role','status');p.append(status);
      const actions=element('div','inline');actions.append(button('Düzenle',()=>editor(data,anchor,ocr,saveInfo),true),button('Kelime kasam',()=>send('open-dashboard',{view:'vault'}).then(remove).catch(e=>error(anchor,e.message))));p.append(actions);
      if(!saveInfo.duplicate){
        const undo=quiet('Kaydı geri al',async()=>{if(undo.disabled)return;undo.disabled=true;try{await send('delete-card',{id:saveInfo.card.id});remove();}catch(e){undo.disabled=false;p.append(element('p','error',e.message));}},true);
        extras.append(undo);
      }
    }else if(data.meaning&&wordMode){
      if(data.saveFailed)p.append(element('p','error','Çeviri hazır; kayıt başarısız.'));
      p.append(button('Kelime kasasına kaydet',async()=>{try{const saved=await send('save-card',{card:{...data,confidence:ocr?.confidence}});resultPanel(data,anchor,ocr,saved);}catch(e){p.append(element('p','error',e.message));}}));
    }else if(data.meaning&&!wordMode){
      const unsaved=element('p','meta','Bu çeviri otomatik kaydedilmez.');p.append(unsaved);
      if(data.canSave&&data.meaning.length<=180){
        const savePhrase=button('İfade olarak kaydet',async()=>{try{const saved=await send('save-card',{card:{...data,confidence:ocr?.confidence}});resultPanel(data,anchor,ocr,saved);}catch(e){error(anchor,e.message);}});
        savePhrase.hidden=!!setWholePhrase;p.append(savePhrase);setWholePhrase?.(savePhrase);
      }
      const copy=quiet('Çeviriyi kopyala',async()=>{try{await navigator.clipboard.writeText(data.meaning);copy.textContent='✓ Kopyalandı';}catch{p.append(element('p','error','Kopyalamaya izin verilmedi; metni seçip Ctrl+C kullan.'));}});
      extras.append(copy);
    }else{
      if(data.onlineNeeded)p.append(button('Çevrimiçi çeviriyi aç ve çevir',async()=>{try{await send('enable-online');translate(data.word,anchor,ocr);}catch(e){error(anchor,e.message);}}));
      if(data.onlineError)p.append(button('Çeviriyi tekrar dene',()=>translate(data.word,anchor,ocr)));
      if(wordMode)p.append(button('Anlamı elle gir ve kaydet',()=>editor(data,anchor,ocr,null),true));
      else if(data.canSave)p.append(button('İfadenin anlamını elle gir',()=>editor(data,anchor,ocr,null),true));
    }
    if(ocr)extras.append(quiet('Seçilen metni düzelt',async()=>{try{if(saveInfo&&!saveInfo.duplicate)await send('delete-card',{id:saveInfo.card.id});editOcr(data.word,anchor,ocr);}catch(e){error(anchor,e.message);}}));
    if(ocr?.method==='dom'&&ocr.rect)extras.append(quiet('Görselden tekrar oku',async()=>{try{if(saveInfo&&!saveInfo.duplicate)await send('delete-card',{id:saveInfo.card.id});if(ocr.rect.vw!==innerWidth||ocr.rect.vh!==innerHeight||ocr.scrollX!==window.scrollX||ocr.scrollY!==window.scrollY){window.getSelection()?.removeAllRanges();start({});return;}await readImage(ocr.rect,anchor);}catch(e){error(anchor,e.message);}}));
    if(extras.children.length)p.append(extras);
  }
  function editor(data,anchor,ocr,saveInfo){
    const p=panel(anchor);p.append(element('p','kicker','Kartı düzenle'));
    const word=input(p,data.word,'İngilizce kelime'),meaning=input(p,data.meaning,'Türkçe anlam'),example=input(p,data.example,'Örnek İngilizce cümle');
    let formFields=null;
    if(data.verbForms&&!data.verbForms.modal){
      p.append(element('p','kicker','Fiil çekimleri'));
      const group=element('div','verb-edit');p.append(group);
      formFields=['v1','v2','v3'].map((key,i)=>input(group,data.verbForms[key],'V'+(i+1)));
    }else if(data.verbForms){
      const formArea=verbBlock(data.verbForms);formArea.hidden=true;
      const toggle=quiet('Fiil çekimleri ▾',()=>{formArea.hidden=!formArea.hidden;toggle.textContent=formArea.hidden?'Fiil çekimleri ▾':'Fiil çekimleri ▴';toggle.setAttribute('aria-expanded',String(!formArea.hidden));});toggle.className+=' forms-disclosure';toggle.setAttribute('aria-expanded','false');p.append(toggle,formArea);
    }
    const errorText=element('p','error','');p.append(errorText);
    const btn=button('Kaydet',async()=>{try{btn.disabled=true;let verbForms=word.value.trim().toLowerCase()===data.word.trim().toLowerCase()?data.verbForms||null:null;if(formFields){const values=formFields.map(f=>f.value.trim());if(values.some(Boolean)&&!values.every(Boolean))throw Error('V1, V2 ve V3 değerlerinin tamamını gir veya boş bırak.');if(values.every(Boolean)&&(word.value.trim().toLowerCase()===data.word.trim().toLowerCase()||values.some((v,i)=>v!==data.verbForms['v'+(i+1)])))verbForms={v1:values[0],v2:values[1],v3:values[2],modal:false};else verbForms=null;}const card={word:word.value,meaning:meaning.value,example:example.value,source:data.source,confidence:ocr?.confidence,verbForms};const r=saveInfo?{card:await send('edit-card',{id:saveInfo.card.id,card}),duplicate:false}:await send('save-card',{card});resultPanel({...data,...card,verbForms:r.card?.verbForms||null},anchor,ocr,r);}catch(e){errorText.textContent=e.message;btn.disabled=false;}});
    p.append(btn);word.focus();
  }
  async function translate(word,anchor,ocr,context=''){
    const gen=++generation;loading(anchor,'Çeviri hazırlanıyor…');
    try {const data=await send('lookup',{word,context});if(gen!==generation)return;
      let saveInfo=null;
      if(data.meaning&&data.kind!=='text'&&data.meaning.length<=180){
        try{saveInfo=await send('save-card',{card:{...data,confidence:ocr?.confidence}});}
        catch{data.saveFailed=true;}
      }
      if(gen===generation)resultPanel(data,anchor,ocr,saveInfo);
    }catch(e){if(gen===generation)error(anchor,e.message);}
  }
  function editOcr(text,anchor,ocr){
    const p=panel(anchor);
    p.append(element('p','kicker','Görselden okunan metin'),element('p','hint',text?(ocr?.reviewRecommended?'Bazı satırlar eksik okunmuş olabilir. Metni kontrol et.':'Görselden okunan metni kontrol et.'):'Metin okunamadı. Daha net bir bölge seç veya metni aşağıya yaz.'));
    const original=String(ocr?.originalText??text??'');
    const field=element('textarea','field');field.value=text||'';field.placeholder='İngilizce kelime veya cümle';field.maxLength=2500;field.rows=4;p.append(field);
    const uncertain=Number.isFinite(ocr?.confidence)&&(ocr.confidence<65||ocr.reviewRecommended);
    const fromImage=Number.isFinite(ocr?.confidence)&&ocr?.method!=='dom';
    if(fromImage&&original.trim()&&original.length<=800){
      const correction=element('div','ocr-correction'),notice=element('p','meta','');notice.setAttribute('role','status');
      const suggestion=element('div','ocr-suggestion');suggestion.hidden=true;
      let proposed='';
      const candidate=element('p','ocr-candidate',''),explain=element('p','meta','');
      const apply=button('Öneriyi kullan',()=>{if(!proposed)return;field.value=proposed;notice.textContent='Öneri metne alındı. Görseli kontrol edip Çevir’e bas.';suggestion.hidden=true;field.focus();},true);
      suggestion.append(candidate,explain,apply);
      const runCorrection=async()=>{
        if(check.disabled)return;
        check.disabled=true;notice.textContent='AI metni kontrol ediyor…';suggestion.hidden=true;
        try{
          const result=await send('suggest-ocr-correction',{text:original,alternatives:ocr?.alternatives||[]});
          if(!correction.isConnected)return;
          if(!result.ok){
            notice.textContent='AI kontrolü kullanılamıyor.';
            if(result.needsSetup&&!correction.querySelector('.ocr-setup')){
              const setup=quiet('AI modelini hazırla',()=>send('open-sentence-setup').then(remove).catch(e=>{notice.textContent=e.message;}));setup.className+=' ocr-setup';correction.append(setup);
            }
            return;
          }
          if(!result.suggestion){notice.textContent='AI güvenilir bir düzeltme öneremedi. Metni görselle karşılaştır.';return;}
          proposed=result.suggestion;candidate.textContent=proposed;
          notice.textContent='AI düzeltme önerisi';
          explain.textContent=result.basis==='alternate'?'Alternatif OCR okumasına dayanır. Görselle doğrula.':'Metinden yapılan küçük bir tahmindir; AI görseli doğrulamaz.';
          suggestion.hidden=false;
        }catch(e){if(correction.isConnected)notice.textContent='AI kontrolü yapılamadı; metni elle düzeltebilirsin.';}
        finally{check.disabled=false;}
      };
      const check=quiet('AI ile metni kontrol et',runCorrection);check.className+=' ocr-check';
      correction.append(check,notice,suggestion);
      const alternatives=(ocr?.alternatives||[]).filter(a=>a?.text&&a.text.trim()!==original.trim()).slice(0,3);
      if(alternatives.length){
        const list=element('div','ocr-alternatives');list.hidden=true;
        const toggle=quiet('Alternatif OCR okumaları ▾',()=>{list.hidden=!list.hidden;toggle.setAttribute('aria-expanded',String(!list.hidden));});
        toggle.setAttribute('aria-expanded','false');
        for(const a of alternatives){
          const choice=button(a.text+(Number.isFinite(a.confidence)?' · %'+a.confidence:''),()=>{field.value=a.text;notice.textContent='Alternatif metne alındı. Görseli kontrol edip Çevir’e bas.';list.hidden=true;toggle.setAttribute('aria-expanded','false');field.focus();},true);
          list.append(choice);
        }
        correction.append(toggle,list);
      }
      p.append(correction);
      if(uncertain)runCorrection();
    }
    p.append(button('Çevir',()=>{const next=ocr?{...ocr,originalText:original,edited:field.value.trim().replace(/\s+/g,' ')!==original.trim().replace(/\s+/g,' ')}:ocr;translate(field.value,anchor,next);}),button('Alanı yeniden seç',()=>{window.getSelection()?.removeAllRanges();start({});},true));field.focus();field.select();
  }
  // When the user draws a rectangle over regular HTML text, prefer its real
  // visible glyphs. Image/canvas regions fall through to local raster OCR.
  function contextFor(text,parent){
    if(!text||!parent)return '';
    let el=parent;
    for(let i=0;i<3&&el;i++,el=el.parentElement){
      const content=el.innerText?.trim();if(!content||content.length>4500)continue;
      const sentences=content.match(/[^.!?\n]+[.!?]?/g)||[];
      const phrase=sentences.find(x=>x.toLowerCase().includes(text.toLowerCase())&&x.trim().split(/\s+/).length>=3);
      if(phrase)return phrase.trim().slice(0,180);
    }
    return '';
  }
  function visibleTextInRect(box){
    const walker=document.createTreeWalker(document.body||document.documentElement,NodeFilter.SHOW_TEXT);
    const hits=[];let node,count=0;
    const intersects=r=>r.width>0&&r.height>0&&r.right>box.x&&r.left<box.x+box.w&&r.bottom>box.y&&r.top<box.y+box.h;
    while((node=walker.nextNode())&&count++<16000){
      const parent=node.parentElement,txt=node.nodeValue;
      if(!parent||!txt?.trim()||parent.closest('script,style,noscript,textarea,input,select,svg,[aria-hidden="true"]'))continue;
      if(!intersects(parent.getBoundingClientRect()))continue;
      const style=getComputedStyle(parent);if(style.visibility!=='visible'||style.display==='none'||Number(style.opacity)===0)continue;
      const full=document.createRange();full.selectNodeContents(node);if(![...full.getClientRects()].some(intersects))continue;
      const re=/\S+/g;let m;
      while((m=re.exec(txt))){
        const range=document.createRange();range.setStart(node,m.index);range.setEnd(node,m.index+m[0].length);
        for(const r of range.getClientRects()){
          if(!intersects(r))continue;
          const ox=Math.max(0,Math.min(r.right,box.x+box.w)-Math.max(r.left,box.x));
          const oy=Math.max(0,Math.min(r.bottom,box.y+box.h)-Math.max(r.top,box.y));
          if(ox*oy/(r.width*r.height)<.52)continue;
          const pointX=Math.max(0,Math.min(innerWidth-1,(Math.max(r.left,box.x)+Math.min(r.right,box.x+box.w))/2)),pointY=Math.max(0,Math.min(innerHeight-1,(Math.max(r.top,box.y)+Math.min(r.bottom,box.y+box.h))/2));
          const front=document.elementFromPoint(pointX,pointY);
          if(front&&(/^(IMG|CANVAS|VIDEO|IFRAME)$/.test(front.tagName)||!(front===parent||parent.contains(front)||front.contains(parent))))continue;
          hits.push({text:m[0],x:r.left,y:r.top,h:r.height,node,offset:m.index});break;
        }
      }
    }
    // Sort by visual reading order for ordinary horizontal English text.
    hits.sort((a,b)=>Math.abs(a.y-b.y)<Math.min(a.h,b.h)*.55?a.x-b.x:a.y-b.y);
    const text=hits.map(h=>h.text).join(' ').trim();
    return /[a-z]/i.test(text)?{text,context:contextFor(text,hits[0].node.parentElement)}:null;
  }
  // Prefer actual pixels for comic/image regions, even when the site has a
  // selectable text layer above the art. Sample the stacked elements, not
  // just the frontmost element, and require majority coverage.
  function imageRegion(box){
    if(typeof document.elementsFromPoint!=='function')return false;
    let hits=0;
    for(const fy of [.2,.5,.8])for(const fx of [.2,.5,.8]){
      const x=Math.min(innerWidth-1,Math.max(0,box.x+box.w*fx)),y=Math.min(innerHeight-1,Math.max(0,box.y+box.h*fy));
      const stack=document.elementsFromPoint(x,y);
      if(stack.some(el=>{
        const r=el.getBoundingClientRect();
        const ox=Math.max(0,Math.min(r.right,box.x+box.w)-Math.max(r.left,box.x));
        const oy=Math.max(0,Math.min(r.bottom,box.y+box.h)-Math.max(r.top,box.y));
        if(ox*oy<box.w*box.h*.5)return false;
        return /^(IMG|CANVAS|VIDEO|SVG|IMAGE)$/i.test(el.tagName)||(!/^(HTML|BODY)$/i.test(el.tagName)&&/url\(/i.test(getComputedStyle(el).backgroundImage||''));
      }))hits++;
    }
    return hits>=5;
  }
  async function readImage(rect,anchor,alreadyCleared=false){
    if(!alreadyCleared)remove();
    const gen=generation;pendingAnchor=anchor;
    // If retrying DOM text, hide the previous translation before the capture.
    if(!alreadyCleared)await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    if(gen!==generation)return;
    try{
      const ocr=await send('capture',{rect});
      if(gen!==generation)return;pendingAnchor=null;
      ocr.originalText=ocr.text||'';
      if(!ocr.text){editOcr('',anchor,ocr);return;}
      if(ocr.confidence>=65&&!ocr.reviewRecommended)translate(ocr.text,anchor,ocr);
      else editOcr(ocr.text,anchor,ocr);
    }catch(e){pendingAnchor=null;if(gen===generation)error(anchor,e.message);}
  }
  async function start(msg){
    remove();
    const selection=window.getSelection(), native=String(msg.selection||selection?.toString()||'').trim();
    if(native){const r=selection?.rangeCount?selection.getRangeAt(0).getBoundingClientRect():null;const context=contextFor(native,selection?.anchorNode?.parentElement);translate(native,r,null,context);return;}
    setup();const shade=element('div','shade');const instruction=element('div','instruction','Çevirmek istediğin kelime veya cümlenin etrafını sürükle · Esc: iptal');shade.append(instruction);shadow.append(shade);
    let startPoint;
    shade.addEventListener('pointerdown',e=>{e.preventDefault();startPoint={x:e.clientX,y:e.clientY};shade.setPointerCapture(e.pointerId);const r=element('div','rect');shade.append(r);});
    shade.addEventListener('pointermove',e=>{if(!startPoint)return;const r=shade.querySelector('.rect');r.style.left=Math.min(startPoint.x,e.clientX)+'px';r.style.top=Math.min(startPoint.y,e.clientY)+'px';r.style.width=Math.abs(e.clientX-startPoint.x)+'px';r.style.height=Math.abs(e.clientY-startPoint.y)+'px';});
    shade.addEventListener('pointercancel',remove);
    shade.addEventListener('pointerup',async e=>{
      if(!startPoint)return;const x=Math.min(startPoint.x,e.clientX),y=Math.min(startPoint.y,e.clientY),w=Math.abs(e.clientX-startPoint.x),h=Math.abs(e.clientY-startPoint.y);
      if(w<5||h<5){shade.querySelector('.rect')?.remove();startPoint=null;return;}
      const anchor={right:x+w,top:y};remove();const gen=generation;pendingAnchor=anchor;
      // Remove the selection layer before taking the screenshot.
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      try {
        const rect={x,y,w,h,vw:innerWidth,vh:innerHeight};
        if(gen!==generation)return;
        // DOM text is a fast, reliable alternative for visually selected web text.
        const domText=imageRegion(rect)?null:visibleTextInRect(rect);
        if(domText){pendingAnchor=null;translate(domText.text,anchor,{method:'dom',rect,scrollX:window.scrollX,scrollY:window.scrollY},domText.context);return;}
        await readImage(rect,anchor,true);
      }catch(err){pendingAnchor=null;if(gen===generation)error(anchor,err.message);}

    });
  }
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(host||pendingAnchor)){e.stopPropagation();remove();}},true);
  chrome.runtime.onMessage.addListener(msg=>{if(msg.type==='activate')start(msg);if(msg.type==='ocr-progress'&&pendingAnchor)loading(pendingAnchor,msg.label||'Görseldeki metin okunuyor…',msg.percent);});
})();
