/* Hospedaje · Minibar de una alpina: se cuenta lo que queda al salir; lo incluido no se cobra, el resto pasa a la cuenta. */
import { h, llenar, hoja, toast, conBoton, dinero, cargando, errorCaja } from '../ui.js';
import { rpc } from '../api.js';

export function seccionMinibar(ctx, estadia, alpina, alCobrar) {
  const zona = h('div'), raiz = h('section', { class: 'seccion' }, h('h2', null, 'Minibar'), zona);
  function contar(est) {
    const q = {}; est.lineas.forEach((l) => { q[l.id] = l.dejadas; });
    const total = h('b', { class: 'mb-total' }), err = h('p', { class: 'err', role: 'alert' });
    const filas = est.lineas.map((l) => { const n = h('b', { class: 'ct-n' }, String(l.dejadas)); const mover = (d) => { q[l.id] = Math.min(l.dejadas, Math.max(0, q[l.id] + d)); n.textContent = String(q[l.id]); calc(); };
      return h('div', { class: 'fila mb-fila' }, h('div', { class: 'cuerpo' }, h('b', null, l.producto), h('span', { class: 'm' }, 'Se dejaron ' + l.dejadas + (l.incluidas ? ' · ' + l.incluidas + ' incluida' + (l.incluidas > 1 ? 's' : '') : '') + ' · ' + dinero(l.precio) + ' c/u')),
        h('div', { class: 'ct-den mb-den' }, h('button', { type: 'button', class: 'ct-mas', 'aria-label': 'Quedan menos de ' + l.producto, onClick: () => mover(-1) }, '−'), n, h('button', { type: 'button', class: 'ct-mas', 'aria-label': 'Quedan más de ' + l.producto, onClick: () => mover(1) }, '+'))); });
    function calc() { const t = est.lineas.reduce((s, l) => s + Math.max(0, (l.dejadas - q[l.id]) - l.incluidas) * l.precio, 0); total.textContent = t > 0 ? 'Se cobra ' + dinero(t) : 'Todo incluido, no se cobra'; }
    calc();
    hoja({ titulo: 'Contar el minibar', cuerpo: [h('p', { class: 'm' }, '¿Cuántas unidades quedan en la alpina?'), h('div', { class: 'lista' }, filas), h('p', { class: 'mb-resumen' }, total), err],
      pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => {
        try { const r = await rpc('minibar_registrar', { p: { estadia, alpina, lineas: est.lineas.map((l) => ({ id: l.id, quedan: q[l.id] })) } }); c(); toast(r.cobrado > 0 ? 'Minibar registrado · ' + dinero(r.cobrado) + ' a la cuenta' : 'Minibar registrado', 'ok'); cargar(); alCobrar && alCobrar(); } catch (x) { err.textContent = x.message; }
      }) }, 'Registrar minibar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
  }
  async function cargar() {
    try {
      const est = await rpc('minibar_estado', { p_estadia: estadia, p_alpina: alpina });
      llenar(zona, est.registrado ? h('div', { class: 'lista' }, est.consumos.map((c) => h('div', { class: 'fila' }, h('div', { class: 'cuerpo' }, h('b', null, c.producto), h('span', { class: 'm' }, c.consumidas === 0 ? 'No se consumió' : c.consumidas + ' consumida' + (c.consumidas > 1 ? 's' : '') + (c.incluidas ? ' · ' + c.incluidas + ' incluida' + (c.incluidas > 1 ? 's' : '') : ''))), h('span', { class: 'sello ' + (c.cobradas ? 'aviso' : 'ok') }, c.cobradas ? dinero(c.cobradas * c.precio) : 'Sin cobro'))))
        : h('div', { class: 'fila consent' }, h('div', { class: 'cuerpo' }, h('b', null, 'Falta contar el minibar'), h('span', { class: 'm' }, 'Hazlo antes del check-out para cobrar lo consumido.')), h('button', { class: 'btn chico', type: 'button', onClick: () => contar(est) }, 'Contar')));
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }
  llenar(zona, cargando(1)); cargar();
  return raiz;
}
