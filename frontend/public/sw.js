// Service worker mínimo: habilita la instalación como PWA.
// El cacheo offline queda como mejora futura (Fase 4 del documento de diseño).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', () => self.clients.claim());
self.addEventListener('fetch', () => {});
