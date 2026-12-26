/**
 * PAJSK 2027 - Sekolah Tinta (web guru)
 * Penghubung antara web (GitHub Pages) dengan Google Sheet.
 *
 * Project Settings > Script properties:
 *   CLIENT_ID       ID klien Google (berakhir .apps.googleusercontent.com)
 *   ADMIN_EMEL      emel admin, pisahkan dengan koma jika lebih daripada satu
 *   ADMIN_PASSWORD  kata laluan webmaster (jangan tulis dalam kod ini)
 *   TELEGRAM_TOKEN  token bot daripada @BotFather (jangan tulis dalam kod ini)
 * Kemudian jalankan fungsi pasang() sekali.
 */
var RASMI = {
  'Unit Beruniform': '12LzWySWQpxm0UENpwhAVO3DY1t7a6DzyGnXo09dtSWM',
  'Sukan & Permainan': '1iDoHZ-GSucI1XaThqFUZz-KFt1U-ieNiJMtEdhgWdY4',
  'Kelab & Persatuan': '12YH_0iA-ulQfyaiLdlyE8mPZdTQoz5FWXZYfvSm-_Kw'
};
var TAKWIM_ID = '1-XYs2T8NJGxcAZDhicCbtZCvKW3WG4ho0nrXNw40cFE';
var GURU_ID = '1NMPBEuAscOzzsoc_UaHflJZyATlDOSGq3KwhZSH1cvA';
var DOMAIN = 'sekolahtinta.edu.my';
var ZON = 'Asia/Kuala_Lumpur';
var HADIR = '/', TIDAK = 'X';
var LAJUR_GURU = { 'Unit Beruniform': 'UNIT BERUNIFORM', 'Sukan & Permainan': 'SUKAN & PERMAINAN', 'Kelab & Persatuan': 'KELAB & PERSATUAN' };
var ALIAS = { KADETREMAJASEKOLAH: 'KRSMUSLEH', KRS: 'KRSMUSLEH', BULANSABITMERAHMALAYSIA: 'BSMM' };
var KUNCI_TETAPAN = ['logo', 'nama', 'kod', 'tahun', 'moto', 'cogan', 'gambar'];

/* ---------- pintu masuk ---------- */
function doGet() { return jawab_({ ok: true, sistem: 'PAJSK 2027' }); }

function doPost(e) {
  if (e.parameter && e.parameter.tg !== undefined) {
    // HtmlService membalas 200 terus. ContentService membalas 302, dan Telegram akan menghantar semula tanpa henti.
    try { if (sifat_('TELEGRAM_RAHSIA') && e.parameter.tg === sifat_('TELEGRAM_RAHSIA')) terimaTg_(JSON.parse(e.postData.contents)); } catch (x) { console.error(String(x && x.message || x)); }
    return HtmlService.createHtmlOutput('ok');
  }
  try {
    var b = JSON.parse(e.postData.contents);
    var d = b.data || {};
    if (b.aksi === 'tetapan') return jawab_({ ok: true, data: bacaTetapan_() });
    if (b.aksi === 'notis') return jawab_({ ok: true, data: notis_(d.endpoint) });
    if (b.aksi === 'masuk') return jawab_({ ok: true, data: masuk_(d.token) });
    var guru = sesi_(b.sesi);
    var aksi = { mula: mula_, simpan: simpan_, padam: padam_, admin: admin_, simpanTetapan: simpanTetapan_, keluar: keluar_, semakFail: semakFail_, muatDokumen: muatDokumen_, hantar: hantar_, rekod: rekod_, dokumen: dokumen_, putus: putus_, langgan: langgan_, hentiLanggan: hentiLanggan_, ujiNotis: ujiNotis_ };
    if (!Object.prototype.hasOwnProperty.call(aksi, b.aksi)) throw ralat_('Permintaan tidak dikenali.');
    return jawab_({ ok: true, data: aksi[b.aksi](guru, d, b.sesi) });
  } catch (x) {
    if (!x.awam) console.error(x && x.stack || x);
    return jawab_({ ok: false, kod: x.kod || 'RALAT', mesej: x.awam ? x.message : 'Sistem ada masalah. Cuba sekali lagi.' });
  }
}
function jawab_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function ralat_(mesej, kod) { var x = new Error(mesej); x.awam = true; x.kod = kod || 'RALAT'; return x; }
function sifat_(k) { return PropertiesService.getScriptProperties().getProperty(k) || ''; }

/* ---------- log masuk ---------- */
function masuk_(token) {
  if (!token || typeof token !== 'string') throw ralat_('Log masuk Google tidak lengkap.');
  var r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw ralat_('Log masuk Google tidak sah. Cuba sekali lagi.');
  var t = JSON.parse(r.getContentText());
  var iss = t.iss === 'accounts.google.com' || t.iss === 'https://accounts.google.com';
  if (!sifat_('CLIENT_ID') || t.aud !== sifat_('CLIENT_ID') || !iss || Number(t.exp) * 1000 < Date.now()) throw ralat_('Log masuk Google tidak sah. Cuba sekali lagi.');
  if (String(t.email_verified) !== 'true' || t.hd !== DOMAIN) throw ralat_('Guna akaun Google sekolah (@' + DOMAIN + ').');
  var guru = cariGuru_(t.email);
  var sesi = Utilities.getUuid() + Utilities.getUuid();
  CacheService.getScriptCache().put('sesi:' + sesi, guru.emel, 21600);
  return { sesi: sesi };
}
function sesi_(s) {
  var emel = s && typeof s === 'string' ? CacheService.getScriptCache().get('sesi:' + s) : null;
  if (!emel) throw ralat_('Sesi tamat. Sila log masuk semula.', 'SESI');
  return cariGuru_(emel);
}
function keluar_(guru, d, s) { CacheService.getScriptCache().removeAll(['sesi:' + s, 'admin:' + s]); return true; }

function senaraiGuru_() {
  var v = SpreadsheetApp.openById(GURU_ID).getSheets()[0].getDataRange().getDisplayValues();
  var h = v[0].map(kemas_);
  // Hanya lajur yang diperlukan. Telefon dan kad pengenalan tidak dibaca keluar.
  var i = { id: h.indexOf('ID GURU'), nama: h.indexOf('NAMA GURU'), emel: h.indexOf('EMEL') };
  if (i.id < 0 || i.nama < 0 || i.emel < 0) throw ralat_('Senarai guru tiada lajur ID GURU, NAMA GURU atau EMEL.');
  return v.slice(1).filter(function (r) { return r[i.emel].trim(); }).map(function (r) {
    var unit = {};
    Object.keys(LAJUR_GURU).forEach(function (k) { var c = h.indexOf(LAJUR_GURU[k]); unit[k] = c < 0 ? '' : r[c].trim(); });
    return { id: r[i.id].trim(), nama: r[i.nama].trim(), emel: r[i.emel].trim().toLowerCase(), unit: unit };
  });
}
function adakahAdmin_(emel) {
  return sifat_('ADMIN_EMEL').toLowerCase().split(',').map(function (x) { return x.trim(); }).indexOf(emel) >= 0;
}
function cariGuru_(emel) {
  emel = String(emel).trim().toLowerCase();
  var g = senaraiGuru_().filter(function (x) { return x.emel === emel; })[0];
  if (!g) throw ralat_('Emel ini tiada dalam senarai guru penasihat. Hubungi penyelaras kokurikulum.', 'SESI');
  if (!g.id || kemas_(g.id) === 'TIADA') throw ralat_('ID guru anda belum diisi. Hubungi penyelaras kokurikulum.', 'SESI');
  g.admin = adakahAdmin_(emel);
  return g;
}

/* ---------- padanan nama kumpulan ---------- */
function kemas_(s) { return String(s === null || s === undefined ? '' : s).trim().toUpperCase().replace(/\s+/g, ' '); }
function kunci_(s) { var k = kemas_(s).replace(/[^A-Z0-9]/g, ''); return ALIAS[k] || k; }
/** Nama dalam senarai guru -> tab. "BOLING PADANG" memadankan (L) dan (P). */
function padan_(teks, tab) {
  var hasil = [];
  String(teks || '').split(/[,;\/\n]/).forEach(function (n) {
    var k = kunci_(n); if (!k) return;
    var kena = tab.filter(function (t) { return kunci_(t) === k; });
    if (!kena.length) kena = tab.filter(function (t) { var j = kunci_(t); return j.indexOf(k) === 0 || k.indexOf(j) === 0; });
    kena.forEach(function (t) { if (hasil.indexOf(t) < 0) hasil.push(t); });
  });
  return hasil;
}

/* ---------- sheet pendaftaran ---------- */
function mod_() { return sifat_('MOD') === 'RASMI' ? 'RASMI' : 'UJIAN'; }
function idSheet_(kategori) {
  if (!Object.prototype.hasOwnProperty.call(RASMI, kategori)) throw ralat_('Kategori tidak dikenali.');
  return RASMI[kategori];
}
function tabKumpulan_(ss) { return ss.getSheets().filter(function (s) { return !s.isSheetHidden(); }); }
function susunAtur_(v) {
  for (var r = 0; r < Math.min(v.length, 15); r++) {
    var h = v[r].map(kemas_);
    if (h.indexOf('NAMA') >= 0 && h.indexOf('KELAS') >= 0) {
      var m = []; for (var w = 1; w <= 12; w++) m.push(h.indexOf(String(w)));
      if (m.indexOf(-1) >= 0) return null;
      return { baris: r, id: h.indexOf('ID MURID'), nama: h.indexOf('NAMA'), kelas: h.indexOf('KELAS'), minggu: m, jumlah: h.indexOf('JUMLAH HADIR'), peratus: h.indexOf('% KEHADIRAN') };
    }
  }
  return null;
}
function tanda_(x) {
  var s = kemas_(x);
  if (['/', '1', 'H', 'HADIR', '✓', '✔', 'TRUE'].indexOf(s) >= 0) return true;
  if (['X', '0', 'T', 'TH', 'TIDAK HADIR', 'FALSE', '-'].indexOf(s) >= 0) return false;
  return null;
}
function bacaMurid_(sh) {
  var v = sh.getDataRange().getDisplayValues(), a = susunAtur_(v);
  if (!a) throw ralat_('Tab "' + sh.getName() + '" tiada baris tajuk NAMA, KELAS dan minggu 1 hingga 12.');
  var murid = [];
  for (var r = a.baris + 1; r < v.length; r++) {
    var nama = v[r][a.nama].trim(); if (!nama) continue;
    murid.push({ baris: r + 1, id: a.id < 0 ? '' : v[r][a.id].trim(), nama: nama, kelas: v[r][a.kelas].trim(), hadir: a.minggu.map(function (c) { return tanda_(v[r][c]); }) });
  }
  return { atur: a, murid: murid };
}
function kumpulanGuru_(guru, kategori, tab) {
  return guru.admin ? tab : padan_(guru.unit[kategori], tab);
}

