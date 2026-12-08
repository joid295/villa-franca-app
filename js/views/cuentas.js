/* Cuentas — List / Index: lo abierto primero y, arriba, lo que ya está listo para entregar. */
import { h, dinero, vacio, cargando } from '../ui.js';
import { rpc } from '../api.js';

export default async function cuentas(ctx) {
  let estado = 'Abierta';
  const cuerpo = h('div'), raiz = h('main', { class: 'pagina' });
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Estado' });
  async function cargar() {
    cuerpo.replaceChildren(cargando(3));
    const [lista, cmd] = await Promise.all([rpc('cuenta_listar', { p: { estado } }), rpc('comandas_listar', { p: {} }).catch(() => [])]);
    const listas = {}; cmd.filter((c) => c.Estado === 'Listo').forEach((c) => { listas[c.ID_Cuenta] = (listas[c.ID_Cuenta] || 0) + 1; });
    lista.sort((a, b) => (listas[b.ID_Cuenta] ? 1 : 0) - (listas[a.ID_Cuenta] ? 1 : 0));
    cuerpo.replaceChildren(lista.length ? h('div', { class: 'lista' }, lista.map((c) => h('a', { class: 'fila fila-enlace', href: '#/cuenta/' + c.ID_Cuenta },
      h('div', { class: 'cuerpo' }, h('div', { class: 't' }, c.Nombre_Cuenta), h('div', { class: 's' }, listas[c.ID_Cuenta] ? h('span', { class: 'etiqueta brasa' }, 'Listo para entregar') : (estado === 'Abierta' ? 'Abierta ' + c.Fecha_Apertura.slice(11, 16) : 'Cerrada ' + String(c.Fecha_Cierre).slice(11, 16)))),
      h('div', { style: 'text-align:right' }, h('div', { class: 'precio' }, dinero(c.Total)), estado === 'Abierta' && Number(c.Saldo) > 0 ? h('div', { class: 'xs' }, 'Falta ' + dinero(c.Saldo)) : null))))
      : vacio(estado === 'Abierta' ? 'No hay cuentas abiertas' : 'Hoy no se ha cerrado ninguna cuenta', estado === 'Abierta' ? 'Las cuentas se abren solas cuando tomas un pedido.' : null, estado === 'Abierta' ? h('a', { class: 'btn', href: '#/pedido' }, 'Tomar un pedido') : null));
  }
  const pintarSeg = () => seg.replaceChildren(...[['Abierta', 'Abiertas'], ['Pagada', 'Pagadas hoy']].map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(estado === v), onClick: () => { estado = v; pintarSeg(); cargar(); } }, t)));
  raiz.append(h('header', { class: 'cab' }, h('h1', null, 'Cuentas')), seg, h('div', { style: 'margin-top:12px' }, cuerpo));
  pintarSeg(); await cargar(); ctx.cada(10000, () => cargar().catch(() => {}));
  return raiz;
}
