/* Verificar — Inbox: transferencias esperando confirmación en el banco. */
import { h, dinero, vacio, toast, conBoton, pedirTexto } from '../ui.js';
import { rpc } from '../api.js';

export default async function verificar(ctx) {
  const lista = h('div'), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Por verificar')), h('p', { class: 'm' }, 'Confirma en la app del banco que cada transferencia llegó.'), lista);
  async function cargar() {
    const d = await rpc('pagos_pendientes');
    lista.replaceChildren(d.length ? h('div', { class: 'lista', style: 'margin-top:12px' }, d.map((p) => h('div', { class: 'fila' },
      h('div', { class: 'cuerpo' }, h('div', { class: 't' }, dinero(p.monto) + ' · ' + p.cuenta), h('div', { class: 's' }, 'Comprobante ' + (p.referencia || '—') + ' · ' + p.lugar + ' · lo recibió ' + p.recibidoNombre)),
      h('div', { style: 'display:flex;gap:6px' },
        h('button', { class: 'btn chico', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('pago_verificar', { p_id: p.id }); toast('Verificado', 'ok'); ctx.refrescarResumen(); await cargar(); } catch (x) { toast(x.message, 'error'); } }) }, 'Llegó'),
        h('button', { class: 'btn peligro chico', type: 'button', onClick: async () => { const m = await pedirTexto({ titulo: 'No llegó', etiqueta: 'Motivo', rapidas: ['No aparece en el banco'], ok: 'Anular pago' }); if (!m) return; try { await rpc('pago_anular', { p_id: p.id, p_motivo: m }); toast('Pago anulado', 'ok'); ctx.refrescarResumen(); await cargar(); } catch (x) { toast(x.message, 'error'); } } }, 'No llegó')))))
      : h('div', { style: 'margin-top:12px' }, vacio('Todo verificado', 'No hay transferencias esperando.')));
  }
  await cargar(); ctx.cada(15000, () => cargar().catch(() => {}));
  return raiz;
}
