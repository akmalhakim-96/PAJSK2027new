import {useState,useEffect,useRef} from 'react';
import {Award,Download,Upload,FileText,X,Trash2,RefreshCw,Send,Check,ChevronDown} from 'lucide-react';
import {api} from './api.js';
import {card,papar,Kosong,Ralat} from './bantu.jsx';
import {EKSTRA,lajur,binaTemplat,bacaTemplat,simpanFail,sediaDokumen} from './templat.js';

const KAT=['Unit Beruniform','Sukan & Permainan','Kelab & Persatuan',EKSTRA],KUMP_EKSTRA=['Pengawas & PSS','Jawatan Lain','Program NILAM'];
const PIL={ok:['Sedia','bg-emerald-50 text-emerald-700'],semak:['Admin semak','bg-amber-50 text-amber-800'],salah:['Betulkan','bg-rose-50 text-rose-700'],MENUNGGU:['Menunggu','bg-amber-50 text-amber-800'],LULUS:['Lulus','bg-emerald-50 text-emerald-700'],DITOLAK:['Ditolak','bg-rose-50 text-rose-700']};
const SEBAB=['Sijil tidak jelas atau tidak lengkap.','Surat BSKK tiada atau tidak sepadan dengan program.','Maklumat murid, peringkat atau pencapaian tidak tepat.','Tidak menepati syarat PAJSK.'];
const Pil=({s})=> <span className={'shrink-0 h-fit text-[10px] font-black px-2.5 py-1 rounded-full '+PIL[s][1]}>{PIL[s][0]}</span>;
const inp='mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-medium bg-white';
const Label=({t,children})=> <label className="block text-xs font-bold text-slate-600">{t}{children}</label>;
const Kepala=({n,t,s})=> <div><h3 className="text-sm font-black text-slate-900">{n&&n+'. '}{t}</h3>{s&&<p className="text-[11px] text-slate-500 mt-0.5">{s}</p>}</div>;
const butir=r=>r.kategori===EKSTRA&&r.kumpulan!=='Program NILAM'||r.jawatan?r.jawatan:[r.pencapaian,r.peringkat].filter(Boolean).join(' · ');
const Putar=()=> <RefreshCw className="w-4 h-4 animate-spin"/>;

/* ---------- lihat dokumen ---------- */
function Dokumen({d,murid}){const [sibuk,setSibuk]=useState(false),[buka,setBuka]=useState(null),[err,setErr]=useState('');
 const tutup=()=>{URL.revokeObjectURL(buka.url);setBuka(null)};
 useEffect(()=>{if(!buka)return;const f=e=>e.key==='Escape'&&tutup();addEventListener('keydown',f);return()=>removeEventListener('keydown',f)},[buka]);
 const lihat=async()=>{setSibuk(true);setErr('');try{const x=await api('dokumen',{id:d.id}),b=Uint8Array.from(atob(x.data),c=>c.charCodeAt(0));setBuka({url:URL.createObjectURL(new Blob([b],{type:x.mime})),pdf:x.mime==='application/pdf'})}catch(e){setErr(e.message)}finally{setSibuk(false)}};
 return <><button type="button" onClick={lihat} disabled={sibuk} title={d.nama} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 cursor-pointer">{sibuk?<Putar/>:<FileText className="w-4 h-4 text-blue-600"/>}{d.jenis}<span className="text-blue-600">Lihat</span></button>
 {err&&<span className="text-[11px] font-bold text-rose-700 self-center">{err}</span>}
 {buka&&<div role="dialog" aria-modal="true" aria-label={d.jenis} className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-3 md:p-8" onClick={tutup}><div className="pop bg-white rounded-3xl p-4 w-full max-w-3xl max-h-full flex flex-col gap-3" onClick={e=>e.stopPropagation()}>
  <div className="flex items-center gap-3"><b className="text-sm mr-auto truncate">{[murid,d.jenis,d.nama].filter(Boolean).join(' · ')}</b><a href={buka.url} download={d.nama} className="text-xs font-black text-blue-600">Muat turun</a><button type="button" autoFocus aria-label="Tutup" onClick={tutup} className="p-1 cursor-pointer"><X className="w-5 h-5"/></button></div>
  {buka.pdf?<iframe src={buka.url} title={d.nama} className="w-full h-[70vh] rounded-2xl border border-slate-200"/>:<div className="overflow-auto"><img src={buka.url} alt={d.nama} className="mx-auto rounded-2xl"/></div>}</div></div>}</>}
