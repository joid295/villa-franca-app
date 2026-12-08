/* Hoy — Dashboard: el cielo marca la hora; debajo, solo lo que pide una acción y un resumen del día. */
import { h, llenar, dinero, saludoHora, fechaLarga, vacio, fase } from '../ui.js';

export default async function hoy(ctx) {
  const nombre = (ctx.perfil.nombre || '').split(' ')[0];
  const frase = h('p', { class: 'm' }), cuerpo = h('div', { class: 'hoy-grid' });
  const raiz = h('div', null,
    h('header', { class: 'cielo', 'data-cielo': fase() }, h('h1', null, saludoHora() + ', ' + nombre), h('p', { class: 'm' }, fechaLarga()), frase),
    h('main', { class: 'pagina ancha sube' }, ctx.puede('vender') ? h('a', { class: 'btn bloque', href: '#/pedido' }, 'Tomar un pedido') : null, cuerpo));

  function pintar(r) {
    r = r || {}; const c = r.comandas || {}, acc = [];
    const listas = c.listas || 0, pend = c.pendientes || 0, prep = c.enPreparacion || 0;
    if (listas && ctx.puede('vender')) acc.push(h('a', { class: 'accion ok', href: '#/cuentas' }, h('span', { class: 'n' }, listas), h('div', { class: 'cuerpo' }, h('div', { class: 't' }, listas === 1 ? 'Pedido listo para entregar' : 'Pedidos listos para entregar'), h('div', { class: 's' }, 'Llévalos a la mesa'))));
    if ((pend || prep) && (ctx.puede('preparar_cocina') || ctx.puede('preparar_barra'))) acc.push(h('a', { class: 'accion', href: '#/cocina' }, h('span', { class: 'n' }, pend), h('div', { class: 'cuerpo' }, h('div', { class: 't' }, pend === 1 ? 'Pedido por empezar' : 'Pedidos por empezar'), h('div', { class: 's' }, prep + ' en preparación'))));
    if (r.porVerificar > 0) acc.push(h('a', { class: 'accion alta', href: '#/verificar' }, h('span', { class: 'n' }, r.porVerificar), h('div', { class: 'cuerpo' }, h('div', { class: 't' }, 'Transferencias por verificar'), h('div', { class: 's' }, 'Confirma en el banco que llegó el dinero'))));
    const nPend = pend + listas + (r.porVerificar || 0);
    frase.textContent = acc.length ? (nPend === 1 ? '1 cosa espera tu atención' : nPend + ' cosas esperan tu atención') : 'Todo en orden por ahora';
    const sec = [];
    if (acc.length) sec.push(h('section', { class: 'seccion' }, h('h2', null, 'Requiere acción'), acc));
    else if (ctx.puede('vender') || ctx.puede('preparar_cocina')) sec.push(h('div', { class: 'todo-bien', style: 'margin-top:16px' }, h('b', null, 'Nada pendiente'), h('span', { class: 'm' }, 'Cuando entre un pedido o un pago, aparecerá aquí.')));
    if (r.cuentas) sec.push(h('a', { class: 'tarjeta tarjeta-enlace', href: '#/cuentas', style: 'margin-top:16px' }, h('div', { class: 'cab-tarjeta' }, h('h2', null, 'Por cobrar'), h('span', { class: 'm' }, r.cuentas.abiertas + (r.cuentas.abiertas === 1 ? ' cuenta abierta' : ' cuentas abiertas'))), h('p', { class: 'grande', style: 'margin-top:8px' }, dinero(r.cuentas.porCobrar))));
    if (r.cobradoHoy) { const e = Number(r.cobradoHoy.efectivo), tr = Number(r.cobradoHoy.transferencia);
      sec.push(h('div', { class: 'tarjeta' }, h('div', { class: 'cab-tarjeta' }, h('h2', null, 'Cobrado hoy'), h('b', { class: 'grande', style: 'font-size:var(--t-xl)' }, dinero(e + tr))),
        h('div', { class: 'cifras', style: 'grid-template-columns:1fr 1fr' }, h('div', { class: 'cifra' }, h('b', { style: 'font-size:1.2rem' }, dinero(e)), h('span', null, 'Efectivo')), h('div', { class: 'cifra' }, h('b', { style: 'font-size:1.2rem' }, dinero(tr)), h('span', null, 'Transferencia'))))); }
    if (r.llegadasHoy) { const l = r.llegadasHoy;
      sec.push(h('div', { class: 'tarjeta' }, h('div', { class: 'cab-tarjeta' }, h('h2', null, 'Llegadas de hoy'), h('span', { class: 'm' }, (r.salidasHoy || 0) + (r.salidasHoy === 1 ? ' salida' : ' salidas'))),
        l.length ? h('div', { style: 'margin-top:8px' }, l.map((x) => h('div', { class: 'fila', style: 'padding-left:0;padding-right:0' }, h('div', { class: 'cuerpo' }, h('div', { class: 't' }, x.nombre), h('div', { class: 's' }, x.alpinas || 'Sin alpina')), h('b', null, x.hora)))) : h('p', { class: 'm', style: 'margin-top:6px' }, 'Nadie llega hoy.'))); }
    llenar(cuerpo, sec);
  }
  const alResumen = (e) => pintar(e.detail);
  window.addEventListener('resumen', alResumen); ctx.alLimpiar(() => window.removeEventListener('resumen', alResumen));
  const ini = ctx.resumen(); pintar(ini || {}); if (!ini) await ctx.refrescarResumen();
  return raiz;
}
