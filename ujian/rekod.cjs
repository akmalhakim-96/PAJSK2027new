// Ujian Rekod PAJSK. Jalankan: deno run -A ujian/rekod.cjs
const assert=require('assert'),buat=require('./tiruan.cjs');
const kepala=['BIL','ID MURID','NAMA','KELAS','PERINGKAT',...Array.from({length:12},(_,i)=>String(i+1)),'JUMLAH HADIR','% KEHADIRAN','CATATAN'];
const tab=m=>[['X'],[],[],kepala,...m.map((x,i)=>[i+1,...x])];
const A=['T1','MURID SATU','4 MOTI'],B=['T2','MURID DUA','5 GIGIH'],C=['T3','MURID TIGA','4 MOTI'];
const U='12LzWySWQpxm0UENpwhAVO3DY1t7a6DzyGnXo09dtSWM',S='1iDoHZ-GSucI1XaThqFUZz-KFt1U-ieNiJMtEdhgWdY4',K='12YH_0iA-ulQfyaiLdlyE8mPZdTQoz5FWXZYfvSm-_Kw',T='1-XYs2T8NJGxcAZDhicCbtZCvKW3WG4ho0nrXNw40cFE',L='1NMPBEuAscOzzsoc_UaHflJZyATlDOSGq3KwhZSH1cvA';
const fail={[U]:{'PENGAKAP MUDA':tab([A]),BSMM:tab([B])},[S]:{BADMINTON:tab([A,C])},[K]:{'KELAB MEDIA':tab([B])},[T]:{X:[['MINGGU','TARIKH','KATEGORI KOKURIKULUM','NAMA UNIT KOKURIKULUM','TEMPAT']]},
 [L]:{X:[['ID GURU','NAMA GURU','EMEL','UNIT BERUNIFORM','SUKAN & PERMAINAN','KELAB & PERSATUAN'],['1','ADMIN','admin@x','','',''],['2','CIKGU P','p@x','PENGAKAP MUDA','',''],['3','CIKGU B','b@x','BSMM','','']]}};