const Dok=({v,murid})=>v.length>0&&<div className="flex flex-wrap gap-2">{v.map(d=><Dokumen key={d.id} {...{d,murid}}/>)}</div>;

/* ---------- masukkan rekod ---------- */
const Fail=({x,buang})=> <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-700"><FileText className="w-3.5 h-3.5 shrink-0 text-blue-600"/><span className="truncate mr-auto">{x.no?x.jenis+': ':''}{x.nama}</span><button type="button" aria-label={'Buang '+x.nama} onClick={()=>buang(x)} className="p-1 text-rose-700 cursor-pointer"><Trash2 className="w-3.5 h-3.5"/></button></div>;
const pilihFail=f=>e=>{const v=[...e.target.files];e.target.value='';v.length&&f(v)};
/* Surat yang sama untuk semua murid */
function Muat({l,s,jenis,dok,tambah,buang,wajib}){const milik=dok.filter(x=>x.jenis===jenis&&!x.no);
 return <div className={'rounded-2xl border border-dashed p-3 space-y-2 '+(wajib&&!milik.length?'bg-amber-50 border-amber-400':'border-slate-300')}><label className="flex items-center gap-3 cursor-pointer"><Upload className="w-5 h-5 text-blue-600 shrink-0"/><span className="flex-1"><b className="block text-xs">{l}</b><span className="text-[11px] text-slate-500">{s}</span></span><span className="text-xs font-black text-blue-600">Pilih fail</span><input type="file" multiple accept="application/pdf,image/*" onChange={pilihFail(v=>tambah(v.map(f=>[f,0]),jenis))} className="sr-only" aria-label={l}/></label>
  {milik.map((x,i)=><Fail key={i} {...{x,buang}}/>)}</div>}
/* Padan nama fail dengan nama murid. Hanya padanan yang pasti seorang sahaja diterima. */
const perkataan=s=>s.toUpperCase().split(/[^A-Z0-9]+/).filter(x=>x.length>1&&!/^(SIJIL|PENYERTAAN|PENCAPAIAN|DOKUMEN|SURAT|LANTIKAN|JUARA|BIN|BINTI|IMG|SCAN|PDF|JPE?G|PNG|\d+)$/.test(x));
function padanMurid(nama,baris){const n=nama.replace(/\.[^.]+$/,''),rapat=s=>s.toUpperCase().replace(/[^A-Z0-9]/g,''),f=rapat(n),penuh=baris.filter(r=>f.includes(rapat(r.nama))),p=perkataan(n);
 const panjang=Math.max(0,...penuh.map(r=>rapat(r.nama).length));let v=penuh.filter(r=>rapat(r.nama).length===panjang);
 if(v.length>1)v=v.filter(r=>f.includes(rapat(r.kelas)));
 if(!penuh.length&&p.length)v=baris.filter(r=>{const m=perkataan(r.nama);return p.every(x=>m.includes(x))});
 return v.length===1?v[0].no:null}
