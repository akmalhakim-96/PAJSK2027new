# PAJSK 2027 (web guru)

- `docs/` web yang dihos oleh GitHub Pages (hasil binaan, jangan sunting kecuali `config.js`)
- `web/` kod sumber web (React + Vite). Bina: `cd web && npm install && npm run build`
- `apps-script/Kod.gs` penghubung ke Google Sheet
- `ujian/` simulator Apps Script untuk ujian tempatan. Jalankan: `deno run -A ujian/telegram.cjs` (termasuk ujian rekod)

Tanpa Node: `cd web && deno install --node-modules-dir=auto && deno run -A npm:vite@6 build`

Nilai `API_URL` dan `CLIENT_ID` diisi dalam `web/public/config.js`, kemudian bina semula.
Kata laluan admin disimpan dalam Script properties Apps Script, bukan dalam repo ini.
Repo ini tidak mengandungi data murid atau guru.

## Peringatan guru: notifikasi telefon dan emel

Guru diingatkan 2 hari sebelum aktiviti dan pada hari aktiviti, berdasarkan takwim dan senarai guru.
Notifikasi guna Web Push: berbunyi walaupun web ditutup, selepas guru membenarkannya (popup selepas log masuk).

1. Salin `apps-script/Kod.gs` dan `apps-script/appsscript.json` ke projek Apps Script, kemudian simpan.
2. Jalankan `cubaPeringatan` dan benarkan akses. Satu contoh dihantar kepada admin sahaja.
3. Jalankan `pasangPeringatan` untuk menghidupkan (setiap hari, 7 hingga 8 pagi). Kunci notifikasi dijana di sini. `hentiPeringatan` untuk mematikan.
4. Deploy > Manage deployments > Edit > New version > Deploy. Jangan guna New deployment kerana URL akan berubah.

Kunci `VAPID_PRIVATE` dan `VAPID_PUBLIC` kekal dalam Script properties sahaja. Jika ditukar, semua guru perlu memasang semula.
Tab dalam DATABASE: EMEL (rekod penghantaran) dan LANGGANAN (telefon guru). Ujian: `node ujian/peringatan.cjs`