const props={ADMIN_EMEL:'admin@x',CLIENT_ID:'c',ADMIN_PASSWORD:'z'},G=buat(fail,props);
for(const n of ['admin','p','b'])G.cache.set('sesi:'+n,n+'@x');
const ok=(a,d,s)=>{const r=G.panggil(a,d,s);assert(r.ok,a+': '+r.mesej+' '+G.ralat.join());return r.data},gagal=(re,a,d,s)=>{const r=G.panggil(a,d,s);assert(!r.ok&&re.test(r.mesej),a+' '+JSON.stringify(r)+G.ralat.join())};
gagal(/belum dipasang/,'rekod',{},'p');
G.pasang();G.pasang();const db=G.buku.get(props.DATABASE);assert.equal(db.s.length,4);
const pdf=Buffer.from('%PDF-1.4 x').toString('base64'),sijil={jenis:'Sijil penyertaan',nama:'a|b.pdf',data:pdf},bskk={jenis:'Surat BSKK',nama:'b.pdf',data:pdf};
const br=(o={})=>({nama:'murid  satu',kelas:'4 Moti',program:'Kembara',peringkat:'daerah',pencapaian:'juara 1',...o});
const h=(o={})=>({kategori:'Unit Beruniform',kumpulan:'PENGAKAP MUDA',baris:[br()],tarikh:'2027-04-02',tempat:'Shah Alam',penganjur:'PPD',...o});
const mu=(x,s='p')=>ok('muatDokumen',{...x,murid:'MURID SATU'},s).id,dk=()=>[{id:mu(sijil),no:1},{id:mu(bskk),no:0}],H=(o={})=>h({dokumen:dk(),...o});
const sm=(o,s='p')=>ok('semakFail',h(o),s),satu=o=>sm({baris:[br(o)]}).baris[0];
// semakan baris
assert.equal(satu().hasil,'ok');assert.equal(satu().peringkat,'Daerah');
assert.match(satu({nama:'ORANG LAIN'}).nota,/tiada dalam/);assert.match(satu({kelas:'5 GIGIH'}).nota,/kelas tidak sama/);
assert.equal(satu({pencapaian:'Johan'}).hasil,'semak');assert.equal(satu({program:''}).hasil,'salah');
assert.equal(sm({baris:[br(),br()]}).baris[1].hasil,'salah');assert.match(sm({baris:[br(),br({nama:'MURID DUA',kelas:'5 GIGIH',program:'Lain'})]}).baris[1].nota,/satu program/);
assert.equal(sm().bskk,true);assert.equal(sm({baris:[br({peringkat:'Sekolah'})]}).bskk,false);assert.equal(sm({kategori:'Sukan & Permainan',kumpulan:'MSSD'}).bskk,false);
const ex=(k,b)=>ok('semakFail',{kategori:'Extra Curriculum',kumpulan:k,baris:[{nama:'MURID SATU',kelas:'4 MOTI',...b}]},'p').baris[0];
assert.equal(ex('Pengawas & PSS',{jawatan:'ketua pengawas'}).hasil,'ok');assert.equal(ex('Pengawas & PSS',{jawatan:'Pengawas'}).hasil,'semak');assert.equal(ex('Jawatan Lain',{jawatan:'Raja'}).hasil,'semak');
assert(!('skor' in ex('Pengawas & PSS',{jawatan:'Pengawas'})));
assert.equal(ex('Program NILAM',{peringkat:'Daerah',pencapaian:'5 bintang'}).hasil,'ok');assert.equal(ex('Program NILAM',{peringkat:'Negeri',pencapaian:'2 Bintang'}).hasil,'semak');
// kebenaran dan dokumen
gagal(/tiada akses/,'semakFail',h(),'b');gagal(/tidak dikenali/,'semakFail',h({kategori:'constructor'}),'p');gagal(/tidak dikenali/,'hantar',h({kategori:'Extra Curriculum',kumpulan:'Z'}),'p');
gagal(/PDF, JPG/,'muatDokumen',{...sijil,data:Buffer.from('<html>').toString('base64')},'p');gagal(/tidak sah/,'muatDokumen',{...sijil,jenis:'x'},'p');gagal(/tidak sah/,'muatDokumen',{},'p');assert.equal(G.drive.size,0);
gagal(/BSKK wajib/,'hantar',h({dokumen:[{id:mu(sijil),no:1}]}),'p');gagal(/penyertaan wajib untuk murid  ?satu/i,'hantar',h({dokumen:[{id:mu(bskk),no:0}]}),'p');gagal(/setiap murid/,'hantar',h({dokumen:[{id:mu(sijil),no:0}]}),'p');
for(const no of [2,-1,1.5,'1',null])gagal(/tidak sah/,'hantar',h({dokumen:[{id:mu(sijil),no}]}),'p');
for(const id of ['rekaan',null,undefined,mu(sijil,'b')])gagal(/dimuat naik semula/,'hantar',h({dokumen:[{id,no:1}]}),'p');{const id=mu(sijil);gagal(/dimuat naik semula/,'hantar',h({dokumen:[{id,no:1},{id,no:1}]}),'p')}
gagal(/Isi tarikh/,'hantar',H({tarikh:'esok'}),'p');gagal(/dibetulkan/,'hantar',H({baris:[br({nama:'Z'})]}),'p');assert.equal(ok('rekod',{},'admin').length,0);
// hantar
const guna=dk(),a=ok('hantar',h({tempat:'=IMPORTXML("x")',dokumen:guna}),'p');assert.equal(a.baris,1);
gagal(/dimuat naik semula/,'hantar',h({dokumen:guna}),'p');gagal(/Sudah pernah/,'hantar',H(),'p');assert.match(satu().nota,/sudah pernah dihantar/);
let r=ok('rekod',{},'p');assert.equal(r.length,1);assert.equal(r[0].tempat,'IMPORTXML("x")');assert(!('skor' in r[0])&&!('emel' in r[0]));assert.deepEqual(r[0].dokumen.map(x=>[x.jenis,x.bersama]),[['Sijil penyertaan',false],['Surat BSKK',true]]);
const dok=r[0].dokumen[0].id;assert.equal(ok('dokumen',{id:dok},'p').data,pdf);gagal(/tidak dijumpai/,'dokumen',{id:dok},'b');gagal(/tidak dijumpai/,'dokumen',{},'admin');assert.equal(ok('rekod',{},'b').length,0);
// setiap murid hanya membawa dokumennya sendiri dan surat bersama
{const x=n=>({...sijil,nama:n+'.pdf'}),d3=[{id:mu(x('dua')),no:2},{id:mu(bskk),no:0},{id:mu(x('satu')),no:1}],b3=[br({program:'Lain'}),br({nama:'MURID DUA',kelas:'5 GIGIH',program:'Lain'})];
 gagal(/wajib untuk MURID DUA/,'hantar',h({baris:b3,dokumen:[{id:mu(sijil),no:1},{id:mu(bskk),no:0}]}),'p');
 const y=ok('hantar',h({baris:b3,dokumen:d3}),'p');assert.deepEqual(ok('rekod',{},'admin').filter(q=>q.id===y.id).map(q=>q.dokumen.map(z=>z.nama)),[['b.pdf','satu.pdf'],['dua.pdf','b.pdf']]);
 ok('putus',{id:y.id,keputusan:[{no:1,lulus:true}]},'admin');assert.deepEqual(ok('rekod',{},'admin').filter(q=>q.id===y.id).map(q=>q.status),['LULUS','MENUNGGU']);}
