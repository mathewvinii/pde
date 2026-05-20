// PDE Trade Vision - Service Worker
// Versão do cache — incrementar aqui força atualização para todos os usuários
const CACHE_VERSION = 'pde-trade-vision-v3';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const DYNAMIC_CACHE = `${CACHE_VERSION}-dynamic`;

// Recursos estáticos para pre-cache
const PRECACHE_ASSETS = [
  '/',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
];

// ── Message: receber SKIP_WAITING do cliente ─────────────────────
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// ── Install: pre-cache recursos essenciais ───────────────────────
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS).catch(() => {
        // Se algum asset falhar, não bloqueia instalação
        return Promise.resolve();
      });
    })
  );
  // Força ativação imediata sem esperar tabs antigas fecharem
  self.skipWaiting();
});

// ── Activate: limpar caches obsoletos ───────────────────────────
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== STATIC_CACHE && name !== DYNAMIC_CACHE)
          .map((name) => {
            console.log('[SW] Removendo cache obsoleto:', name);
            return caches.delete(name);
          })
      );
    }).then(() => {
      // Assume controle de todas as tabs imediatamente
      return self.clients.claim();
    })
  );
});

// ── Fetch: estratégia Network First para API, Cache First para assets ──
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Ignorar requisições não-GET
  if (request.method !== 'GET') return;

  // Ignorar requisições de extensões do Chrome e devtools
  if (url.protocol === 'chrome-extension:') return;

  // Ignorar requisições de API da Base44 (autenticação, entidades, funções)
  if (
    url.hostname.includes('base44.com') ||
    url.hostname.includes('supabase') ||
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/auth/')
  ) {
    return; // Deixa o navegador lidar normalmente
  }

  // Para navegação (HTML), usar Network First com fallback para cache
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const responseClone = response.clone();
            caches.open(DYNAMIC_CACHE).then((cache) => cache.put(request, responseClone));
          }
          return response;
        })
        .catch(() => {
          return caches.match(request).then((cached) => cached || caches.match('/'));
        })
    );
    return;
  }

  // Para assets estáticos (JS, CSS, imagens, fontes), Cache First
  if (
    url.pathname.match(/\.(js|css|png|jpg|jpeg|svg|ico|woff|woff2|ttf|webp)$/)
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const responseClone = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, responseClone));
          }
          return response;
        });
      })
    );
    return;
  }

  // Demais requisições: Network First simples
  event.respondWith(
    fetch(request).catch(() => caches.match(request))
  );
});
