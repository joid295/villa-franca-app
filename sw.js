/* Guarda la app para abrirla sin internet. Los datos siempre se piden en vivo: nunca se sirve dinero ni pedidos "viejos" desde aquí. */
const K = 'vf2-v37';
const BASE = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/api.js', 'js/ui.js', 'js/views/login.js', 'js/views/equipo.js', 'js/views/permisos.js', 'js/views/modulos.js', 'js/views/bitacora.js', 'js/views/hoy.js', 'js/views/pedido.js', 'js/views/cuentas.js', 'js/views/cuenta.js', 'js/views/cocina.js', 'js/views/verificar.js', 'js/views/carta.js', 'js/views/encasa.js', 'js/views/limpieza.js', 'js/views/alpina.js', 'js/views/huespedes.js', 'js/views/minibar.js', 'js/views/pasadia.js', 'js/views/avisos.js', 'js/views/turno.js', 'js/views/mantenimiento.js', 'js/views/objetos.js', 'js/views/emergencias.js', 'js/views/inventario.js', 'js/views/compras.js', 'js/views/mermas.js', 'js/views/costos.js', 'js/views/codigos.js', 'js/views/qr.js', 'js/vendor/qrcode.mjs', 'js/views/dinero.js', 'js/views/dinero_comun.js', 'js/views/caja.js', 'js/views/movimientos.js', 'js/views/porcobrar.js', 'js/views/pagosfijos.js', 'js/views/mas.js', 'js/views/reservas.js', 'js/views/reserva_nueva.js', 'img/emblema.png', 'img/escena.svg', 'img/logo.png', 'img/nombre.png', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(K).then((c) => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== K).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { const c = r.clone(); caches.open(K).then((x) => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
