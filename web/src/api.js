const cfg=window.PAJSK_CONFIG||{};
export const sedia=!!(cfg.API_URL&&cfg.CLIENT_ID);
export const CLIENT_ID=cfg.CLIENT_ID,API_URL=cfg.API_URL;
let sesi=null;try{sesi=sessionStorage.getItem('pajsk-sesi')}catch{}
let tamat=()=>{};
export const bilaTamat=f=>{tamat=f};
export const adaSesi=()=>!!sesi;
export const setSesi=s=>{sesi=s;try{s?sessionStorage.setItem('pajsk-sesi',s):sessionStorage.removeItem('pajsk-sesi')}catch{}};
export async function api(aksi,data={}){
 let j;
 // text/plain mengelakkan semakan CORS yang tidak disokong Apps Script
 try{const r=await fetch(cfg.API_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({aksi,sesi,data})});j=await r.json()}
 catch{const e=new Error('Tidak dapat hubungi sistem. Semak internet dan cuba lagi.');e.kod='RANGKAIAN';throw e}
 if(j.ok)return j.data;
 const e=new Error(j.mesej);e.kod=j.kod;if(j.kod==='SESI'){setSesi(null);if(aksi!=='masuk')tamat(j.mesej)}throw e;
}
