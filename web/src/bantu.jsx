export const BLN=['Jan','Feb','Mac','Apr','Mei','Jun','Jul','Ogos','Sep','Okt','Nov','Dis'],HARI=['Ahad','Isnin','Selasa','Rabu','Khamis','Jumaat','Sabtu'];
export const tkh=iso=>{const [y,m,d]=iso.split('-').map(Number);return {d,m:BLN[m-1],y,hari:HARI[new Date(Date.UTC(y,m-1,d)).getUTCDay()]}};
export const papar=iso=>{const t=tkh(iso);return t.d+' '+t.m+' '+t.y};
export const card='bg-white rounded-3xl border border-slate-200/80 shadow-xs';
export const Kosong=({children})=> <div className={card+' p-8 text-center text-sm text-slate-500'}>{children}</div>;
export const Ralat=({children})=> <div role="alert" className="pop rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold p-3">{children}</div>;
