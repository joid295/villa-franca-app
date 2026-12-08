/* Dinero · Resumen — Dashboard: cuánto hay, dónde está y qué pide atención. Cada rol ve su nivel: finanzas ve los cuatro lugares; caja solo lo del día. */
import { h, llenar, icono, dinero, cargando, errorCaja } from '../ui.js';
import { rpc } from '../api.js';
import { hojaMovimiento } from './dinero_comun.js';

const TONO = { 'CD-01': 'a1', 'CD-02': 'a4', 'CD-03': 'a2', 'CD-04': 'a3' };
export default async function dineroVista(ctx) {
  const cuerpo = h('div', { class: 'd-cuerpo' });
  const btnMov = ctx.puede('finanzas') ? h('button', { class: 'btn chico', type: 'button' }, 'Registrar') : null;
  const raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Dinero'), btnMov), cuerpo);
  let datos = null;
  const partes = (n) => { const [e, d] = Number(n || 0).toFixed(2).split('.'); return ['$' + e, '.' + d]; };
  function pintar(r) {
    datos = r; const c = r.cobradoHoy || { efectivo: 0, transferencia: 0 }, cobrado = Number(c.efectivo) + Number(c.transferencia), fin = !!r.finanzas;
    const [ent, dec] = partes(fin ? r.total : cobrado);
    const heroe = h('section', { class: 'd-heroe' }, h('span', { class: 'et' }, fin ? 'Todo el dinero del negocio' : 'Cobrado hoy'),
      h('div', { class: 'monto' }, ent, h('small', null, dec)),
      h('p', { class: 'det' }, fin ? 'Hoy se cobró ' + dinero(cobrado) + ' · ' + dinero(c.efectivo) + ' en efectivo y ' + dinero(c.transferencia) + ' por transferencia' : dinero(c.efectivo) + ' en efectivo · ' + dinero(c.transferencia) + ' por transferencia'));
    const alertas = [];
    if (Number(r.porVerificar) > 0) alertas.push(['#/verificar', r.porVerificar, 'Por verificar', 'Transferencias y cierres de caja esperando confirmación']);
    if (r.fijos && Number(r.fijos.vencidos) > 0) alertas.push(['#/pagosfijos', r.fijos.vencidos, r.fijos.vencidos === 1 ? 'Pago fijo vencido' : 'Pagos fijos vencidos', 'Revisa cuáles faltan por pagar']);
    if (r.fijos && Number(r.fijos.proximos) > 0) alertas.push(['#/pagosfijos', r.fijos.proximos, r.fijos.proximos === 1 ? 'Pago fijo próximo' : 'Pagos fijos próximos', 'Vencen en los próximos días']);
    const caja = r.caja || {};
    const estadoCaja = h('a', { class: 'caja-estado ' + (caja.abierta ? 'abierta' : ''), href: '#/caja' }, h('i', null, icono('dinero')), h('span', { class: 'cuerpo' }, h('b', null, caja.abierta ? 'Caja abierta' : 'Caja cerrada'), h('span', { class: 'm' }, caja.abierta ? 'La abrió ' + caja.abrio + (caja.es_mia ? ' (tú)' : '') : (r.puedeOperar ? 'Ábrela al empezar el turno' : 'Nadie la ha abierto hoy'))), h('span', { class: 'ir' }, 'Ver caja'));
    llenar(cuerpo, heroe, estadoCaja,
      alertas.length ? h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Requiere atención'), h('div', { class: 'lista' }, alertas.map(([href, n, t, d]) => h('a', { class: 'accion', href }, h('span', { class: 'n' }, n), h('span', { class: 'cuerpo' }, h('b', null, t), h('span', { class: 'm' }, d)))))) : null,
      fin ? h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Dónde está el dinero'), h('div', { class: 'lugares' }, r.lugares.map((l) => h('a', { class: 'lugar ' + (TONO[l.id] || ''), href: '#/movimientos?cuenta=' + l.id },
        h('span', { class: 'ln' }, l.nombre), h('b', { class: 'ls' }, dinero(l.saldo)), h('span', { class: 'ld' + (Number(l.hoy) < 0 ? ' neg' : '') }, (Number(l.hoy) >= 0 ? '+' : '−') + dinero(Math.abs(l.hoy)).slice(0) + ' hoy'))))) : (r.cajaSaldo != null ? h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'En caja ahora'), h('div', { class: 'lugares uno' }, h('div', { class: 'lugar a1' }, h('span', { class: 'ln' }, 'Caja'), h('b', { class: 'ls' }, dinero(r.cajaSaldo)), h('span', { class: 'ld' }, 'Efectivo del negocio')))) : null),
      r.porCobrar ? h('a', { class: 'tarjeta tarjeta-enlace por-cobrar', href: '#/porcobrar' }, h('div', { class: 'cab-tarjeta' }, h('h2', null, 'Por cobrar'), h('span', { class: 'm' }, r.porCobrar.abiertas + (Number(r.porCobrar.abiertas) === 1 ? ' cuenta abierta' : ' cuentas abiertas'))), h('p', { class: 'grande' }, dinero(r.porCobrar.total))) : null);
  }
  async function cargar() {
    try { pintar(await rpc('dinero_resumen')); } catch (e) { if (!datos) llenar(cuerpo, errorCaja(e, cargar)); }
  }
  if (btnMov) btnMov.addEventListener('click', () => hojaMovimiento({ lugares: (datos && datos.lugares) || [], alGuardar: cargar }));
  llenar(cuerpo, cargando(3)); await cargar(); ctx.cada(20000, () => cargar());
  return raiz;
}
