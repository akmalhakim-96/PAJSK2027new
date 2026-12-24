# PAJSK 2027 (web guru)

- `docs/` web yang dihos oleh GitHub Pages (hasil binaan, jangan sunting kecuali `config.js`)
- `web/` kod sumber web (React + Vite). Bina: `cd web && npm install && npm run build`
- `apps-script/Kod.gs` penghubung ke Google Sheet
- `ujian/` simulator Apps Script untuk ujian tempatan. Jalankan: `deno run -A ujian/telegram.cjs` (termasuk ujian rekod)

Tanpa Node: `cd web && deno install --node-modules-dir=auto && deno run -A npm:vite@6 build`

Nilai `API_URL` dan `CLIENT_ID` diisi dalam `web/public/config.js`, kemudian bina semula.
Kata laluan admin disimpan dalam Script properties Apps Script, bukan dalam repo ini.
Repo ini tidak mengandungi data murid atau guru.
