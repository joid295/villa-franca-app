/* Guarda la app para abrirla sin internet. Los datos siempre se piden en vivo: nunca se sirve dinero ni pedidos "viejos" desde aquí. */
const K = 'vf2-v63';
const BASE = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/api.js', 'js/ui.js', 'js/views/login.js', 'js/views/equipo.js', 'js/views/permisos.js', 'js/views/modulos.js', 'js/views/bitacora.js', 'js/views/hoy.js', 'js/views/pedido.js', 'js/views/cuentas.js', 'js/views/cuenta.js', 'js/views/cocina.js', 'js/views/verificar.js', 'js/views/carta.js', 'js/views/encasa.js', 'js/views/limpieza.js', 'js/views/alpina.js', 'js/views/huespedes.js', 'js/views/minibar.js', 'js/views/revision.js', 'js/views/eventos.js', 'js/views/mesas.js', 'js/views/comidas.js', 'js/views/personal.js', 'js/views/consumo.js', 'js/views/plano.js', 'js/views/pasadia.js', 'js/views/avisos.js', 'js/views/turno.js', 'js/views/mantenimiento.js', 'js/views/objetos.js', 'js/views/emergencias.js', 'js/views/inventario.js', 'js/views/compras.js', 'js/views/mermas.js', 'js/views/costos.js', 'js/views/codigos.js', 'js/views/clientes.js', 'js/views/mensajes.js', 'js/views/ajustes.js', 'js/views/panorama.js', 'js/views/pronostico.js', 'js/views/despedida.js', 'js/views/resenas.js', 'js/views/reportes.js', 'js/views/qr.js', 'js/vendor/qrcode.mjs', 'js/views/dinero.js', 'js/views/dinero_comun.js', 'js/views/caja.js', 'js/views/movimientos.js', 'js/views/porcobrar.js', 'js/views/pagosfijos.js', 'js/views/mas.js', 'js/views/reservas.js', 'js/views/reserva_nueva.js', 'img/emblema.png', 'img/escena.svg', 'img/logo.png', 'img/nombre.png', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(K).then((c) => c.addAll(BASE))); });
self.addEventListener('message', (e) => { if (e.data === 'saltar') self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== K).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { const c = r.clone(); caches.open(K).then((x) => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});

/* Avisos push: llegan aunque la app esté cerrada. Tocar el aviso abre la pantalla que corresponde. */
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { titulo: 'Villa Franca', texto: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.titulo || 'Villa Franca', { body: d.texto || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: d.url || 'vf', renotify: true, data: { url: d.url || '/' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close(); const destino = new URL('./#' + ((e.notification.data && e.notification.data.url) || '/'), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => { const c = cs[0]; if (c) { c.navigate(destino); return c.focus(); } return self.clients.openWindow(destino); }));
});
