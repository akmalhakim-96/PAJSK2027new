/* Service worker PAJSK: memaparkan notifikasi walaupun web sudah ditutup. Tiada simpanan luar talian. */
'use strict';
const API = new URL(self.location.href).searchParams.get('api') || '';
const UMUM = { tajuk: 'Peringatan kokurikulum', isi: 'Anda ada aktiviti kokurikulum. Buka PAJSK untuk butiran.', tag: 'umum' };
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

// Push tiada kandungan: tanya Apps Script mesej untuk telefon ini
async function mesej() {
  try {
    const sub = await self.registration.pushManager.getSubscription();
    await new Promise(r => setTimeout(r, Math.random() * 2000));
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ aksi: 'notis', data: { endpoint: sub.endpoint } }) });
    const j = await r.json();
    if (j.ok && j.data.length) return j.data;
  } catch (x) { /* guna mesej umum */ }
  return [UMUM];
}
self.addEventListener('push', e => e.waitUntil(mesej().then(l => Promise.all(l.map(n => self.registration.showNotification(n.tajuk, {
  body: n.isi, tag: n.tag, renotify: true, requireInteraction: true, icon: 'ikon-192.png', vibrate: [400, 150, 400, 150, 800]
}))))));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(c => {
    const ada = c.find(x => x.url.startsWith(self.registration.scope));
    return ada ? ada.focus() : self.clients.openWindow(self.registration.scope);
  }));
});
