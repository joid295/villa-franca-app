/* Villa Franca — arranque, navegación y sesión.
   Cada pantalla es un módulo en views/ que devuelve su página; aquí solo se decide cuál mostrar y qué menú ve cada persona. */
import { sesionGuardada, salir, rpc, ApiError } from './api.js';
import { h, icono, toast, cargando, errorCaja, animarCifras, vibrar } from './ui.js';

const VERSION = '1.0.0';
const $app = document.getElementById('app');
const estado = { perfil: null, limpiar: [], resumen: null, ruta: '', marca: 0, aviso: '' };

export const puede = (p) => !!estado.perfil && (estado.perfil.modulos.includes('*') || estado.perfil.modulos.includes(p));
export const esAdmin = () => !!estado.perfil && estado.perfil.modulos.includes('*');
const sirveCocina = () => puede('preparar_cocina') || puede('preparar_barra');

const ctx = {
  get perfil() { return estado.perfil; }, puede, esAdmin, version: VERSION, toast,
  ir(ruta) { if (location.hash === '#' + ruta) return alRuta(); location.hash = '#' + ruta; },
  // Tareas repetidas de la pantalla actual: se detienen solas al cambiar de pantalla o al ocultar la app.
  cada(ms, fn) { const id = setInterval(() => { if (!document.hidden) fn(); }, ms); estado.limpiar.push(() => clearInterval(id)); },
  alLimpiar(fn) { estado.limpiar.push(fn); },
  resumen: () => estado.resumen,
  refrescarResumen
};

const MENU = [
  { ruta: '/', texto: 'Hoy', icono: 'hoy', ver: () => true },
  { ruta: '/pedido', texto: 'Pedido', icono: 'pedido', ver: () => puede('vender') },
  { ruta: '/cocina', texto: 'Cocina', icono: 'cocina', ver: sirveCocina, aviso: (r) => r && r.comandas && r.comandas.pendientes },
  { ruta: '/reservas', texto: 'Reservas', icono: 'reservas', ver: () => puede('hospedaje') },
  { ruta: '/cuentas', texto: 'Cuentas', icono: 'cuentas', ver: () => puede('vender'), aviso: (r) => r && r.comandas && r.comandas.listas },
  { ruta: '/mas', texto: 'Más', icono: 'mas', ver: () => true }
];

const RUTAS = [
  [/^\/$/, './views/hoy.js', () => true],
  [/^\/pedido(?:\/(.+))?$/, './views/pedido.js', () => puede('vender')],
  [/^\/reservas\/nueva(?:\/([^/]+)\/([^/]+))?$/, './views/reserva_nueva.js', () => puede('hospedaje')],
  [/^\/reservas$/, './views/reservas.js', () => puede('hospedaje')],
  [/^\/cuentas$/, './views/cuentas.js', () => puede('vender')],
  [/^\/cuenta\/(.+)$/, './views/cuenta.js', () => puede('vender')],
  [/^\/cocina$/, './views/cocina.js', sirveCocina],
  [/^\/verificar$/, './views/verificar.js', () => puede('verificar_pagos')],
  [/^\/carta$/, './views/carta.js', esAdmin],
  [/^\/mas$/, './views/mas.js', () => true]
];

function rutaActual() { const r = decodeURIComponent((location.hash || '#/').slice(1)) || '/'; return r.startsWith('/') ? r : '/'; }

function pintarMenu(ruta) {
  document.querySelector('nav.inferior')?.remove();
  const r = estado.resumen;
  const items = MENU.filter((m) => m.ver());
  const nav = h('nav', { class: 'inferior', 'aria-label': 'Principal' }, h('div', { class: 'marca' }, h('div', { class: 'nav-sello' }, h('img', { src: 'img/emblema.png', alt: '' })), h('div', null, h('b', null, 'Villa Franca'), h('span', null, 'del Castillo'))), h('ul', null, items.map((m) => {
    const activo = m.ruta === '/' ? ruta === '/' : ruta.startsWith(m.ruta) || (m.ruta === '/cuentas' && ruta.startsWith('/cuenta/'));
    const n = m.aviso ? Number(m.aviso(r) || 0) : 0;
    return h('li', null, h('a', { href: '#' + m.ruta, 'aria-current': activo ? 'page' : null }, icono(m.icono), m.texto, n > 0 ? h('span', { class: 'punto', 'aria-label': n + ' pendientes' }, n > 9 ? '9+' : n) : null));
  })), h('div', { class: 'quien' }, h('b', null, estado.perfil ? estado.perfil.nombre : ''), h('span', null, estado.perfil ? estado.perfil.roles.join(', ') : '')));
  document.body.append(nav);
}

