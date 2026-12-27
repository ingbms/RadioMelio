export const DOWNLOAD_EVENT='/RadioMelio/download/start/';
const PREFIX='https://github.com/ingbms/RadioMelio/releases/download/';
const utc=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(s)&&Number.isFinite(Date.parse(s));
export function catalog(data,channel="stable"){
  if(!["stable","development"].includes(channel))throw Error("channel");
  const development=channel==="development";
  if(data?.schema!==1||data.package!=='de.radiomelio.radio'||data.channel!==channel||!Array.isArray(data.releases)||data.releases.length>3)throw Error('catalog');
  const seen=new Set(),names=new Set();
  const releases=data.releases.map(r=>{
    if(!(development?/^\d+\.\d+\.\d+-dev$/:/^\d+\.\d+\.\d+$/).test(r.version)||!Number.isSafeInteger(r.versionCode)||r.versionCode<1||seen.has(r.versionCode)||names.has(r.version)||!utc(r.publishedUtc)||!utc(r.builtUtc)||!Number.isSafeInteger(r.bytes)||r.bytes<1||r.minSdk!==24||!/^[a-f0-9]{64}$/.test(r.sha256)||!/^[a-f0-9]{64}$/.test(r.signerSha256)||r.buildCode!==r.versionCode||r.url!==PREFIX+'v'+r.version+'/RadioMelio-'+r.version+'.apk')throw Error('release');
    if(Date.parse(r.publishedUtc)<Date.parse(r.builtUtc))throw Error('publication date');
    if(development){
      if(r.expiryPolicy!==1||!utc(r.expiresUtc)||Date.parse(r.expiresUtc)<=Date.parse(r.publishedUtc)||!Number.isInteger(r.warningDays)||r.warningDays<1||r.warningDays>30)throw Error('development expiry');
    }else if('expiresUtc' in r||'expiryPolicy' in r||'warningDays' in r)throw Error('stable expiry');
    seen.add(r.versionCode);names.add(r.version);
    return Object.freeze({...r});
  }).sort((a,b)=>b.versionCode-a.versionCode);
  if(new Set(releases.map(r=>r.signerSha256)).size>1)throw Error('signer mismatch');
  return Object.freeze(releases);
}
export function updateAvailable(code,releases){
  return Number.isSafeInteger(code)&&code>0&&releases.length>0&&releases[0].versionCode>code;
}

export function expired(release,now=Date.now()){
  return typeof release.expiresUtc==='string' && now>=Date.parse(release.expiresUtc);
}