// keputusan
gagal(/bukan admin/,'putus',{id:a.id,keputusan:[{no:1,lulus:true}]},'p');gagal(/sebab/,'putus',{id:a.id,keputusan:[{no:1,lulus:false}]},'admin');
ok('putus',{id:a.id,keputusan:[{no:1,lulus:false,sebab:'Sijil kabur'}]},'admin');r=ok('rekod',{},'p').find(x=>x.id===a.id);assert.equal(r.status,'DITOLAK');assert.equal(r.sebab,'Sijil kabur');
gagal(/sudah diputuskan/,'putus',{id:a.id,keputusan:[{no:1,lulus:true}]},'admin');
assert.equal(satu().hasil,'ok');ok('hantar',H(),'p'); // boleh hantar semula selepas ditolak
const e=ok('hantar',{kategori:'Extra Curriculum',kumpulan:'Jawatan Lain',baris:[{nama:'MURID SATU',kelas:'4 MOTI',jawatan:'Raja'},{nama:'MURID DUA',kelas:'5 GIGIH',jawatan:'Ketua Kelas'}]},'b');
gagal(/Pilih markah/,'putus',{id:e.id,keputusan:[{no:1,lulus:true}]},'admin');gagal(/Pilih markah/,'putus',{id:e.id,keputusan:[{no:1,lulus:true,skor:99}]},'admin');
gagal(/sudah diputuskan/,'putus',{id:e.id,keputusan:[{no:2,lulus:true},{no:2,lulus:true}]},'admin');
ok('putus',{id:e.id,keputusan:[{no:1,lulus:true,skor:5},{no:2,lulus:true}]},'admin');
const ad=ok('rekod',{},'admin').filter(x=>x.id===e.id);assert.deepEqual(ad.map(x=>x.skor),['5','5']);
assert(ok('rekod',{},'p').some(x=>x.id===e.id&&x.no===1));assert(!ok('rekod',{},'p').some(x=>x.id===e.id&&x.no===2));
// lebih 100 baris: sheet perlu ditambah baris
const banyak=ok('hantar',{kategori:'Extra Curriculum',kumpulan:'Jawatan Lain',baris:Array.from({length:120},(_,i)=>({nama:'MURID TIGA',kelas:'4 MOTI',jawatan:'Peranan '+i}))},'b');assert.equal(banyak.baris,120);
gagal(/Had 200/,'semakFail',{kategori:'Extra Curriculum',kumpulan:'Jawatan Lain',baris:Array(201).fill({})},'b');
assert.deepEqual(G.ralat,[]);console.log('Rekod PAJSK: semua ujian lulus');
module.exports={fail,props};
