/**
 * PAJSK 2027 - Sekolah Tinta (web guru)
 * Penghubung antara web (GitHub Pages) dengan Google Sheet.
 *
 * Project Settings > Script properties:
 *   CLIENT_ID       ID klien Google (berakhir .apps.googleusercontent.com)
 *   ADMIN_EMEL      emel admin, pisahkan dengan koma jika lebih daripada satu
 *   ADMIN_PASSWORD  kata laluan webmaster (jangan tulis dalam kod ini)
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
  try {
    var b = JSON.parse(e.postData.contents);
    var d = b.data || {};
    if (b.aksi === 'tetapan') return jawab_({ ok: true, data: bacaTetapan_() });
    if (b.aksi === 'masuk') return jawab_({ ok: true, data: masuk_(d.token) });
    var guru = sesi_(b.sesi);
    var aksi = { mula: mula_, simpan: simpan_, padam: padam_, admin: admin_, simpanTetapan: simpanTetapan_, keluar: keluar_ };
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
  return { guru: { nama: guru.nama, emel: guru.emel, admin: guru.admin }, mod: mod_(), hariIni: hariIni_(), takwim: semua, kumpulan: kumpulan };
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

/* ---------- jalankan sendiri dalam Apps Script ---------- */
/** Sekali sahaja: cipta fail tetapan (logo, nama sekolah dan sebagainya). Tiada sheet disalin. */
function pasang() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('DATABASE')) {
    var db = SpreadsheetApp.create('PAJSK 2027 - DATABASE'), t = db.getSheets()[0];
    t.setName('TETAPAN').getRange(1, 1, 1, 2).setValues([['KUNCI', 'NILAI']]);
    p.setProperty('DATABASE', db.getId());
  }
  if (!p.getProperty('MOD')) p.setProperty('MOD', 'UJIAN');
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
