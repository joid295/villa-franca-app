/* Dinero — resumen del día: cobrado por método, por cobrar y transferencias por verificar. */
import { h, llenar, dinero } from '../ui.js';

export default async function dineroVista(ctx) {
  const cuerpo = h('div'), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Dinero')), cuerpo);
  function pintar(r) {
    r = r || {}; const c = r.cobradoHoy || { efectivo: 0, transferencia: 0 }, cu = r.cuentas || { abiertas: 0, porCobrar: 0 }, total = Number(c.efectivo) + Number(c.transferencia);
    llenar(cuerpo,
      h('div', { class: 'tarjeta destacada' }, h('div', { class: 'cab-tarjeta' }, h('h2', null, 'Cobrado hoy'), h('b', { class: 'grande', style: 'font-size:var(--t-xl)' }, dinero(total))),
        h('div', { class: 'desglose' }, h('div', null, h('b', { class: 'cifra-m' }, dinero(c.efectivo)), h('span', null, 'Efectivo')), h('div', null, h('b', { class: 'cifra-m' }, dinero(c.transferencia)), h('span', null, 'Transferencia')))),
      h('a', { class: 'tarjeta tarjeta-enlace', href: '#/cuentas', style: 'margin-top:12px;display:block' }, h('div', { class: 'cab-tarjeta' }, h('h2', null, 'Por cobrar'), h('span', { class: 'm' }, cu.abiertas + (cu.abiertas === 1 ? ' cuenta abierta' : ' cuentas abiertas'))), h('p', { class: 'grande' }, dinero(cu.porCobrar))),
      Number(r.porVerificar) > 0 ? h('a', { class: 'accion', href: '#/verificar', style: 'margin-top:12px;display:flex' }, h('span', { class: 'n' }, r.porVerificar), h('span', { class: 'cuerpo' }, h('b', null, 'Transferencias por verificar'), h('span', { class: 'm' }, 'Confirma en el banco que llegó el dinero'))) : h('p', { class: 'm', style: 'margin-top:12px' }, 'Todas las transferencias están verificadas.'));
  }
  const alResumen = (e) => pintar(e.detail); window.addEventListener('resumen', alResumen); ctx.alLimpiar(() => window.removeEventListener('resumen', alResumen));
  pintar(ctx.resumen()); await ctx.refrescarResumen();
  return raiz;
}
