import {sanitizeVerbForms,formsLabel} from './verb-forms.js';
import {stats,dueCards,normalize,normalizeMeaning} from './core.js';
import {activityStats,normalizeGoal,DEFAULT_GOAL} from './activity.js';
import {createSession,cardsForScope,isDifficult,currentQuestion,questionOptions,typedCorrect,advanceSession,sessionSummary} from './study-session.js';
import {DEMO_SOURCE} from './demo-cards.js';
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
const btn=(text,cls,fn)=>{const b=el('button','btn '+cls,text);b.addEventListener('click',fn);return b;};
let cards=[],view='home',editing=null,session=null,toastTimer,goal=DEFAULT_GOAL,refreshId=0;
const prefs={mode:'flashcard',scope:'due',limit:'10'};
const origins=['https://api.mymemory.translated.net/*'];
async function send(type,data={}){const r=await chrome.runtime.sendMessage({type,...data});if(!r?.ok)throw Error(r?.error||'I\'m Wordy bağlantısı kurulamadı.');return r.data;}
function toast(text,error=false){const t=$('toast');t.textContent=text;t.hidden=false;t.className='toast'+(error?' error':'');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,4500);}
function fail(e){toast(e.message||String(e),true);}
const title={home:'Genel bakış',vault:'Kelime kasası',review:'Tekrar yap',settings:'Ayarlar'};
function navigate(next){
 if(!Object.hasOwn(title,next))next='home';
 view=next;for(const name of Object.keys(title))$(name).hidden=name!==next;
 for(const b of document.querySelectorAll('.nav')){const active=b.dataset.view===next;b.classList.toggle('active',active);b.setAttribute('aria-current',active?'page':'false');}
 $('pageTitle').textContent=title[next];$('addBtn').hidden=next==='review'||next==='settings';
 if(next==='review'){if(session)showQuestion();else renderReview();}
 if(next==='settings'){onlineState().catch(fail);nativeState().catch(fail);sentenceState().catch(fail);}
 try{globalThis.history?.replaceState(null,'','#'+next);}catch{}
 window.scrollTo(0,0);
}
const date=ms=>new Date(ms).toLocaleDateString('tr-TR',{day:'numeric',month:'short'});
function empty(text,detail){const box=el('div','empty');box.append(el('strong','',text),el('div','',detail));return box;}
function wordRow(card,actions=true){const row=el('div','wordrow'+(actions?'':' recent-row')),w=el('div','word-main');w.append(el('strong','',card.word));if(card.verbForms)w.append(el('small','card-verb',formsLabel(card.verbForms)));if(card.example)w.append(el('small','',card.example));if(actions&&card.source===DEMO_SOURCE)w.append(el('small','card-history','Örnek kart'));if(actions&&card.reviews)w.append(el('small','card-history',card.reviews+' tekrar · '+(card.lapses||0)+' yanlış'));const meaning=el('div','meaning',card.meaning);
 const due=card.dueAt<=Date.now();const badge=el('div','pill'+(due?' due':''),due?'Tekrar hazır':date(card.dueAt));badge.title=due?'Tekrar zamanı geldi':'Sonraki tekrar: '+date(card.dueAt);
 const act=el('div','row-actions');if(actions){const edit=el('button','icon-btn','✎');edit.title='Düzenle';edit.setAttribute('aria-label',card.word+' kartını düzenle');edit.onclick=()=>openForm(card);const del=el('button','icon-btn','×');del.title='Sil';del.setAttribute('aria-label',card.word+' kartını sil');del.onclick=async()=>{if(confirm('“'+card.word+'” kartı silinsin mi?'))try{await send('delete-card',{id:card.id});await refresh();toast('Kart silindi.');}catch(e){fail(e);}};act.append(edit,del);}
 row.append(w,meaning,badge,act);return row;}
