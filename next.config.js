const withPWA = require('next-pwa')({
  dest: 'public',
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === 'development',
  buildExcludes: [/app-build-manifest\.json$/],
  // O service worker cuida só do app shell (assets estáticos + navegação).
  // Respostas de /api/** nunca passam pelo cache do SW — os dados offline
  // são responsabilidade do Dexie + fila de sincronização (lib/offline/).
  runtimeCaching: [
    {
      urlPattern: /\/api\/.*/i,
      handler: 'NetworkOnly',
      options: {
        // Sem isso, uma falha real de rede (ou o momento de transição
        // entre uma versão antiga e nova do service worker) faz o
        // Workbox rejeitar a promise sem tratamento — um "no-response"
        // barulhento no console, mesmo o app já tratando isso
        // normalmente (lib/offline/sync.js trata !response.ok). Aqui
        // devolvemos uma resposta de erro de verdade em vez de deixar
        // estourar.
        plugins: [
          {
            handlerDidError: async () =>
              new Response(JSON.stringify({ error: 'network-unavailable' }), {
                status: 599,
                headers: { 'Content-Type': 'application/json' },
              }),
          },
        ],
      },
    },
    {
      urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|ico)$/i,
      handler: 'CacheFirst',
      options: {
        cacheName: 'petalle-images',
        expiration: { maxEntries: 60, maxAgeSeconds: 30 * 24 * 60 * 60 },
      },
    },
    {
      urlPattern: /\.(?:woff2?|ttf|otf)$/i,
      handler: 'CacheFirst',
      options: {
        cacheName: 'petalle-fonts',
        expiration: { maxEntries: 20, maxAgeSeconds: 60 * 24 * 60 * 60 },
      },
    },
    {
      urlPattern: ({ request }) => request.mode === 'navigate',
      handler: 'NetworkFirst',
      options: {
        cacheName: 'petalle-pages',
        networkTimeoutSeconds: 3,
      },
    },
  ],
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
};

module.exports = withPWA(nextConfig);
