/* Más — panel de grupos: lo que no cabe en el menú diario, ordenado por tema, más tu cuenta.
   Para sumar un módulo nuevo basta una línea en GRUPOS: el menú de abajo no cambia. */
import { h, inicial, hoja, toast, conBoton, icono } from '../ui.js';
import { cambiarPin, rpc } from '../api.js';

const GRUPOS = (ctx) => [
  { titulo: 'Operación', tono: 'a2', items: [
    { ruta: '/turno', icono: 'bitacora', titulo: 'Turno', desc: 'Apertura, cierre y novedades del día', ver: ctx.puede('bitacora') },
    { ruta: '/mantenimiento', icono: 'modulos', titulo: 'Mantenimiento', desc: 'Problemas por arreglar y revisiones periódicas', ver: ctx.puede('mantenimiento') || ctx.puede('reportar_problema') || ctx.puede('resolver_mantenimiento') },
    { ruta: '/objetos', icono: 'llave', titulo: 'Objetos olvidados', desc: 'Lo que dejan los huéspedes, hasta entregarlo', ver: ctx.puede('bitacora') },
    { ruta: '/emergencias', icono: 'permisos', titulo: 'Emergencias', desc: 'Teléfonos, qué hacer paso a paso e incidentes', ver: ctx.puede('bitacora') }] },
  { titulo: 'Equipo de trabajo', tono: 'a1', items: [
    { ruta: '/consumo', icono: 'cuentas', titulo: 'Consumo del personal', desc: 'Anotar lo que consume el equipo; se descuenta del sueldo', ver: ctx.puede('vender') || ctx.puede('finanzas') }] },
  { titulo: 'Clientes', tono: 'a1', items: [
    { ruta: '/clientes', icono: 'equipo', titulo: 'Clientes y reseñas', desc: 'Fichas, fechas especiales, WhatsApp y opiniones', ver: ctx.puede('ficha_cliente') || ctx.puede('mensajes') || ctx.puede('resenas') }] },
  { titulo: 'Negocio', tono: 'a1', items: [
    { ruta: '/reportes', icono: 'bitacora', titulo: 'Reportes', desc: 'Ventas del día y del mes, presupuesto y archivo para el contador', ver: ctx.puede('reportes') || ctx.puede('finanzas') },
    { ruta: '/stock', icono: 'cuentas', titulo: 'Inventario y compras', desc: 'Stock, compras, mermas y costos de la carta', ver: ctx.puede('inventario') || ctx.puede('mermas') },
    { ruta: '/carta', icono: 'carta', titulo: 'Carta y precios', desc: 'Disponibilidad y precios de cada producto', ver: ctx.esAdmin() },
    { ruta: '/codigos', icono: 'copa', titulo: 'Códigos QR', desc: 'Para mesas y alpinas: el cliente pide desde su celular', ver: ctx.esAdmin() }] },
  { titulo: 'Sistema', tono: 'a3', items: [
    { ruta: '/ajustes', icono: 'modulos', titulo: 'Ajustes del negocio', desc: 'Horarios, precios, anticipo, IVA y textos para clientes', ver: ctx.puede('finanzas') },
    { ruta: '/equipo', icono: 'equipo', titulo: 'Equipo', desc: 'Personas, roles y PIN', ver: ctx.esAdmin() },
    { ruta: '/permisos', icono: 'permisos', titulo: 'Permisos', desc: 'Qué puede hacer cada rol', ver: ctx.esAdmin() },
    { ruta: '/modulos', icono: 'modulos', titulo: 'Módulos', desc: 'Encender o apagar partes de la app', ver: ctx.esAdmin() },
    { ruta: '/bitacora', icono: 'bitacora', titulo: 'Bitácora', desc: 'Quién hizo qué y cuándo', ver: ctx.esAdmin() }] }
];