/* ---------- takwim ---------- */
var BULAN = { JAN: 0, FEB: 1, MAR: 2, MAC: 2, APR: 3, MAY: 4, MEI: 4, JUN: 5, JUL: 6, AUG: 7, OGO: 7, OGOS: 7, SEP: 8, OCT: 9, OKT: 9, NOV: 10, DEC: 11, DIS: 11 };
function tarikhIso_(nilai, papar, zon) {
  if (nilai instanceof Date) return Utilities.formatDate(nilai, zon, 'yyyy-MM-dd');
  var m = String(papar).trim().toUpperCase().match(/^(\d{1,2})[\s\-\/]+([A-Z]+)[\s\-\/]+(\d{4})$/);
  if (!m || BULAN[m[2]] === undefined && BULAN[m[2].slice(0, 3)] === undefined) return '';
  var b = BULAN[m[2]] !== undefined ? BULAN[m[2]] : BULAN[m[2].slice(0, 3)];
  return m[3] + '-' + ('0' + (b + 1)).slice(-2) + '-' + ('0' + m[1]).slice(-2);
}
/** [{kategori, minggu, tarikh, jenis:'S'|'R', unit, tempat}]; baris tanpa nombor MINGGU tidak dikira. */
function bacaTakwim_() {
  var cache = CacheService.getScriptCache(), simpan = cache.get('takwim');
  if (simpan) return JSON.parse(simpan);
  var ss = SpreadsheetApp.openById(TAKWIM_ID), zon = ss.getSpreadsheetTimeZone(), hasil = [];
  ss.getSheets().forEach(function (sh) {
    var j = sh.getDataRange(), n = j.getValues(), p = j.getDisplayValues(), h = p[0].map(kemas_);
    var c = { m: h.indexOf('MINGGU'), t: h.indexOf('TARIKH'), k: h.indexOf('KATEGORI KOKURIKULUM'), u: h.indexOf('NAMA UNIT KOKURIKULUM'), l: h.indexOf('TEMPAT') };
    if (c.m < 0 || c.t < 0 || c.k < 0 || c.u < 0) return;
    for (var r = 1; r < p.length; r++) {
      var minggu = Number(p[r][c.m]), tarikh = tarikhIso_(n[r][c.t], p[r][c.t], zon), kat = kemas_(p[r][c.k]);
      if (!(minggu >= 1 && minggu <= 12) || !tarikh) continue;
      var rumah = kat.indexOf('RUMAH SUKAN') === 0;
      var kategori = rumah || kat.indexOf('SUKAN') === 0 ? 'Sukan & Permainan' : kat.indexOf('UNIT') === 0 ? 'Unit Beruniform' : kat.indexOf('KELAB') === 0 ? 'Kelab & Persatuan' : '';
      if (!kategori) continue;
      hasil.push({ kategori: kategori, minggu: minggu, tarikh: tarikh, jenis: rumah ? 'R' : 'S', unit: p[r][c.u].trim(), rumah: rumah ? kat.replace('RUMAH SUKAN', '').trim() : '', tempat: c.l < 0 ? '' : p[r][c.l].trim() });
    }
  });
  var teks = JSON.stringify(hasil);
  if (teks.length < 95000) cache.put('takwim', teks, 300);
  return hasil;
}
function jadual_(takwim, kategori, tab) {
  var minggu = {};
  takwim.forEach(function (t) {
    if (t.kategori !== kategori) return;
    if (t.jenis === 'S' && tab && kunci_(t.unit) !== kunci_(tab)) return;
    var m = minggu[t.minggu];
    if (!m) m = minggu[t.minggu] = { minggu: t.minggu, tarikh: t.tarikh, jenis: t.jenis, aktiviti: t.jenis === 'R' ? t.unit : '', tempat: [] };
    if (tab || t.jenis === 'R') { if (t.tempat && m.tempat.indexOf(t.tempat) < 0) m.tempat.push(t.tempat); }
  });
  return Object.keys(minggu).map(Number).sort(function (a, b) { return a - b; }).map(function (k) { var m = minggu[k]; m.tempat = m.tempat.join(' · '); return m; });
}
function hariIni_() { return Utilities.formatDate(new Date(), ZON, 'yyyy-MM-dd'); }

/* ---------- data dan kehadiran ---------- */
function mula_(guru) {
  var takwim = bacaTakwim_(), kumpulan = [], semua = {};
  Object.keys(RASMI).forEach(function (kat) {
    semua[kat] = jadual_(takwim, kat, '');
    if (!guru.admin && !guru.unit[kat]) return;
    var tab = tabKumpulan_(SpreadsheetApp.openById(idSheet_(kat)));
    var boleh = kumpulanGuru_(guru, kat, tab.map(function (s) { return s.getName(); }));
    tab.forEach(function (sh) {
      if (boleh.indexOf(sh.getName()) < 0) return;
      kumpulan.push({ kategori: kat, nama: sh.getName(), jadual: jadual_(takwim, kat, sh.getName()), murid: bacaMurid_(sh).murid });
    });
  });
  return { guru: { nama: guru.nama, emel: guru.emel, admin: guru.admin }, notis: sifat_('VAPID_PUBLIC'), mod: mod_(), hariIni: hariIni_(), takwim: semua, kumpulan: kumpulan };
}
function sasaran_(guru, d) {
  var ss = SpreadsheetApp.openById(idSheet_(d.kategori)), minggu = Number(d.minggu);
  var sh = tabKumpulan_(ss).filter(function (s) { return s.getName() === d.kumpulan; })[0];
  if (!sh || kumpulanGuru_(guru, d.kategori, [sh.getName()]).indexOf(sh.getName()) < 0) throw ralat_('Anda tiada akses kepada kumpulan ini.');
  var j = jadual_(bacaTakwim_(), d.kategori, sh.getName()).filter(function (x) { return x.minggu === minggu; })[0];
  if (!j) throw ralat_('Minggu ini tiada dalam takwim.');
  if (j.jenis === 'R') throw ralat_('Minggu rumah sukan ditanda oleh ketua rumah sukan.');
  if (mod_() === 'RASMI' && j.tarikh > hariIni_()) throw ralat_('Perjumpaan ini belum berlaku.');
  return { sh: sh, minggu: minggu };
}
function berkunci_(kerja) {
  var k = LockService.getScriptLock();
  if (!k.tryLock(20000)) throw ralat_('Sistem sedang sibuk. Cuba sekali lagi.');
  try { return kerja(); } finally { SpreadsheetApp.flush(); k.releaseLock(); }
}
function huruf_(c) { var s = ''; for (c++; c > 0; c = Math.floor((c - 1) / 26)) s = String.fromCharCode(65 + (c - 1) % 26) + s; return s; }

function simpan_(guru, d) {
  if (!Array.isArray(d.rekod) || !d.rekod.length) throw ralat_('Tiada kehadiran untuk disimpan.');
  return berkunci_(function () {
    var s = sasaran_(guru, d), b = bacaMurid_(s.sh), a = b.atur;
    var ikutBaris = {}; b.murid.forEach(function (m) { ikutBaris[m.baris] = m; });
    var nilai = {};
    d.rekod.forEach(function (r) {
      var m = ikutBaris[r.baris];
      if (!m || m.nama !== r.nama || m.id !== r.id) throw ralat_('Senarai murid dalam Google Sheet telah berubah. Muat semula halaman dan tanda semula.', 'BERUBAH');
      if (typeof r.hadir !== 'boolean') throw ralat_('Tanda semua murid dahulu.');
      nilai[m.baris] = r.hadir ? HADIR : TIDAK;
    });
    if (b.murid.some(function (m) { return !nilai[m.baris]; })) throw ralat_('Senarai murid dalam Google Sheet telah berubah. Muat semula halaman dan tanda semula.', 'BERUBAH');
    var lajur = a.minggu[s.minggu - 1] + 1, awal = huruf_(a.minggu[0]), akhir = huruf_(a.minggu[11]);
    b.murid.forEach(function (m) {
      s.sh.getRange(m.baris, lajur).setValue(nilai[m.baris]);
      if (a.jumlah >= 0) s.sh.getRange(m.baris, a.jumlah + 1).setFormula('=COUNTIF(' + awal + m.baris + ':' + akhir + m.baris + ',"' + HADIR + '")');
      if (a.jumlah >= 0 && a.peratus >= 0) s.sh.getRange(m.baris, a.peratus + 1).setFormula('=' + huruf_(a.jumlah) + m.baris + '/12').setNumberFormat('0%');
    });
    return { murid: b.murid.length };
  });
}
function padam_(guru, d) {
  return berkunci_(function () {
    var s = sasaran_(guru, d), b = bacaMurid_(s.sh), lajur = b.atur.minggu[s.minggu - 1] + 1;
    b.murid.forEach(function (m) { s.sh.getRange(m.baris, lajur).clearContent(); });
    return { murid: b.murid.length };
  });
}

