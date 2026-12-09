/* En casa — lista de estadías activas: quién está, qué debe, y las acciones del día (pedido, cuenta, check-out). */
import { h, llenar, dinero, vacio, cargando, toast, conBoton, confirmar, exito } from '../ui.js';
import { rpc } from '../api.js';
import { despedida } from './despedida.js';
import { revisionAntesDeSalir } from './revision.js';

const cuando = (s) => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + ' ' + s.slice(11, 16) : '';

export default async function encasa(ctx) {
  const zona = h('div'), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'En casa')), zona);
  async function salida(e, confirma) {
    if (!confirma && !(await revisionAntesDeSalir(ctx, e.estadia))) return;
    try { const rco = await rpc('checkout_estadia', { p: { estadia: e.estadia, confirmaComandas: !!confirma } }); exito('Check-out hecho · la alpina pasa a limpieza'); ctx.refrescarResumen(); despedida(rco); despedida(rco); await cargar(); }
    catch (er) {
      if (er.codigo === 'COMANDAS_ABIERTAS') { if (await confirmar({ titulo: 'Hay pedidos sin entregar', texto: er.message, ok: 'Salir de todos modos' })) return salida(e, true); return; }
      toast(er.message, 'error'); }
  }
  function tarjeta(e) {
    const debe = Number(e.saldo) > 0.005;
    return h('article', { class: 'tarjeta estadia' },
      h('div', { class: 'cab-tarjeta' }, h('h2', null, e.cliente), h('span', { class: 'etiqueta ' + (debe ? 'farol' : 'ok') }, debe ? 'Falta ' + dinero(e.saldo) : 'Al día')),
      h('p', { class: 'm' }, e.alpinas + ' · entró ' + cuando(e.checkIn) + ' · sale ' + cuando(e.salida)),
      h('p', { class: 'm' }, 'Código de estadía ', h('b', null, e.codigo || '—'), ' · total ' + dinero(e.total)),
      h('div', { class: 'acciones-estadia' },
        e.cuentas.map((c) => h('a', { class: 'btn sec chico', href: '#/pedido/' + encodeURIComponent(c.nombre) }, 'Pedido ' + (e.cuentas.length > 1 ? c.nombre : ''))),
        e.cuentas.map((c) => h('a', { class: 'btn sec chico', href: '#/cuenta/' + c.id }, e.cuentas.length > 1 ? 'Cuenta ' + c.nombre : 'Ver cuenta')),
        h('button', { class: debe ? 'btn sec chico' : 'btn chico', type: 'button', onClick: (ev) => conBoton(ev.currentTarget, () => salida(e)) }, 'Check-out')));
  }
  async function cargar(silencio) {
    if (!silencio) zona.replaceChildren(cargando(2));
    const d = await rpc('estadias_activas');
    llenar(zona, d.length ? h('div', { class: 'rejilla' }, d.map(tarjeta)) : vacio('No hay huéspedes en casa', 'Cuando hagas un check-in desde el calendario, la estadía aparece aquí.', h('a', { class: 'btn', href: '#/reservas' }, 'Ir al calendario')));
  }
  await cargar(); ctx.cada(20000, () => cargar(true).catch(() => {}));
  return raiz;
}
