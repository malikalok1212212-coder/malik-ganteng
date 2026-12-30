const V='mt-v713-bersih',CORE=['/','/offline.html','/style.css?v=189002658','/js/core.js?v=737','/js/ui.js?v=198452281','/logo-app.png?v=707','/icon-192.png?v=707','/favicon.ico?v=708','/favicon-32.png?v=708'],LAZY=['/js/fx.js?v=209191232','/js/sholat.js?v=103351568','/js/hidup.js?v=194952635','/js/guide.js?v=125586299','/pemandu.png?v=699','/js/tools.js?v=737','/js/pages.js?v=737','/js/social.js?v=737'];
// Pasang: shell wajib lengkap, modul lazy (Tools, Halaman, Chat) dicoba terpisah supaya satu kegagalan tidak menggagalkan install. Hasilnya: situs bisa dibuka tanpa internet.
const pre=c=>c.addAll(CORE).then(()=>Promise.all(LAZY.map(u=>c.add(u).catch(()=>{}))));
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(pre).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const put=(r,res)=>{if(res&&res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res};
// Jaringan dulu; bila lambat (>3 dtk) atau mati, pakai cache. `last` = cadangan terakhir bila cache juga tidak punya.
function netFirst(r,last){
  return new Promise(ok=>{
    let done=false;
    const fall=()=>caches.match(r).then(m=>m||last());
    const t=setTimeout(()=>{fall().then(m=>{if(m&&!done){done=true;ok(m)}})},1200);
    fetch(r).then(res=>{clearTimeout(t);put(r,res);if(!done){done=true;ok(res)}}).catch(()=>{clearTimeout(t);if(!done){done=true;fall().then(m=>ok(m||Response.error()))}});
  });
}
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/')||u.pathname==='/admin'||u.pathname.startsWith('/admin/'))return;
  // Musik latar: biarkan browser meminta langsung (permintaan Range) tanpa lewat cache.
  if(/\.(ogg|m4a|opus|mp3|mp4|webm)$/i.test(u.pathname))return;
  // Gambar statis: tampil langsung dari cache, diperbarui diam-diam di belakang.
  if(/\.(jpg|jpeg|png|webp|svg|ico)$/i.test(u.pathname)){
    e.respondWith(caches.match(r).then(m=>{const net=fetch(r).then(res=>put(r,res)).catch(()=>m);return m||net}));
    return;
  }
  // Pindah halaman: beranda (termasuk ?url= dari Bagikan) memakai shell '/', halaman lain memakai /offline.html bila belum pernah dibuka.
  if(r.mode==='navigate'){
    e.respondWith(netFirst(r,()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match(u.pathname==='/'||(/^\/[a-z0-9-]+\/?$/i.test(u.pathname)&&!/^\/(tentang|privasi|syarat|bantuan|offline)\/?$/i.test(u.pathname))?'/':'/offline.html'))));
    return;
  }
  if(u.search.indexOf('v=')>-1&&/\.(css|js)$/i.test(u.pathname)){
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>put(r,res))));
    return;
  }
  e.respondWith(netFirst(r,()=>undefined));
});

// Segarkan cache offline dari halaman Info: kosongkan lalu unduh ulang shell dan modul.
self.addEventListener('message',e=>{
  const d=e.data||{},p=e.ports&&e.ports[0];
  if(d.type==='skip'){self.skipWaiting();return}
  if(d.type==='refresh')e.waitUntil(caches.open(V).then(async c=>{for(const k of await c.keys())await c.delete(k);await pre(c);return(await c.keys()).length}).then(n=>p&&p.postMessage({ok:true,n}),()=>p&&p.postMessage({ok:false})));
});

self.addEventListener('notificationclick',e=>{e.notification.close();const u=(e.notification.data&&e.notification.data.url)||'/';
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs){if('focus' in c){if(c.navigate)c.navigate(u).catch(()=>{});return c.focus()}}return self.clients.openWindow(u)}))});
