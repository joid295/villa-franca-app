/* Servicio · Clientes — Lo que piden los clientes desde el QR: pedidos por confirmar y llamadas de mesa. */
import { h, llenar, toast, conBoton, dinero, vacio, cargando, errorCaja, pedirTexto, hace } from '../ui.js';
import { rpc } from '../api.js';

export default async function avisos(ctx) {
  const zona = h('div', { class: 'd-cuerpo' }), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Clientes')), zona);
  const MOTIVO = { Mesero: 'Llama al mesero', Cuenta: 'Pide la cuenta', Ayuda: 'Necesita ayuda' };
  async function resolver(p, aprobar) {
    let motivo = null;
    if (!aprobar) { motivo = await pedirTexto({ titulo: 'Rechazar pedido de ' + p.ubicacion, etiqueta: 'Motivo', rapidas: ['Producto agotado', 'Pedido repetido'], ok: 'Rechazar pedido' }); if (!motivo) return; }
    try { await rpc('pedido_cliente_resolver', { p: { id: p.id, aprobar, motivo } }); toast(aprobar ? 'Pedido enviado a cocina' : 'Pedido rechazado', 'ok'); ctx.refrescarResumen(); cargar(); } catch (x) { toast(x.message, 'error'); }
  }
  async function cargar() {
    try {
      const d = await rpc('clientes_pendientes');
      llenar(zona,
        d.llamadas.length ? h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Llamadas'), h('div', { class: 'lista' }, d.llamadas.map((l) => h('div', { class: 'fila' }, h('div', { class: 'cuerpo' }, h('b', null, l.ubicacion), h('span', { class: 'm' }, MOTIVO[l.motivo] + ' · ' + hace(l.creado))),
          h('button', { class: 'btn chico', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('llamada_atender', { p_id: l.id }); ctx.refrescarResumen(); await cargar(); } catch (x) { toast(x.message, 'error'); } }) }, 'Atendida'))))) : null,
        h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Pedidos por confirmar'),
          d.pedidos.length ? h('div', { class: 'd-cuerpo' }, d.pedidos.map((p) => h('article', { class: 'tarjeta pedido-qr' }, h('div', { class: 'cab-tarjeta' }, h('h2', null, p.ubicacion), h('span', { class: 'm' }, (p.nombre ? p.nombre + ' · ' : '') + hace(p.creado))),
            h('ul', { class: 'pq-items' }, p.items.map((i) => h('li', null, h('b', null, i.cantidad + '×'), ' ' + i.producto, (i.opciones && i.opciones.length) || i.nota ? h('span', { class: 'm' }, ' — ' + [...(i.opciones || []), i.nota].filter(Boolean).join(', ')) : null))),
            p.nota ? h('p', { class: 'm' }, 'Nota: ' + p.nota) : null,
            h('div', { class: 'pq-pie' }, h('b', null, dinero(p.total)), h('div', { class: 'turno-acc' }, h('button', { class: 'btn fantasma chico', type: 'button', onClick: () => resolver(p, false) }, 'Rechazar'), h('button', { class: 'btn chico', type: 'button', onClick: (e) => conBoton(e.currentTarget, () => resolver(p, true)) }, 'Confirmar y enviar')))))) : vacio('Sin pedidos por confirmar', 'Cuando un cliente pida desde su QR, aparecerá aquí.')));
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }
  llenar(zona, cargando(2)); await cargar(); ctx.cada(8000, () => cargar());
  return raiz;
}
