// Ujian emel peringatan. Jalankan: node ujian/peringatan.cjs
const assert=require('assert'),buat=require('./tiruan.cjs'),{fail:asal}=require('./rekod.cjs');
const f=structuredClone(asal),T='1-XYs2T8NJGxcAZDhicCbtZCvKW3WG4ho0nrXNw40cFE',L='1NMPBEuAscOzzsoc_UaHflJZyATlDOSGq3KwhZSH1cvA';
f[T].X.push(['7','5-Mar-2027','UNIT BERUNIFORM','PENGAKAP MUDA','HALL'],['7','5-Mar-2027','UNIT BERUNIFORM','BSMM',''],
 ['8','7-Mar-2027','RUMAH SUKAN MERAH','PRE EVENT','PADANG'],['8','7-Mar-2027','RUMAH SUKAN BIRU','PRE EVENT','DEWAN']);
f[L].X.push(['TIADA','CIKGU <S>','S@x','PENGAKAP MUDA','BADMINTON',''],['5','CIKGU K','k@x','','','KELAB MEDIA']);
let kini='2027-03-02T23:10:00Z',kuota=100,rosak='',sibuk=false,kod=()=>201;const emel=[],tolak=[];
class D extends Date{constructor(...a){super(...(a.length?a:[kini]))}static now(){return Date.parse(kini)}}
const props={ADMIN_EMEL:'admin@x',CLIENT_ID:'c',ADMIN_PASSWORD:'z'};
const G=buat(f,props,{Date:D,kuota:()=>kuota,sibuk:()=>sibuk,push:x=>{const c=kod(x.url);tolak.push(x);return c},emel:o=>{if(o.to===rosak)throw Error('alamat rosak');emel.push(o);kuota--}});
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
kini='2027-03-04T23:10:00Z';rosak='p@x';assert.throws(lari,/1 emel peringatan gagal, 0/);assert.deepEqual(emel.map(x=>x.to),['b@x','s@x']);
assert.match(emel[0].subject,/Hari ini, Jumaat/);assert.match(emel[1].body,/Hari ini[\s\S]*2 hari lagi[\s\S]*Rumah sukan: PRE EVENT[\s\S]*MERAH: PADANG, BIRU: DEWAN/);
rosak='';kuota=0;assert.throws(lari,/gagal/);assert.match(log().at(-1)[4],/Had emel/);
kuota=9;sibuk=true;assert.deepEqual(lari(),[]);sibuk=false;assert.deepEqual(lari(),['p@x']); // hanya yang gagal dihantar semula
// 7 Mac: rumah sukan sahaja, tiada arahan tanda kehadiran
kini='2027-03-06T23:10:00Z';assert.deepEqual(lari(),['s@x']);assert(!/Sila tanda/.test(emel[0].body)&&/ketua rumah sukan/.test(emel[0].body));
// picu
G.pasangPeringatan();G.pasangPeringatan();assert.equal(G.picu.length,1);assert.equal(G.picu[0].jam,7);assert.equal(G.picu[0].zon,'Asia/Kuala_Lumpur');G.hentiPeringatan();assert.equal(G.picu.length,0);
// ---------- notifikasi telefon ----------
const crypto=require('crypto');for(const n of ['p','b','admin'])G.cache.set('sesi:'+n,n+'@x');
const ok=(a,d,s)=>{const r=G.panggil(a,d,s);assert(r.ok,a+': '+r.mesej+G.ralat.join());return r.data},tak=(re,a,d,s)=>{const r=G.panggil(a,d,s);assert(!r.ok&&re.test(r.mesej),a+JSON.stringify(r))};
const E=n=>'https://fcm.googleapis.com/fcm/send/telefon-'+n,L2=()=>G.buku.get(props.DATABASE).getSheetByName('LANGGANAN').d.slice(1).map(x=>[x[1],x[2].split('-').pop(),x[4]]);
const kunci=ok('mula',{},'p').notis;assert.equal(Buffer.from(kunci,'base64url').length,65);const kunciLama=props.VAPID_PRIVATE;G.pasangPeringatan();assert.equal(props.VAPID_PRIVATE,kunciLama);G.hentiPeringatan();
tak(/Sesi tamat/,'langgan',{endpoint:E(1)},'');for(const x of ['https://jahat.com/aaaaaaaaaaaaaa','http://fcm.googleapis.com/aaaaaaaaaaaa','https://fcm.googleapis.com.jahat.com/aaaaaaaaaaaa',null,{}])tak(/tidak menyokong/,'langgan',{endpoint:x},'p');
ok('langgan',{endpoint:E(1)},'p');ok('langgan',{endpoint:E(1)},'p');ok('langgan',{endpoint:E(2)},'p');ok('langgan',{endpoint:E(3)},'b');ok('langgan',{endpoint:E(4)},'admin');assert.equal(L2().length,4);
// ujian: telefon itu sahaja, tandatangan VAPID sah
ok('ujiNotis',{endpoint:E(1)},'p');assert.equal(tolak.length,1);
{const [,t]=tolak[0].headers.Authorization.match(/t=([^,]+), k=/),[h,b,s]=t.split('.'),q=Buffer.from(kunci,'base64url');
 const pk=crypto.createPublicKey({key:{kty:'EC',crv:'P-256',x:q.subarray(1,33).toString('base64url'),y:q.subarray(33).toString('base64url')},format:'jwk'});
 assert(crypto.verify('sha256',Buffer.from(h+'.'+b),{key:pk,dsaEncoding:'ieee-p1363'},Buffer.from(s,'base64url')));const j=JSON.parse(Buffer.from(b,'base64url'));assert.equal(j.aud,'https://fcm.googleapis.com');assert.match(j.sub,/^https:/);}
