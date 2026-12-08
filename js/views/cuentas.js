/* Cuentas — List / Index. En pantalla ancha va junto al detalle (lista a la izquierda, cuenta a la derecha). */
import { h, llenar, dinero, vacio, cargando } from '../ui.js';
import { rpc } from '../api.js';

export async function panelLista(ctx, activa) {
  let estado = 'Abierta';
  const cuerpo = h('div'), seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Estado' });
  async function cargar(silencio) {
    if (!silencio) cuerpo.replaceChildren(cargando(3));
    const [lista, cmd] = await Promise.all([rpc('cuenta_listar', { p: { estado } }), rpc('comandas_listar', { p: {} }).catch(() => [])]);
    const listas = {}; cmd.filter((c) => c.Estado === 'Listo').forEach((c) => { listas[c.ID_Cuenta] = (listas[c.ID_Cuenta] || 0) + 1; });
    lista.sort((a, b) => (listas[b.ID_Cuenta] ? 1 : 0) - (listas[a.ID_Cuenta] ? 1 : 0));
    llenar(cuerpo, lista.length ? h('div', { class: 'lista' }, lista.map((c) => h('a', { class: 'fila fila-enlace' + (c.ID_Cuenta === activa ? ' activa' : ''), href: '#/cuenta/' + c.ID_Cuenta, 'aria-current': c.ID_Cuenta === activa ? 'true' : null },
      h('div', { class: 'cuerpo' }, h('div', { class: 't' }, c.Nombre_Cuenta), h('div', { class: 's' }, listas[c.ID_Cuenta] ? h('span', { class: 'etiqueta ok' }, 'Listo para entregar') : (estado === 'Abierta' ? 'Abierta ' + c.Fecha_Apertura.slice(11, 16) : 'Cerrada ' + String(c.Fecha_Cierre).slice(11, 16)))),
      h('div', { style: 'text-align:right' }, h('div', { class: 'precio' }, dinero(c.Total)), estado === 'Abierta' && Number(c.Saldo) > 0 ? h('div', { class: 'xs' }, 'Falta ' + dinero(c.Saldo)) : null))))
      : vacio(estado === 'Abierta' ? 'No hay cuentas abiertas' : 'Hoy no se ha cerrado ninguna cuenta', estado === 'Abierta' ? 'Las cuentas se abren solas cuando tomas un pedido.' : null, estado === 'Abierta' ? h('a', { class: 'btn', href: '#/pedido' }, 'Tomar un pedido') : null));
  }
  const pintarSeg = () => seg.replaceChildren(...[['Abierta', 'Abiertas'], ['Pagada', 'Pagadas hoy']].map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(estado === v), onClick: () => { estado = v; pintarSeg(); cargar(); } }, t)));
  pintarSeg(); await cargar(); ctx.cada(10000, () => cargar(true).catch(() => {}));
  return h('aside', { class: 'split-lista' }, h('header', { class: 'cab' }, h('h1', null, 'Cuentas')), seg, h('div', { style: 'margin-top:12px' }, cuerpo));
}

export default async function cuentas(ctx) {
  const lista = await panelLista(ctx, null);
  return h('main', { class: 'pagina split ver-lista' }, lista, h('section', { class: 'split-det vacio-det' }, vacio('Elige una cuenta', 'Verás su consumo y podrás cobrarla sin salir de la lista.')));
}
