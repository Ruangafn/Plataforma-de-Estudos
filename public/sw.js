/* Rota da Posse: deixa o site abrir sem internet. Com internet, sempre busca a versão nova primeiro. */
var C = 'rota-v1';
self.addEventListener('install', function(e){ self.skipWaiting(); e.waitUntil(caches.open(C).then(function(c){ return c.add(new Request('./', {cache:'reload'})); })); });
self.addEventListener('activate', function(e){ e.waitUntil(caches.keys().then(function(k){ return Promise.all(k.filter(function(x){ return x.indexOf('rota-') === 0 && x !== C; }).map(function(x){ return caches.delete(x); })); }).then(function(){ return self.clients.claim(); })); });
/* guarda os arquivos da versão atual e apaga os das antigas */
self.addEventListener('message', function(e){ if (!e.data || !Array.isArray(e.data.arquivos)) return; var L = e.data.arquivos.filter(function(u){ return u.indexOf(self.registration.scope) === 0; });
  e.waitUntil(caches.open(C).then(function(c){ return Promise.all(L.map(function(u){ return c.match(u).then(function(r){ return r || c.add(u).catch(function(){}); }); })).then(function(){ return c.keys(); }).then(function(ks){ return Promise.all(ks.map(function(r){ return /\/assets\/.+\.(js|css)$/.test(r.url) && L.indexOf(r.url) < 0 ? c.delete(r) : 0; })); }); })); });
self.addEventListener('fetch', function(e){
  var r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || r.url.indexOf(self.registration.scope) !== 0) return;
  if (r.mode === 'navigate'){
    e.respondWith(caches.open(C).then(function(c){
      var rede = fetch(r).then(function(x){ if (x.ok) c.put('./', x.clone()); return x; });
      var espera = new Promise(function(ok){ setTimeout(ok, 6000); }).then(function(){ return c.match('./'); }).then(function(x){ return x || rede; });
      return Promise.race([rede, espera]).catch(function(){ return c.match('./').then(function(x){ return x || Response.error(); }); });
    })); return; }
  e.respondWith(caches.open(C).then(function(c){ return c.match(r).then(function(g){
    if (g && /\/assets\/.+-[\w-]{8}\./.test(u.pathname)) return g;
    return fetch(r).then(function(x){ if (x.ok) c.put(r, x.clone()); return x; }).catch(function(){ return g || Response.error(); }); }); }));
});
