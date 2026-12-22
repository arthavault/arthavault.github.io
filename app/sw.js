/* ARTHAVAULT web app: keeps the app working offline. The saved copy opens at once and is refreshed in the background. */
var CACHE='arthavault-web-3.5.0-83';
var FILES=['./','index.html','webcloud.js','firebase-config.js','manifest.webmanifest','manifest-ios.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(FILES);}).then(function(){return self.skipWaiting();}));});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==CACHE&&k.indexOf('arthavault-web-')===0;}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();}));});
self.addEventListener('fetch',function(e){
  var r=e.request;if(r.method!=='GET')return;
  var u=new URL(r.url);
  /* Google's sign-in files: kept after the first download, so the next sign-in starts at once */
  if(u.hostname==='www.gstatic.com'&&u.pathname.indexOf('/firebasejs/')===0){
    e.respondWith(caches.match(r).then(function(m){return m||fetch(r).then(function(res){if(res&&(res.ok||res.type==='opaque')){var c=res.clone();caches.open(CACHE).then(function(ca){ca.put(r,c);});}return res;});}));return;}
  if(u.origin!==location.origin)return;   /* price files and other sites are never cached here */
  if(u.pathname.slice(-11)==='prices.json'||u.pathname.slice(-5)==='.json'&&u.pathname.indexOf('manifest')<0)return;
  /* the app opens from the saved copy at once and is refreshed in the background (a new version shows from the next open) */
  var key=r.mode==='navigate'?'index.html':r;
  e.respondWith(caches.match(key,{ignoreSearch:true}).then(function(m){
    var net=fetch(r).then(function(res){if(res&&res.ok){var c=res.clone();caches.open(CACHE).then(function(ca){ca.put(r.mode==='navigate'?'index.html':r,c);});}return res;});
    if(m){net.catch(function(){});return m;}
    return net.catch(function(){return r.mode==='navigate'?caches.match('index.html'):Response.error();});
  }));
});
