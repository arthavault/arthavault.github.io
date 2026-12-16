/* ARTHAVAULT web app: keeps the app working offline. The page is fetched fresh when online, and the saved copy is used when offline. */
var CACHE='arthavault-web-3.5.0-74';
var FILES=['./','index.html','webcloud.js','firebase-config.js','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(FILES);}).then(function(){return self.skipWaiting();}));});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==CACHE&&k.indexOf('arthavault-web-')===0;}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();}));});
self.addEventListener('fetch',function(e){
  var r=e.request;if(r.method!=='GET')return;
  var u=new URL(r.url);if(u.origin!==location.origin)return;   /* price files and other sites are never cached here */
  if(u.pathname.slice(-11)==='prices.json'||u.pathname.slice(-5)==='.json'&&u.pathname.indexOf('manifest')<0)return;
  e.respondWith(fetch(r).then(function(res){if(res&&res.ok){var c=res.clone();caches.open(CACHE).then(function(ca){ca.put(r,c);});}return res;}).catch(function(){return caches.match(r,{ignoreSearch:true}).then(function(m){return m||(r.mode==='navigate'?caches.match('index.html'):Response.error());});}));
});
