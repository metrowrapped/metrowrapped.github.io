/* Metro Wrapped — service worker : hors ligne + notifications */
const PUSH_URL='https://metrowrapped-push.lightingleboss.workers.dev';
const CACHE='mw-v3';
const SHELL=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(SHELL.map(u=>c.add(u)))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 // jamais d'API ni de données Supabase en cache
 if(/workers\.dev$/.test(u.hostname)||/supabase\.co$/.test(u.hostname))return;
 if(r.mode==='navigate'){e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put('index.html',cp));return res}).catch(()=>caches.match('index.html').then(m=>m||caches.match('./'))));return}
 // reste : réseau d'abord pour rafraîchir, cache en secours (inclut la librairie Supabase du CDN)
 if(u.origin===location.origin||/cdn\.jsdelivr\.net$/.test(u.hostname)){e.respondWith(caches.open(CACHE).then(c=>fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res}).catch(()=>c.match(r).then(m=>m||Response.error()))))}});
self.addEventListener('push',e=>{e.waitUntil((async()=>{
 let items=[];
 try{const sub=await self.registration.pushManager.getSubscription();
  if(sub)for(let k=0;k<3&&!items.length;k++){try{const r=await fetch(PUSH_URL+'/pull',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({endpoint:sub.endpoint})});if(r.ok){const j=await r.json();items=Array.isArray(j.items)?j.items:[]}}catch(_){}if(!items.length)await new Promise(r=>setTimeout(r,700))}}catch(_){}
 if(!items.length)items=[{title:'Metro Wrapped',body:'Du nouveau chez tes amis 🚇',url:'/#fr',tag:'mw'}];
 for(const n of items.slice(0,5)){await self.registration.showNotification(String(n.title||'Metro Wrapped'),{body:String(n.body||''),icon:'icon-192.png',badge:'icon-192.png',tag:String(n.tag||'mw')+'-'+Date.now().toString(36),renotify:true,vibrate:[80,40,80],data:{url:String(n.url||'/')}})}
})())});
self.addEventListener('notificationclick',e=>{e.notification.close();const url=(e.notification.data&&e.notification.data.url)||'/';
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{const c=cs.find(x=>'focus' in x);if(c){c.postMessage({go:url});return c.focus()}return self.clients.openWindow(url)}))});
