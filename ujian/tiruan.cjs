// Simulator kecil Google Apps Script untuk ujian tempatan
const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
const disp=v=>v===null||v===undefined?'':v===true?'TRUE':v===false?'FALSE':String(v);
class Range{constructor(s,r,c,n=1,m=1){Object.assign(this,{s,r,c,n,m})}
 each(f){for(let i=0;i<this.n;i++)for(let j=0;j<this.m;j++)f(this.r+i-1,this.c+j-1,i,j);return this}
 getValues(){const o=[];this.each((r,c,i,j)=>{(o[i]??=[])[j]=this.s.get(r,c)});return o}
 getDisplayValues(){return this.getValues().map(r=>r.map(disp))}
 setValue(v){return this.each((r,c)=>this.s.set(r,c,v))}
 setValues(v){if(v.length!==this.n||v.some(r=>r.length!==this.m))throw Error('dimension');return this.each((r,c,i,j)=>this.s.set(r,c,v[i][j]))}
 setFormula(v){return this.setValue(v)} setNumberFormat(){return this} setFontWeight(){return this} clearContent(){return this.setValue('')}}
class Sheet{constructor(n,d){this.n=n;this.d=d;this.mc=30;this.mr=100}
 get(r,c){const v=this.d[r]?.[c]??'';if(typeof v==='string'&&v.startsWith('=COUNTIF')){const [,a,b]=v.match(/\(([A-Z]+)\d+:([A-Z]+)/),x=l=>l.charCodeAt(0)-65;let n=0;for(let i=x(a);i<=x(b);i++)n+=this.d[r][i]==='/';return n}return v}
 set(r,c,v){(this.d[r]??=[])[c]=v}
 getName(){return this.n} setName(n){this.n=n;return this} isSheetHidden(){return false}
 getLastRow(){let n=0;this.d.forEach((r,i)=>{if(r?.some(x=>x!==''&&x!=null))n=i+1});return n}
 getLastColumn(){return Math.max(1,...this.d.map(r=>r?.reduce((a,x,i)=>x!==''&&x!=null?i+1:a,0)||0))}
 getMaxRows(){return this.mr} insertRowsAfter(a,n){this.mr+=n} setFrozenRows(){} deleteRow(r){this.d.splice(r-1,1)} getMaxColumns(){return this.mc} insertColumnsAfter(a,n){this.mc+=n}
 getRange(r,c,n=1,m=1){if(r+n-1>this.mr||c+m-1>this.mc)throw Error('luar julat');return new Range(this,r,c,n,m)} getDataRange(){return new Range(this,1,1,this.getLastRow()||1,this.getLastColumn())}}
class SS{constructor(id,s){this.id=id;this.s=s} getId(){return this.id} getSheets(){return this.s} getSheetByName(n){return this.s.find(x=>x.n===n)||null} insertSheet(n){const s=new Sheet(n,[]);this.s.push(s);return s} getSpreadsheetTimeZone(){return 'Asia/Kuala_Lumpur'}}
module.exports=function(fail,props,opt={}){
 const picu=[],cache=new Map(),buku=new Map(Object.entries(fail).map(([id,t])=>[id,new SS(id,Object.entries(t).map(([n,d])=>new Sheet(n,structuredClone(d))))]));let seq=0;const drive=new Map();
 const G={console:{log:x=>G.log.push(String(x)),error:x=>G.ralat.push(String(x))},ralat:[],log:[],Date:opt.Date||Date,JSON,Math,Number,String,Object,Array,RegExp,Error,encodeURIComponent,
 ContentService:{MimeType:{JSON:1},createTextOutput:t=>({setMimeType:()=>t})},
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]??null,setProperty:(k,v)=>{props[k]=v}})},
 CacheService:{getScriptCache:()=>({get:k=>cache.get(k)??null,put:(k,v)=>cache.set(k,v),remove:k=>cache.delete(k),removeAll:k=>k.forEach(x=>cache.delete(x))})},
 LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}}),getUserLock:()=>({tryLock:()=>!opt.sibuk?.(),releaseLock(){}})},
 MailApp:{getRemainingDailyQuota:()=>opt.kuota?.()??100,sendEmail:o=>opt.emel(o)},
 ScriptApp:{getProjectTriggers:()=>[...picu],deleteTrigger:t=>picu.splice(picu.indexOf(t),1),newTrigger:f=>{const t={getHandlerFunction:()=>f},b={timeBased:()=>b,everyDays:()=>b,atHour:h=>{t.jam=h;return b},inTimezone:z=>{t.zon=z;return b},create:()=>{picu.push(t);return t}};return b}},
 Utilities:{getUuid:()=>crypto.randomUUID(),formatDate:(d,z,f='')=>new Intl.DateTimeFormat('en-CA',{timeZone:z,year:'numeric',month:'2-digit',day:'2-digit',...(f.includes('HH')?{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}:{})}).format(d).replace(',',''),base64Decode:s=>{if(!/^[A-Za-z0-9+/]*={0,2}$/.test(s))throw Error('base64');return [...new Int8Array(Buffer.from(s,'base64'))]},computeDigest:(a,b)=>[...new Int8Array(crypto.createHash('sha256').update(Buffer.from(b)).digest())],DigestAlgorithm:{SHA_256:1},computeHmacSha256Signature:(m,k)=>[...new Int8Array(crypto.createHmac('sha256',Buffer.from(k)).update(Buffer.from(m)).digest())],base64EncodeWebSafe:b=>Buffer.from(b).toString('base64').replace(/\+/g,'-').replace(/\//g,'_'),base64DecodeWebSafe:s=>[...new Int8Array(Buffer.from(s,'base64url'))],base64Encode:b=>Buffer.from(b).toString('base64'),newBlob:(b,m,n)=>({getBytes:()=>typeof b==='string'?[...new Int8Array(Buffer.from(b))]:b,getContentType:()=>m,getName:()=>n})},
 HtmlService:{createHtmlOutput:t=>t},
 UrlFetchApp:{fetchAll:a=>a.map(x=>({getResponseCode:()=>opt.push(x)})),fetch:(u,o)=>{if(u.includes('api.telegram.org'))return opt.telegram(u,o);const t=decodeURIComponent(u.split('id_token=')[1]);const c=opt.token?.[t];return {getResponseCode:()=>c?200:400,getContentText:()=>JSON.stringify(c||{})}}},
 SpreadsheetApp:{flush(){},openById:id=>{if(!buku.has(id))throw Error('tiada '+id);return buku.get(id)},create:n=>{const id='baru'+(++seq),s=new SS(id,[new Sheet('Sheet1',[])]);buku.set(id,s);return s}},
 DriveApp:{createFolder:()=>({getId:()=>'folder1'}),getFolderById:()=>({createFile:b=>{const id='fail'+(++seq),f={getId:()=>id,getBlob:()=>b,setTrashed:()=>drive.delete(id)};drive.set(id,f);return f}}),getFileById:id=>drive.get(id)||({makeCopy:()=>{const n='salin'+(++seq);buku.set(n,new SS(n,buku.get(id).s.map(x=>new Sheet(x.n,structuredClone(x.d)))));return {getId:()=>n}}})}};
 vm.createContext(G);vm.runInContext(fs.readFileSync(__dirname+'/../apps-script/Kod.gs','utf8'),G);
 G.buku=buku;G.picu=picu;G.drive=drive;G.cache=cache;G.panggil=(aksi,data,sesi)=>JSON.parse(G.doPost({postData:{contents:JSON.stringify({aksi,data,sesi})}}));return G};