assert.match(ok('notis',{endpoint:E(1)},'')[0].tajuk,/Ujian/);assert.deepEqual(ok('notis',{endpoint:E(2)},''),[]);assert.deepEqual(ok('notis',{endpoint:E(99)},''),[]);assert.deepEqual(ok('notis',{},''),[]);
tak(/gagal/,'ujiNotis',{endpoint:E(3)},'p'); // telefon guru lain
for(let i=0;i<3;i++)G.panggil('ujiNotis',{endpoint:E(1)},'p');tak(/Terlalu banyak/,'ujiNotis',{endpoint:E(1)},'p');
// peringatan: setiap guru menerima di semua telefonnya, sekali sehari; langganan tamat dibuang; admin tanpa kumpulan tidak menerima
kini='2027-03-11T23:10:00Z';tolak.length=0;kuota=50;assert.deepEqual(lari(),[]);assert.equal(tolak.length,0);
G.buku.get(T).s[0].d.push(['9','14-Mar-2027','UNIT BERUNIFORM','PENGAKAP MUDA','PADANG'],['9','14-Mar-2027','UNIT BERUNIFORM','BSMM','DEWAN']);G.cache.delete('takwim');
kod=u=>u===E(2)?410:u===E(3)?500:201;
assert.throws(lari,/0 emel peringatan gagal, 1 notifikasi/);assert.deepEqual(emel.map(x=>x.to),['p@x','b@x','s@x']);
assert.deepEqual(tolak.map(x=>x.url),[E(1),E(2),E(3)]);assert.deepEqual(L2(),[['p@x','1','2027-03-12'],['b@x','3',''],['admin@x','4','']]);
{const n=ok('notis',{endpoint:E(1)},'');assert.equal(n[0].tajuk,'2 hari lagi: PENGAKAP MUDA');assert.match(n[0].isi,/Ahad, 14 Mac 2027\nTempat: PADANG/);}
kod=()=>201;tolak.length=0;assert.deepEqual(lari(),[]);assert.deepEqual(tolak.map(x=>x.url),[E(3)]); // hanya yang gagal
kini='2027-03-13T23:10:00Z';lari();assert.equal(ok('notis',{endpoint:E(1)},'')[0].tajuk,'Hari ini: PENGAKAP MUDA');
// push rosak tidak menghalang emel
G.ralat.length=0;kini='2027-03-14T00:10:00Z';for(const r of log())r[2]='x';for(const r of G.buku.get(props.DATABASE).getSheetByName('LANGGANAN').d)r[4]='';kod=()=>{throw Error('rangkaian')};assert.throws(lari,/2 notifikasi/);assert.equal(emel.length,3);assert.match(G.ralat.join(),/rangkaian/);G.ralat.length=0;kod=()=>201;
// tukar pemilik telefon; henti hanya milik sendiri
ok('langgan',{endpoint:E(1)},'b');assert.equal(L2()[0][0],'b@x');assert.deepEqual(ok('notis',{endpoint:E(1)},''),[]);ok('hentiLanggan',{endpoint:E(1)},'p');assert.equal(L2().length,3);ok('hentiLanggan',{endpoint:E(1)},'b');assert.equal(L2().length,2);
assert.deepEqual(G.ralat,[]);console.log('Peringatan: semua ujian lulus');