function DokumenMurid({baris,jenis,wajib,dok,tambah,buang}){const [j,setJ]=useState(jenis[0]),[tunggu,setTunggu]=useState([]),cukup=baris.filter(r=>dok.some(x=>x.no===r.no&&x.jenis===jenis[0])).length;
 const pukal=v=>{const p=v.map(f=>[f,padanMurid(f.name,baris)]);setTunggu(t=>[...t,...p.filter(x=>!x[1]).map(x=>({f:x[0],j}))]);tambah(p.filter(x=>x[1]),j)};
 return <><div className="rounded-2xl border border-dashed border-slate-300 p-3 flex flex-wrap items-center gap-3"><div className="flex-1 min-w-[200px]"><b className="block text-xs">Muat naik banyak fail sekali gus</b><span className="text-[11px] text-slate-500">Letak nama murid pada nama fail, contohnya "AKMAL HAKIM.pdf". Fail akan masuk kepada murid yang betul.</span></div>
   {jenis.length>1&&<select aria-label="Jenis dokumen pukal" value={j} onChange={e=>setJ(e.target.value)} className="rounded-xl border border-slate-300 px-2 py-2 text-xs font-bold bg-white">{jenis.map(x=><option key={x}>{x}</option>)}</select>}
   <label className="text-xs font-black text-blue-600 cursor-pointer inline-flex items-center gap-2"><Upload className="w-4 h-4"/>Pilih banyak fail<input type="file" multiple accept="application/pdf,image/*" onChange={pilihFail(pukal)} className="sr-only" aria-label="Pilih banyak fail"/></label></div>
  {tunggu.length>0&&<div className="rounded-2xl bg-amber-50 border border-amber-400 p-3 space-y-2"><b className="text-xs text-amber-900">Pilih murid untuk {tunggu.length} fail ini</b>{tunggu.map((x,i)=><div key={i} className="flex items-center gap-2"><span className="flex-1 min-w-0 truncate text-[11px] font-semibold">{x.f.name}</span><select aria-label={'Murid untuk '+x.f.name} value="" onChange={e=>{setTunggu(tunggu.filter(y=>y!==x));tambah([[x.f,+e.target.value]],x.j)}} className="max-w-[45%] rounded-xl border border-slate-300 px-2 py-2 text-xs bg-white"><option value="">Pilih murid</option>{baris.map(r=><option key={r.no} value={r.no}>{r.nama} · {r.kelas}</option>)}</select><button type="button" aria-label={'Buang '+x.f.name} onClick={()=>setTunggu(tunggu.filter(y=>y!==x))} className="p-1 text-rose-700 cursor-pointer"><Trash2 className="w-3.5 h-3.5"/></button></div>)}</div>}
  <p className="text-[11px] font-bold text-slate-600">{cukup} daripada {baris.length} murid ada {jenis[0].toLowerCase()}</p>
  <div className="space-y-2 max-h-[480px] overflow-auto">{baris.map(r=>{const m=dok.filter(x=>x.no===r.no),kurang=wajib&&!m.some(x=>x.jenis===jenis[0]);return <div key={r.no} className={'rounded-2xl border p-3 space-y-2 '+(kurang?'bg-amber-50 border-amber-400':'border-slate-200')}><div className="flex flex-wrap items-center gap-2"><div className="flex-1 min-w-[160px] text-xs font-black text-slate-900">{r.nama} <span className="font-semibold text-slate-500">· {r.kelas}</span></div>
    {jenis.map(t=><label key={t} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-[11px] font-black text-blue-600 cursor-pointer">+ {t}<input type="file" multiple accept="application/pdf,image/*" onChange={pilihFail(v=>tambah(v.map(f=>[f,r.no]),t))} className="sr-only" aria-label={t+' '+r.nama}/></label>)}</div>{m.map((x,i)=><Fail key={i} {...{x,buang}}/>)}</div>})}</div></>}

function MasukRekod({d,siap}){
 const senarai=k=>k===EKSTRA?KUMP_EKSTRA:[...d.kumpulan.filter(g=>g.kategori===k).map(g=>g.nama),...(k==='Sukan & Permainan'?['MSSD']:[])];
 const kat=KAT.filter(k=>senarai(k).length);
 const [k,setK]=useState(kat[0]),[g,setG]=useState(senarai(kat[0])[0]),[fail,setFail]=useState(''),[baris,setBaris]=useState(null),[semak,setSemak]=useState(null),[sibuk,setSibuk]=useState(''),[err,setErr]=useState(''),[dok,setDok]=useState([]),[p,setP]=useState({tarikh:'',tempat:'',penganjur:''});
 const giliran=useRef(0),[siapMuat,setSiapMuat]=useState(0);
 const kosong=()=>{giliran.current++;setFail('');setBaris(null);setSemak(null);setErr('');setSibuk('');setDok(v=>v.filter(x=>!x.no))};
 const tukar=(a,b)=>{setK(a);setG(b);setDok([]);kosong()};
 const ekstra=k===EKSTRA,L=lajur(k,g),salah=semak?semak.baris.filter(r=>r.hasil==='salah').length:0,perlu=semak?semak.baris.filter(r=>r.hasil==='semak').length:0;
 const buang=x=>setDok(v=>v.filter(y=>y!==x));
 const tambah=async(v,jenis)=>{if(!v.length)return;const n=giliran.current;setErr('');setSibuk('dok');const b=[],salah=[];for(const [f,no] of v)try{b.push({no,jenis,...await sediaDokumen(f)})}catch(x){salah.push(x.message)}
  if(n!==giliran.current)return;setDok(d=>[...d,...b]);setSibuk('');if(salah.length)setErr(salah.slice(0,3).join(' ')+(salah.length>3?' Dan '+(salah.length-3)+' fail lagi.':''))};
 const templat=async()=>{setSibuk('templat');setErr('');try{simpanFail(await binaTemplat(k,g),'Templat PAJSK - '+g.replace(/[\\/:*?"<>|&]+/g,'dan')+'.xlsx')}catch{setErr('Templat tidak dapat dibuat. Semak internet dan cuba lagi.')}finally{setSibuk('')}};
 const pilih=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;kosong();const n=giliran.current;setFail(f.name);setSibuk('baca');
  try{if(f.size>5*1024*1024)throw new Error('Fail Excel melebihi 5 MB.');const b=await bacaTemplat(await f.arrayBuffer(),k,g);const s=await api('semakFail',{kategori:k,kumpulan:g,baris:b});if(n!==giliran.current)return;setBaris(b);setSemak(s)}catch(x){if(n===giliran.current)setErr(x.message)}finally{if(n===giliran.current)setSibuk('')}};
 const ada=(j,no=0)=>dok.some(x=>x.jenis===j&&x.no===no),tiadaSijil=semak&&!ekstra?semak.baris.filter(r=>!ada('Sijil penyertaan',r.no)):[];
 const kurang=!semak?'Muat naik fail Excel dahulu.':salah?'Betulkan baris merah dalam Excel, kemudian muat naik semula.':ekstra?'':!p.tarikh||!p.tempat.trim()||!p.penganjur.trim()?'Isi tarikh, tempat dan penganjur.':semak.bskk&&!ada('Surat BSKK')?'Muat naik surat BSKK.':tiadaSijil.length?'Muat naik sijil penyertaan untuk '+tiadaSijil[0].nama+(tiadaSijil.length>1?' dan '+(tiadaSijil.length-1)+' lagi':'')+'.':'';
 const hantar=async e=>{e.preventDefault();if(kurang||sibuk)return;setSibuk('hantar');setErr('');
  // Tiga fail serentak. Fail yang sudah naik tidak dihantar semula jika cikgu cuba lagi.
  try{const baki=dok.filter(x=>!x.id);let siapN=dok.length-baki.length,gagal=null;setSiapMuat(siapN);
   await Promise.all([0,1,2].map(async()=>{while(baki.length&&!gagal){const x=baki.shift();try{x.id=(await api('muatDokumen',{jenis:x.jenis,nama:x.nama,data:x.data,murid:semak.baris.find(r=>r.no===x.no)?.nama})).id;setSiapMuat(++siapN)}catch(e){gagal=e}}}));if(gagal)throw gagal;
   const r=await api('hantar',{kategori:k,kumpulan:g,baris,...p,dokumen:dok.map(({id,no})=>({id,no}))});siap(r.baris+' rekod '+g+' dihantar. Tunggu kelulusan admin.')}catch(x){if(x.kod==='DOKUMEN')dok.forEach(y=>delete y.id);setErr(x.message);setSibuk('')}};
 const fld=(n,t,x={})=> <Label t={t}><input value={p[n]} onChange={e=>setP({...p,[n]:e.target.value})} maxLength={150} className={inp} {...x}/></Label>;
 return <form onSubmit={hantar} className="space-y-4"><fieldset disabled={sibuk==='hantar'||sibuk==='dok'} className="space-y-4 min-w-0">
  <div className={card+' p-4 md:p-5 grid md:grid-cols-2 gap-3'}>
   <Label t="Kategori"><select value={k} onChange={e=>tukar(e.target.value,senarai(e.target.value)[0])} className={inp}>{kat.map(x=><option key={x}>{x}</option>)}</select></Label>
   <Label t="Kumpulan"><select value={g} onChange={e=>tukar(k,e.target.value)} className={inp}>{senarai(k).map(x=><option key={x}>{x}</option>)}</select></Label></div>
  <div className={card+' p-4 md:p-5 space-y-3'}><Kepala n="1" t="Muat turun templat" s={'Lajur: '+L.map(l=>l[1]).join(', ')+'. Nama dan kelas mesti sama seperti dalam Google Sheet.'+(ekstra?'':' Satu fail untuk satu program.')}/>
   <button type="button" onClick={templat} disabled={!!sibuk} className="py-2.5 px-4 rounded-2xl bg-emerald-600 disabled:opacity-40 text-white text-xs font-black inline-flex items-center gap-2 cursor-pointer">{sibuk==='templat'?<Putar/>:<Download className="w-4 h-4"/>}Templat {g}</button></div>
  <div className={card+' p-4 md:p-5 space-y-3'}><Kepala n="2" t="Muat naik fail yang sudah diisi"/>
   <label className="flex items-center gap-3 rounded-2xl border border-dashed border-slate-300 p-4 cursor-pointer">{sibuk==='baca'?<Putar/>:<Upload className="w-5 h-5 text-blue-600"/>}<span className="flex-1 text-xs font-bold text-slate-600 truncate">{sibuk==='baca'?'Menyemak '+fail+'…':fail||'Pilih fail Excel (.xlsx)'}</span><input type="file" accept=".xlsx" aria-label="Fail Excel" onChange={pilih} className="sr-only"/></label>
   {semak&&<><div className="flex flex-wrap gap-2 text-[11px] font-bold"><span className={'px-2.5 py-1 rounded-full '+PIL.ok[1]}>{semak.baris.length-salah-perlu} sedia</span><span className={'px-2.5 py-1 rounded-full '+PIL.semak[1]}>{perlu} admin semak</span><span className={'px-2.5 py-1 rounded-full '+PIL.salah[1]}>{salah} perlu dibetulkan</span></div>
    <div className="space-y-2 max-h-[420px] overflow-auto">{semak.baris.map(r=><div key={r.no} className="rounded-2xl border border-slate-200 p-3 flex gap-3 items-start"><div className="flex-1 min-w-0"><div className="text-xs font-black text-slate-900">{r.nama||'—'} <span className="font-semibold text-slate-500">· {r.kelas||'—'}</span></div><div className="text-[11px] text-slate-600">{[!ekstra&&r.program,butir({...r,kategori:k,kumpulan:g})].filter(Boolean).join(' · ')}</div>{r.nota&&<div className={'text-[11px] font-bold mt-1 '+(r.hasil==='salah'?'text-rose-700':'text-amber-800')}>{r.nota}</div>}</div><Pil s={r.hasil}/></div>)}</div></>}</div>
  <div className={card+' p-4 md:p-5 space-y-3'}><Kepala n="3" t={ekstra?'Surat untuk semua murid':'Maklumat program'} s="PDF, JPG atau PNG, sehingga 5 MB setiap satu."/>
   {ekstra?<Muat l="Dokumen sokongan" s="Jika ada, contohnya satu surat lantikan yang menyenaraikan semua murid" jenis="Dokumen sokongan" {...{dok,tambah,buang}}/>:<>
    <div className="grid md:grid-cols-3 gap-3">{fld('tarikh','Tarikh',{type:'date'})}{fld('tempat','Tempat')}{fld('penganjur','Penganjur')}</div>
    {g==='MSSD'?<p className="text-[11px] text-slate-500">Surat BSKK tidak diperlukan untuk MSSD.</p>:<Muat l="Surat BSKK" s={(semak?.bskk?'Wajib kerana ini aktiviti luar':'Wajib untuk peringkat Daerah ke atas')+'. Satu surat untuk semua murid.'} jenis="Surat BSKK" wajib={semak?.bskk} {...{dok,tambah,buang}}/>}</>}</div>
  <div className={card+' p-4 md:p-5 space-y-3'}><Kepala n="4" t="Dokumen setiap murid" s={ekstra?'Jika ada, contohnya surat lantikan atau rekod NILAM murid itu.':'Sijil penyertaan wajib untuk setiap murid. Sijil pencapaian jika ada.'}/>
   {semak&&!salah?<DokumenMurid key={giliran.current} baris={semak.baris} jenis={ekstra?['Dokumen sokongan']:['Sijil penyertaan','Sijil pencapaian']} wajib={!ekstra} {...{dok,tambah,buang}}/>:<p className="text-xs text-slate-400">Senarai murid muncul di sini selepas fail Excel disemak.</p>}</div></fieldset>
  {err&&<Ralat>{err}</Ralat>}
  <button disabled={!!kurang||!!sibuk} className="w-full py-3 rounded-2xl bg-blue-600 disabled:opacity-40 text-white text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer">{sibuk==='hantar'?<><Putar/>{siapMuat<dok.length?'Memuat naik dokumen '+siapMuat+' / '+dok.length:'Menghantar'}…</>:<><Send className="w-4 h-4"/>Hantar {semak?semak.baris.length+' rekod ':''}untuk kelulusan</>}</button>
  {kurang&&<p className="text-[11px] font-bold text-slate-500 text-center">{kurang}</p>}
 </form>}

/* ---------- status dan kelulusan ---------- */
function Hantaran({b,admin,muat}){const a=b[0],tunggu=b.filter(r=>r.status==='MENUNGGU'),putus=admin&&tunggu.length>0;
 const [buka,setBuka]=useState(putus),[pil,setPil]=useState({}),[sibuk,setSibuk]=useState(false),[err,setErr]=useState('');
 const ubah=(no,x)=>setPil({...pil,[no]:{...pil[no],...x}});
 const skor=r=>pil[r.no]?.skor??r.skor,dipilih=tunggu.filter(r=>typeof pil[r.no]?.lulus==='boolean');
 const kurang=dipilih.find(r=>pil[r.no].lulus?r.kategori===EKSTRA&&!skor(r):!pil[r.no].sebab?.trim());
 const hantar=async()=>{setSibuk(true);setErr('');try{await api('putus',{id:a.id,keputusan:dipilih.map(r=>({no:r.no,lulus:pil[r.no].lulus,sebab:pil[r.no].sebab||'',skor:r.kategori===EKSTRA?skor(r):''}))});setPil({});await muat()}catch(e){setErr(e.message);if(e.kod==='BERUBAH'){setPil({});muat().catch(()=>{})}}finally{setSibuk(false)}};
 return <div className={card+' p-4 md:p-5 space-y-3'}>
  <button type="button" aria-expanded={buka} onClick={()=>setBuka(!buka)} className="w-full flex items-start gap-3 text-left cursor-pointer"><div className="flex-1 min-w-0"><b className="text-sm">{a.kategori===EKSTRA?a.kumpulan:a.program}</b><div className="text-[11px] text-slate-500">{[a.kategori!==EKSTRA&&a.kumpulan,b.length+' murid',a.saya&&!admin?'':a.guru,papar(a.masa.slice(0,10))].filter(Boolean).join(' · ')}</div></div>
   {['MENUNGGU','LULUS','DITOLAK'].filter(s=>b.some(r=>r.status===s)).map(s=><Pil key={s} s={s}/>)}<ChevronDown className={'w-4 h-4 mt-1 transition-transform '+(buka?'rotate-180':'')}/></button>
  {buka&&<>{a.tarikh&&<p className="text-xs text-slate-600">{papar(a.tarikh)} · {a.tempat} · {a.penganjur}</p>}<Dok v={a.dokumen.filter(x=>x.bersama)}/>
   <div className="space-y-2">{b.map(r=>{const x=pil[r.no]||{};return <div key={r.no} className="rounded-2xl border border-slate-200 p-3 space-y-2"><div className="flex flex-wrap gap-2 items-start"><div className="flex-1 min-w-[180px]"><div className="text-xs font-black text-slate-900">{r.nama} <span className="font-semibold text-slate-500">· {r.kelas}</span></div><div className="text-[11px] text-slate-600">{butir(r)}</div>{r.nota&&r.status==='MENUNGGU'&&<div className="text-[11px] font-bold text-amber-800">{r.nota}</div>}{r.sebab&&<div className="text-[11px] font-bold text-rose-700">Sebab: {r.sebab}</div>}</div>
     {putus&&r.status==='MENUNGGU'?<div className="flex items-center gap-2">{r.kategori===EKSTRA&&<select aria-label={'Markah '+r.nama} value={skor(r)} onChange={e=>ubah(r.no,{skor:e.target.value})} className="rounded-xl border border-slate-300 px-2 py-2 text-xs font-bold bg-white"><option value="">Markah</option>{[10,9,8,7,6,5,4,3,2,1].map(n=><option key={n} value={n}>{n}</option>)}</select>}
      {[[true,'Lulus','bg-emerald-600 border-emerald-600'],[false,'Tolak','bg-rose-600 border-rose-600']].map(([v,t,c])=><button key={t} type="button" aria-pressed={x.lulus===v} onClick={()=>ubah(r.no,{lulus:x.lulus===v?undefined:v})} className={'px-3 py-2 rounded-xl border text-xs font-black cursor-pointer '+(x.lulus===v?c+' text-white':'border-slate-300 text-slate-700')}>{t}</button>)}</div>:<Pil s={r.status}/>}</div>
     {r.dokumen.some(x=>!x.bersama)?<Dok v={r.dokumen.filter(x=>!x.bersama)} murid={r.nama}/>:putus&&r.status==='MENUNGGU'&&<p className="text-[11px] font-bold text-amber-800">Tiada dokumen untuk murid ini.</p>}
     {x.lulus===false&&r.status==='MENUNGGU'&&<select value={x.sebab||''} onChange={e=>ubah(r.no,{sebab:e.target.value})} aria-label={'Sebab tolak '+r.nama} className={inp+' mt-0!'}><option value="">Pilih sebab ditolak</option>{SEBAB.map(t=><option key={t}>{t}</option>)}</select>}</div>})}</div>
   {err&&<Ralat>{err}</Ralat>}
   {putus&&<div className="flex flex-wrap gap-2"><button type="button" disabled={!dipilih.length||!!kurang||sibuk} onClick={hantar} className="px-4 py-2.5 rounded-2xl bg-blue-600 disabled:opacity-40 text-white text-xs font-black inline-flex items-center gap-2 cursor-pointer">{sibuk?<Putar/>:<Check className="w-4 h-4"/>}Simpan {dipilih.length} keputusan</button>{kurang&&<span className="self-center text-[11px] font-bold text-slate-500">{pil[kurang.no].lulus?'Pilih markah':'Pilih sebab'} untuk {kurang.nama}.</span>}</div>}</>}
 </div>}
function Status({rekod,admin,muat,masa}){const [s,setS]=useState(''),[sibuk,setSibuk]=useState(false),ikut=new Map();
 const segar=async()=>{setSibuk(true);try{await muat()}catch{}finally{setSibuk(false)}};
 rekod.filter(r=>admin||r.saya).forEach(r=>{ikut.has(r.id)||ikut.set(r.id,[]);ikut.get(r.id).push(r)});
 const semua=[...ikut.values()].reverse().sort((a,b)=>b.some(r=>r.status==='MENUNGGU')-a.some(r=>r.status==='MENUNGGU')),v=semua.filter(b=>!s||b.some(r=>r.status===s));
 return <div className="space-y-3"><div className="flex gap-2 overflow-x-auto">{['','MENUNGGU','LULUS','DITOLAK'].map(x=><button key={x} onClick={()=>setS(x)} aria-pressed={s===x} className={'shrink-0 px-3.5 py-2 rounded-2xl text-xs font-black cursor-pointer '+(s===x?'bg-slate-900 text-white':'bg-white border border-slate-200 text-slate-600')}>{x?PIL[x][0]:'Semua'}</button>)}</div>
  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500"><span>{masa&&'Dikemas kini '+masa.toLocaleTimeString('ms-MY',{hour:'2-digit',minute:'2-digit'})+' · keputusan dari Telegram dimuat sendiri'}</span><button type="button" onClick={segar} disabled={sibuk} className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-black text-slate-600 cursor-pointer disabled:opacity-50"><RefreshCw className={'w-3.5 h-3.5'+(sibuk?' animate-spin':'')}/>Muat semula</button></div>
  {v.length?v.map(b=><Hantaran key={b[0].id} {...{b,admin,muat}}/>):<Kosong>Tiada hantaran{s?' '+PIL[s][0].toLowerCase():''}.</Kosong>}</div>}

/* ---------- rekod murid ---------- */
const kunci=(n,k)=>(n+'|'+k).toUpperCase().replace(/[^A-Z0-9|]/g,'');
function RekodMurid({d,rekod}){const [g,setG]=useState(0),[m,setM]=useState(''),kum=d.kumpulan[g],murid=kum?.murid.find(x=>String(x.baris)===m)||kum?.murid[0];
 if(!kum)return <Kosong>Tiada kumpulan untuk akaun ini.</Kosong>;
 const id=murid&&kunci(murid.nama,murid.kelas),sah=rekod.filter(r=>r.status==='LULUS'&&kunci(r.nama,r.kelas)===id);
 const hadir=murid?d.kumpulan.flatMap(k=>k.murid.filter(x=>kunci(x.nama,x.kelas)===id).map(x=>({k,n:x.hadir.filter(Boolean).length}))):[];
 return <div className="space-y-4"><div className={card+' p-4 md:p-5 grid md:grid-cols-2 gap-3'}><Label t="Kumpulan"><select value={g} onChange={e=>{setG(+e.target.value);setM('')}} className={inp}>{d.kumpulan.map((k,i)=><option key={k.kategori+k.nama} value={i}>{k.nama}</option>)}</select></Label>
   <Label t="Murid"><select value={murid?.baris||''} onChange={e=>setM(e.target.value)} disabled={!murid} className={inp}>{kum.murid.length?kum.murid.map(x=><option key={x.baris} value={x.baris}>{x.nama} · {x.kelas}</option>):<option value="">Belum ada nama dalam Google Sheet</option>}</select></Label></div>
  {murid&&<><section className={card+' p-4 md:p-5'}><Kepala t="Kehadiran"/>{hadir.map(({k,n})=><div key={k.kategori+k.nama} className="flex justify-between py-1.5 text-xs border-b border-slate-100 last:border-0"><span className="text-slate-500">{k.nama}</span><b>{n} / 12 hadir</b></div>)}</section>
   {KAT.map(k=>{const v=sah.filter(r=>r.kategori===k);return <section key={k} className={card+' p-4 md:p-5 space-y-3'}><Kepala t={k}/>{v.length?v.map(r=><div key={r.id+r.no} className="rounded-2xl border border-slate-200 p-3 space-y-2"><div className="flex gap-2"><div className="flex-1"><b className="text-sm">{k===EKSTRA&&r.jawatan||r.program}</b><div className="text-[11px] text-slate-500">{[r.kumpulan!==r.program&&r.kumpulan,!(k===EKSTRA&&r.jawatan)&&butir(r),r.tarikh&&papar(r.tarikh),r.tempat,r.penganjur].filter(Boolean).join(' · ')}</div><div className="text-[11px] text-slate-400">Dimasukkan oleh {r.guru}, disahkan {r.penyemak}</div></div><Pil s="LULUS"/></div><Dok v={r.dokumen}/></div>):<p className="text-xs text-slate-400">Belum ada rekod yang diluluskan.</p>}</section>})}</>}
 </div>}

export default function Rekod({d}){const admin=d.guru.admin,[tab,setTab]=useState('masuk'),[rekod,setRekod]=useState(null),[err,setErr]=useState(''),[msg,setMsg]=useState(''),[masa,setMasa]=useState(null);
 // senyap: muat semula di latar (selang masa, kembali ke tab) tanpa menggantikan senarai dengan ralat
 const muat=async senyap=>{if(!senyap)setErr('');try{setRekod(await api('rekod'));setMasa(new Date());if(senyap)setErr('')}catch(e){if(!senyap){setErr(e.message);throw e}}};
 useEffect(()=>{muat().catch(()=>{})},[]);
 /* Kelulusan dari Telegram tidak sampai ke web dengan sendirinya: muat semula bila tab dibuka, bila kembali ke halaman, dan setiap 30 saat */
 useEffect(()=>{if(tab==='masuk')return;muat(true);const segar=()=>{if(document.visibilityState==='visible')muat(true)},t=setInterval(segar,30000);
  document.addEventListener('visibilitychange',segar);addEventListener('focus',segar);return()=>{clearInterval(t);document.removeEventListener('visibilitychange',segar);removeEventListener('focus',segar)}},[tab]);
 const tunggu=admin&&rekod?new Set(rekod.filter(r=>r.status==='MENUNGGU').map(r=>r.id)).size:0;
 return <div className="space-y-4"><div className={card+' p-4 md:p-5 flex items-center gap-3'}><Award className="w-5 h-5 text-indigo-600 shrink-0"/><div><h2 className="text-lg font-black text-slate-900 leading-tight">Rekod PAJSK</h2><p className="text-xs text-slate-500">Pencapaian, jawatan dan NILAM. Rekod dikira selepas admin luluskan.</p></div></div>
  <div className="flex gap-2 overflow-x-auto pb-1">{[['masuk','Masukkan Rekod'],['status',admin?'Kelulusan':'Status'],['murid','Rekod Murid']].map(([id,t])=><button key={id} aria-pressed={tab===id} onClick={()=>{setTab(id);setMsg('')}} className={'shrink-0 px-4 py-2.5 rounded-2xl text-xs font-black cursor-pointer '+(tab===id?'bg-blue-600 text-white':'bg-white border border-slate-200 text-slate-600')}>{t}{id==='status'&&tunggu>0&&<span className="ml-2 px-1.5 py-0.5 rounded-full bg-[#FACC15] text-slate-950 text-[10px]">{tunggu}</span>}</button>)}</div>
  {msg&&<div role="status" className="pop rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold p-3">✓ {msg}</div>}
  {tab==='masuk'?<MasukRekod d={d} siap={m=>{setTab('status');setMsg(m);muat().catch(()=>{})}}/>:err?<div className="space-y-2"><Ralat>{err}</Ralat><button onClick={()=>muat().catch(()=>{})} className="px-4 py-2 rounded-2xl bg-blue-600 text-white text-xs font-black cursor-pointer">Cuba lagi</button></div>:!rekod?<Kosong>Memuatkan rekod…</Kosong>:tab==='status'?<Status {...{rekod,admin,muat,masa}}/>:<RekodMurid {...{d,rekod}}/>}
 </div>}
