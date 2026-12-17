/* Controle de Refeições (novo) — Service Worker v17 */
var CACHE = "refeicoes-novo-v17";
var FILES = ["./", "index.html","mk-face-auth.js", "manifest.json", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "icon-180.png", "tutorial-refeicoes.mp4"];
self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) {
        /* Um arquivo que falhar (ex.: durante a publicação) não pode
           derrubar a instalação inteira do service worker — era isso
           que podia deixar o aplicativo sem instalar como PWA. */
        return Promise.all(FILES.map(function (f) { return c.add(new Request(f, { cache: "reload" })).catch(function () { return c.add(f).catch(function () { return null; }); }); }));
      })
      .then(function () { return self.skipWaiting(); })
  );
});
self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (keys) { return Promise.all(keys.filter(function (k) { return k !== CACHE && k.indexOf("refeicoes") !== -1; }).map(function (k) { return caches.delete(k); })); })
      .then(function () { return self.clients.claim(); })
  );
});
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  /* Navegacao (pagina do sistema e pagina do link de pedido): rede
     primeiro, para nunca servir versao antiga guardada — foi assim que
     um pedido do link caiu so na reserva e nao chegou ao banco.
     Sem internet, cai para a copia guardada. */
  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request.url, { cache: "no-store", credentials: "same-origin" }).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put("index.html", copy); });
        return res;
      }).catch(function () { return caches.match("index.html"); })
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then(function (r) {
      if (r) return r;
      return fetch(e.request).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        return res;
      }).catch(function () {
        /* Só navegação cai para a página inicial; manifest/ícone que
           falhar não pode voltar como HTML. */
        if (e.request.mode === "navigate") return caches.match("index.html");
        return Response.error();
      });
    })
  );
});

/* v6: a pagina pede para a versao nova assumir na hora. */
self.addEventListener("message", function (e) {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});
