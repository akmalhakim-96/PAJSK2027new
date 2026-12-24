// Ujian kelulusan Telegram. Jalankan: deno run -A ujian/telegram.cjs
const assert=require('assert'),{fail}=require('./rekod.cjs');
const TOKEN='123:RAHSIA',props={ADMIN_EMEL:'admin@x',CLIENT_ID:'c',ADMIN_PASSWORD:'z'},hantar=[];let rosak=false;
const telegram=(u,o)=>{if(rosak)throw Error('Address unavailable: '+u);assert(u.startsWith('https://api.telegram.org/bot'+TOKEN+'/'));const k=u.split('/').pop(),b=JSON.parse(o.payload);hantar.push([k,b]);
 for(const r of b.reply_markup?.inline_keyboard||[])for(const x of r)assert(x.url||Buffer.byteLength(x.callback_data)<=64,x.callback_data);if(b.text&&k!=='answerCallbackQuery')assert(b.text.length<=4096);
 return {getContentText:()=>JSON.stringify({ok:true,result:k==='getMe'?{username:'ujibot'}:{pending_update_count:0,url:'x'}})}};
const G=require('./tiruan.cjs')(fail,props,{telegram});G.pasang();for(const n of ['admin','p','b'])G.cache.set('sesi:'+n,n+'@x');
const api=(a,d,s='p')=>{const r=G.panggil(a,d,s);assert(r.ok,r.mesej);return r.data},ex=(kumpulan,...b)=>api('hantar',{kategori:'Extra Curriculum',kumpulan,baris:b}).id;
const M=(n,j)=>({nama:['MURID SATU','MURID DUA','MURID TIGA'][n],kelas:['4 MOTI','5 GIGIH','4 MOTI'][n],jawatan:j});
const naik=(u,rahsia=props.TELEGRAM_RAHSIA)=>{assert.equal(G.doPost({parameter:{tg:rahsia},postData:{contents:JSON.stringify(u)}}),'ok')};
const tekan=(data,dari=77)=>{hantar.length=0;naik({callback_query:{id:'q',data,from:{id:dari},message:{message_id:5,chat:{id:dari}}}});return {nota:hantar.find(x=>x[0]==='answerCallbackQuery')?.[1].text,b:hantar.find(x=>x[0]==='editMessageText')?.[1]}};
const status=id=>api('rekod',{},'admin').filter(r=>r.id===id).map(r=>[r.status,r.skor,r.sebab,r.penyemak]);
// tanpa token: hantar masih berfungsi
ex('Jawatan Lain',M(0,'Ketua Bilik'));assert.equal(hantar.length,0);assert.throws(()=>G.pasangTelegram(),/TELEGRAM_TOKEN/);
props.TELEGRAM_TOKEN=TOKEN;G.pasangTelegram();const kod=G.log.at(-1).split('start=')[1];assert(!G.log.join().includes(TOKEN)&&!G.log.join().includes(props.TELEGRAM_RAHSIA));assert(hantar.find(x=>x[0]==='setWebhook')[1].url.endsWith('?tg='+props.TELEGRAM_RAHSIA));
// sambungan
const mesej=(text,id=77,type='private')=>naik({message:{text,chat:{id,type}}});
mesej('/start salah');mesej('/start '+kod,77,'group');naik({message:{text:'/start '+kod,chat:{id:66,type:'private'}}},'teka');naik({message:{text:'/start '+kod,chat:{id:66,type:'private'}}},'');assert(!props.TELEGRAM_CHAT);
mesej('/start '+kod);assert.equal(props.TELEGRAM_CHAT,'77');mesej('/start '+kod,66);assert.equal(props.TELEGRAM_CHAT,'77');
const butang=b=>b.reply_markup.inline_keyboard.flat(),ada=(b,t)=>butang(b).find(x=>x.text.includes(t));
// makluman, orang lain ditolak, tiada lulus semua
hantar.length=0;let id=ex('Pengawas & PSS',M(0,'Pengawas'),M(1,'Pengawas PSS'));assert.equal(hantar.length,1);assert.match(hantar[0][1].text,/2 daripada 2[\s\S]*MURID SATU[\s\S]*markah 7[\s\S]*⚠️/);
assert(!ada(hantar[0][1],'Lulus')&&!ada(hantar[0][1],'Tolak'));assert.equal(ada(hantar[0][1],'Semak satu-satu').callback_data,'P:'+id+':1');
tekan('L:'+id+':1',66);assert.equal(hantar.length,0);assert.equal(status(id)[0][0],'MENUNGGU');
for(const x of ['L:'+id+':0','L:'+id,'S:'+id+':0:0','T:'+id+':0','M:'+id+':0:5'])assert.match(tekan(x).nota,/satu-satu/);assert(status(id).every(x=>x[0]==='MENUNGGU'));
let r=tekan('P:'+id+':1');assert.match(r.b.text,/MURID SATU/);assert(!/MURID DUA/.test(r.b.text));assert.match(r.b.text,/Tiada dokumen untuk/);assert.equal(ada(r.b,'Langkau').callback_data,'P:'+id+':2');
r=tekan('L:'+id+':1');assert.equal(r.nota,'MURID SATU diluluskan.');assert.match(r.b.text,/1 daripada 2[\s\S]*MURID DUA/);assert.equal(ada(r.b,'Lulus').callback_data,'L:'+id+':2');assert(!ada(r.b,'Langkau'));
assert.match(tekan('L:'+id+':1').nota,/sudah diputuskan/);
r=tekan('L:'+id+':2');assert.match(r.b.text,/Selesai/);assert.deepEqual(status(id),[['LULUS','7','','ADMIN (Telegram)'],['LULUS','6','','ADMIN (Telegram)']]);
assert.match(tekan('S:'+id+':1:0').nota,/sudah diputuskan/);assert.equal(status(id)[0][0],'LULUS');
// tolak dengan sebab, markah belum ada, langkau
id=ex('Jawatan Lain',M(0,'Raja'),M(1,'Ketua Kelas'),M(2,'Bendahari'));assert.match(tekan('L:'+id+':1').b.text,/Pilih markah/);assert.equal(status(id)[0][0],'MENUNGGU');tekan('M:'+id+':1:4');
r=tekan('T:'+id+':2');assert.equal(r.b.reply_markup.inline_keyboard.length,5);assert.equal(status(id)[1][0],'MENUNGGU');r=tekan('S:'+id+':2:1');assert.match(r.b.text,/MURID TIGA/);
assert.deepEqual(status(id).map(x=>x.slice(0,3)),[['LULUS','4',''],['DITOLAK','5','Surat BSKK tiada atau tidak sepadan dengan program.'],['MENUNGGU','5','']]);
for(const x of ['M:'+id+':3:99','S:'+id+':3:9','Z:'+id+':3','L',''])tekan(x);assert.equal(status(id)[2][0],'MENUNGGU');
tekan('S:'+id+':3:3');assert.equal(status(id)[2][0],'DITOLAK');
// dokumen murid muncul bersama murid itu sahaja; surat bersama ditanda
{const pdf=Buffer.from('%PDF-1.4').toString('base64'),mu=(jenis,no)=>({id:api('muatDokumen',{jenis,nama:'a'+no+'.pdf',data:pdf}).id,no}),br=(nama,kelas)=>({nama,kelas,program:'Kembara',peringkat:'Daerah',pencapaian:'Penyertaan'}),dokumen=[mu('Sijil penyertaan',1),mu('Sijil penyertaan',2),mu('Surat BSKK',0)];
 hantar.length=0;id=api('hantar',{kategori:'Unit Beruniform',kumpulan:'PENGAKAP MUDA',baris:[br('MURID SATU','4 MOTI'),br('MURID DUA','5 GIGIH')],tarikh:'2027-04-02',tempat:'A',penganjur:'B',dokumen}).id;
 const u=b=>butang(b).filter(x=>x.url?.includes('drive.google')).map(x=>x.url.split('/d/')[1].split('/')[0]).sort(),i=dokumen.map(x=>x.id);
 assert.deepEqual(u(hantar[0][1]),[i[2]]);assert.match(hantar[0][1].text,/02\/04\/2027/);r=tekan('P:'+id+':1');assert.deepEqual(u(r.b),[i[0],i[2]].sort());r=tekan('L:'+id+':1');assert.deepEqual(u(r.b),[i[1],i[2]].sort());assert(ada(r.b,'(semua murid)'));}
// seorang murid: terus kepada butang keputusan
hantar.length=0;ex('Jawatan Lain',M(1,'Setiausaha'));assert(ada(hantar[0][1],'Lulus')&&!ada(hantar[0][1],'Senarai'));
hantar.length=0;id=ex('Jawatan Lain',...Array.from({length:150},(_,i)=>M(2,'Peranan sangat panjang untuk ujian had mesej '+i)));assert.match(hantar[0][1].text,/dan 130 lagi/);assert.equal(ada(tekan('P:'+id+':150').b,'Langkau').callback_data,'P:'+id+':1');
// Telegram rosak: rekod tetap disimpan, token tidak masuk log
assert.deepEqual(G.ralat.filter(x=>!/tidak sah/.test(x)),[]);rosak=true;id=ex('Jawatan Lain',M(1,'Ketua Dorm'));assert.equal(status(id)[0][0],'MENUNGGU');assert.match(G.ralat.at(-1),/\*\*\*/);assert(!G.ralat.join().includes(TOKEN));
console.log('Telegram: semua ujian lulus');