/* ---------- admin dan tetapan ---------- */
function admin_(guru, d, s) {
  if (!guru.admin) throw ralat_('Akaun ini bukan admin.');
  var c = CacheService.getScriptCache(), k = 'cuba:' + guru.emel, n = Number(c.get(k) || 0);
  if (n >= 5) throw ralat_('Terlalu banyak cubaan. Tunggu 15 minit.');
  if (!sifat_('ADMIN_PASSWORD')) throw ralat_('ADMIN_PASSWORD belum diisi dalam Script properties.');
  if (String(d.kataLaluan || '') !== sifat_('ADMIN_PASSWORD')) { c.put(k, String(n + 1), 900); throw ralat_('Kata laluan salah.'); }
  c.remove(k); c.put('admin:' + s, '1', 3600);
  return true;
}
function tabTetapan_() {
  var id = sifat_('DATABASE'); if (!id) return null;
  return SpreadsheetApp.openById(id).getSheetByName('TETAPAN');
}
function bacaTetapan_() {
  var sh = tabTetapan_(), o = {}; if (!sh || sh.getLastRow() < 2) return o;
  sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues().forEach(function (r) { if (KUNCI_TETAPAN.indexOf(r[0]) >= 0) o[r[0]] = r.slice(1).join(''); });
  return o;
}
function simpanTetapan_(guru, d, s) {
  if (!guru.admin || !CacheService.getScriptCache().get('admin:' + s)) throw ralat_('Masukkan kata laluan admin dahulu.', 'KUNCI');
  var sh = tabTetapan_(); if (!sh) throw ralat_('Sistem belum dipasang. Jalankan fungsi pasang() dalam Apps Script.');
  var baris = KUNCI_TETAPAN.map(function (k) {
    var v = String(d[k] === undefined || d[k] === null ? '' : d[k]), gambar = k === 'logo' || k === 'gambar';
    if (gambar && v && !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(v)) throw ralat_('Fail gambar tidak sah.');
    if (v.length > (gambar ? 700000 : 200)) throw ralat_(gambar ? 'Gambar terlalu besar.' : 'Teks terlalu panjang.');
    return [k].concat(v.match(/[\s\S]{1,45000}/g) || ['']);
  });
  var lebar = Math.max.apply(null, baris.map(function (r) { return r.length; }));
  baris.forEach(function (r) { while (r.length < lebar) r.push(''); });
  return berkunci_(function () {
    if (sh.getMaxColumns() < lebar) sh.insertColumnsAfter(sh.getMaxColumns(), lebar - sh.getMaxColumns());
    sh.getRange(2, 1, Math.max(sh.getMaxRows() - 1, 1), sh.getMaxColumns()).clearContent();
    sh.getRange(2, 1, baris.length, lebar).setNumberFormat('@').setValues(baris);
    return true;
  });
}

/* ---------- rekod PAJSK ---------- */
var EKSTRA = 'Extra Curriculum', KUMPULAN_EKSTRA = ['Pengawas & PSS', 'Jawatan Lain', 'Program NILAM'], MSSD = 'MSSD';
var PERINGKAT = ['Sekolah', 'Daerah', 'Negeri', 'Kebangsaan', 'Antarabangsa'], PENCAPAIAN = ['Juara 1', 'Juara 2', 'Juara 3', 'Penyertaan'];
var BINTANG = ['1 Bintang', '2 Bintang', '3 Bintang', '4 Bintang', '5 Bintang'];
/** Garis panduan PAJSK, Jadual 13. Ketua Pengawas = Ketua Murid, Penolong Ketua Pengawas = Penolong Ketua Murid. */
var JAWATAN = {
  'Ketua Murid': 10, 'Ketua Pengawas': 10, 'Timbalan Ketua Murid': 8, 'Penolong Ketua Murid': 8, 'Penolong Ketua Pengawas': 8,
  'Ketua Asrama': 7, 'Ketua PRS': 7, 'Ketua BADAR': 7, 'Pengerusi Badan Perkhidmatan Sekolah': 7,
  'Penolong Ketua Asrama': 6, 'Pengawas PSS': 6, 'Pengawas Pusat Sumber': 6,
  'AJK Utama': 5, 'Bendahari': 5, 'Setiausaha': 5, 'Ketua Biro': 5, 'Pengawas Koperasi': 5, 'Ketua Kelas': 5, 'Ketua Tingkatan': 5,
  'AJK Kecil Biro': 3, 'Ketua Bilik': 3, 'Ketua Dorm': 3, 'Penolong Ketua Kelas': 3, 'Penolong Ketua Tingkatan': 3, 'Penolong Ketua Bilik': 3
};
/** Ayat Jadual 13 untuk jawatan ini boleh dibaca dua cara: dicadang sahaja, admin sahkan. */
var JAWATAN_CADANGAN = { 'Pengawas': 7 };
/** Jadual 17: [1..5 bintang]. null = tiada dalam jadual. */
var SKOR_NILAM = { 'Sekolah': [3, 4, 5, 6, 7], 'Daerah': [4, 5, 6, 7, 8], 'Negeri': [null, null, null, null, 9], 'Kebangsaan': [null, null, null, null, 10] };
var LAJUR_REKOD = ['ID HANTARAN', 'NO', 'STATUS', 'MASA HANTAR', 'GURU', 'EMEL GURU', 'KATEGORI', 'KUMPULAN', 'ID MURID', 'NAMA', 'KELAS', 'PROGRAM', 'TARIKH', 'TEMPAT', 'PENGANJUR', 'PERINGKAT', 'PENCAPAIAN', 'JAWATAN', 'SKOR', 'NOTA', 'DOKUMEN', 'SEBAB', 'DISEMAK OLEH', 'MASA SEMAK'];
var MEDAN = ['id', 'no', 'status', 'masa', 'guru', 'emel', 'kategori', 'kumpulan', 'idMurid', 'nama', 'kelas', 'program', 'tarikh', 'tempat', 'penganjur', 'peringkat', 'pencapaian', 'jawatan', 'skor', 'nota', 'dokumen', 'sebab', 'penyemak', 'masaSemak'];
var JENIS_DOKUMEN = ['Sijil penyertaan', 'Sijil pencapaian', 'Surat BSKK', 'Dokumen sokongan'];

