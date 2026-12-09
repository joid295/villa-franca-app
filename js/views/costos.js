/* Inventario · Costos — Cuánto cuesta y cuánto deja cada producto de la carta. El costo se actualiza solo con las compras de vitrina y refri; el de platos se escribe a mano. */
import { h, llenar, hoja, toast, conBoton, dinero, vacio, cargando, errorCaja } from '../ui.js';
import { rpc } from '../api.js';
import { num } from './dinero_comun.js';

const tono = (m) => (m === null || m === undefined ? '' : m >= 65 ? 'ok' : m >= 40 ? 'aviso' : 'mal');
export default async function costos(ctx) {
  const zona = h('div'), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Costos de la carta')), h('p', { class: 'm' }, 'Margen = lo que queda de cada venta después del costo. Verde desde 65 %, ámbar entre 40 y 65 %, rojo bajo 40 %.'), zona);
  function editar(p) {
    const c = h('input', { class: 'entrada', id: 'co-c', inputmode: 'decimal', value: p.costo > 0 ? p.costo : '' }), err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo: p.nombre, cuerpo: [h('p', { class: 'm' }, 'Precio de venta ' + dinero(p.precio) + '. Suma lo que cuesta preparar una porción (ingredientes, gas, empaque).'), h('div', { class: 'campo' }, h('label', { for: 'co-c' }, 'Costo por unidad'), c, err)],
      pie: (x) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { const v = num(c.value); if (!(v >= 0)) { err.textContent = 'Escribe un costo válido.'; return; }
        try { await rpc('menu_costo_guardar', { p: { id: p.id, costo: v } }); x(); toast('Costo guardado', 'ok'); cargar(); } catch (z) { err.textContent = z.message; } }) }, 'Guardar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => x() }, 'Cancelar')] });
  }
  async function cargar() {
    try {
      const d = await rpc('costos_menu'), sin = d.filter((p) => !(p.costo > 0)).length, por = {}; d.forEach((p) => { (por[p.categoria] = por[p.categoria] || []).push(p); });
      llenar(zona, h('div', { class: 'd-cuerpo' }, sin ? h('p', { class: 'm' }, sin + (sin === 1 ? ' producto sin costo' : ' productos sin costo') + ': tócalos para completarlos.') : null,
        Object.entries(por).map(([c, l]) => h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, c), h('div', { class: 'lista' }, l.map((p) => h('button', { class: 'fila fila-enlace', type: 'button', onClick: () => editar(p) },
          h('div', { class: 'cuerpo' }, h('b', null, p.nombre), h('span', { class: 'm' }, 'Precio ' + dinero(p.precio) + ' · Costo ' + (p.costo > 0 ? dinero(p.costo) : 'sin definir'))),
          p.margen !== null ? h('span', { class: 'sello ' + tono(p.margen) }, p.margen + ' %') : h('span', { class: 'xs' }, 'Definir')))))),
        d.length ? null : vacio('Carta vacía', 'Aún no hay productos con precio.')));
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }
  llenar(zona, cargando(4)); await cargar();
  return raiz;
}
