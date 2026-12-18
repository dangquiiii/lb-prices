/* LB Prices: always try the internet first; if there is no signal, use the copy saved on the phone. */
var C='lb-v3';
var CORE=['./','index.html','parser.js','data.json','manifest.webmanifest','icon-192.png','icon-180.png','logo.png'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(C).then(function(c){return c.addAll(CORE).catch(function(){})}));self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!==C}).map(function(x){return caches.delete(x)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){
  var u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||/admin\.html$/.test(u.pathname))return;
  var key=u.origin+u.pathname;
  e.respondWith(fetch(new Request(e.request.url,{cache:'no-store',credentials:'same-origin'})).then(function(r){
    if(r.ok){var cp=r.clone();caches.open(C).then(function(c){c.put(key,cp)})}
    return r;
  }).catch(function(){
    return caches.open(C).then(function(c){return c.match(key)}).then(function(m){
      if(!m)return caches.match('index.html');
      if(/data\.json$/.test(u.pathname))return m.text().then(function(t){return new Response(t,{headers:{'Content-Type':'application/json','X-LB-Offline':'1'}})});
      return m;
    });
  }));
});
