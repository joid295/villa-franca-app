/* Inventario · Mermas — Lo que se rompió, venció o se dañó. El equipo lo registra y el administrador lo aprueba; recién ahí baja el stock. */
import { h, llenar, hoja, toast, conBoton, dinero, vacio, cargando, errorCaja, segmentos, hace, pedirTexto } from '../ui.js';
import { rpc } from '../api.js';
import { num } from './dinero_comun.js';

const MOTIVOS = ['Rotura', 'Vencimiento', 'Daño', 'Error de cocina', 'Otro'], SELLO = { Pendiente: 'aviso', Aprobada: 'ok', Rechazada: 'mal' };
export default async function mermas(ctx) {
  const zona = h('div'), btn = h('button', { class: 'btn chico', type: 'button' }, 'Registrar merma'), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Mermas'), btn), zona);
  let inv = null;
  async function resolver(m, aprobar) {
    let nota = null;
    if (!aprobar) { nota = await pedirTexto({ titulo: 'Rechazar merma', etiqueta: 'Motivo', rapidas: ['No corresponde', 'Ya estaba descontado'], ok: 'Rechazar' }); if (!nota) return; }
    try { await rpc('merma_resolver', { p: { id: m.id, aprobar, nota } }); toast(aprobar ? 'Aprobada: el stock bajó' : 'Rechazada', 'ok'); cargar(); } catch (x) { toast(x.message, 'error'); }
  }
  function nueva() {
    let tipo = 'Insumo', motivo = 'Rotura'; const err = h('p', { class: 'err', role: 'alert' }), selZ = h('div'), motZ = h('div', { class: 'chips' }), cant = h('input', { class: 'entrada', id: 'me-c', inputmode: 'decimal' });
    const opciones = () => (tipo === 'Insumo' ? inv.insumos.filter((i) => i.activo) : inv.productos).map((i) => h('option', { value: i.id }, i.nombre + ' (' + (Number(i.stock) || 0) + ' ' + (i.unidad || '') + ')'));
    let sel = h('select', { class: 'entrada', id: 'me-i' }, opciones());
    const pintar = () => { sel = h('select', { class: 'entrada', id: 'me-i' }, opciones()); selZ.replaceChildren(h('label', { for: 'me-i' }, 'Qué se perdió'), sel); motZ.replaceChildren(...MOTIVOS.map((x) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(x === motivo), onClick: () => { motivo = x; pintar(); } }, x))); }; pintar();
    hoja({ titulo: 'Registrar merma', cuerpo: [segmentos({ opciones: [{ valor: 'Insumo', texto: 'Insumo' }, { valor: 'Producto', texto: 'Vitrina / refri' }], valor: tipo, etiqueta: 'Tipo', alCambiar: async (v) => { tipo = v; pintar(); } }), h('div', { class: 'campo' }, selZ), h('div', { class: 'campo' }, h('label', { for: 'me-c' }, 'Cantidad'), cant), h('div', { class: 'campo' }, h('span', { class: 'etq' }, 'Motivo'), motZ, err)],
      pie: (x) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => {
        const c = num(cant.value); if (!(c > 0)) { err.textContent = 'Escribe la cantidad.'; return; } if (!sel.value) { err.textContent = 'Elige qué se perdió.'; return; }
        try { const r = await rpc('merma_registrar', { p: { tipo, item: sel.value, cantidad: c, motivo } }); x(); toast(r.estado === 'Aprobada' ? 'Merma registrada' : 'Enviada al administrador para aprobar', 'ok'); cargar(); } catch (z) { err.textContent = z.message; }
      }) }, ctx.esAdmin() ? 'Registrar' : 'Enviar para aprobar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => x() }, 'Cancelar')] });
  }
  async function cargar() {
    try {
      const [d, i] = await Promise.all([rpc('mermas_listar'), rpc('inventario_listar').catch(() => ({ insumos: [], productos: [] }))]); inv = i;
      const pend = d.lista.filter((m) => m.estado === 'Pendiente'), hist = d.lista.filter((m) => m.estado !== 'Pendiente');
      const fila = (m, acc) => h('div', { class: 'fila' + (acc ? ' fijo' : '') + (m.estado === 'Rechazada' ? ' anulado' : '') }, h('div', { class: 'cuerpo' }, h('b', null, m.descripcion), h('span', { class: 'm' }, Number(m.cantidad) + ' · ' + m.motivo + ' · ' + dinero(m.costo) + ' · ' + (m.por || '') + ' ' + hace(m.creado)), m.nota ? h('span', { class: 'xs' }, m.nota) : null),
        acc ? h('div', { class: 'fijo-acc' }, h('button', { class: 'btn chico fantasma', type: 'button', onClick: () => resolver(m, false) }, 'Rechazar'), h('button', { class: 'btn chico', type: 'button', onClick: (e) => conBoton(e.currentTarget, () => resolver(m, true)) }, 'Aprobar')) : h('span', { class: 'sello ' + SELLO[m.estado] }, m.estado));
      llenar(zona, h('div', { class: 'd-cuerpo' }, h('div', { class: 'resumen-fila' }, h('div', { class: 'dato' + (d.pendientes ? ' mal' : '') }, h('b', null, String(d.pendientes)), h('span', null, 'por aprobar')), h('div', { class: 'dato' }, h('b', null, dinero(d.mes_costo)), h('span', null, 'perdido este mes'))),
        pend.length ? h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Por aprobar'), h('div', { class: 'lista' }, pend.map((m) => fila(m, ctx.esAdmin())))) : null,
        hist.length ? h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Historial'), h('div', { class: 'lista' }, hist.map((m) => fila(m, false)))) : (pend.length ? null : vacio('Sin mermas', 'Cuando algo se rompa o venza, regístralo aquí para que el inventario siga cuadrando.'))));
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }
  btn.addEventListener('click', () => { if (inv) nueva(); });
  llenar(zona, cargando(3)); await cargar();
  return raiz;
}
