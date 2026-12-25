# PAJSK 2027 (web guru)

- `docs/` web yang dihos oleh GitHub Pages (hasil binaan, jangan sunting kecuali `config.js`)
- `web/` kod sumber web (React + Vite). Bina: `cd web && npm install && npm run build`
- `apps-script/Kod.gs` penghubung ke Google Sheet
- `ujian/` simulator Apps Script untuk ujian tempatan. Jalankan: `deno run -A ujian/telegram.cjs` (termasuk ujian rekod)

Tanpa Node: `cd web && deno install --node-modules-dir=auto && deno run -A npm:vite@6 build`

Nilai `API_URL` dan `CLIENT_ID` diisi dalam `web/public/config.js`, kemudian bina semula.
Kata laluan admin disimpan dalam Script properties Apps Script, bukan dalam repo ini.
Repo ini tidak mengandungi data murid atau guru.

## Emel peringatan guru

Guru menerima emel 2 hari sebelum aktiviti dan pada hari aktiviti, berdasarkan takwim dan senarai guru.

1. Salin `apps-script/Kod.gs` dan `apps-script/appsscript.json` ke projek Apps Script, kemudian simpan. Deploy semula tidak diperlukan.
2. Jalankan `cubaPeringatan` dan benarkan akses emel. Satu contoh dihantar kepada admin sahaja.
3. Jalankan `pasangPeringatan` untuk menghidupkan (setiap hari, 7 hingga 8 pagi). `hentiPeringatan` untuk mematikan.

Rekod penghantaran ada dalam tab EMEL di fail DATABASE. Ujian: `node ujian/peringatan.cjs`
