import {catalog,DOWNLOAD_EVENT,expired} from './release-catalog.mjs';
import {gcUrl,REQUEST_OPTIONS} from './analytics-policy.mjs';
const base=new URL('./',import.meta.url);
const preview=document.body.dataset.rmPreview==='1' && ['localhost','127.0.0.1','::1'].includes(location.hostname);
const $=s=>document.querySelector(s);
const dlg=$('[data-download-dialog]');
let releases=[],selected=null,attempted=false;
const fmt=utc=>utc?new Intl.DateTimeFormat('de-DE',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Berlin'}).format(new Date(utc))+' (Berlin)':'–';
const size=b=>Number.isSafeInteger(b)?(b/1000000).toLocaleString('de-DE',{maximumFractionDigits:1})+' MB':'–';
const set=(key,value)=>{const el=$('[data-dl-'+key+']');if(el)el.textContent=value};
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n}
function show(r,demo=false,development=false){
 if(!dlg)return;
 selected=demo||expired(r)?null:r;attempted=false;
 set('version',r.version);set('code',String(r.versionCode));set('built',fmt(r.builtUtc));set('published',fmt(r.publishedUtc));set('size',size(r.bytes));
 set('sha',r.sha256||'Nur Vorschau');set('signer',r.signerSha256||'Nur Vorschau');
 set('note',demo?'Dies ist eine reine Darstellungsvorschau. Es wird keine APK übertragen.':'Du erhältst die folgende freigegebene RadioMelio-Version.');
 const a=$('[data-dl-confirm]');a.removeAttribute('href');a.setAttribute('aria-disabled','true');
 const warning=$('[data-dl-expiry]');
 warning.hidden=!development;
 if(development)set('expiry-text',demo?'Interner Teststand ohne geprüften Ablaufmechanismus. Kein öffentlicher Download.': 'Gültig, solange diese Version im offiziellen Gültigkeitskatalog geführt wird (in der Regel etwa drei Monate). Bei bestätigter Rücknahme nur kurze Hörproben und Informationen, kein Musiknetz. Export und Wechsel bleiben verfügbar.');
 if(selected){a.href=r.url;a.removeAttribute('aria-disabled')}
 dlg.showModal();
}
function render(container,list,demo=false,development=false){
 if(!container)return;
 container.replaceChildren();
 list.forEach((r,i)=>{
  const card=el('article','release-card'+(i===0?' latest':''));card.append(el('span','pill',development?'Entwicklungsversion':i===0?'Aktuelle Version':'Ältere Version'),el('h3','',r.version),el('p','muted',demo?'Darstellungsbeispiel · interne Vorschau':'Offiziell freigegebene APK'));
  const meta=el('div','release-meta');meta.append(el('span','','Build '+r.versionCode),el('span','',size(r.bytes)),el('span','',fmt(r.builtUtc)),el('span','','Android 7+'));card.append(meta);
  if(development)card.append(el('p','muted',demo?'Interner Teststand':'Gültig bis zur bestätigten Rücknahme · in der Regel etwa drei Monate'));
  const b=el('button','button '+(i===0?'mint':'secondary'),demo?'Downloadfenster ansehen':'↓ APK herunterladen');b.type='button';b.disabled=!demo&&expired(r);if(b.disabled)b.textContent='Abgelaufen · kein Download';b.addEventListener('click',()=>show(r,demo,development));card.append(b);container.append(card);
 });
}
if(dlg){
 dlg.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>dlg.close()));
 dlg.addEventListener('close',()=>{selected=null;attempted=false});
 $('[data-dl-confirm]').addEventListener('click',e=>{
  if(!selected||attempted||expired(selected)){e.preventDefault();return}
  attempted=true;
  // One count per deliberate confirmation, independent of APK transfer success.
  if(document.body.dataset.rmDownloadAnalytics==='1'&&!preview&&location.hostname==='ingbms.github.io'&&location.pathname==='/RadioMelio/downloads/'&&window.top===window.self){
   const url=gcUrl(DOWNLOAD_EVENT);
   if(url)fetch(url,REQUEST_OPTIONS).catch(()=>{});
  }
 });
}
if(preview&&$('[data-preview-catalog]')){
 $('[data-preview-catalog]').hidden=false;
 render($('[data-demo-releases]'),JSON.parse($('[data-preview-catalog]').dataset.demo),true,true);
}
async function loadCatalog(channel){
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),5000);
 try{
  const response=await fetch(new URL('releases/'+channel+'.json',base),{cache:'no-cache',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});
  if(!response.ok)throw Error('catalog unavailable');
  return catalog(await response.json(),channel);
 }finally{clearTimeout(timeout)}
}
async function loadStable(){
try{
 const response=await loadCatalog('stable');
 releases=response;
 if(releases.length){
  render($('[data-releases]'),releases);
  const strip=$('[data-version-strip]');$('[data-version-message]').textContent='↓ Aktuelle freigegebene Version '+releases[0].version;strip.hidden=false;
 }
}catch{const node=$('[data-releases]');if(node)node.append(el('p','muted','Der Versionskatalog konnte nicht geladen werden. Bitte später erneut prüfen.'))}
}
async function loadDevelopment(){
if($('[data-dev-releases]')){
 try{
  const dev=await loadCatalog('development');
  if(dev.length)render($('[data-dev-releases]'),dev,false,true);
 }catch{const node=$('[data-dev-releases]');node.append(el('p','muted','Der Katalog der Entwicklungsversionen ist derzeit nicht verfügbar.'))}
}

}
void loadStable();
void loadDevelopment();
