/* Templat Excel dan pembacaan fail. exceljs besar, jadi dimuatkan hanya bila diperlukan. */
export const PERINGKAT=['Sekolah','Daerah','Negeri','Kebangsaan','Antarabangsa'],PENCAPAIAN=['Juara 1','Juara 2','Juara 3','Penyertaan'],BINTANG=['1 Bintang','2 Bintang','3 Bintang','4 Bintang','5 Bintang'];
const PENGAWAS=['Ketua Pengawas','Penolong Ketua Pengawas','Pengawas','Pengawas PSS'];
const LAIN=['Ketua Murid','Timbalan Ketua Murid','Penolong Ketua Murid','Ketua Asrama','Penolong Ketua Asrama','Ketua PRS','Ketua BADAR','Pengerusi Badan Perkhidmatan Sekolah','AJK Utama','Bendahari','Setiausaha','Ketua Biro','Pengawas Koperasi','Ketua Kelas','Ketua Tingkatan','AJK Kecil Biro','Ketua Bilik','Ketua Dorm','Penolong Ketua Kelas','Penolong Ketua Tingkatan','Penolong Ketua Bilik'];
export const EKSTRA='Extra Curriculum';
const N=['nama','Nama murid',34],K=['kelas','Kelas',16];
export function lajur(kategori,kumpulan){
 if(kategori!==EKSTRA)return [N,K,['program','Nama program',34],['peringkat','Peringkat',18,PERINGKAT],['pencapaian','Pencapaian',18,PENCAPAIAN]];
 if(kumpulan==='Program NILAM')return [N,K,['peringkat','Peringkat',18,PERINGKAT.slice(0,4)],['pencapaian','Bintang',18,BINTANG]];
 return [N,K,['jawatan','Jawatan',34,kumpulan==='Pengawas & PSS'?PENGAWAS:LAIN]];
}
const muat=()=>import('exceljs/dist/exceljs.min.js').then(m=>m.default||m);
const HAD=200;
export async function binaTemplat(kategori,kumpulan){
 const X=await muat(),wb=new X.Workbook(),ws=wb.addWorksheet('Rekod',{views:[{state:'frozen',ySplit:1}]}),pil=wb.addWorksheet('Senarai'),L=lajur(kategori,kumpulan);
 ws.columns=L.map(l=>({header:l[1],width:l[2],style:{numFmt:'@'}}));
 ws.getRow(1).eachCell(c=>{c.font={bold:true,color:{argb:'FFFFFFFF'}};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF1D4ED8'}}});
 let s=0;L.forEach((l,i)=>{if(!l[3])return;const h=String.fromCharCode(65+s++),j=String.fromCharCode(65+i);
  pil.getCell(h+'1').value=l[1];pil.getColumn(h).width=38;l[3].forEach((v,n)=>{pil.getCell(h+(n+2)).value=v});
  // Jawatan luar senarai masih dibenarkan: ia dihantar kepada admin untuk semakan
  for(let r=2;r<=HAD+1;r++)ws.getCell(j+r).dataValidation={type:'list',allowBlank:true,formulae:[`Senarai!$${h}$2:$${h}$${l[3].length+1}`],showErrorMessage:true,errorStyle:'warning',errorTitle:'Tiada dalam senarai',error:'Admin perlu semak nilai ini. Teruskan?'}});
 return new Blob([await wb.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
const norm=s=>String(s??'').trim().toLowerCase().replace(/\s+/g,' ');
export async function bacaTemplat(buf,kategori,kumpulan){
 const X=await muat(),wb=new X.Workbook();
 try{await wb.xlsx.load(buf)}catch{throw new Error('Fail tidak dapat dibaca. Simpan sebagai Excel (.xlsx) dan cuba semula.')}
 const ws=wb.getWorksheet('Rekod')||wb.worksheets[0],L=lajur(kategori,kumpulan);if(!ws)throw new Error('Fail Excel ini kosong.');
 const teks=c=>{let v=c.value;if(v&&typeof v==='object')v=v.richText?v.richText.map(x=>x.text).join(''):v.result??v.text??'';if(v&&typeof v==='object')v=v.richText?v.richText.map(x=>x.text).join(''):'';return String(v??'').trim()};
 const kepala={};ws.getRow(1).eachCell((c,i)=>{kepala[norm(teks(c))]=i});
 const tiada=L.filter(l=>!kepala[norm(l[1])]);
 if(tiada.length)throw new Error('Lajur '+tiada.map(l=>l[1]).join(', ')+' tiada. Guna templat untuk '+kumpulan+'.');
 const out=[];ws.eachRow((r,n)=>{if(n===1)return;const o={};L.forEach(l=>{o[l[0]]=teks(r.getCell(kepala[norm(l[1])]))});if(Object.values(o).some(Boolean))out.push(o)});
 if(!out.length)throw new Error('Tiada nama murid dalam fail ini.');
 if(out.length>HAD)throw new Error('Had '+HAD+' baris untuk satu fail.');
 return out;
}
export const simpanFail=(blob,nama)=>{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=nama;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000)};
/** Gambar telefon dikecilkan sebelum dihantar; PDF dihantar asal. */
export async function sediaDokumen(f){
 let b=f;
 if(/^image\//.test(f.type)){let g;try{g=await createImageBitmap(f)}catch{throw new Error('Gambar "'+f.name+'" tidak dapat dibuka. Guna JPG, PNG atau PDF.')}
  const s=Math.min(1,1800/Math.max(g.width,g.height)),c=document.createElement('canvas');c.width=Math.round(g.width*s);c.height=Math.round(g.height*s);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(g,0,0,c.width,c.height);b=await new Promise(r=>c.toBlob(r,'image/jpeg',.85))}
 else if(f.type!=='application/pdf')throw new Error('"'+f.name+'" bukan PDF, JPG atau PNG.');
 if(b.size>5*1024*1024)throw new Error('"'+f.name+'" melebihi 5 MB.');
 const data=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=no;r.readAsDataURL(b)});
 return {nama:f.name,data,saiz:b.size};
}
