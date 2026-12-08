/* Hoy — Dashboard: un vistazo al estado del negocio según lo que cada persona puede ver. Sin filtros, sin tablas: cada tarjeta lleva a donde se actúa. */
import { h, llenar, dinero, saludoHora, fechaLarga, vacio } from '../ui.js';

export default async function hoy(ctx) {
  const raiz = h('main', { class: 'pagina' });
  const tarjetas = h('div');
  const nombre = (ctx.perfil.nombre || '').split(' ')[0];
  raiz.append(
    h('header', { class: 'saludo' }, h('h1', null, saludoHora() + ', ' + nombre), h('p', { class: 'm' }, fechaLarga())),
    ctx.puede('vender') ? h('a', { class: 'btn bloque', href: '#/pedido' }, 'Tomar un pedido') : null,
    tarjetas);

  function pintar(r) {
    r = r || {};
    const t = [];
    const c = r.comandas;
    if (c) {
      const listas = c.listas || 0;
      t.push(h('a', { class: 'tarjeta tarjeta-enlace', href: ctx.puede('vender') && !ctx.puede('preparar_cocina') && !ctx.puede('preparar_barra') ? '#/cuentas' : '#/cocina', style: 'margin-top:12px' },
        h('div', { class: 'cab-tarjeta' }, h('h2', null, 'Cocina y barra ahora')),
        h('div', { class: 'cifras' },
          h('div', { class: 'cifra' }, h('b', null, c.pendientes || 0), h('span', null, 'Por empezar')),
          h('div', { class: 'cifra' }, h('b', null, c.enPreparacion || 0), h('span', null, 'Preparando')),
          h('div', { class: 'cifra' + (listas > 0 && ctx.puede('vender') ? ' alerta' : '') }, h('b', null, listas), h('span', null, listas === 1 ? 'Lista para entregar' : 'Listas para entregar')))));
    }
    if (r.cuentas) {
      t.push(h('a', { class: 'tarjeta tarjeta-enlace', href: '#/cuentas' }, h('div', { class: 'cab-tarjeta' }, h('h2', null, 'Cuentas abiertas'), h('span', { class: 'm' }, r.cuentas.abiertas + (r.cuentas.abiertas === 1 ? ' cuenta' : ' cuentas'))),
        h('p', { class: 'grande', style: 'margin-top:8px' }, dinero(r.cuentas.porCobrar)), h('p', { class: 'm' }, 'por cobrar')));
    }
    if (typeof r.porVerificar === 'number' && r.porVerificar > 0) {
      t.push(h('a', { class: 'tarjeta tarjeta-enlace', href: '#/verificar', style: 'border-color:var(--brasa)' }, h('div', { class: 'cab-tarjeta' }, h('h2', null, 'Transferencias por verificar'), h('span', { class: 'etiqueta brasa' }, r.porVerificar)),
        h('p', { class: 'm', style: 'margin-top:6px' }, 'Confirma en el banco que el dinero llegó.')));
    }
    if (r.cobradoHoy) {
      const e = Number(r.cobradoHoy.efectivo), tr = Number(r.cobradoHoy.transferencia);
      t.push(h('div', { class: 'tarjeta' }, h('div', { class: 'cab-tarjeta' }, h('h2', null, 'Cobrado hoy'), h('b', { class: 'num' }, dinero(e + tr))),
        h('div', { class: 'cifras', style: 'grid-template-columns:1fr 1fr' }, h('div', { class: 'cifra' }, h('b', { style: 'font-size:1.2rem' }, dinero(e)), h('span', null, 'Efectivo')), h('div', { class: 'cifra' }, h('b', { style: 'font-size:1.2rem' }, dinero(tr)), h('span', null, 'Transferencia')))));
    }
    if (r.llegadasHoy) {
      const l = r.llegadasHoy;
      t.push(h('div', { class: 'tarjeta' }, h('div', { class: 'cab-tarjeta' }, h('h2', null, 'Llegadas de hoy'), h('span', { class: 'm' }, (r.salidasHoy || 0) + ' salidas')),
        l.length ? h('div', { style: 'margin-top:8px' }, l.map((x) => h('div', { class: 'fila', style: 'padding-left:0;padding-right:0' }, h('div', { class: 'cuerpo' }, h('div', { class: 't' }, x.nombre), h('div', { class: 's' }, x.alpinas || 'Sin alpina')), h('b', null, x.hora))))
          : h('p', { class: 'm', style: 'margin-top:6px' }, 'Nadie llega hoy.')));
    }
    const hayAlgo = (c && (c.pendientes || c.enPreparacion || c.listas)) || (r.cuentas && r.cuentas.abiertas) || (r.llegadasHoy && r.llegadasHoy.length);
    llenar(tarjetas, ...t, !hayAlgo && ctx.puede('vender') ? h('div', { style: 'margin-top:12px' }, vacio('Hoy está tranquilo', 'No hay pedidos ni cuentas abiertas. Cuando llegue alguien, empieza aquí.')) : null);
  }
  const alResumen = (e) => pintar(e.detail);
  window.addEventListener('resumen', alResumen); ctx.alLimpiar(() => window.removeEventListener('resumen', alResumen));
  const inicial = ctx.resumen(); pintar(inicial || {}); if (!inicial) await ctx.refrescarResumen();
  return raiz;
}