function renderVault(){const list=$('vaultList'),q=normalize($('search').value),filter=$('filter').value;
 let items=cards.filter(c=>!q||normalize(c.word+' '+c.meaning+' '+c.example+' '+formsLabel(c.verbForms)).includes(q));
 if(filter==='due')items=dueCards(items);if(filter==='learned')items=items.filter(c=>c.repetitions>=3&&c.interval>=7);if(filter==='difficult')items=items.filter(isDifficult);
 if(filter==='difficult')items.sort((a,b)=>(b.lapses||0)-(a.lapses||0)||b.createdAt-a.createdAt);else if(filter!=='due')items.sort((a,b)=>b.createdAt-a.createdAt);
 $('vaultResults').textContent=items.length+' / '+cards.length+' kart';
 $('clearFilters').hidden=!q&&filter==='all';
 const placeholder=cards.length?empty('Eşleşen kart yok','Arama sözcüğünü veya filtreyi değiştirebilirsin.'):empty('Henüz kart yok','Bir web sayfasında kelime seç veya yukarıdan kelime ekle.');
 list.replaceChildren(...(items.length?items.map(c=>wordRow(c)):[placeholder]));
}
function renderActivity(){
 const a=activityStats(cards),target=normalizeGoal(goal),ratio=Math.min(100,100*a.today/target);
 $('dailyDone').textContent=a.today;$('dailyTarget').textContent='/ '+target+' kart';$('goalFill').style.width=ratio+'%';
 $('goalTrack').setAttribute('aria-valuemax',target);$('goalTrack').setAttribute('aria-valuenow',Math.min(target,a.today));
 $('goalTrack').setAttribute('aria-valuetext',a.today+' / '+target+' kart');
 if(document.activeElement!==$('dailyGoal'))$('dailyGoal').value=target;
 $('goalMessage').textContent=a.today>=target?'Günlük hedef tamamlandı!':(target-a.today)+' kart daha çalışarak hedefine ulaş.';
 $('streakCount').textContent=a.streak+' gün seri';
 const highest=Math.max(1,...a.week.map(d=>d.count));const chart=$('weekChart');
 chart.replaceChildren(...a.week.map((d,i)=>{
   const item=el('div','week-day'+(i===6?' today':'')),track=el('div','week-bar-track'),bar=el('div','week-bar');
   bar.style.height=d.count?Math.max(5,d.count/highest*100)+'%':'4px';
   item.title=d.date+': '+d.count+' kart';item.setAttribute('aria-label',item.title);
   track.append(bar);item.append(el('span','week-value',String(d.count)),track,el('span','week-label',d.label));return item;
 }));
}
function renderHome(){
 const s=stats(cards);$('metricTotal').textContent=s.total;$('metricDue').textContent=s.due;$('metricLearned').textContent=s.learned;$('metricAccuracy').textContent=s.accuracy===null?'—':'%'+s.accuracy;$('navCount').textContent=s.total;
 const recent=[...cards].sort((a,b)=>b.createdAt-a.createdAt).slice(0,4);
 $('recent').replaceChildren(...(recent.length?recent.map(c=>wordRow(c,false)):[empty('İlk kelimeni keşfet','Bir web sayfasına geç ve Alt + Shift + F ile metin veya ekran alanı seç.')]));
 $('heroTitle').textContent=s.due?s.due+' kart tekrar için hazır.':s.total?'Tekrarların güncel.':'İlk kelimeni keşfet.';
 $('heroDescription').textContent=s.due?'Hatırlama pratiğine başla.':s.total?'Dilersen tüm kelimelerle pratik yap.':'Okurken seçtiğin kelimeler burada birikir.';
 $('heroReview').textContent=s.due?'Tekrara başla →':s.total?'Pratik yap →':'Kelime kasasına git →';
 renderActivity();
}
async function refresh(){
 const id=++refreshId;
 const [next,settings]=await Promise.all([send('get-cards'),chrome.storage.local.get('dailyGoal')]);
 if(id!==refreshId)return;
 cards=next;goal=normalizeGoal(settings.dailyGoal);renderHome();renderVault();
 if(view==='review'&&!session)renderReview();
}
$('dailyGoal').onchange=async()=>{
 const value=Number($('dailyGoal').value);
 if(!Number.isInteger(value)||value<1||value>100){$('dailyGoal').value=goal;toast('Hedef 1–100 kart arasında olmalı.',true);return;}
 try{await chrome.storage.local.set({dailyGoal:value});goal=value;renderActivity();}catch(e){$('dailyGoal').value=goal;fail(e);}
};
function openForm(card=null){editing=card;$('dialogTitle').textContent=card?'Kartı düzenle':'Kelime ekle';$('formWord').value=card?.word||'';$('formMeaning').value=card?.meaning||'';$('formExample').value=card?.example||'';const forms=card?.verbForms;for(const k of ['1','2','3'])$('formV'+k).value=forms?.['v'+k]||'';$('formModal').checked=!!forms?.modal;$('formV2').disabled=$('formV3').disabled=!!forms?.modal;$('formVerbDetails').open=!!forms;$('formError').textContent='';$('dialog').showModal();$('formWord').focus();}
$('formModal').onchange=()=>{$('formV2').disabled=$('formV3').disabled=$('formModal').checked;};
$('cardForm').onsubmit=async e=>{e.preventDefault();const rawForms={v1:$('formV1').value,v2:$('formV2').value,v3:$('formV3').value,modal:$('formModal').checked};let verbForms=sanitizeVerbForms(rawForms);if((rawForms.modal||rawForms.v1||rawForms.v2||rawForms.v3)&&!verbForms){$('formError').textContent='Geçerli V1, V2 ve V3 değerleri gir; modal fiilse V1 yeterli.';return;}if(editing&&normalize(editing.word)!==normalize($('formWord').value)&&JSON.stringify(verbForms)===JSON.stringify(editing.verbForms))verbForms=null;const input={verbForms,word:$('formWord').value,meaning:$('formMeaning').value,example:$('formExample').value,source:'Manuel giriş'};try{if(editing)await send('edit-card',{id:editing.id,card:input});else{const r=await send('save-card',{card:input});if(r.duplicate){$('formError').textContent='Bu kart zaten kasanda.';return;}}$('dialog').close();await refresh();toast('Kart kaydedildi.');}catch(err){$('formError').textContent=err.message;}};
for(const id of ['closeDialog','cancelDialog'])$(id).onclick=()=>$('dialog').close();
$('addBtn').onclick=()=>openForm();
for(const nav of document.querySelectorAll('.nav'))nav.onclick=()=>navigate(nav.dataset.view);
$('heroReview').onclick=()=>{if(!cards.length){navigate('vault');return;}if(session&&(session.ended||!currentQuestion(session)))session=null;if(!dueCards(cards).length&&!session)prefs.scope='all';else if(!session)prefs.scope='due';navigate('review');};$('allWords').onclick=()=>navigate('vault');$('search').oninput=renderVault;$('filter').onchange=renderVault;
$('clearFilters').onclick=()=>{$('search').value='';$('filter').value='all';renderVault();};
const modeInfo={
 flashcard:{title:'Flashcard',icon:'▤',detail:'Anlamı hatırla, kartı çevir ve kendini değerlendir.'},
 choice:{title:'Çoktan seçmeli',icon:'☷',detail:'Dört seçenek arasından doğru Türkçe anlamı bul.'},
 typing:{title:'Yazarak öğren',icon:'⌨',detail:'Türkçe anlamdan İngilizce kelimeyi yaz.'}
};
const scopeLabel={due:'Zamanı gelenler',all:'Tüm kelimeler',difficult:'Zorlandıklarım'};
let rating=false;
function startSession(){
 if(rating)return;
 const limit=prefs.limit==='all'?Infinity:Number(prefs.limit);
 session=createSession(cards,{mode:prefs.mode,scope:prefs.scope,limit});
 if(!session.total){session=null;renderReview();return;}
 showQuestion();
}
function makeSelect(label,value,options,onChange){
 const wrap=el('label','',label),select=el('select');select.setAttribute('aria-label',label);
 for(const [v,t] of options){const option=el('option','',t);option.value=v;select.append(option);}
 select.value=value;select.addEventListener('change',()=>onChange(select.value));wrap.append(select);return wrap;
}
function renderReview(){
 const due=dueCards(cards).length;$('reviewCount').textContent=due+' kart hazır';
 const area=$('reviewArea'),box=el('div','study-start');
 box.append(el('h3','','Nasıl çalışmak istersin?'),el('p','study-lead','Bir çalışma modu ve kart grubunu seç.'));
 const modes=el('div','mode-grid');
 for(const [id,info] of Object.entries(modeInfo)){
   const b=el('button','mode-card');b.type='button';b.setAttribute('aria-pressed',String(prefs.mode===id));
   const icon=el('span','mode-icon',info.icon);icon.setAttribute('aria-hidden','true');
   b.append(icon,el('strong','',info.title),el('small','',info.detail));
   b.onclick=()=>{prefs.mode=id;renderReview();};modes.append(b);
 }
 box.append(modes);
 const controls=el('div','study-controls');
 controls.append(makeSelect('Kart grubu',prefs.scope,[['due','Zamanı gelenler ('+due+')'],['all','Tüm kelimeler ('+cards.length+')'],['difficult','Zorlandıklarım ('+cardsForScope(cards,'difficult').length+')']],v=>{prefs.scope=v;renderReview();}));
 controls.append(makeSelect('Oturum uzunluğu',prefs.limit,[['5','5 kart'],['10','10 kart'],['20','20 kart'],['all','Tümü']],v=>{prefs.limit=v;renderReview();}));
 box.append(controls);
 const count=cardsForScope(cards,prefs.scope).length,selected=Math.min(count,prefs.limit==='all'?count:Number(prefs.limit));
 const bottom=el('div','study-summary-row'),copy=el('div');
 copy.append(el('strong','',selected?selected+' kartlık oturum':(cards.length?'Bu grupta hazır kart yok':'Henüz kart yok')));
 copy.append(el('p','',prefs.scope==='due'?'SM-2 tekrar tarihlerin ilk cevaba göre güncellenir.':'Pratik modu · tekrar tarihlerin değişmez.'));
 const start=btn(selected?'Çalışmaya başla':'Çalışmaya başla','primary',startSession);start.disabled=!selected;bottom.append(copy,start);box.append(bottom);
 if(!selected){const actions=el('div','reviews-actions');
   if(cards.length&&prefs.scope!=='all')actions.append(btn('Tüm kelimelerle çalış','subtle',()=>{prefs.scope='all';renderReview();}));
   if(!cards.length)actions.append(btn('Kelime kasasına git','subtle',()=>navigate('vault')));
   if(actions.children.length)box.append(actions);
 }
 area.replaceChildren(box);
}
function summaryStat(value,label){const stat=el('div','summary-stat');stat.append(el('strong','',String(value)),el('small','',label));return stat;}
function renderSummary(s){
 const result=sessionSummary(s),box=el('div','review-card'),complete=!currentQuestion(s);
 box.append(el('div','review-word',complete?'Oturum tamamlandı!':'Oturum sona erdi'),el('p','review-example',result.firstDone+' / '+result.total+' kart çalışıldı · '+result.attempts+' cevap'));
 const grid=el('div','summary-grid');
 grid.append(summaryStat(result.accuracy===null?'—':'%'+result.accuracy,'İlk hatırlama oranı'),summaryStat(result.correct,'İlkinde doğru'),summaryStat(result.recovered,'Yeniden doğru hatırlanan'));
 box.append(grid);
 const toStudy=[...s.unresolved,...s.queue.slice(s.cursor).filter(x=>x.retry>0).map(x=>x.card)];
 if(toStudy.length){const list=el('div','missed-list');list.append(el('strong','','Yeniden çalışmaya değer'),el('div','',toStudy.map(c=>c.word).join(' · ')));box.append(list);}
 box.append(el('p','review-example',s.practice?'Pratik tamamlandı. Tekrar tarihlerin değişmedi.':'İlk cevapların SM-2 planına işlendi. Ek denemeler tekrar tarihlerini değiştirmedi.'));
 const actions=el('div','reviews-actions');actions.append(btn('Yeni oturum','primary',()=>{session=null;renderReview();}),btn('Genel bakış','subtle',()=>navigate('home')));box.append(actions);
 $('reviewArea').replaceChildren(box);
}
function showQuestion(){
 const area=$('reviewArea');if(!session||view!=='review')return;const s=session,item=currentQuestion(s);
 $('reviewCount').textContent=dueCards(cards).length+' kart hazır';
 if(!item||s.ended){renderSummary(s);return;}
 const card=item.card;
 if(!s.questionMode){
   s.questionMode=s.mode;
   if(s.mode==='choice'){
     s.options=questionOptions(card,cards);
     if(!s.options.length)s.questionMode='flashcard';
   }
 }
 const mode=s.questionMode,box=el('div','review-card');
 const progress=el('div','progress'),modeTag=el('span','',s.practice?'PRATİK · '+modeInfo[mode].title:'SM-2 · '+modeInfo[mode].title);
 const exit=el('button','review-exit','Oturumu bitir');
 exit.onclick=()=>{if(!rating&&confirm('Oturumu bitir? Şimdiye kadarki çalışma kayıtların korunacak.')){s.ended=true;showQuestion();}};
 progress.append(modeTag,el('span','',item.retry?'Yeniden deneme':(s.firstDone+1)+' / '+s.total),exit);
 const track=el('div','progress-track'),fill=el('div','progress-fill');fill.style.width=(100*s.firstDone/s.total)+'%';
 track.setAttribute('role','progressbar');track.setAttribute('aria-label','İlk kart tamamlanma durumu');track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax',s.total);track.setAttribute('aria-valuenow',s.firstDone);track.append(fill);box.append(progress,track);
 if(item.retry)box.append(el('div','retry-note','Bu kartı ilk denemede bilemedin. Bir kez daha hatırla; tekrar tarihi değişmeyecek.'));
 box.append(el('p','question-label',mode==='typing'?'TÜRKÇE → İNGİLİZCE':'İNGİLİZCE → TÜRKÇE'),el('div','review-word',mode==='typing'?card.meaning:card.word),
   el('p','review-example',mode==='typing'?'İngilizce karşılığını yaz.':'Bu kelimenin Türkçe anlamı ne?'));
 if(s.mode==='choice'&&mode==='flashcard')box.append(el('p','choice-note','En az 4 farklı anlam gerekli. Bu kart için flashcard kullanılıyor.'));
 let typingInput=null;
 if(mode==='choice'){
   const answers=el('div','answers');
   for(const option of s.options){
     const b=el('button','answer',option);
     if(s.revealed){b.disabled=true;if(normalizeMeaning(option)===normalizeMeaning(card.meaning))b.classList.add('correct');else if(s.choice===option)b.classList.add('wrong');}
     b.onclick=()=>{if(!s.revealed&&!rating){s.choice=option;s.revealed=true;showQuestion();}};answers.append(b);
   }
   box.append(answers);
 }
 if(mode==='typing'&&!s.revealed){
   const form=el('form','typing-form'),input=el('input');input.type='text';input.autocomplete='off';input.spellcheck=false;input.maxLength=180;input.placeholder='İngilizce cevabın…';input.required=true;input.setAttribute('aria-label','İngilizce cevap');input.value=s.typed;input.addEventListener('input',()=>{s.typed=input.value;});
   const check=el('button','btn primary','Kontrol et');check.type='submit';form.append(input,check);
   form.onsubmit=e=>{e.preventDefault();if(rating||s.revealed||!input.value.trim())return;s.typed=input.value;s.revealed=true;showQuestion();};
   typingInput=input;box.append(form);
 }
 if(!s.revealed){
   const actions=el('div','reviews-actions');actions.append(btn(mode==='flashcard'?'Cevabı göster':'Bilmiyorum','subtle',()=>{if(rating)return;s.revealed=true;s.choice=null;s.typed='';showQuestion();}));box.append(actions);
 }else{
   const correct=mode==='choice'?normalizeMeaning(s.choice)===normalizeMeaning(card.meaning):mode==='typing'?typedCorrect(s.typed,card.word):null;
   if(mode==='typing'&&s.typed)box.append(el('p','typed-response','Cevabın: '+s.typed));
   if(correct!==null)box.append(el('div','result-feedback'+(correct?'':' wrong'),correct?'Doğru cevap!':item.retry?'Bu kartı daha sonra yeniden çalışabilirsin.':'Bu kart oturumun sonunda yeniden sorulacak.'));
   box.append(el('div','reveal',mode==='typing'?card.word:card.meaning));
   if(card.verbForms){const forms=card.verbForms,block=el('div','review-verbs');for(const [label,value] of [['V1',forms.v1],['V2',forms.v2],['V3',forms.v3]]){const cell=el('div','');cell.append(el('small','',label),el('strong','',value||'—'));block.append(cell);}box.append(block);if(forms.modal)box.append(el('p','typed-response','Modal fiil: normal V2/V3 yok.'+(forms.related?' İlişkili: '+forms.related+'.':'')));}
   if(card.example)box.append(el('p','review-example',card.example));
   const actions=el('div','reviews-actions');
   if(correct===false){
     actions.append(btn('Devam et','primary',()=>rate(1)));
     if(mode==='typing'&&s.typed)actions.append(btn('Cevabım da geçerli','subtle',()=>{if(confirm('Yazdığın cevap bu kelimenin geçerli başka yazımı mı?'))rate(3);}));
   }else{
     if(correct===null)actions.append(btn('Bilemedim','danger',()=>rate(1)));
     actions.append(btn(correct?'Doğru ama zor':'Zor hatırladım','subtle',()=>rate(3)),btn('Hatırladım','primary',()=>rate(4)),btn('Çok kolay','subtle',()=>rate(5)));
   }
   box.append(actions);
 }
 area.replaceChildren(box);
 if(typingInput)typingInput.focus();
}
async function rate(q){
 if(rating||!session||session.ended)return;
 const s=session,item=currentQuestion(s);if(!item||!s.revealed)return;
 rating=true;
 for(const button of $('reviewArea').querySelectorAll('button'))button.disabled=true;
 try{
   // Only the first encounter affects scheduling/activity. Relearning is
   // useful practice, but cannot turn a failed first recall into a success.
   if(item.retry===0){
     if(s.practice)await send('practice-study',{id:item.card.id});
     else await send('review',{id:item.card.id,quality:q,expectedDueAt:item.card.dueAt});
   }
   advanceSession(s,q);
 }catch(e){fail(e);}
 finally{
   rating=false;if(session===s&&view==='review')showQuestion();
   refresh().catch(fail);
 }
}
async function onlineState(){const pref=await chrome.storage.local.get('onlineEnabled'),allowed=await chrome.permissions.contains({origins});const active=pref.onlineEnabled!==false&&allowed;$('onlineStatus').textContent=active?'Etkin — yalnızca seçilen metin gönderilir':'Kapalı — Chrome modeli ve yerel sözlük';$('onlineToggle').textContent=active?'Kapat':'Etkinleştir';$('onlineToggle').dataset.active=active?'true':'false';}
$('onlineToggle').onclick=async()=>{try{if($('onlineToggle').dataset.active==='true'){await chrome.storage.local.set({onlineEnabled:false});}else{const ok=await chrome.permissions.contains({origins})||await chrome.permissions.request({origins});await chrome.storage.local.set({onlineEnabled:ok});if(!ok)toast('İnternet sözlüğü izni verilmedi.');}await onlineState();}catch(e){fail(e);}};
async function nativeState(){const s=await send('native-model-status');$('nativeStatus').textContent=s.ready?'Kurulum kaydı var':'Kurulum gerekiyor';$('nativeSetup').textContent=s.ready?'Modeli kontrol et':'Modeli hazırla';}
async function sentenceState(){const s=await send('sentence-model-status');$('sentenceStatus').textContent=s.ready?'Kurulum kaydı var':'Kurulum gerekiyor';$('sentenceSetup').textContent=s.ready?'Modeli kontrol et':'Modeli hazırla';}
$('nativeSetup').onclick=()=>send('open-translator-setup').catch(fail);
$('sentenceSetup').onclick=()=>send('open-sentence-setup').catch(fail);
$('sampleBtn').onclick=async()=>{
 const b=$('sampleBtn');if(b.disabled)return;b.disabled=true;
 try{const r=await send('add-demo-cards');await refresh();toast(r.added?r.added+' örnek kart eklendi; '+r.skipped+' mevcut kelime korundu.':'50 örnek kelimenin tamamı zaten kasanda.');}
 catch(e){fail(e);}finally{b.disabled=false;}
};
$('clearBtn').onclick=async()=>{if(!confirm('Tüm kartları ve öğrenme ilerlemesini kalıcı olarak silmek istiyor musun?'))return;try{for(const c of cards)await send('delete-card',{id:c.id});await refresh();toast('Kelime kasası temizlendi.');}catch(e){fail(e);}};
$('exportBtn').onclick=()=>{const data=JSON.stringify({version:1,exportedAt:new Date().toISOString(),cards},null,2),url=URL.createObjectURL(new Blob([data],{type:'application/json'})),a=el('a');a.href=url;a.download='imwordy-kelimeler.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Dışa aktarma hazırlandı.');};
chrome.storage.onChanged.addListener((change,area)=>{
 if(area!=='local')return;
 if(change.cards||change.dailyGoal)refresh().catch(fail);
 if(view==='settings'&&change.chromeModelReady)nativeState().catch(fail);
 if(view==='settings'&&change.chromeSentenceReady)sentenceState().catch(fail);
 if(view==='settings'&&change.onlineEnabled)onlineState().catch(fail);
});
const initialView=globalThis.location?.hash?.slice(1);
if(initialView&&Object.hasOwn(title,initialView))navigate(initialView);
refresh().catch(fail);