async function refrescarResumen() {
  if (!estado.perfil) return null;
  try { const antes = estado.resumen && estado.resumen.comandas ? Number(estado.resumen.comandas.listas) : null; estado.resumen = await rpc('resumen_hoy'); const ahora = estado.resumen.comandas ? Number(estado.resumen.comandas.listas) : 0; if (antes !== null && ahora > antes && puede('vender')) { vibrar([40, 70, 40]); toast('Hay un pedido listo para recoger', 'ok'); } window.dispatchEvent(new CustomEvent('resumen', { detail: estado.resumen })); pintarMenu(estado.ruta); return estado.resumen; }
  catch (e) { if (e.codigo === 'NO_AUTORIZADO') cerrarSesion(e.message); return null; }
}

function cerrarSesion(aviso) { salir(); estado.perfil = null; estado.resumen = null; document.querySelector('nav.inferior')?.remove(); if (aviso) estado.aviso = aviso; alRuta(); }

async function alRuta() {
  estado.limpiar.forEach((f) => { try { f(); } catch (e) { /* ignorar */ } }); estado.limpiar = [];
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  const ruta = rutaActual(); estado.ruta = ruta;
  document.body.classList.toggle('oscuro', ruta === '/cocina' && !!estado.perfil);
  document.querySelector('meta[name="theme-color"]').setAttribute('content', ruta === '/cocina' ? '#060d16' : '#101c2b');

  if (!estado.perfil) {
    const s = sesionGuardada();
    if (s && s.perfil) estado.perfil = s.perfil;
  }
  if (!estado.perfil) {
    const { default: login } = await import('./views/login.js');
    $app.replaceChildren(await login({ ...ctx, aviso: estado.aviso, entrado: (p) => { estado.perfil = p; estado.aviso = ''; location.hash = '#/'; alRuta(); refrescarResumen(); } }));
    estado.aviso = ''; return;
  }
  const hallada = RUTAS.map((r) => ({ r, m: r[0].exec(ruta) })).filter((x) => x.m)[0];
  if (!hallada || !hallada.r[2]()) { if (ruta !== '/') { location.hash = '#/'; return; } }
  pintarMenu(ruta);
  const marca = ++estado.marca;
  $app.replaceChildren(h('main', { class: 'pagina', id: 'contenido' }, cargando(3)));
  try {
    const modulo = await import(hallada.r[1]);
    const pagina = await modulo.default(ctx, hallada.m.slice(1).map((x) => x && decodeURIComponent(x)));
    if (marca !== estado.marca) return;
    pagina.id = 'contenido'; pagina.setAttribute('tabindex', '-1');
    $app.replaceChildren(pagina); window.scrollTo(0, 0); pagina.classList.add('entra'); setTimeout(() => animarCifras(pagina), 120); setTimeout(() => animarCifras(pagina), 1100);
  } catch (e) {
    if (marca !== estado.marca) return;
    if (e instanceof ApiError && e.codigo === 'NO_AUTORIZADO') return cerrarSesion(e.message);
    $app.replaceChildren(h('main', { class: 'pagina', id: 'contenido' }, errorCaja(e, alRuta)));
  }
}

ctx.cerrarSesion = () => cerrarSesion('');
window.addEventListener('hashchange', alRuta);
window.addEventListener('online', () => { document.getElementById('red').hidden = true; refrescarResumen(); });
window.addEventListener('offline', () => { document.getElementById('red').hidden = false; });
document.addEventListener('visibilitychange', () => { if (!document.hidden) refrescarResumen(); });
if (!navigator.onLine) document.getElementById('red').hidden = false;
setInterval(() => { if (!document.hidden && estado.perfil) refrescarResumen(); }, 15000);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
alRuta(); if (sesionGuardada()) refrescarResumen();