/** Teks bebas daripada cikgu. Tanda formula di hadapan dibuang supaya Sheet tidak menjalankannya. */
function teks_(x, had) { return String(x === null || x === undefined ? '' : x).replace(/[\r\n\t|]+/g, ' ').replace(/^[\s=+\-@']+/, '').trim().slice(0, had || 150); }
function masa_() { return Utilities.formatDate(new Date(), ZON, 'yyyy-MM-dd HH:mm'); }
function senaraiPadan_(senarai, x) { return senarai.filter(function (s) { return kunci_(s) === kunci_(x); })[0] || ''; }

/** Semua murid dalam tiga sheet pendaftaran: [nama, kelas, id, kategori, kumpulan]. */
function semuaMurid_() {
  var c = CacheService.getScriptCache(), n = Number(c.get('murid:n') || 0), teks = '', i;
  for (i = 0; i < n; i++) { var p = c.get('murid:' + i); if (p === null) { teks = ''; break; } teks += p; }
  if (teks) try { return JSON.parse(teks); } catch (x) { /* cache bercampur: baca semula */ }
  var hasil = [];
  Object.keys(RASMI).forEach(function (kat) {
    tabKumpulan_(SpreadsheetApp.openById(RASMI[kat])).forEach(function (sh) {
      bacaMurid_(sh).murid.forEach(function (m) { hasil.push([m.nama, m.kelas, m.id, kat, sh.getName()]); });
    });
  });
  var b = JSON.stringify(hasil).match(/[\s\S]{1,30000}/g);
  b.forEach(function (x, k) { c.put('murid:' + k, x, 300); }); c.put('murid:n', String(b.length), 300);
  return hasil;
}
function kunciMurid_(nama, kelas) { return kemas_(nama) + '|' + kunci_(kelas); }

function semakKumpulan_(guru, d) {
  if (d.kategori === EKSTRA) { if (KUMPULAN_EKSTRA.indexOf(d.kumpulan) < 0) throw ralat_('Kumpulan tidak dikenali.'); return; }
  var id = idSheet_(d.kategori);
  if (d.kategori === 'Sukan & Permainan' && d.kumpulan === MSSD) return;
  var tab = tabKumpulan_(SpreadsheetApp.openById(id)).map(function (s) { return s.getName(); });
  if (tab.indexOf(d.kumpulan) < 0 || kumpulanGuru_(guru, d.kategori, tab).indexOf(d.kumpulan) < 0) throw ralat_('Anda tiada akses kepada kumpulan ini.');
}
/** Setiap baris mendapat hasil: ok | semak (admin putuskan) | salah (betulkan dahulu). */
function semakBaris_(d) {
  if (!Array.isArray(d.baris) || !d.baris.length) throw ralat_('Tiada nama murid dalam fail ini.');
  if (d.baris.length > 200) throw ralat_('Had 200 baris untuk satu fail.');
  var ikut = {}, namaAda = {}, dahulu = {}, program = '';
  semuaMurid_().forEach(function (m) {
    var k = kunciMurid_(m[0], m[1]); (ikut[k] = ikut[k] || []);
    if (m[2] && ikut[k].indexOf(m[2]) < 0) ikut[k].push(m[2]);
    namaAda[kemas_(m[0])] = true;
  });
  return d.baris.map(function (r, i) {
    r = r || {};
    var o = { no: i + 1, nama: teks_(r.nama), kelas: teks_(r.kelas, 40), program: teks_(r.program), peringkat: teks_(r.peringkat, 40), pencapaian: teks_(r.pencapaian, 60), jawatan: teks_(r.jawatan, 80), idMurid: '', skor: '', hasil: 'ok', nota: '' };
    var salah = function (n) { o.hasil = 'salah'; o.nota = n; return o; }, semak = function (n) { o.hasil = 'semak'; o.nota = n; };
    if (!o.nama || !o.kelas) return salah('Nama atau kelas kosong.');
    var id = ikut[kunciMurid_(o.nama, o.kelas)];
    if (!id) return salah(namaAda[kemas_(o.nama)] ? 'Nama ada, tetapi kelas tidak sama dengan Google Sheet.' : 'Nama tiada dalam Google Sheet pendaftaran.');
    if (id.length > 1) semak('Dua murid ada nama dan kelas yang sama. Semak ID murid.'); else o.idMurid = id[0] || '';
    if (d.kategori === EKSTRA) {
      o.program = d.kumpulan;
      if (d.kumpulan === 'Program NILAM') {
        o.jawatan = '';
        if (!o.peringkat || !o.pencapaian) return salah('Peringkat atau bintang kosong.');
        var p = senaraiPadan_(PERINGKAT, o.peringkat), b = senaraiPadan_(BINTANG, o.pencapaian), s = p && b && SKOR_NILAM[p] ? SKOR_NILAM[p][BINTANG.indexOf(b)] : null;
        o.peringkat = p || o.peringkat; o.pencapaian = b || o.pencapaian;
        if (s) o.skor = s; else semak('Gabungan peringkat dan bintang ini tiada dalam Jadual 17.');
      } else {
        o.peringkat = ''; o.pencapaian = '';
        if (!o.jawatan) return salah('Jawatan kosong.');
        var j = senaraiPadan_(Object.keys(JAWATAN), o.jawatan), c = senaraiPadan_(Object.keys(JAWATAN_CADANGAN), o.jawatan);
        if (j) { o.jawatan = j; o.skor = JAWATAN[j]; }
        else if (c) { o.jawatan = c; o.skor = JAWATAN_CADANGAN[c]; semak('Jawatan ini perlu disahkan admin.'); }
        else semak('Jawatan ini tiada dalam Jadual 13. Admin akan tentukan.');
      }
    } else {
      o.jawatan = '';
      if (!o.program || !o.peringkat || !o.pencapaian) return salah('Nama program, peringkat atau pencapaian kosong.');
      if (!program) program = o.program;
      if (kemas_(program) !== kemas_(o.program)) return salah('Satu fail untuk satu program sahaja. Asingkan "' + o.program + '".');
      o.program = program;
      var pr = senaraiPadan_(PERINGKAT, o.peringkat), pc = senaraiPadan_(PENCAPAIAN, o.pencapaian);
      if (pr) o.peringkat = pr; if (pc) o.pencapaian = pc;
      if (!pr || !pc) semak((pr ? 'Pencapaian' : 'Peringkat') + ' tiada dalam senarai. Admin akan semak.');
    }
    var k = kunciRekod_(d.kategori, d.kumpulan, o);
    if (dahulu[k]) return salah('Baris ini berulang dalam fail.');
    dahulu[k] = true;
    return o;
  });
}
function kunciRekod_(kategori, kumpulan, o) { return [kategori, kumpulan, kunciMurid_(o.nama, o.kelas), kemas_(o.program), kemas_(o.peringkat), kemas_(o.pencapaian), kemas_(o.jawatan)].join('~'); }
function perluBskk_(d, baris) { return d.kategori !== EKSTRA && d.kumpulan !== MSSD && baris.some(function (r) { return r.peringkat !== 'Sekolah'; }); }
function sudahHantar_(sh) { var s = {}; bacaRekod_(sh).forEach(function (r) { if (r.status !== 'DITOLAK') s[kunciRekod_(r.kategori, r.kumpulan, r)] = true; }); return s; }
function semakFail_(guru, d) {
  semakKumpulan_(guru, d); var b = semakBaris_(d), sedia = sudahHantar_(tabRekod_());
  b.forEach(function (r) { if (r.hasil !== 'salah' && sedia[kunciRekod_(d.kategori, d.kumpulan, r)]) { r.hasil = 'salah'; r.nota = 'Rekod ini sudah pernah dihantar.'; } });
  return { bskk: perluBskk_(d, b), baris: b.map(function (r) { return { no: r.no, nama: r.nama, kelas: r.kelas, program: r.program, peringkat: r.peringkat, pencapaian: r.pencapaian, jawatan: r.jawatan, hasil: r.hasil, nota: r.nota }; }) };
}

function tabRekod_() {
  var id = sifat_('DATABASE'), sh = id && SpreadsheetApp.openById(id).getSheetByName('REKOD');
  if (!sh) throw ralat_('Rekod PAJSK belum dipasang. Admin perlu jalankan pasang() dalam Apps Script.');
  return sh;
}
function bacaRekod_(sh) {
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, MEDAN.length).getDisplayValues().map(function (r, i) {
    var o = { baris: i + 2 }; MEDAN.forEach(function (m, k) { o[m] = r[k]; });
    o.dokumen = o.dokumen.split('\n').filter(Boolean).map(function (x) { var p = x.split(' | '); return { jenis: p[0], nama: p[1], id: (String(p[2]).match(/\/d\/([\w-]+)/) || [])[1], bersama: p[3] === 'bersama' }; });
    return o;
  }).filter(function (o) { return o.id; });
}
/** Bait awal fail mesti sepadan dengan jenisnya, bukan sekadar nama fail. */
function fail_(x) {
  if (!x || JENIS_DOKUMEN.indexOf(x.jenis) < 0 || typeof x.data !== 'string') throw ralat_('Dokumen tidak sah.');
  var bait; try { bait = Utilities.base64Decode(x.data); } catch (e) { throw ralat_('Dokumen rosak. Pilih semula fail itu.'); }
  var h = bait.slice(0, 4).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
  var jenis = h === '25504446' ? ['application/pdf', '.pdf'] : h === '89504e47' ? ['image/png', '.png'] : h.indexOf('ffd8ff') === 0 ? ['image/jpeg', '.jpg'] : null;
  if (!jenis) throw ralat_('Dokumen mesti PDF, JPG atau PNG.');
  return { jenis: x.jenis, bait: bait, mime: jenis[0], nama: (teks_(x.nama, 80).replace(/\.[a-z0-9]{1,5}$/i, '') || 'dokumen') + jenis[1] };
}
/** Satu fail setiap panggilan, supaya 50 sijil tidak melebihi had saiz. Fail diikat kepada murid semasa hantar_. */
function muatDokumen_(guru, d) {
  if (String(d && d.data || '').length > 7 * 1024 * 1024) throw ralat_('Dokumen melebihi 5 MB.');
  var x = fail_(d), folder = sifat_('DOKUMEN');
  if (!folder) throw ralat_('Folder dokumen belum dipasang. Admin perlu jalankan pasang() dalam Apps Script.');
  var id = DriveApp.getFolderById(folder).createFile(Utilities.newBlob(x.bait, x.mime, [x.jenis, teks_(d.murid, 80), x.nama].filter(Boolean).join(' - '))).getId();
  CacheService.getScriptCache().put('muat:' + id, JSON.stringify({ emel: guru.emel, jenis: x.jenis, nama: x.nama }), 21600);
  return { id: id };
}
/** no 0 = surat untuk semua murid; selain itu nombor baris murid. Hanya fail yang dimuat naik oleh cikgu itu sendiri diterima. */
function ikatDokumen_(guru, dok, bil) {
  var c = CacheService.getScriptCache(), sudah = {};
  if (dok.length > 600) throw ralat_('Terlalu banyak dokumen.');
  return dok.map(function (x) {
    var no = x && x.no, m = x && typeof x.id === 'string' && !sudah[x.id] ? JSON.parse(c.get('muat:' + x.id) || 'null') : null;
    if (!m || m.emel !== guru.emel) throw ralat_('Dokumen perlu dimuat naik semula. Tekan Hantar sekali lagi.', 'DOKUMEN');
    if (typeof no !== 'number' || no % 1 || no < 0 || no > bil) throw ralat_('Dokumen tidak sah.');
    if (!no && m.jenis.indexOf('Sijil') === 0) throw ralat_('Sijil mesti dimuat naik untuk setiap murid.');
    sudah[x.id] = true;
    return { id: x.id, no: no, jenis: m.jenis, nama: m.nama };
  });
}
function hantar_(guru, d) {
  semakKumpulan_(guru, d);
  var baris = semakBaris_(d), dok = Array.isArray(d.dokumen) ? d.dokumen : [], ekstra = d.kategori === EKSTRA;
  if (baris.some(function (r) { return r.hasil === 'salah'; })) throw ralat_('Ada baris yang perlu dibetulkan. Muat naik semula fail Excel.');
  var tarikh = ekstra ? '' : String(d.tarikh || ''), tempat = ekstra ? '' : teks_(d.tempat), penganjur = ekstra ? '' : teks_(d.penganjur);
  if (!ekstra && (!/^\d{4}-\d{2}-\d{2}$/.test(tarikh) || !tempat || !penganjur)) throw ralat_('Isi tarikh, tempat dan penganjur.');
  var fail = ikatDokumen_(guru, dok, baris.length), ada = function (j, no) { return fail.some(function (f) { return f.jenis === j && f.no === no; }); };
  if (!ekstra) { var tiada = baris.filter(function (r) { return !ada('Sijil penyertaan', r.no); }); if (tiada.length) throw ralat_('Sijil penyertaan wajib untuk ' + tiada[0].nama + (tiada.length > 1 ? ' dan ' + (tiada.length - 1) + ' lagi' : '') + '.'); }
  if (perluBskk_(d, baris) && !ada('Surat BSKK', 0)) throw ralat_('Surat BSKK wajib untuk aktiviti luar.');
  var sh = tabRekod_(), id = 'H' + Utilities.getUuid().replace(/-/g, '').slice(0, 10).toUpperCase();
  var baru = berkunci_(function () {
    var sedia = sudahHantar_(sh);
    var ulang = baris.filter(function (r) { return sedia[kunciRekod_(d.kategori, d.kumpulan, r)]; });
    if (ulang.length) throw ralat_('Sudah pernah dihantar: ' + ulang.slice(0, 5).map(function (r) { return r.nama; }).join(', ') + (ulang.length > 5 ? ' dan ' + (ulang.length - 5) + ' lagi' : '') + '. Buang baris itu dan cuba semula.');
    var pautan = function (no) { return fail.filter(function (x) { return x.no === no || !x.no; }).map(function (x) { return [x.jenis, x.nama, 'https://drive.google.com/file/d/' + x.id + '/view'].concat(x.no ? [] : ['bersama']).join(' | '); }).join('\n'); };
    var nilai = baris.map(function (r) {
      var o = { id: id, no: r.no, status: 'MENUNGGU', masa: masa_(), guru: teks_(guru.nama), emel: guru.emel, kategori: d.kategori, kumpulan: d.kumpulan, idMurid: teks_(r.idMurid), nama: r.nama, kelas: r.kelas, program: r.program, tarikh: tarikh, tempat: tempat, penganjur: penganjur, peringkat: r.peringkat, pencapaian: r.pencapaian, jawatan: r.jawatan, skor: r.skor, nota: r.nota, dokumen: pautan(r.no) };
      return MEDAN.map(function (m) { return o[m] === undefined ? '' : String(o[m]); });
    });
    var mula = sh.getLastRow() + 1, kurang = mula + nilai.length - 1 - sh.getMaxRows();
    if (kurang > 0) sh.insertRowsAfter(sh.getMaxRows(), kurang);
    sh.getRange(mula, 1, nilai.length, MEDAN.length).setNumberFormat('@').setValues(nilai);
    return nilai.length;
  });
  var c = CacheService.getScriptCache(); fail.forEach(function (x) { c.remove('muat:' + x.id); });
  maklumTg_(id);
  return { id: id, baris: baru };
}

/** Cikgu nampak hantaran sendiri dan rekod LULUS murid dalam kumpulannya. Admin nampak semua. */
function penapisRekod_(guru) {
  if (guru.admin) return function () { return true; };
  var tab = {}, murid = {}, semua = semuaMurid_();
  semua.forEach(function (m) { (tab[m[3]] = tab[m[3]] || {})[m[4]] = true; });
  Object.keys(tab).forEach(function (k) { tab[k] = kumpulanGuru_(guru, k, Object.keys(tab[k])); });
  semua.forEach(function (m) { if (tab[m[3]].indexOf(m[4]) >= 0) murid[kunciMurid_(m[0], m[1])] = true; });
  return function (r) { return r.emel === guru.emel || r.status === 'LULUS' && !!murid[kunciMurid_(r.nama, r.kelas)]; };
}
function rekod_(guru) {
  return bacaRekod_(tabRekod_()).filter(penapisRekod_(guru)).map(function (r) {
    var o = {}; MEDAN.forEach(function (m) { o[m] = r[m]; });
    o.no = Number(r.no); o.saya = r.emel === guru.emel; delete o.emel;
    if (!guru.admin) delete o.skor;
    return o;
  });
}
function dokumen_(guru, d) {
  var boleh = penapisRekod_(guru), jumpa = null;
  bacaRekod_(tabRekod_()).forEach(function (r) { if (!jumpa && r.dokumen.some(function (x) { return x.id && x.id === d.id; }) && boleh(r)) jumpa = r; });
  if (!jumpa) throw ralat_('Dokumen tidak dijumpai.');
  var b = DriveApp.getFileById(d.id).getBlob();
  return { mime: b.getContentType(), data: Utilities.base64Encode(b.getBytes()) };
}
/** Satu pintu untuk lulus atau tolak, daripada web dan Telegram. */
function putus_(guru, d) {
  if (!guru.admin) throw ralat_('Akaun ini bukan admin.');
  if (!Array.isArray(d.keputusan) || !d.keputusan.length) throw ralat_('Tiada keputusan dipilih.');
  return berkunci_(function () {
    var sh = tabRekod_(), ikut = {}, tulis = [], sudah = {};
    bacaRekod_(sh).forEach(function (r) { if (r.id === d.id) ikut[r.no] = r; });
    d.keputusan.forEach(function (k) {
      var r = ikut[k.no], sebab = teks_(k.sebab, 200), skor = '';
      if (!r || r.status !== 'MENUNGGU' || sudah[k.no]) throw ralat_('Rekod ini sudah diputuskan. Muat semula senarai.', 'BERUBAH');
      if (typeof k.lulus !== 'boolean') throw ralat_('Keputusan tidak sah.');
      sudah[k.no] = true;
      if (!k.lulus && !sebab) throw ralat_('Isi sebab untuk ' + r.nama + '.');
      if (r.kategori === EKSTRA) {
        skor = k.skor === undefined || k.skor === '' ? r.skor : String(k.skor);
        if (k.lulus && !/^([1-9]|10)$/.test(skor)) throw ralat_('Pilih markah untuk ' + r.nama + '.');
      }
      tulis.push([r.baris, k.lulus ? 'LULUS' : 'DITOLAK', k.lulus ? skor : r.skor, k.lulus ? '' : sebab]);
    });
    var m = function (x) { return MEDAN.indexOf(x) + 1; };
    tulis.forEach(function (t) {
      sh.getRange(t[0], m('skor')).setValue(t[2]);
      sh.getRange(t[0], m('sebab'), 1, 3).setValues([[t[3], teks_(guru.nama), masa_()]]);
      sh.getRange(t[0], m('status')).setValue(t[1]);
    });
    return { diputus: tulis.length };
  });
}
/** Tab REKOD menyimpan semua. LULUS dan DITOLAK ialah paparan automatik daripadanya. */
function pasangRekod_(p) {
  var ss = SpreadsheetApp.openById(p.getProperty('DATABASE'));
  ['REKOD', 'LULUS', 'DITOLAK'].forEach(function (n) {
    if (ss.getSheetByName(n)) return;
    var sh = ss.insertSheet(n), kurang = LAJUR_REKOD.length - sh.getMaxColumns();
    if (kurang > 0) sh.insertColumnsAfter(sh.getMaxColumns(), kurang);
    sh.getRange(1, 1, 1, LAJUR_REKOD.length).setValues([LAJUR_REKOD]).setFontWeight('bold'); sh.setFrozenRows(1);
    if (n !== 'REKOD') sh.getRange(2, 1).setFormula('=IFERROR(FILTER(REKOD!A2:' + huruf_(LAJUR_REKOD.length - 1) + ',REKOD!C2:C="' + n + '"),"")');
  });
  if (!p.getProperty('DOKUMEN')) p.setProperty('DOKUMEN', DriveApp.createFolder('PAJSK 2027 - DOKUMEN').getId());
}

/* ---------- Telegram: kelulusan dari telefon ---------- */
var WEB = 'https://pajsksekolahtinta.sekolahtinta.my/';
var API = 'https://script.google.com/macros/s/AKfycbwv8Y7ss8ZAGtNlOgEUyFb29d4pB9cLPXdtE8Qf3ooFReKFl6lf7KUCZ4CXvzJB8Ww6WQ/exec';
/** Sama seperti dropdown di web: [butang, ayat penuh]. */
var SEBAB = [
  ['Sijil tidak jelas', 'Sijil tidak jelas atau tidak lengkap.'], ['BSKK tiada / tak sepadan', 'Surat BSKK tiada atau tidak sepadan dengan program.'],
  ['Maklumat tidak tepat', 'Maklumat murid, peringkat atau pencapaian tidak tepat.'], ['Tidak menepati syarat', 'Tidak menepati syarat PAJSK.']
];
var HAD_TG = 20;
/** Token tidak pernah masuk ke dalam log: alamat URL yang gagal boleh mengandunginya. */
function tg_(kaedah, isi) {
  var token = sifat_('TELEGRAM_TOKEN'), r;
  try { r = JSON.parse(UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/' + kaedah, { method: 'post', contentType: 'application/json', payload: JSON.stringify(isi || {}), muteHttpExceptions: true }).getContentText()); }
  catch (x) { throw new Error('Telegram ' + kaedah + ': ' + String(x && x.message || x).split(token).join('***')); }
  if (!r.ok) throw new Error('Telegram ' + kaedah + ': ' + r.description);
  return r.result;
}
function butirRekod_(r) { return r.jawatan || [r.pencapaian, r.peringkat].filter(Boolean).join(', '); }
/** Murid menunggu selepas nombor ini; kembali ke awal jika sudah habis. */
function seterusnya_(tunggu, no) { var r = tunggu.filter(function (x) { return Number(x.no) > no; })[0] || tunggu[0]; return r ? Number(r.no) : 0; }
/** Teks dan butang mengikut keadaan semasa dalam REKOD. mod: '' | 'murid' | 'sebab' | 'markah'. Keputusan sentiasa untuk seorang murid. */
function paparTg_(id, mod, no) {
  var b = bacaRekod_(tabRekod_()).filter(function (r) { return r.id === id; }), a = b[0];
  if (!a) return { text: 'Rekod ini sudah tiada dalam sheet.', reply_markup: { inline_keyboard: [] } };
  var tunggu = b.filter(function (r) { return r.status === 'MENUNGGU'; }), ekstra = a.kategori === EKSTRA, ikon = { MENUNGGU: '⏳', LULUS: '✅', DITOLAK: '❌' };
  if (!mod && b.length === 1 && tunggu.length) { mod = 'murid'; no = Number(a.no); }
  var satu = no ? tunggu.filter(function (r) { return Number(r.no) === no; })[0] : null;
  if (!satu) mod = '';
  var teks = [(tunggu.length ? '📋 Menunggu kelulusan' + (b.length > 1 ? ' (' + tunggu.length + ' daripada ' + b.length + ' murid)' : '') : '✔️ Selesai') + '\n' + (ekstra ? a.kumpulan : a.program), [ekstra ? '' : a.kumpulan, 'oleh ' + a.guru].filter(Boolean).join(' · ')];
  if (a.tarikh) teks.push([a.tarikh.split('-').reverse().join('/'), a.tempat, a.penganjur].join(' · '));
  teks.push('');
  (mod && satu ? [satu] : b.slice(0, HAD_TG)).forEach(function (r) {
    teks.push(ikon[r.status] + ' ' + r.no + '. ' + r.nama + ' (' + r.kelas + ')\n     ' + butirRekod_(r) + (ekstra && r.status !== 'DITOLAK' ? ' · markah ' + (r.skor || 'belum ada') : '') + (r.status === 'MENUNGGU' && r.nota ? '\n     ⚠️ ' + r.nota : '') + (r.sebab ? '\n     Sebab: ' + r.sebab : ''));
  });
  if (!(mod && satu) && b.length > HAD_TG) teks.push('… dan ' + (b.length - HAD_TG) + ' lagi. Buka web untuk senarai penuh.');
  var d = function (t, x) { return { text: t, callback_data: x }; }, n = no || 0, kembali = [d('« Kembali', 'P:' + id + ':' + n)], k = [];
  var buka = function (v) { v.forEach(function (x) { if (x.id) k.push([{ text: '📄 ' + x.jenis + (x.bersama && b.length > 1 ? ' (semua murid)' : ''), url: 'https://drive.google.com/file/d/' + x.id + '/view' }]); }); };
  if (mod === 'sebab') { teks.push('', 'Pilih sebab ditolak:'); k = SEBAB.map(function (s, i) { return [d(s[0], 'S:' + id + ':' + n + ':' + i)]; }).concat([kembali]); }
  else if (mod === 'markah') { teks.push('', 'Pilih markah untuk luluskan:'); [[10, 9, 8, 7, 6], [5, 4, 3, 2, 1]].forEach(function (x) { k.push(x.map(function (m) { return d(String(m), 'M:' + id + ':' + n + ':' + m); })); }); k.push(kembali); }
  else if (mod === 'murid') {
    if (!satu.dokumen.some(function (x) { return !x.bersama; })) teks.push('', 'Tiada dokumen untuk murid ini.');
    buka(satu.dokumen); k.push([d('✅ Lulus', 'L:' + id + ':' + n), d('❌ Tolak', 'T:' + id + ':' + n)]); if (ekstra) k.push([d('Tukar markah', 'K:' + id + ':' + n)]);
    if (b.length > 1) k.push([d('« Senarai', 'B:' + id)].concat(tunggu.length > 1 ? [d('Langkau »', 'P:' + id + ':' + seterusnya_(tunggu, n))] : []));
  }
  else {
    if (tunggu.length) k.push([d('▶️ Semak satu-satu (' + tunggu.length + ')', 'P:' + id + ':' + tunggu[0].no)]);
    buka(a.dokumen.filter(function (x) { return x.bersama; })); k.push([{ text: '🌐 Buka web', url: WEB }]);
  }
  return { text: teks.join('\n').slice(0, 4000), reply_markup: { inline_keyboard: k } };
}
/** Kegagalan Telegram tidak boleh membatalkan rekod yang sudah disimpan. */
function maklumTg_(id) {
  if (!sifat_('TELEGRAM_TOKEN') || !sifat_('TELEGRAM_CHAT')) return;
  try { var p = paparTg_(id, '', 0); p.chat_id = sifat_('TELEGRAM_CHAT'); tg_('sendMessage', p); } catch (x) { console.error(String(x && x.message || x)); }
}
function terimaTg_(u) {
  var m = u.message, q = u.callback_query, chat = sifat_('TELEGRAM_CHAT');
  if (m && m.chat && m.chat.type === 'private') {
    var c = CacheService.getScriptCache(), kod = c.get('tg:kod');
    if (kod && m.text === '/start ' + kod) {
      c.remove('tg:kod'); PropertiesService.getScriptProperties().setProperty('TELEGRAM_CHAT', String(m.chat.id));
      tg_('sendMessage', { chat_id: m.chat.id, text: '✅ Telegram sudah disambungkan ke PAJSK 2027. Rekod baru akan dihantar ke sini untuk kelulusan.' });
    } else if (chat && String(m.chat.id) === chat) tg_('sendMessage', { chat_id: chat, text: 'Rekod baru akan muncul di sini. Senarai penuh ada dalam web.', reply_markup: { inline_keyboard: [[{ text: '🌐 Buka web', url: WEB }]] } });
    return;
  }
  // Hanya akaun Telegram yang disambungkan oleh admin boleh membuat keputusan
  if (!q || !q.message || !chat || String(q.from.id) !== chat || String(q.message.chat.id) !== chat) return;
  var p = String(q.data || '').split(':'), id = p[1], no = Number(p[2] || 0), mod = '', nota = '';
  try {
    var menunggu = function () { return bacaRekod_(tabRekod_()).filter(function (r) { return r.id === id && r.status === 'MENUNGGU'; }); };
    var keputusan = null, sasar = function () { return menunggu().filter(function (r) { return Number(r.no) === no; }); };
    // Tiada keputusan untuk semua sekali: setiap butang mesti membawa nombor murid
    if (!no) { if (p[0] !== 'B') nota = 'Semak murid satu-satu.'; }
    else if (p[0] === 'P') mod = 'murid';
    else if (p[0] === 'T') mod = 'sebab';
    else if (p[0] === 'K') mod = 'markah';
    else if (p[0] === 'L') {
      var s = sasar();
      if (s[0] && s[0].kategori === EKSTRA && !s[0].skor) { mod = 'markah'; nota = 'Jawatan ini tiada markah. Pilih markah dahulu.'; }
      else keputusan = s.map(function (r) { return { no: r.no, lulus: true }; });
    }
    else if (p[0] === 'M') keputusan = sasar().map(function (r) { return { no: r.no, lulus: true, skor: Number(p[3]) }; });
    else if (p[0] === 'S' && SEBAB[Number(p[3])]) keputusan = sasar().map(function (r) { return { no: r.no, lulus: false, sebab: SEBAB[Number(p[3])][1] }; });
    if (keputusan) {
      if (!keputusan.length) throw ralat_('Rekod ini sudah diputuskan.');
      var g = cariGuru_(sifat_('ADMIN_EMEL').split(',')[0]);
      if (!g.admin) throw ralat_('Akaun ini bukan admin.');
      var nama = sasar()[0].nama; g.nama += ' (Telegram)'; putus_(g, { id: id, keputusan: keputusan });
      nota = nama + (keputusan[0].lulus ? ' diluluskan.' : ' ditolak.');
      no = seterusnya_(menunggu(), no); mod = no ? 'murid' : '';
    }
  } catch (x) { if (!x.awam) console.error(String(x && x.message || x)); nota = x.awam ? x.message : 'Ada masalah. Cuba sekali lagi.'; mod = ''; }
  try { tg_('answerCallbackQuery', { callback_query_id: q.id, text: nota.slice(0, 190) }); } catch (x) { console.error(x.message); }
  var h = paparTg_(id, mod, no); h.chat_id = chat; h.message_id = q.message.message_id;
  try { tg_('editMessageText', h); } catch (x) { if (!/not modified/.test(x.message)) throw x; }
}
/** Jalankan selepas mengisi TELEGRAM_TOKEN dalam Script properties. Buka pautan dalam log dan tekan Start. */
function pasangTelegram() {
  if (!sifat_('TELEGRAM_TOKEN')) throw new Error('Isi TELEGRAM_TOKEN dalam Script properties dahulu.');
  var p = PropertiesService.getScriptProperties(), bot = tg_('getMe'), kod = Utilities.getUuid().replace(/-/g, '');
  if (!p.getProperty('TELEGRAM_RAHSIA')) p.setProperty('TELEGRAM_RAHSIA', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  tg_('setWebhook', { url: API + '?tg=' + p.getProperty('TELEGRAM_RAHSIA'), allowed_updates: ['message', 'callback_query'], drop_pending_updates: true, max_connections: 1 });
  CacheService.getScriptCache().put('tg:kod', kod, 3600);
  console.log('Buka pautan ini dalam telefon atau komputer (sah 1 jam) dan tekan Start:\nhttps://t.me/' + bot.username + '?start=' + kod);
}
/** Semak sambungan tanpa mendedahkan token atau alamat rahsia. */
function semakTelegram() {
  var w = tg_('getWebhookInfo');
  console.log('Webhook: ' + (w.url ? 'ada' : 'tiada') + '\nTertunggak: ' + w.pending_update_count + '\nRalat terakhir: ' + (w.last_error_message || 'tiada') + '\nAkaun admin: ' + (sifat_('TELEGRAM_CHAT') ? 'disambung' : 'belum'));
}

/* ---------- emel peringatan kepada guru ---------- */
var HARI_PERINGATAN = [0, 2], JAM_PERINGATAN = 7;
var NAMA_HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
var NAMA_BULAN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
function tambahHari_(iso, n) { return new Date(Date.parse(iso + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10); }
function tarikhPenuh_(iso) { var d = new Date(iso + 'T00:00:00Z'); return NAMA_HARI[d.getUTCDay()] + ', ' + d.getUTCDate() + ' ' + NAMA_BULAN[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); }
function html_(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

/** Satu entri bagi setiap guru yang ada perjumpaan hari ini atau 2 hari lagi: [{nama, emel, acara}]. */
function senaraiPeringatan_(hari) {
  var takwim = bacaTakwim_(), lagi = {}, ikut = {}, urutan = [], guru = null;
  HARI_PERINGATAN.forEach(function (n) { lagi[tambahHari_(hari, n)] = n; });
  Object.keys(RASMI).forEach(function (kat) {
    if (!takwim.some(function (t) { return t.kategori === kat && lagi[t.tarikh] !== undefined; })) return;
    guru = guru || senaraiGuru_();
    var tab = tabKumpulan_(SpreadsheetApp.openById(RASMI[kat])).map(function (s) { return s.getName(); });
    guru.forEach(function (g) {
      // Admin hanya diingatkan tentang kumpulannya sendiri, bukan semua kumpulan
      padan_(g.unit[kat], tab).forEach(function (nama) {
        jadual_(takwim, kat, nama).forEach(function (j) {
          if (lagi[j.tarikh] === undefined) return;
          var rumah = j.jenis === 'R', a = { lagi: lagi[j.tarikh], tarikh: j.tarikh, minggu: j.minggu, rumah: rumah, nama: rumah ? 'Rumah sukan: ' + j.aktiviti : nama, tempat: j.tempat };
          if (rumah) {
            var t = takwim.filter(function (x) { return x.jenis === 'R' && x.minggu === j.minggu && x.tarikh === j.tarikh && x.tempat; });
            if (t.some(function (x) { return x.tempat !== t[0].tempat; })) a.tempat = t.map(function (x) { return x.rumah + ': ' + x.tempat; }).join(', ');
          }
          if (!ikut[g.emel]) { ikut[g.emel] = { nama: g.nama, emel: g.emel, acara: [] }; urutan.push(g.emel); }
          var sedia = ikut[g.emel].acara;
          if (!sedia.some(function (x) { return x.tarikh === a.tarikh && x.nama === a.nama; })) sedia.push(a);
        });
      });
    });
  });
  return urutan.map(function (e) { ikut[e].acara.sort(function (a, b) { return a.lagi - b.lagi; }); return ikut[e]; });
}
function emelPeringatan_(g) {
  var bila = function (a) { return a.lagi === 0 ? 'Hari ini' : a.lagi + ' hari lagi'; }, satu = g.acara[0];
  var tanda = g.acara.some(function (a) { return !a.rumah; }), ketua = g.acara.some(function (a) { return a.rumah; });
  var nota = [tanda ? 'Sila tanda kehadiran murid dalam sistem selepas perjumpaan.' : '', ketua ? 'Kehadiran rumah sukan ditanda oleh ketua rumah sukan.' : ''].filter(Boolean);
  var kaki = 'Emel ini dihantar secara automatik berdasarkan takwim kokurikulum.';
  return {
    to: g.emel, name: 'PAJSK Sekolah Tinta',
    subject: 'Peringatan kokurikulum: ' + bila(satu) + ', ' + tarikhPenuh_(satu.tarikh),
    body: ['Assalamualaikum dan salam sejahtera ' + g.nama + ',', '', 'Peringatan aktiviti kokurikulum:', ''].concat(g.acara.map(function (a) {
      return bila(a) + ' - ' + tarikhPenuh_(a.tarikh) + '\n' + a.nama + ' (Minggu ' + a.minggu + ')\nTempat: ' + (a.tempat || 'Belum ditetapkan') + '\n';
    }), nota, ['', 'Buka sistem: ' + WEB, '', kaki]).join('\n'),
    htmlBody: '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#0f172a;max-width:560px"><p>Assalamualaikum dan salam sejahtera <b>' + html_(g.nama) + '</b>,</p><p>Peringatan aktiviti kokurikulum:</p>' + g.acara.map(function (a) {
      return '<div style="border:1px solid #cbd5e1;border-radius:12px;padding:14px 16px;margin:0 0 12px"><div style="color:#1d4ed8;font-weight:bold">' + bila(a) + ' · ' + tarikhPenuh_(a.tarikh) + '</div><div style="font-size:18px;font-weight:bold">' + html_(a.nama) + '</div><div>Minggu ' + a.minggu + '</div><div>Tempat: ' + html_(a.tempat || 'Belum ditetapkan') + '</div></div>';
    }).join('') + nota.map(function (n) { return '<p>' + n + '</p>'; }).join('') + '<p><a href="' + WEB + '" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:bold;padding:10px 18px;border-radius:10px">Buka sistem PAJSK</a></p><p style="color:#64748b;font-size:12px">' + kaki + '</p></div>'
  };
}
function tabEmel_() {
  var id = sifat_('DATABASE'); if (!id) throw new Error('Jalankan pasang() dahulu.');
  var ss = SpreadsheetApp.openById(id), sh = ss.getSheetByName('EMEL');
  if (!sh) { sh = ss.insertSheet('EMEL'); sh.getRange(1, 1, 1, 5).setValues([['HARI', 'EMEL', 'STATUS', 'MASA', 'BUTIRAN']]).setFontWeight('bold'); sh.setFrozenRows(1); }
  return sh;
}
/** Dijalankan automatik setiap pagi. Selamat dijalankan semula: guru yang sudah menerima emel hari ini dilangkau. */
function hantarPeringatan() {
  var kunci = LockService.getUserLock();
  if (!kunci.tryLock(1000)) { console.log('Peringatan sedang dihantar.'); return; }
  try {
    var hari = hariIni_(), senarai = senaraiPeringatan_(hari), sudah = {}, kira = 0, gagal = 0;
    if (!senarai.length) { console.log('Tiada aktiviti untuk diingatkan.'); return; }
    // Notifikasi telefon dahulu. Jika bermasalah, emel tetap dihantar.
    var ikut = {}, push = { berjaya: 0, gagal: 0 };
    senarai.forEach(function (g) { ikut[g.emel] = notisPeringatan_(g); });
    try { push = kirimPush_(ikut, hari); } catch (x) { push.gagal = 1; console.error(x && x.stack || x); }
    var sh = tabEmel_(), akhir = sh.getLastRow();
    if (akhir > 1) sh.getRange(2, 1, akhir - 1, 3).getDisplayValues().forEach(function (r) { if (r[0] === hari && r[2] === 'DIHANTAR') sudah[r[1]] = true; });
    senarai.forEach(function (g) {
      if (sudah[g.emel]) return;
      var status = 'DIHANTAR', butir = g.acara.map(function (a) { return a.tarikh + ' ' + a.nama; }).join('; ');
      try {
        if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Had emel harian Google sudah habis.');
        MailApp.sendEmail(emelPeringatan_(g)); kira++;
      } catch (x) { status = 'GAGAL'; butir = String(x && x.message || x); gagal++; }
      akhir++;
      if (akhir > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 200);
      sh.getRange(akhir, 1, 1, 5).setNumberFormat('@').setValues([[hari, g.emel, status, masa_(), butir]]);
      SpreadsheetApp.flush();
    });
    console.log('Emel dihantar: ' + kira + ', gagal: ' + gagal + '. Notifikasi telefon: ' + push.berjaya + ', gagal: ' + push.gagal);
  } finally { kunci.releaseLock(); }
  // Ralat di sini membuat Google memaklumkan pemilik skrip
  if (gagal || push.gagal) throw new Error(gagal + ' emel peringatan gagal, ' + push.gagal + ' notifikasi telefon gagal. Lihat tab EMEL dalam DATABASE, kemudian jalankan hantarPeringatan() semula.');
}
/** Hantar SATU contoh (emel dan notifikasi) kepada admin sahaja, guna aktiviti terdekat dalam takwim. Guru tidak menerima apa-apa. */
function cubaPeringatan() {
  var hari = hariIni_(), t = bacaTakwim_().map(function (x) { return x.tarikh; }).filter(function (x) { return x >= hari; }).sort(), senarai = [];
  for (var i = 0; i < t.length && !senarai.length; i++) if (t[i] !== t[i - 1]) { hari = t[i]; senarai = senaraiPeringatan_(hari); }
  if (!senarai.length) throw new Error('Tiada aktiviti akan datang yang sepadan dengan senarai guru.');
  var o = emelPeringatan_(senarai[0]); o.to = sifat_('ADMIN_EMEL').split(',')[0].trim(); o.subject = '[CONTOH] ' + o.subject;
  if (!o.to) throw new Error('Isi ADMIN_EMEL dalam Script properties dahulu.');
  MailApp.sendEmail(o);
  var ikut = {}; ikut[o.to.toLowerCase()] = notisPeringatan_(senarai[0]).map(function (n) { n.tajuk = '[CONTOH] ' + n.tajuk; return n; });
  var push = kirimPush_(ikut, '');
  console.log('Contoh dihantar kepada admin sahaja. Pada ' + hari + ', ' + senarai.length + ' guru akan menerima emel. Telefon admin yang menerima notifikasi: ' + push.berjaya + '. Baki had emel hari ini: ' + MailApp.getRemainingDailyQuota());
}
/** Hidupkan peringatan harian. Selamat dijalankan semula. */
function pasangPeringatan() {
  tabEmel_(); tabLanggan_(); sediaKunci_(); buangPicu_();
  ScriptApp.newTrigger('hantarPeringatan').timeBased().everyDays(1).atHour(JAM_PERINGATAN).inTimezone(ZON).create();
  console.log('Peringatan HIDUP: setiap hari antara 7 dan 8 pagi.');
}
function hentiPeringatan() { buangPicu_(); console.log('Peringatan DIMATIKAN.'); }
function buangPicu_() { ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'hantarPeringatan') ScriptApp.deleteTrigger(t); }); }

/* ---------- notifikasi telefon (Web Push, kaedah sama seperti Hari Sukan) ---------- */
/*
 * Guru membenarkan notifikasi selepas log masuk. Telefon berbunyi walaupun web sudah ditutup.
 * Push dihantar tanpa kandungan; service worker (sw.js) bertanya mesejnya melalui aksi "notis".
 * Kunci VAPID dijana sekali oleh pasangPeringatan() dan disimpan dalam Script properties sahaja.
 */
// Nombor besar ditulis dengan BigInt(...): editor Apps Script belum menerima tulisan nombor berakhiran "n".
const B0_ = BigInt(0), B1_ = BigInt(1), B2_ = BigInt(2), B3_ = BigInt(3), B8_ = BigInt(8), B255_ = BigInt(255);
const EC = {
  p: BigInt('0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff'),
  n: BigInt('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551'),
  G: [BigInt('0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'),
      BigInt('0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5')]
};

// ---------- bait & pengekodan ----------
function u8_(b) { return Array.prototype.map.call(b, x => x & 255); }
function s8_(b) { return b.map(x => (x & 255) > 127 ? (x & 255) - 256 : (x & 255)); }
function baitTeks_(s) { return u8_(Utilities.newBlob(String(s)).getBytes()); }
function b64u_(b) { return Utilities.base64EncodeWebSafe(s8_(b)).replace(/=+$/, ''); }
function b64uDec_(s) { s = String(s); while (s.length % 4) s += '='; return u8_(Utilities.base64DecodeWebSafe(s)); }
function sha256_(b) { return u8_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s8_(b))); }
function hmac_(kunci, mesej) { return u8_(Utilities.computeHmacSha256Signature(s8_(mesej), s8_(kunci))); }
function bigDari_(b) { let x = B0_; b.forEach(v => { x = (x << B8_) + BigInt(v); }); return x; }
function baitDari_(x, n) { const o = []; for (let i = 0; i < n; i++) { o.unshift(Number(x & B255_)); x >>= B8_; } return o; }

// ---------- lengkung P-256 (ECDSA ES256) ----------
function modp_(a, m) { const r = a % m; return r < B0_ ? r + m : r; }
function songsang_(a, m) {
  let [r0, r1] = [modp_(a, m), m], [s0, s1] = [B1_, B0_];
  while (r1) { const q = r0 / r1; [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; }
  return modp_(s0, m);
}
function tambahTitik_(P, Q) {
  if (!P) return Q; if (!Q) return P;
  const p = EC.p;
  let l;
  if (P[0] === Q[0]) {
    if (modp_(P[1] + Q[1], p) === B0_) return null;
    l = modp_(B3_ * P[0] * P[0] - B3_, p) * songsang_(B2_ * P[1], p) % p;
  } else {
    l = modp_(Q[1] - P[1], p) * songsang_(Q[0] - P[0], p) % p;
  }
  const x = modp_(l * l - P[0] - Q[0], p);
  return [x, modp_(l * (P[0] - x) - P[1], p)];
}
function darabTitik_(k, P) {
  let R = null, A = P;
  while (k > B0_) { if (k & B1_) R = tambahTitik_(R, A); A = tambahTitik_(A, A); k >>= B1_; }
  return R;
}
/** k berketentuan (RFC 6979, HMAC-SHA256): tiada pergantungan pada nombor rawak. */
function kRfc6979_(d, h) {
  const n = EC.n, x = baitDari_(d, 32), hb = baitDari_(bigDari_(h) % n, 32);
  let V = new Array(32).fill(1), K = new Array(32).fill(0);
  K = hmac_(K, V.concat([0], x, hb)); V = hmac_(K, V);
  K = hmac_(K, V.concat([1], x, hb)); V = hmac_(K, V);
  for (;;) {
    V = hmac_(K, V);
    const k = bigDari_(V);
    if (k > B0_ && k < n) return k;
    K = hmac_(K, V.concat([0])); V = hmac_(K, V);
  }
}
function es256_(mesej, d) {
  const n = EC.n, h = sha256_(mesej), z = bigDari_(h) % n;
  for (;;) {
    const k = kRfc6979_(d, h);
    const r = darabTitik_(k, EC.G)[0] % n;
    const s = songsang_(k, n) * (z + r * d) % n;
    if (r && s) return baitDari_(r, 32).concat(baitDari_(s, 32));
  }
}

/** Jana kunci sekali sahaja. Menukar kunci akan memutuskan semua telefon yang sudah melanggan. */
function sediaKunci_() {
  if (sifat_('VAPID_PRIVATE') && sifat_('VAPID_PUBLIC')) return;
  const benih = sha256_(baitTeks_([Utilities.getUuid(), Utilities.getUuid(), Utilities.getUuid(), Date.now(), Math.random()].join('|')));
  const d = bigDari_(benih) % (EC.n - B1_) + B1_, Q = darabTitik_(d, EC.G), p = PropertiesService.getScriptProperties();
  p.setProperty('VAPID_PRIVATE', b64u_(baitDari_(d, 32)));
  p.setProperty('VAPID_PUBLIC', b64u_([4].concat(baitDari_(Q[0], 32), baitDari_(Q[1], 32))));
}
function jwtVapid_(aud) {
  const cache = CacheService.getScriptCache(), kunci = 'vapid:' + aud, c = cache.get(kunci);
  if (c) return c;
  const isi = b64u_(baitTeks_(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))) + '.' + b64u_(baitTeks_(JSON.stringify({ aud: aud, exp: Math.floor(Date.now() / 1000) + 4 * 3600, sub: WEB })));
  const jwt = isi + '.' + b64u_(es256_(baitTeks_(isi), bigDari_(b64uDec_(sifat_('VAPID_PRIVATE')))));
  cache.put(kunci, jwt, 7200);
  return jwt;
}
// TTL 12 jam: telefon yang tertutup pada waktu pagi tetap menerima bila dihidupkan
function mintaPush_(ep) {
  return { url: ep, method: 'post', payload: '', muteHttpExceptions: true, headers: { TTL: '43200', Urgency: 'high', Authorization: 'vapid t=' + jwtVapid_(ep.match(/^https:\/\/[^/]+/)[0]) + ', k=' + sifat_('VAPID_PUBLIC') } };
}

/** Satu baris satu telefon atau komputer. HANTAR = hari peringatan terakhir, supaya tidak berganda. */
function tabLanggan_() {
  var id = sifat_('DATABASE'); if (!id) throw new Error('Jalankan pasang() dahulu.');
  var ss = SpreadsheetApp.openById(id), sh = ss.getSheetByName('LANGGANAN');
  if (!sh) { sh = ss.insertSheet('LANGGANAN'); sh.getRange(1, 1, 1, 6).setValues([['ID', 'EMEL', 'ENDPOINT', 'DIDAFTAR', 'HANTAR', 'NOTIS']]).setFontWeight('bold'); sh.setFrozenRows(1); }
  return sh;
}
function bacaLanggan_(sh) {
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 6).getDisplayValues().map(function (r, i) { return { baris: i + 2, id: r[0], emel: r[1], endpoint: r[2], hantar: r[4], notis: r[5] }; }).filter(function (x) { return x.id; });
}
function idLanggan_(ep) { return b64u_(sha256_(baitTeks_(ep))).slice(0, 22); }
/** Hanya pelayan push pelayar yang dikenali (Chrome, Safari, Firefox, Edge). */
var HOS_PUSH = /^https:\/\/(fcm\.googleapis\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9.-]*push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)\/[^\s"<>]{10,900}$/;
function endpoint_(x) { if (typeof x !== 'string' || !HOS_PUSH.test(x)) throw ralat_('Pelayar ini tidak menyokong notifikasi. Guna Chrome atau Safari.'); return x; }

function langgan_(guru, d) {
  if (!sifat_('VAPID_PUBLIC')) throw ralat_('Notifikasi belum disediakan oleh admin.');
  var ep = endpoint_(d.endpoint), id = idLanggan_(ep);
  return berkunci_(function () {
    var sh = tabLanggan_(), ada = bacaLanggan_(sh).filter(function (x) { return x.id === id; })[0];
    if (ada && ada.emel === guru.emel) return true;
    var baris = ada ? ada.baris : sh.getLastRow() + 1;
    if (baris > 2000) throw ralat_('Had telefon sudah dicapai. Hubungi admin.');
    if (baris > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 200);
    sh.getRange(baris, 1, 1, 6).setNumberFormat('@').setValues([[id, guru.emel, ep, masa_(), '', '']]);
    return true;
  });
}
function hentiLanggan_(guru, d) {
  var id = idLanggan_(endpoint_(d.endpoint));
  return berkunci_(function () {
    var sh = tabLanggan_();
    bacaLanggan_(sh).forEach(function (x) { if (x.id === id && x.emel === guru.emel) sh.deleteRow(x.baris); });
    return true;
  });
}
/** Service worker bertanya mesejnya. Alamat endpoint ialah rahsia telefon itu sendiri. */
function notis_(ep) {
  if (typeof ep !== 'string' || !HOS_PUSH.test(ep) || !sifat_('DATABASE')) return [];
  var id = idLanggan_(ep), x = bacaLanggan_(tabLanggan_()).filter(function (r) { return r.id === id; })[0];
  try { return x && x.notis ? JSON.parse(x.notis) : []; } catch (e) { return []; }
}
function ujiNotis_(guru, d) {
  var id = idLanggan_(endpoint_(d.endpoint)), c = CacheService.getScriptCache(), k = 'uji:' + guru.emel, n = Number(c.get(k) || 0);
  if (n >= 5) throw ralat_('Terlalu banyak ujian. Cuba lagi selepas 10 minit.');
  c.put(k, String(n + 1), 600);
  var ikut = {}; ikut[guru.emel] = [{ tajuk: 'Ujian notifikasi PAJSK', isi: 'Notifikasi sudah sedia. Anda akan diingatkan 2 hari sebelum aktiviti dan pada hari itu.', tag: 'uji' }];
  var h = kirimPush_(ikut, '', id);
  if (h.tamat) throw ralat_('Langganan telefon ini sudah tamat. Matikan notifikasi, kemudian pasang semula.');
  if (!h.berjaya) throw ralat_('Notifikasi ujian gagal dihantar. Cuba lagi sebentar.');
  return true;
}
/** ikut = {emel: [notis]}. hari kosong = ujian atau contoh (tidak direkod). id = satu telefon sahaja. */
function kirimPush_(ikut, hari, id) {
  var h = { berjaya: 0, gagal: 0, tamat: 0 }, kod = {};
  if (!sifat_('VAPID_PRIVATE') || !sifat_('VAPID_PUBLIC')) return h;
  // Mesej ditulis dahulu supaya sudah sedia bila telefon bertanya
  var sasar = berkunci_(function () {
    var sh = tabLanggan_();
    return bacaLanggan_(sh).filter(function (x) {
      if (!Object.prototype.hasOwnProperty.call(ikut, x.emel) || id && x.id !== id || hari && x.hantar === hari) return false;
      sh.getRange(x.baris, 6).setValue(JSON.stringify(ikut[x.emel])); return true;
    });
  });
  for (var i = 0; i < sasar.length; i += 50) {
    var bahagian = sasar.slice(i, i + 50);
    try { UrlFetchApp.fetchAll(bahagian.map(function (x) { return mintaPush_(x.endpoint); })).forEach(function (r, j) { kod[bahagian[j].id] = r.getResponseCode(); }); }
    catch (e) { console.error('Push: ' + String(e && e.message || e).slice(0, 200)); }
  }
  if (!sasar.length) return h;
  berkunci_(function () {
    var sh = tabLanggan_();
    bacaLanggan_(sh).reverse().forEach(function (x) {
      var c = kod[x.id];
      if (c === 404 || c === 410) sh.deleteRow(x.baris);
      else if (c >= 200 && c < 300 && hari) sh.getRange(x.baris, 5).setValue(hari);
    });
  });
  sasar.forEach(function (x) { var c = kod[x.id]; if (c >= 200 && c < 300) h.berjaya++; else if (c === 404 || c === 410) h.tamat++; else { h.gagal++; if (c) console.error('Push ditolak: ' + c); } });
  return h;
}
function notisPeringatan_(g) {
  return g.acara.slice(0, 5).map(function (a) {
    return { tajuk: (a.lagi === 0 ? 'Hari ini' : a.lagi + ' hari lagi') + ': ' + a.nama, isi: tarikhPenuh_(a.tarikh) + '\nTempat: ' + (a.tempat || 'Belum ditetapkan') + ' · Minggu ' + a.minggu, tag: a.tarikh + a.nama };
  });
}

/* ---------- jalankan sendiri dalam Apps Script ---------- */
/** Cipta fail DATABASE, tab rekod dan folder dokumen jika belum ada. Selamat dijalankan semula. Tiada sheet disalin. */
function pasang() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('DATABASE')) {
    var db = SpreadsheetApp.create('PAJSK 2027 - DATABASE'), t = db.getSheets()[0];
    t.setName('TETAPAN').getRange(1, 1, 1, 2).setValues([['KUNCI', 'NILAI']]);
    p.setProperty('DATABASE', db.getId());
  }
  if (!p.getProperty('MOD')) p.setProperty('MOD', 'UJIAN');
  pasangRekod_(p);
  semak();
}
/** Senaraikan masalah: tetapan kosong, nama tidak sepadan, guru tanpa ID. */
function semak() {
  var isu = [];
  ['CLIENT_ID', 'ADMIN_EMEL', 'ADMIN_PASSWORD'].forEach(function (k) { if (!sifat_(k)) isu.push('Script property belum diisi: ' + k); });
  var guru = senaraiGuru_(), takwim = bacaTakwim_();
  Object.keys(RASMI).forEach(function (k) {
    var sh = tabKumpulan_(SpreadsheetApp.openById(RASMI[k])), tab = sh.map(function (s) { return s.getName(); });
    sh.forEach(function (s) {
      if (!susunAtur_(s.getDataRange().getDisplayValues())) isu.push('Susun atur tab tidak dikenali: ' + s.getName());
      var n = jadual_(takwim, k, s.getName()).length; if (n !== 12) isu.push('Takwim ' + s.getName() + ' ada ' + n + ' minggu, bukan 12');
    });
    guru.forEach(function (g) { if (g.unit[k] && !padan_(g.unit[k], tab).length) isu.push(g.nama + ': "' + g.unit[k] + '" tiada tab'); });
  });
  guru.forEach(function (g) { if (!g.id || kemas_(g.id) === 'TIADA') isu.push(g.nama + ': ID belum diisi, belum boleh log masuk'); });
  console.log('MOD: ' + mod_() + '\n' + (isu.length ? isu.join('\n') : 'Semua sepadan.'));
  return isu;
}
/** UJIAN: tarikh akan datang boleh ditanda. RASMI: hanya perjumpaan yang telah berlaku. Kedua-duanya guna sheet yang sama. */
function gunaRasmi() { PropertiesService.getScriptProperties().setProperty('MOD', 'RASMI'); console.log('MOD: RASMI'); }
function gunaUjian() { PropertiesService.getScriptProperties().setProperty('MOD', 'UJIAN'); console.log('MOD: UJIAN'); }
