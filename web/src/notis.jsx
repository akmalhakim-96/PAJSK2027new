import {useState,useEffect,useRef} from 'react';
import {Bell,BellRing,X} from 'lucide-react';
import {api,API_URL} from './api.js';
import {Ralat} from './bantu.jsx';

const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const APP=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const KUNCI='pajsk-notis'; // emel guru yang memasang notifikasi pada peranti ini
const milik=()=>{try{return localStorage.getItem(KUNCI)||''}catch{return ''}};
const setMilik=e=>{try{e?localStorage.setItem(KUNCI,e):localStorage.removeItem(KUNCI)}catch{}};
const sokong=()=>'serviceWorker' in navigator&&'Notification' in window&&'PushManager' in window;
const u8=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const semasa=async()=>{const r=await navigator.serviceWorker.getRegistration('./');return r?r.pushManager.getSubscription():null};

/** ios | tiada | disekat | mati | hidup */
export async function keadaan(emel){
 if(IOS&&!APP)return 'ios';
 if(!sokong())return 'tiada';
 if(Notification.permission==='denied')return 'disekat';
 if(Notification.permission!=='granted'||milik()!==emel)return 'mati';
 return await semasa().catch(()=>null)?'hidup':'mati'}
/** Pastikan pelayan masih ada langganan peranti ini. */
export const segarkanNotis=async()=>{const s=await semasa();if(s)await api('langgan',{endpoint:s.endpoint})};

async function pasang(kunci,emel){
 const izin=await Notification.requestPermission();
 if(izin!=='granted')throw new Error(izin==='denied'?'Notifikasi disekat. Benarkan dalam tetapan pelayar, kemudian cuba lagi.':'Kebenaran belum diberi. Tekan "Benarkan" atau "Allow" bila ditanya.');
 await navigator.serviceWorker.register('./sw.js?api='+encodeURIComponent(API_URL),{scope:'./'});
 const reg=await navigator.serviceWorker.ready,pilihan={userVisibleOnly:true,applicationServerKey:u8(kunci)};
 let s=await reg.pushManager.getSubscription();
 try{s=s||await reg.pushManager.subscribe(pilihan)}catch{throw new Error('Pelayar ini tidak dapat memasang notifikasi. Cuba Chrome atau Safari.')}
 await api('langgan',{endpoint:s.endpoint});setMilik(emel)}
async function matikan(){const s=await semasa();if(s){await api('hentiLanggan',{endpoint:s.endpoint});await s.unsubscribe()}setMilik('')}

const besar='w-full py-3 rounded-2xl text-sm font-black cursor-pointer disabled:opacity-50 ',biru=besar+'bg-blue-600 text-white',putih=besar+'border border-slate-300 text-slate-700';
const Langkah=({children})=> <ol className="list-decimal pl-5 space-y-2 text-sm text-slate-700">{children}</ol>;

