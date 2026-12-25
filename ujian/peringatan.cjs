// Ujian emel peringatan. Jalankan: node ujian/peringatan.cjs
const assert=require('assert'),buat=require('./tiruan.cjs'),{fail:asal}=require('./rekod.cjs');
const f=structuredClone(asal),T='1-XYs2T8NJGxcAZDhicCbtZCvKW3WG4ho0nrXNw40cFE',L='1NMPBEuAscOzzsoc_UaHflJZyATlDOSGq3KwhZSH1cvA';
f[T].X.push(['7','5-Mar-2027','UNIT BERUNIFORM','PENGAKAP MUDA','HALL'],['7','5-Mar-2027','UNIT BERUNIFORM','BSMM',''],
 ['8','7-Mar-2027','RUMAH SUKAN MERAH','PRE EVENT','PADANG'],['8','7-Mar-2027','RUMAH SUKAN BIRU','PRE EVENT','DEWAN']);
f[L].X.push(['TIADA','CIKGU <S>','S@x','PENGAKAP MUDA','BADMINTON',''],['5','CIKGU K','k@x','','','KELAB MEDIA']);
let kini='2027-03-02T23:10:00Z',kuota=100,rosak='',sibuk=false;const emel=[];
class D extends Date{constructor(...a){super(...(a.length?a:[kini]))}static now(){return Date.parse(kini)}}
const props={ADMIN_EMEL:'admin@x',CLIENT_ID:'c',ADMIN_PASSWORD:'z'};
const G=buat(f,props,{Date:D,kuota:()=>kuota,sibuk:()=>sibuk,emel:o=>{if(o.to===rosak)throw Error('alamat rosak');emel.push(o);kuota--}});
G.pasang();const lari=()=>{emel.length=0;G.hantarPeringatan();return emel.map(x=>x.to)},log=()=>G.buku.get(props.DATABASE).getSheetByName('EMEL').d;
// contoh: admin sahaja, tiada rekod
G.cubaPeringatan();assert.deepEqual(emel.map(x=>x.to),['admin@x']);assert.match(emel[0].subject,/^\[CONTOH\]/);
// 3 Mac pagi (Malaysia): 2 hari sebelum. Admin tanpa kumpulan dan guru kelab tidak menerima
assert.deepEqual(lari(),['p@x','b@x','s@x']);
assert.equal(emel[0].subject,'Peringatan kokurikulum: 2 hari lagi, Jumaat, 5 Mac 2027');assert.match(emel[0].body,/PENGAKAP MUDA \(Minggu 7\)\nTempat: HALL/);
assert.match(emel[1].body,/Tempat: Belum ditetapkan/);assert(emel[2].htmlBody.includes('CIKGU &lt;S&gt;')&&!emel[2].htmlBody.includes('<S>'));
assert.deepEqual(lari(),[]); // tiada emel berganda
// 4 Mac: tiada
kini='2027-03-03T23:10:00Z';assert.deepEqual(lari(),[]);
// 5 Mac: hari aktiviti + rumah sukan 2 hari lagi dalam satu emel; satu gagal, yang lain diteruskan
kini='2027-03-04T23:10:00Z';rosak='p@x';assert.throws(lari,/1 emel peringatan gagal/);assert.deepEqual(emel.map(x=>x.to),['b@x','s@x']);
assert.match(emel[0].subject,/Hari ini, Jumaat/);assert.match(emel[1].body,/Hari ini[\s\S]*2 hari lagi[\s\S]*Rumah sukan: PRE EVENT[\s\S]*MERAH: PADANG, BIRU: DEWAN/);
rosak='';kuota=0;assert.throws(lari,/gagal/);assert.match(log().at(-1)[4],/Had emel/);
kuota=9;sibuk=true;assert.deepEqual(lari(),[]);sibuk=false;assert.deepEqual(lari(),['p@x']); // hanya yang gagal dihantar semula
// 7 Mac: rumah sukan sahaja, tiada arahan tanda kehadiran
kini='2027-03-06T23:10:00Z';assert.deepEqual(lari(),['s@x']);assert(!/Sila tanda/.test(emel[0].body)&&/ketua rumah sukan/.test(emel[0].body));
// picu
G.pasangPeringatan();G.pasangPeringatan();assert.equal(G.picu.length,1);assert.equal(G.picu[0].jam,7);assert.equal(G.picu[0].zon,'Asia/Kuala_Lumpur');G.hentiPeringatan();assert.equal(G.picu.length,0);
assert.deepEqual(G.ralat,[]);console.log('Peringatan: semua ujian lulus');