export default async function mas(ctx) {
  const p = ctx.perfil;
  function pin() {
    let a = '', b = ''; const err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo: 'Cambiar PIN', cuerpo: [h('div', { class: 'campo' }, h('label', { for: 'p1' }, 'Nuevo PIN (6 números)'), h('input', { class: 'entrada', id: 'p1', type: 'password', inputmode: 'numeric', maxlength: '6', autocomplete: 'new-password', onInput: (e) => { a = e.target.value; } })),
      h('div', { class: 'campo' }, h('label', { for: 'p2' }, 'Repite el PIN'), h('input', { class: 'entrada', id: 'p2', type: 'password', inputmode: 'numeric', maxlength: '6', autocomplete: 'new-password', onInput: (e) => { b = e.target.value; } }), err)],
      pie: (c) => h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { if (!/^\d{6}$/.test(a)) { err.textContent = 'El PIN debe tener 6 números.'; return; } if (a !== b) { err.textContent = 'Los PIN no coinciden.'; return; }
        try { await cambiarPin(a); c(); toast('PIN cambiado', 'ok'); } catch (x) { err.textContent = x.message; } }) }, 'Guardar PIN') });
  }
  /* Avisos en este celular: pide permiso, se suscribe y guarda la suscripción en la base. Cada dispositivo se activa por separado. */
  const b64 = (t) => { const p = '='.repeat((4 - (t.length % 4)) % 4), r = atob((t + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map((c) => c.charCodeAt(0))); };
  const soportaPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const estadoPush = h('span', { class: 'xs' }, '');
  const filaPush = soportaPush ? h('button', { class: 'fila fila-enlace', type: 'button', onClick: (e) => conBoton(e.currentTarget, alternarPush) }, h('div', { class: 'cuerpo' }, h('b', null, 'Avisos en este celular'), h('span', { class: 'm' }, 'Llamadas de mesa, pedidos y arreglos urgentes, aunque la app esté cerrada')), estadoPush) : null;
  async function suscripcion() { const reg = await navigator.serviceWorker.ready; return reg.pushManager.getSubscription(); }
  async function pintarPush() { try { estadoPush.textContent = (await suscripcion()) ? 'Activados' : (Notification.permission === 'denied' ? 'Bloqueados' : 'Apagados'); } catch (e) { estadoPush.textContent = ''; } }
  async function alternarPush() {
    try {
      const reg = await navigator.serviceWorker.ready, ya = await reg.pushManager.getSubscription();
      if (ya) { await rpc('push_baja', { p: { endpoint: ya.endpoint } }); await ya.unsubscribe(); toast('Avisos apagados en este celular', 'ok'); return pintarPush(); }
      if (Notification.permission === 'denied') { toast('Los avisos están bloqueados en este navegador. Actívalos en los ajustes del sitio.', 'error'); return; }
      if ((await Notification.requestPermission()) !== 'granted') { toast('No diste permiso para los avisos', 'error'); return; }
      const clave = await rpc('push_clave'), sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(clave) }), j = sub.toJSON();
      await rpc('push_suscribir', { p: { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth } }); toast('Avisos activados en este celular', 'ok'); pintarPush();
    } catch (x) { toast(x.message || 'No se pudieron activar los avisos', 'error'); }
  }
  pintarPush();
  const tile = (it, tono) => h('a', { class: 'tile ' + tono, href: '#' + it.ruta }, h('i', null, icono(it.icono)), h('b', null, it.titulo), h('span', null, it.desc));
  const grupos = GRUPOS(ctx).map((g) => ({ ...g, items: g.items.filter((i) => i.ver) })).filter((g) => g.items.length);
  return h('main', { class: 'pagina' },
    h('header', { class: 'cab' }, h('h1', null, 'Más')),
    h('section', { class: 'perfil-tarjeta' }, h('span', { class: 'av' }, inicial(p.nombre)), h('div', { class: 'cuerpo' }, h('b', null, p.nombre), h('div', { class: 'chips-roles' }, p.roles.map((r) => h('span', { class: 'etiqueta' + (r === 'Administrador' ? ' farol' : '') }, r))))),
    grupos.map((g) => h('section', { class: 'grupo-mas' }, h('h2', { class: 'titulo-seccion' }, g.titulo), h('div', { class: 'tiles' }, g.items.map((i) => tile(i, g.tono))))),
    h('section', { class: 'grupo-mas' }, h('h2', { class: 'titulo-seccion' }, 'Mi cuenta'), h('div', { class: 'lista' }, filaPush,
      h('button', { class: 'fila fila-enlace', type: 'button', onClick: pin }, h('div', { class: 'cuerpo t' }, 'Cambiar mi PIN')),
      h('button', { class: 'fila fila-enlace', type: 'button', onClick: ctx.cerrarSesion }, h('div', { class: 'cuerpo t' }, 'Cerrar sesión')))),
    h('p', { class: 'xs pie-version' }, 'Villa Franca v' + ctx.version));
}
