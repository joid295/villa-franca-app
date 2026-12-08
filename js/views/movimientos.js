/* Dinero · Movimientos — Libro de todo lo que entra, sale o cambia de lugar. Nada se borra: solo se anula con motivo. */
import { h, llenar, icono, hoja, dinero, vacio, cargando, errorCaja, toast, pedirTexto } from '../ui.js';
import { rpc } from '../api.js';
import { hojaMovimiento, diaClave, diaTexto, horaTexto } from './dinero_comun.js';

const FILTROS = [['', 'Todos'], ['Ingreso', 'Ingresos'], ['Gasto', 'Gastos'], ['Traspaso', 'Traspasos'], ['Cobro', 'Cobros']];
export default async function movimientos(ctx) {
  const params = new URLSearchParams((location.hash.split('?')[1] || '')); let cuenta = params.get('cuenta') || '', tipo = '', lugares = [];
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Filtrar por tipo' }), lista = h('div');
  const selCuenta = h('select', { class: 'entrada', 'aria-label': 'Filtrar por lugar', id: 'mv-f' }); selCuenta.addEventListener('change', () => { cuenta = selCuenta.value; cargar(); });
  const btn = h('button', { class: 'btn chico', type: 'button' }, 'Registrar');
  const raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Movimientos'), btn), h('div', { class: 'barra-filtros' }, chips, selCuenta), lista);
  const pintarChips = () => chips.replaceChildren(...FILTROS.map(([v, t]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(v === tipo), onClick: () => { tipo = v; pintarChips(); cargar(); } }, t)));
  const signo = (m) => m.tipo === 'Ingreso' || m.tipo === 'Cobro' ? '+' : m.tipo === 'Gasto' ? '−' : '';
  const ruta = (m) => m.tipo === 'Traspaso' ? (m.origen + ' → ' + m.destino) : m.tipo === 'Gasto' ? 'Sale de ' + m.origen : 'Entra a ' + m.destino;
  async function anular(m) {
    const motivo = await pedirTexto({ titulo: 'Anular ' + dinero(m.monto), etiqueta: 'Motivo', rapidas: ['Error al registrar', 'Monto equivocado'], ok: 'Anular movimiento' });
    if (!motivo) return; try { await rpc('movimiento_anular', { p_id: m.id, p_motivo: motivo }); toast('Movimiento anulado', 'ok'); ctx.refrescarResumen(); cargar(); } catch (x) { toast(x.message, 'error'); }
  }
  function detalle(m) {
    hoja({ titulo: m.tipo + ' · ' + dinero(m.monto), cuerpo: h('dl', { class: 'resumen-cierre' }, [['Concepto', m.concepto], ['Categoría', m.categoria], ['Movimiento', ruta(m)], ['Registró', m.quien], ['Cuándo', diaTexto(m.fecha_hora) + ' ' + horaTexto(m.fecha_hora)], ['Estado', m.estado + (m.motivo ? ' · ' + m.motivo : '')]].filter((x) => x[1]).map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b)))),
      pie: m.tipo !== 'Cobro' && m.estado === 'Registrado' ? (c) => [h('button', { class: 'btn bloque peligro', type: 'button', onClick: () => { c(); setTimeout(() => anular(m), 220); } }, 'Anular movimiento')] : null });
  }
  async function cargar() {
    llenar(lista, cargando(3));
    try {
      const d = await rpc('movimientos_listar', { p: { cuenta: cuenta || null, tipo: tipo || null } }), grupos = new Map();
      d.forEach((m) => { const k = diaClave(m.fecha_hora); (grupos.get(k) || grupos.set(k, []).get(k)).push(m); });
      llenar(lista, d.length ? [...grupos.values()].map((g) => h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, diaTexto(g[0].fecha_hora)), h('div', { class: 'lista' }, g.map((m) =>
        h('button', { class: 'fila fila-mov' + (m.estado === 'Anulado' ? ' anulado' : ''), type: 'button', onClick: () => detalle(m) }, h('span', { class: 'mv-ico ' + m.tipo.toLowerCase() }, icono(m.tipo === 'Gasto' ? 'atras' : 'check')),
          h('div', { class: 'cuerpo' }, h('b', null, m.concepto || m.tipo), h('span', { class: 'm' }, ruta(m) + ' · ' + m.quien + ' · ' + horaTexto(m.fecha_hora) + (m.estado === 'Anulado' ? ' · Anulado' : ''))),
          h('b', { class: 'mv-monto ' + m.tipo.toLowerCase() }, signo(m) + dinero(m.monto))))))) : vacio('Sin movimientos', 'No hay movimientos con estos filtros.'));
    } catch (e) { llenar(lista, errorCaja(e, cargar)); }
  }
  const res = await rpc('dinero_resumen'); lugares = res.lugares || [];
  selCuenta.replaceChildren(h('option', { value: '' }, 'Todos los lugares'), ...lugares.map((l) => h('option', { value: l.id, selected: l.id === cuenta }, l.nombre)));
  btn.addEventListener('click', () => hojaMovimiento({ lugares, alGuardar: () => { ctx.refrescarResumen(); cargar(); } }));
  pintarChips(); await cargar();
  return raiz;
}
