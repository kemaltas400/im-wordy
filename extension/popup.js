import {stats} from './core.js';
const $=id=>document.getElementById(id);
async function send(type,data={}){const r=await chrome.runtime.sendMessage({type,...data});if(!r?.ok)throw Error(r?.error||'I\'m Wordy bağlantısı kurulamadı.');return r.data;}
function showError(message){$('error').textContent=message;$('error').hidden=false;}
function wire(id,type,data={},fallback=''){
  const button=$(id);
  button.addEventListener('click',async()=>{
    if(button.disabled)return;
    $('error').hidden=true;button.disabled=true;
    try{await send(type,data);window.close();}
    catch(e){showError(fallback||e.message);button.disabled=false;}
  });
}
wire('captureBtn','activate-tab',{},'Bu sayfada seçim yapılamıyor. Normal bir web sayfasında tekrar dene.');
wire('dashboardBtn','open-dashboard',{view:'vault'});
wire('reviewBtn','open-dashboard',{view:'review'});
wire('settingsBtn','open-dashboard',{view:'settings'});
wire('nativeBtn','open-translator-setup');
wire('sentenceBtn','open-sentence-setup');
send('get-cards').then(cards=>{const s=stats(cards);$('total').textContent=s.total;$('due').textContent=s.due;}).catch(()=>showError('Kelime sayıları yüklenemedi. Tekrar deneyebilirsin.'));
function modelStatus(type,prefix){
  send(type).then(s=>{
    $(prefix+'Label').textContent=s.ready?'Kuruldu':'Hazırla →';
    $(prefix+'Dot').className='model-dot'+(s.ready?' configured':' pending');
    $(prefix+'Btn').title=s.ready?'Son kurulum kaydı var; gerçek model durumunu kontrol et':'Model kurulumunu aç';
  }).catch(()=>{$(prefix+'Label').textContent='Kontrol et →';});
}
modelStatus('native-model-status','native');
modelStatus('sentence-model-status','sentence');
