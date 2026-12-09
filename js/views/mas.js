/* Más — panel de grupos: lo que no cabe en el menú diario, ordenado por tema, más tu cuenta.
   Para sumar un módulo nuevo basta una línea en GRUPOS: el menú de abajo no cambia. */
import { h, inicial, hoja, toast, conBoton, icono } from '../ui.js';
import { cambiarPin } from '../api.js';

const GRUPOS = (ctx) => [
  { titulo: 'Operación', tono: 'a2', items: [
    { ruta: '/turno', icono: 'bitacora', titulo: 'Turno', desc: 'Apertura, cierre y novedades del día', ver: ctx.puede('bitacora') },
    { ruta: '/mantenimiento', icono: 'modulos', titulo: 'Mantenimiento', desc: 'Problemas por arreglar y revisiones periódicas', ver: ctx.puede('mantenimiento') || ctx.puede('reportar_problema') || ctx.puede('resolver_mantenimiento') },
    { ruta: '/objetos', icono: 'llave', titulo: 'Objetos olvidados', desc: 'Lo que dejan los huéspedes, hasta entregarlo', ver: ctx.puede('bitacora') },
    { ruta: '/emergencias', icono: 'permisos', titulo: 'Emergencias', desc: 'Teléfonos, qué hacer paso a paso e incidentes', ver: ctx.puede('bitacora') }] },
  { titulo: 'Clientes', tono: 'a1', items: [
    { ruta: '/clientes', icono: 'equipo', titulo: 'Clientes y reseñas', desc: 'Fichas, fechas especiales, WhatsApp y opiniones', ver: ctx.puede('ficha_cliente') || ctx.puede('mensajes') || ctx.puede('resenas') }] },
  { titulo: 'Negocio', tono: 'a1', items: [
    { ruta: '/reportes', icono: 'bitacora', titulo: 'Reportes', desc: 'Ventas del día y del mes, presupuesto y archivo para el contador', ver: ctx.puede('reportes') || ctx.puede('finanzas') },
    { ruta: '/stock', icono: 'cuentas', titulo: 'Inventario y compras', desc: 'Stock, compras, mermas y costos de la carta', ver: ctx.puede('inventario') || ctx.puede('mermas') },
    { ruta: '/carta', icono: 'carta', titulo: 'Carta y precios', desc: 'Disponibilidad y precios de cada producto', ver: ctx.esAdmin() },
    { ruta: '/codigos', icono: 'copa', titulo: 'Códigos QR', desc: 'Para mesas y alpinas: el cliente pide desde su celular', ver: ctx.esAdmin() }] },
  { titulo: 'Sistema', tono: 'a3', items: [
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
  const tile = (it, tono) => h('a', { class: 'tile ' + tono, href: '#' + it.ruta }, h('i', null, icono(it.icono)), h('b', null, it.titulo), h('span', null, it.desc));
  const grupos = GRUPOS(ctx).map((g) => ({ ...g, items: g.items.filter((i) => i.ver) })).filter((g) => g.items.length);
  return h('main', { class: 'pagina' },
    h('header', { class: 'cab' }, h('h1', null, 'Más')),
    h('section', { class: 'perfil-tarjeta' }, h('span', { class: 'av' }, inicial(p.nombre)), h('div', { class: 'cuerpo' }, h('b', null, p.nombre), h('div', { class: 'chips-roles' }, p.roles.map((r) => h('span', { class: 'etiqueta' + (r === 'Administrador' ? ' farol' : '') }, r))))),
    grupos.map((g) => h('section', { class: 'grupo-mas' }, h('h2', { class: 'titulo-seccion' }, g.titulo), h('div', { class: 'tiles' }, g.items.map((i) => tile(i, g.tono))))),
    h('section', { class: 'grupo-mas' }, h('h2', { class: 'titulo-seccion' }, 'Mi cuenta'), h('div', { class: 'lista' },
      h('button', { class: 'fila fila-enlace', type: 'button', onClick: pin }, h('div', { class: 'cuerpo t' }, 'Cambiar mi PIN')),
      h('button', { class: 'fila fila-enlace', type: 'button', onClick: ctx.cerrarSesion }, h('div', { class: 'cuerpo t' }, 'Cerrar sesión')))),
    h('p', { class: 'xs pie-version' }, 'Villa Franca v' + ctx.version));
}
