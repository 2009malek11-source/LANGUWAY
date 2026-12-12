/* LANGUWAY MAIN service worker. Caches only same-origin GET files of this site; never touches other origins (accounts, Supabase, learning sites). */
const CACHE='lw-main-st1a9c3e7f';
const FILES=["./404.html", "./about.html", "./account.html", "./apple-touch-icon.png", "./auth.html", "./favicon.png", "./help.html", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./index.html", "./learn.html", "./logo-full.png", "./logo-mark.png", "./lw-admin.js", "./lw-ai.js", "./lw-config.js", "./lw-home.js", "./lw-i18n.js", "./lw-id.js", "./lw-launcher.js", "./lw-pages.js", "./lw-settings.js", "./lw-theme.js", "./lw-ui.js", "./lw.css", "./manifest.webmanifest", "./privacy.html", "./qr.js", "./settings.html", "./stars.svg", "./store.html", "./lw-store.js", "./terms.html", "./tools.html", "./translate.html", "./"];

self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('lw-main-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin)return;
  if(/\/(ac\.js|ac\.css|admin\.html)$|\/admin\/?$/.test(u.pathname))return; /* admin pages always come fresh from the network */
  if(r.mode==='navigate'){
    e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));}return res;}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('./index.html'))));
    return;
  }
  e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));}return res;})));
});