export function Notis({kunci,emel,st,setSt,tutup}){
 const ref=useRef(),[sibuk,setSibuk]=useState(''),[err,setErr]=useState(''),[uji,setUji]=useState('');
 useEffect(()=>{const d=ref.current;d.showModal();return()=>d.close()},[]);
 const buat=(nama,f)=>async()=>{setSibuk(nama);setErr('');try{await f()}catch(e){setErr(e.message);if(sokong()&&Notification.permission==='denied')setSt('disekat')}finally{setSibuk('')}};
 const cuba=async()=>{const s=await semasa();if(!s)throw new Error('Notifikasi tidak lagi dipasang pada peranti ini. Tutup dan pasang semula.');await api('ujiNotis',{endpoint:s.endpoint});setUji('tanya')};
 const hidup=st==='hidup';
 return <dialog ref={ref} onCancel={e=>{e.preventDefault();tutup()}} aria-labelledby="notis-tajuk" className="m-auto w-[calc(100%-2rem)] max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl p-5 md:p-6 bg-white text-slate-900 shadow-2xl backdrop:bg-slate-950/60">
  <div className="space-y-4">
  <div className="flex items-start gap-3"><div className="w-11 h-11 shrink-0 rounded-2xl bg-[#FACC15] flex items-center justify-center"><BellRing className="w-5 h-5"/></div>
   <h2 id="notis-tajuk" className="mr-auto self-center text-lg font-black leading-tight">{hidup?'Notifikasi sudah dipasang':'Pasang notifikasi'}</h2>
   <button aria-label="Tutup" onClick={tutup} className="p-2 rounded-xl border border-slate-200 cursor-pointer"><X className="w-4 h-4"/></button></div>
  {!hidup&&<><p className="text-sm text-slate-700">Supaya cikgu tidak terlepas aktiviti kokurikulum, telefon ini akan berbunyi:</p>
   <ul className="space-y-2 text-sm font-bold"><li className="rounded-xl bg-blue-50 px-3 py-2.5">2 hari sebelum aktiviti cikgu</li><li className="rounded-xl bg-blue-50 px-3 py-2.5">Pada pagi hari aktiviti</li></ul>
   <p className="text-xs text-slate-600">Notifikasi muncul walaupun web ini sudah ditutup. Hanya untuk kumpulan cikgu sendiri, percuma, dan boleh dimatikan bila-bila masa. Emel peringatan juga tetap dihantar.</p></>}
  {st==='ios'&&<><p className="text-sm font-black">Untuk iPhone dan iPad, tambah ke skrin utama dahulu:</p><Langkah><li>Buka web ini dalam <b>Safari</b> dan tekan butang <b>Kongsi</b> (kotak dengan anak panah ke atas).</li><li>Pilih <b>Add to Home Screen</b> atau <b>Tambah ke Skrin Utama</b>.</li><li>Buka <b>PAJSK Tinta</b> dari skrin utama, log masuk, kemudian tekan <b>Pasang notifikasi</b>.</li></Langkah><p className="text-xs text-slate-600">Perlu iOS 16.4 ke atas.</p></>}
  {st==='tiada'&&<p className="text-sm rounded-xl bg-amber-50 text-amber-900 p-3">Pelayar ini tidak menyokong notifikasi. Buka web ini dalam <b>Chrome</b>, bukan dari dalam aplikasi WhatsApp atau Telegram.</p>}
  {st==='disekat'&&<p className="text-sm rounded-xl bg-amber-50 text-amber-900 p-3">Notifikasi disekat untuk web ini. Buka tetapan pelayar, pilih <b>Notifikasi</b>, benarkan web ini, kemudian muat semula halaman.</p>}
  {hidup&&<p className="text-sm text-slate-700">{uji==='tanya'?'Satu notifikasi ujian baru dihantar. Tunggu sehingga 10 saat. Adakah ia muncul dan berbunyi?':uji==='tidak'?'Cuba langkah ini, kemudian uji sekali lagi:':uji==='ya'?'Bagus, semuanya sudah sedia. Cikgu boleh tutup web ini.':'Peranti ini akan mengingatkan cikgu 2 hari sebelum aktiviti dan pada hari itu.'}</p>}
  {hidup&&uji==='tidak'&&<Langkah><li>Matikan mod senyap dan <b>Jangan Ganggu</b>, kemudian kuatkan bunyi notifikasi.</li><li>{IOS?<>Buka <b>Tetapan › Pemberitahuan › PAJSK Tinta</b>, hidupkan <b>Benarkan</b> dan <b>Bunyi</b>.</>:<>Buka tetapan <b>Notifikasi</b> peranti dan pastikan pelayar ini dibenarkan.</>}</li>{!IOS&&<li>Matikan <b>penjimat bateri</b> untuk pelayar ini.</li>}</Langkah>}
  {err&&<Ralat>{err}</Ralat>}
  <div className="space-y-2">
   {st==='mati'&&<button disabled={!!sibuk} onClick={buat('pasang',async()=>{await pasang(kunci,emel);setSt('hidup');await cuba()})} className={biru}>{sibuk?'Sedang memasang…':'Pasang notifikasi'}</button>}
   {hidup&&uji==='tanya'&&<><button onClick={()=>setUji('ya')} className={biru}>Ya, berbunyi</button><button onClick={()=>setUji('tidak')} className={putih}>Tidak berbunyi</button></>}
   {hidup&&uji!=='tanya'&&<button disabled={!!sibuk} onClick={buat('uji',cuba)} className={uji==='tidak'?biru:putih}>{sibuk==='uji'?'Menghantar…':'Uji notifikasi'}</button>}
   {hidup&&!uji&&<button disabled={!!sibuk} onClick={buat('mati',async()=>{await matikan();setSt('mati')})} className={besar+'text-rose-700'}>{sibuk==='mati'?'Mematikan…':'Matikan notifikasi'}</button>}
   {(!hidup||uji==='ya')&&<button onClick={tutup} className={hidup?biru:putih}>{hidup?'Selesai':'Nanti dahulu'}</button>}
  </div></div></dialog>}
export const ButangNotis=({st,buka})=> <button onClick={buka} className="w-full mt-1 rounded-xl bg-blue-50 text-blue-800 px-3 py-2.5 text-left font-black flex items-center gap-2 cursor-pointer"><Bell className="w-4 h-4"/>{st==='hidup'?'Notifikasi telefon: hidup':'Pasang notifikasi telefon'}</button>;
