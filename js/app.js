/* Villa Franca — arranque, navegación y sesión.
   Cada pantalla es un módulo en views/ que devuelve su página; aquí solo se decide cuál mostrar y qué menú ve cada persona. */
import { sesionGuardada, salir, rpc, ApiError, cambiarPin } from './api.js';
import { h, icono, toast, cargando, errorCaja, animarCifras, vibrar, hoja } from './ui.js';

const VERSION = '6.1 · 9 dic · Mesas administrables, turno a un toque, Pasadía a mano';
const $app = document.getElementById('app');
const estado = { perfil: null, limpiar: [], resumen: null, ruta: '', marca: 0, aviso: '' };

export const puede = (p) => !!estado.perfil && !(estado.perfil.apagados || []).includes(p) && (estado.perfil.modulos.includes('*') || estado.perfil.modulos.includes(p));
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

/* Áreas de trabajo: cada una agrupa pantallas afines como pestañas. El menú inferior muestra solo las áreas que el rol puede usar. */
const vender = () => puede('vender'), alojar = () => puede('hospedaje');
const cajero = () => puede('turno_caja') || puede('verificar_pagos') || puede('finanzas'), verDinero = () => cajero();
const AREAS = [
  { id: 'hoy', texto: 'Hoy', icono: 'hoy', ver: () => true, tabs: [{ ruta: '/', texto: 'Hoy', ver: () => true }] },
  { id: 'servicio', texto: 'Servicio', icono: 'servicio', ver: () => vender() || sirveCocina(), tabs: [
    { ruta: '/pedido', texto: 'Salón', icono: 'pedido', ver: vender, raiz: /^\/pedido\/?$/, dentro: /^\/pedido\// },
    { ruta: '/pasadia', texto: 'Pasadía', icono: 'servicio', ver: vender, raiz: /^\/pasadia$/ },
    { ruta: '/cuentas', texto: 'Cuentas', icono: 'cuentas', ver: vender, raiz: /^\/cuentas$/, dentro: /^\/cuenta\//, aviso: (r) => r && r.comandas && r.comandas.listas },
    { ruta: '/avisos', texto: 'Clientes', icono: 'cuentas', ver: vender, raiz: /^\/avisos$/, aviso: (r) => r && r.clientes && (Number(r.clientes.pedidos) + Number(r.clientes.llamadas)) },
    { sec: true, ruta: '/comidas', texto: 'Comidas', icono: 'servicio', ver: () => puede('preparar_cocina') || puede('hospedaje') || puede('vender'), raiz: /^\/comidas$/ },
    { sec: true, ruta: '/mesas', texto: 'Mesas', icono: 'servicio', ver: vender, raiz: /^\/mesas$/ },
    { ruta: '/cocina', texto: 'Cocina', icono: 'cocina', ver: sirveCocina, raiz: /^\/cocina$/, aviso: (r) => r && r.comandas && r.comandas.pendientes }] },
  { id: 'hospedaje', texto: 'Hospedaje', icono: 'hospedaje', ver: alojar, tabs: [
    { ruta: '/reservas', texto: 'Calendario', icono: 'reservas', ver: alojar, raiz: /^\/reservas$/, dentro: /^\/reservas\/nueva/ },
    { ruta: '/encasa', texto: 'En casa', icono: 'hospedaje', ver: alojar, raiz: /^\/encasa$/, dentro: /^\/alpina\// },
    { ruta: '/limpieza', texto: 'Limpieza', icono: 'hospedaje', ver: alojar, raiz: /^\/limpieza$/, aviso: (r) => r && r.limpieza && r.limpieza.length },
    { sec: true, ruta: '/eventos', texto: 'Eventos', icono: 'reservas', ver: () => puede('hospedaje') || puede('finanzas'), raiz: /^\/eventos$/ },
    { sec: true, ruta: '/faltantes', texto: 'Faltantes', icono: 'hospedaje', ver: alojar, raiz: /^\/faltantes$/ }] },
  { id: 'gastos', texto: 'Gastos', padre: 'dinero', oculta: true, ver: () => puede('finanzas') || puede('inventario') || puede('mermas'), tabs: [
    { ruta: '/pagosfijos', texto: 'Pagos fijos', ver: () => puede('finanzas'), raiz: /^\/pagosfijos$/, aviso: (r) => r && r.fijos && r.fijos.vencidos },
    { ruta: '/compras', texto: 'Compras', ver: () => puede('inventario'), raiz: /^\/compras$/ },
    { ruta: '/mermas', texto: 'Mermas', ver: () => puede('mermas'), raiz: /^\/mermas$/ }] },
  { id: 'dinero', texto: 'Dinero', icono: 'dinero', ver: () => verDinero(), tabs: [
    { ruta: '/dinero', texto: 'Resumen', ver: verDinero, raiz: /^\/dinero$/ },
    { ruta: '/caja', texto: 'Caja', ver: cajero, raiz: /^\/caja$/ },
    { sec: true, ruta: '/movimientos', texto: 'Movimientos', ver: () => puede('finanzas'), raiz: /^\/movimientos(?:\?.*)?$/ },
    { ruta: '/porcobrar', texto: 'Por cobrar', ver: () => puede('verificar_pagos'), raiz: /^\/porcobrar$/ },
    { ruta: '/verificar', texto: 'Por verificar', ver: () => puede('verificar_pagos'), raiz: /^\/verificar$/, aviso: (r) => r && r.porVerificar },
    { sec: true, ruta: '/personal', texto: 'Personal', ver: () => puede('finanzas'), raiz: /^\/personal$/ },
    { sec: true, ruta: '/pagosfijos', texto: 'Gastos', ver: () => puede('finanzas'), raiz: /^\/(pagosfijos|compras|mermas)$/, aviso: (r) => r && r.fijos && r.fijos.vencidos }] },
  { id: 'mas', texto: 'Más', icono: 'mas', ver: () => true, tabs: [{ ruta: '/mas', texto: 'Más', ver: () => true, raiz: /^\/mas$/ }] },
  /* Grupos que cuelgan de "Más": no tienen botón propio en el menú, pero muestran sus pestañas y un camino de vuelta. */
  { id: 'negocio', texto: 'Negocio', padre: 'mas', oculta: true, ver: () => esAdmin() || puede('reportes'), tabs: [
    { ruta: '/panorama', texto: 'Panorama', ver: () => puede('reportes') || puede('finanzas'), raiz: /^\/panorama$/ },
    { ruta: '/reportes', texto: 'Reportes', ver: () => puede('reportes') || puede('finanzas'), raiz: /^\/reportes$/ },
    { ruta: '/carta', texto: 'Carta', ver: esAdmin, raiz: /^\/carta$/ },
    { ruta: '/codigos', texto: 'Códigos QR', ver: esAdmin, raiz: /^\/codigos$/ }] },
  { id: 'clientes', texto: 'Clientes', padre: 'mas', oculta: true, ver: () => puede('ficha_cliente') || puede('mensajes') || puede('resenas'), tabs: [
    { ruta: '/clientes', texto: 'Clientes', ver: () => puede('ficha_cliente'), raiz: /^\/clientes$/ },
    { ruta: '/mensajes', texto: 'Mensajes', ver: () => puede('mensajes'), raiz: /^\/mensajes$/ },
    { ruta: '/resenas', texto: 'Reseñas', ver: () => puede('resenas'), raiz: /^\/resenas$/ }] },
  { id: 'operacion', texto: 'Operación', padre: 'mas', oculta: true, ver: () => puede('bitacora'), tabs: [
    { ruta: '/turno', texto: 'Turno', ver: () => puede('bitacora'), raiz: /^\/turno$/ },
    { ruta: '/mantenimiento', texto: 'Arreglos', ver: () => puede('mantenimiento') || puede('reportar_problema') || puede('resolver_mantenimiento'), raiz: /^\/mantenimiento$/, aviso: (r) => r && r.mant && (Number(r.mant.urgentes) + Number(r.mant.vencidos)) },
    { ruta: '/objetos', texto: 'Objetos', ver: () => puede('bitacora'), raiz: /^\/objetos$/, aviso: (r) => r && r.objetos },
    { ruta: '/emergencias', texto: 'Emergencias', ver: () => puede('bitacora'), raiz: /^\/emergencias$/ }] },
  { id: 'inventario', texto: 'Inventario', padre: 'mas', oculta: true, ver: () => puede('inventario') || puede('mermas'), tabs: [
    { ruta: '/stock', texto: 'Stock', ver: () => puede('inventario'), raiz: /^\/stock$/ },
    { ruta: '/compras', texto: 'Compras', ver: () => puede('inventario'), raiz: /^\/compras$/ },
    { ruta: '/pronostico', texto: 'Pronóstico', ver: () => puede('inventario'), raiz: /^\/pronostico$/ },
    { sec: true, ruta: '/mermas', texto: 'Mermas', ver: () => puede('mermas'), raiz: /^\/mermas$/ },
    { sec: true, ruta: '/costos', texto: 'Costos', ver: () => puede('inventario'), raiz: /^\/costos$/ }] },
  { id: 'sistema', texto: 'Sistema', padre: 'mas', oculta: true, ver: () => esAdmin(), tabs: [
    { ruta: '/equipo', texto: 'Equipo', ver: esAdmin, raiz: /^\/equipo$/ },
    { ruta: '/permisos', texto: 'Permisos', ver: esAdmin, raiz: /^\/permisos$/ },
    { ruta: '/modulos', texto: 'Módulos', ver: esAdmin, raiz: /^\/modulos$/ },
    { ruta: '/bitacora', texto: 'Bitácora', ver: esAdmin, raiz: /^\/bitacora$/ }] }
];
const pestanasVisibles = (a) => a.tabs.filter((t) => t.ver());
const areaDe = (ruta) => AREAS.filter((a) => a.ver()).find((a) => a.tabs.some((t) => (t.raiz && t.raiz.test(ruta)) || (t.dentro && t.dentro.test(ruta)) || (t.ruta === '/' && ruta === '/')));
const avisoArea = (a, r) => pestanasVisibles(a).reduce((n, t) => n + (t.aviso ? Number(t.aviso(r) || 0) : 0), 0);

const RUTAS = [
  [/^\/$/, './views/hoy.js', () => true],
  [/^\/pedido(?:\/(.+))?$/, './views/pedido.js', () => puede('vender')],
  [/^\/reservas\/nueva(?:\/([^/]+)\/([^/]+))?$/, './views/reserva_nueva.js', () => puede('hospedaje')],
  [/^\/reservas$/, './views/reservas.js', () => puede('hospedaje')],
  [/^\/cuentas$/, './views/cuentas.js', () => puede('vender')],
  [/^\/cuenta\/(.+)$/, './views/cuenta.js', () => puede('vender')],
  [/^\/avisos$/, './views/avisos.js', () => puede('vender')],
  [/^\/codigos$/, './views/codigos.js', esAdmin],
  [/^\/turno$/, './views/turno.js', () => puede('bitacora')],
  [/^\/mantenimiento$/, './views/mantenimiento.js', () => puede('mantenimiento') || puede('reportar_problema') || puede('resolver_mantenimiento')],
  [/^\/clientes$/, './views/clientes.js', () => puede('ficha_cliente')],
  [/^\/mensajes$/, './views/mensajes.js', () => puede('mensajes')],
  [/^\/resenas$/, './views/resenas.js', () => puede('resenas')],
  [/^\/panorama$/, './views/panorama.js', () => puede('reportes') || puede('finanzas')],
  [/^\/reportes$/, './views/reportes.js', () => puede('reportes') || puede('finanzas')],
  [/^\/faltantes$/, './views/revision.js', () => puede('hospedaje')],
  [/^\/eventos$/, './views/eventos.js', () => puede('hospedaje') || puede('finanzas')],
  [/^\/objetos$/, './views/objetos.js', () => puede('bitacora')],
  [/^\/emergencias$/, './views/emergencias.js', () => puede('bitacora')],
  [/^\/stock$/, './views/inventario.js', () => puede('inventario')],
  [/^\/compras$/, './views/compras.js', () => puede('inventario')],
  [/^\/mermas$/, './views/mermas.js', () => puede('mermas')],
  [/^\/costos$/, './views/costos.js', () => puede('inventario')],
  [/^\/pasadia$/, './views/pasadia.js', () => puede('vender')],
  [/^\/mesas$/, './views/mesas.js', () => puede('vender')],
  [/^\/comidas$/, './views/comidas.js', () => puede('preparar_cocina') || puede('hospedaje') || puede('vender')],
  [/^\/cocina$/, './views/cocina.js', sirveCocina],
  [/^\/encasa$/, './views/encasa.js', alojar],
  [/^\/alpina\/(.+)$/, './views/alpina.js', alojar],
  [/^\/limpieza$/, './views/limpieza.js', alojar],
  [/^\/dinero$/, './views/dinero.js', verDinero],
  [/^\/caja$/, './views/caja.js', cajero],
  [/^\/movimientos(?:\?.*)?$/, './views/movimientos.js', () => puede('finanzas')],
  [/^\/porcobrar$/, './views/porcobrar.js', () => puede('verificar_pagos')],
  [/^\/pagosfijos$/, './views/pagosfijos.js', () => puede('finanzas')],
  [/^\/personal$/, './views/personal.js', () => puede('finanzas')],
  [/^\/consumo$/, './views/consumo.js', () => puede('vender') || puede('finanzas')],
  [/^\/verificar$/, './views/verificar.js', () => puede('verificar_pagos')],
  [/^\/carta$/, './views/carta.js', esAdmin],
  [/^\/ajustes$/, './views/ajustes.js', () => puede('finanzas')],
  [/^\/pronostico$/, './views/pronostico.js', () => puede('inventario')],
  [/^\/equipo$/, './views/equipo.js', esAdmin],
  [/^\/permisos$/, './views/permisos.js', esAdmin],
  [/^\/modulos$/, './views/modulos.js', esAdmin],
  [/^\/bitacora$/, './views/bitacora.js', esAdmin],
  [/^\/mas$/, './views/mas.js', () => true]
];


/* PIN provisional: quien entra con el PIN que le dio el administrador debe crear el suyo antes de usar la app. No se puede cerrar. */
function exigirPin() {
  if (!estado.perfil || !estado.perfil.pinProvisional || document.querySelector('dialog.forzada')) return;
  let a = '', b = ''; const err = h('p', { class: 'err', role: 'alert' });
  const v = hoja({ titulo: 'Crea tu PIN personal', alCerrar: () => { if (estado.perfil && estado.perfil.pinProvisional) setTimeout(exigirPin, 150); },
    cuerpo: [h('p', { class: 'm' }, 'Entraste con un PIN provisional. Elige uno que solo tú sepas: 6 números, sin repetir ni en secuencia.'),
      h('div', { class: 'campo' }, h('label', { for: 'fp1' }, 'Nuevo PIN (6 números)'), h('input', { class: 'entrada', id: 'fp1', type: 'password', inputmode: 'numeric', maxlength: '6', autocomplete: 'new-password', onInput: (e) => { a = e.target.value; } })),
      h('div', { class: 'campo' }, h('label', { for: 'fp2' }, 'Repite el PIN'), h('input', { class: 'entrada', id: 'fp2', type: 'password', inputmode: 'numeric', maxlength: '6', autocomplete: 'new-password', onInput: (e) => { b = e.target.value; } }), err)],
    pie: (c) => h('button', { class: 'btn bloque', type: 'button', onClick: async (ev) => { const bt = ev.currentTarget; if (!/^\d{6}$/.test(a)) { err.textContent = 'El PIN debe tener 6 números.'; return; } if (a !== b) { err.textContent = 'Los PIN no coinciden.'; return; }
      bt.disabled = true; try { await cambiarPin(a); estado.perfil.pinProvisional = false; c(); toast('Listo, tu PIN quedó guardado', 'ok'); } catch (x) { err.textContent = x.message; bt.disabled = false; } } }, 'Guardar mi PIN') });
  v.el.classList.add('forzada'); v.el.addEventListener('cancel', (ev) => ev.preventDefault());
}

function rutaActual() { const r = decodeURIComponent((location.hash || '#/').slice(1)) || '/'; return r.startsWith('/') ? r : '/'; }

function pintarMenu(ruta) {
  document.querySelector('nav.inferior')?.remove(); document.querySelector('.fab')?.remove();
  const r = estado.resumen, propia = areaDe(ruta), activa = propia && propia.padre ? AREAS.find((x) => x.id === propia.padre) : propia;
  const items = AREAS.filter((a) => a.ver() && !a.oculta);
  const nav = h('nav', { class: 'inferior', 'aria-label': 'Principal' }, h('div', { class: 'marca' }, h('div', { class: 'nav-sello' }, h('img', { src: 'img/emblema.png', alt: '' })), h('div', null, h('b', null, 'Villa Franca'), h('span', null, 'del Castillo'))), h('ul', null, items.map((a) => {
    const vis = pestanasVisibles(a), unica = vis.length === 1 ? vis[0] : null, destino = vis[0] ? vis[0].ruta : '/';
    const n = avisoArea(a, r);
    const esActiva = activa && activa.id === a.id, hijas = esActiva && a.id !== 'hoy' && a.id !== 'mas' ? vis : [];
    return h('li', { class: esActiva ? 'activa' : null }, h('a', { href: '#' + destino, 'aria-current': activa && activa.id === a.id ? 'page' : null }, icono(unica && unica.icono ? unica.icono : a.icono), unica && a.id !== 'hoy' && a.id !== 'mas' ? unica.texto : a.texto, n > 0 ? h('span', { class: 'punto', 'aria-label': n + ' pendientes' }, n > 9 ? '9+' : n) : null),
      hijas.length > 1 ? h('ul', { class: 'sub' }, hijas.map((t) => { const m = t.aviso ? Number(t.aviso(r) || 0) : 0; return h('li', null, h('a', { href: '#' + t.ruta, 'aria-current': t.raiz.test(ruta) || (t.dentro && t.dentro.test(ruta)) ? 'page' : null }, t.texto, m > 0 ? h('b', null, m > 9 ? '9+' : m) : null)); })) : null);
  })), h('div', { class: 'quien' }, h('b', null, estado.perfil ? estado.perfil.nombre : ''), h('span', null, estado.perfil ? estado.perfil.roles.join(', ') : '')));
  document.body.append(nav);
  /* Pedido siempre a mano: botón flotante fuera de Hoy, Pedido, Cocina, Más y la cuenta abierta */
  if (vender() && ruta === '/cuentas') document.body.append(h('a', { class: 'fab', href: '#/pedido', 'aria-label': 'Tomar un pedido' }, icono('pedido'), h('span', null, 'Pedido')));
}

function pintarPestanas(pagina, ruta) {
  const a = areaDe(ruta); if (!a) return; const vis = pestanasVisibles(a); if (vis.length < 2 && !a.padre) return;
  if (!vis.some((t) => t.raiz && t.raiz.test(ruta))) return; /* dentro de una pantalla de detalle no se muestran */
  const r = estado.resumen, act = vis.find((t) => t.raiz.test(ruta)), cab = pagina.querySelector(':scope > header.cab');
  if (act && cab && cab.children.length === 1 && cab.textContent.trim() === act.texto) cab.classList.add('solo-lector'); /* el título ya lo dice la pestaña activa */
  const prim = vis.filter((t) => !t.sec || t === act), segs = vis.filter((t) => t.sec && t !== act);
  if (cab) cab.classList.add('con-pestanas');
  pagina.prepend(h('nav', { class: 'pestanas', 'aria-label': a.texto }, a.padre ? (() => { const pa = AREAS.find((x) => x.id === a.padre), ok = !pa || pa.ver(); return h('a', { class: 'atras-grupo', href: ok ? '#/' + a.padre : '#/stock' }, icono('atras'), ok ? (pa ? pa.texto : 'Más') : 'Inventario'); })() : null, segs.length ? null : null, prim.map((t) => { const n = t.aviso ? Number(t.aviso(r) || 0) : 0; return h('a', { href: '#' + t.ruta, 'aria-current': t.raiz.test(ruta) ? 'page' : null }, t.texto, n > 0 ? h('b', null, n > 9 ? '9+' : n) : null); }), segs.length ? h('button', { class: 'pestana-mas', type: 'button', 'aria-haspopup': 'dialog', onClick: () => hoja({ titulo: a.texto, cuerpo: [h('div', { class: 'lista' }, segs.map((t) => h('a', { class: 'fila fila-enlace', href: '#' + t.ruta, onClick: () => document.querySelector('dialog.hoja')?.close() }, h('div', { class: 'cuerpo' }, h('b', null, t.texto)), (t.aviso && Number(t.aviso(r) || 0) > 0) ? h('b', { class: 'punto-m' }, Number(t.aviso(r)) > 9 ? '9+' : Number(t.aviso(r))) : null)))], pie: (c) => [h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cerrar')] }) }, 'Más', segs.some((t) => t.aviso && Number(t.aviso(r) || 0) > 0) ? h('b', null, '·') : null) : null));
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

  const qr = /^\/q\/([A-Za-z0-9]{8,32})$/.exec(ruta);
  if (qr) { /* Página pública del cliente: sin menú ni sesión. */
    document.querySelector('nav.inferior')?.remove(); document.body.dataset.area = 'qr';
    const { default: vista } = await import('./views/qr.js'); $app.replaceChildren(await vista(ctx, qr[1])); window.scrollTo(0, 0); return;
  }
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
    { const ar = areaDe(ruta); const id = ar ? (ar.padre || ar.id) : 'hoy'; document.body.dataset.area = id; } pagina.id = 'contenido'; pagina.setAttribute('tabindex', '-1');
    $app.replaceChildren(pagina); window.scrollTo(0, 0); pagina.classList.add('entra'); pintarPestanas(pagina, ruta); exigirPin(); setTimeout(() => animarCifras(pagina), 120); setTimeout(() => animarCifras(pagina), 1100);
  } catch (e) {
    if (marca !== estado.marca) return;
    if (e instanceof ApiError && e.codigo === 'NO_AUTORIZADO') return cerrarSesion(e.message);
    $app.replaceChildren(h('main', { class: 'pagina', id: 'contenido' }, errorCaja(e, alRuta)));
  }
}

ctx.cerrarSesion = () => cerrarSesion('');
window.addEventListener('hashchange', alRuta);
/* Aviso de conexión: fijo arriba, no empuja el contenido. Dice si lo que ves es una copia y de cuándo. */
{ const b = document.getElementById('sinred'); let desde = null;
  const pinta = () => { const off = navigator.onLine === false; b.hidden = !(off || desde);
    b.textContent = desde ? 'Sin conexión · mostrando lo último guardado (' + new Date(desde).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' }) + ')' : off ? 'Sin conexión · puedes consultar lo que ya abriste; cobrar y pedir esperan a la señal' : ''; };
  window.addEventListener('vf-copia', (e) => { desde = e.detail; pinta(); });
  window.addEventListener('offline', pinta); window.addEventListener('online', () => { desde = null; pinta(); alRuta(); }); pinta(); }
window.addEventListener('online', () => { document.getElementById('red').hidden = true; refrescarResumen(); });
window.addEventListener('offline', () => { document.getElementById('red').hidden = false; });
document.addEventListener('visibilitychange', () => { if (!document.hidden) refrescarResumen(); });
if (!navigator.onLine) document.getElementById('red').hidden = false;
setInterval(() => { if (!document.hidden && estado.perfil) refrescarResumen(); }, 15000);
/* Actualización: la versión nueva se descarga sola, pero solo se activa cuando la persona toca "Actualizar" (no se corta lo que está haciendo). */
if ('serviceWorker' in navigator) {
  let pedido = false;
  const aviso = (reg) => { if (!reg.waiting || document.querySelector('.aviso-version')) return;
    const b = h('div', { class: 'aviso-version', role: 'status' }, h('span', null, 'Hay una versión nueva de la app'), h('button', { class: 'btn chico', type: 'button', onClick: () => { b.querySelector('button').disabled = true; pedido = true; reg.waiting.postMessage('saltar'); } }, 'Actualizar'), h('button', { class: 'btn chico fantasma', type: 'button', 'aria-label': 'Ahora no', onClick: () => b.remove() }, 'Luego'));
    document.body.append(b); };
  navigator.serviceWorker.register('sw.js').then((reg) => {
    aviso(reg); reg.addEventListener('updatefound', () => { const n = reg.installing; if (n) n.addEventListener('statechange', () => { if (n.state === 'installed' && navigator.serviceWorker.controller) aviso(reg); }); });
    const buscar = () => reg.update().catch(() => {}); setInterval(buscar, 30 * 60 * 1000); document.addEventListener('visibilitychange', () => { if (!document.hidden) buscar(); });
  }).catch(() => {});
  let recargando = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (recargando || !pedido) return; recargando = true; location.reload(); });
}
alRuta(); if (sesionGuardada()) refrescarResumen();
