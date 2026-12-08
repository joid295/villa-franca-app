/* Dinero · Por cobrar — Cuentas abiertas con saldo pendiente. Tocar una lleva a cobrarla. */
import { h, llenar, dinero, vacio, cargando, errorCaja, hace } from '../ui.js';
import { rpc } from '../api.js';

export default async function porcobrar(ctx) {
  const zona = h('div'), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Por cobrar')), zona);
  async function cargar() {
    try {
      const d = await rpc('por_cobrar'), cs = d.cuentas || [];
      llenar(zona, h('div', { class: 'd-cuerpo' }, h('section', { class: 'd-heroe chico' }, h('span', { class: 'et' }, 'Pendiente de cobro'), h('div', { class: 'monto' }, dinero(d.total)), h('p', { class: 'det' }, cs.length + (cs.length === 1 ? ' cuenta abierta' : ' cuentas abiertas'))),
        cs.length ? h('div', { class: 'lista' }, cs.map((c) => h('a', { class: 'fila fila-enlace', href: '#/cuenta/' + c.id }, h('div', { class: 'cuerpo' }, h('b', null, c.nombre || c.cliente || c.id), h('span', { class: 'm' }, [c.tipo, c.cliente && c.cliente !== c.nombre ? c.cliente : null, 'abierta ' + hace(c.desde)].filter(Boolean).join(' · ')), Number(c.pagado) > 0 ? h('span', { class: 'xs' }, 'Pagado ' + dinero(c.pagado) + ' de ' + dinero(c.total)) : null), h('b', { class: 'mv-monto' }, dinero(c.saldo))))) : vacio('Nada por cobrar', 'Todas las cuentas están al día.')));
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }
  llenar(zona, cargando(3)); await cargar(); ctx.cada(20000, () => cargar());
  return raiz;
}
