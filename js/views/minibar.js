/* Hospedaje · Minibar de una alpina: se cuenta lo que queda al salir; lo incluido no se cobra, el resto pasa a la cuenta. */
import { h, llenar, hoja, toast, conBoton, dinero, cargando, errorCaja, vacio } from '../ui.js';
import { rpc } from '../api.js';

/* Al hacer el check-in (o después, antes de contar al salir) se elige qué de Refri y Vitrina se deja en la alpina: no siempre es lo mismo. Lo que sale se descuenta del stock; lo que no se consuma vuelve al contarlo. */
export async function dejarMinibar(ctx, estadia, alpina, nombre, previo, alGuardar) {
  let cat; try { cat = await rpc('minibar_catalogo'); } catch (e) { toast(e.message, 'error'); return; }
  const q = {}; (previo || []).forEach((d) => { q[d.id] = d.cantidad; });
  const err = h('p', { class: 'err', role: 'alert' }), resumen = h('p', { class: 'm' });
  const pinta = () => { const n = Object.values(q).reduce((a, b) => a + b, 0); resumen.textContent = n ? n + (n === 1 ? ' unidad' : ' unidades') + ' en el minibar' : 'Minibar vacío por ahora'; };
  const grupo = (c) => { const l = cat.filter((p) => p.categoria === c); if (!l.length) return null;
    return h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, c === 'Refri' ? 'De la nevera' : 'De la vitrina'), h('div', { class: 'lista' }, l.map((p) => {
      const n = h('b', { class: 'ct-n' }, String(q[p.id] || 0)), mover = (d) => { const max = p.controla_stock ? Math.max(0, Number(p.stock)) : 99; q[p.id] = Math.min(max, Math.max(0, (q[p.id] || 0) + d)); n.textContent = String(q[p.id]); pinta(); };
      return h('div', { class: 'fila mb-fila' }, h('div', { class: 'cuerpo' }, h('b', null, p.producto), h('span', { class: 'm' }, dinero(p.precio) + (p.controla_stock ? ' · hay ' + Number(p.stock) : ''))),
        h('div', { class: 'ct-den mb-den' }, h('button', { type: 'button', class: 'ct-mas', 'aria-label': 'Quitar ' + p.producto, onClick: () => mover(-1) }, '−'), n, h('button', { type: 'button', class: 'ct-mas', 'aria-label': 'Agregar ' + p.producto, onClick: () => mover(1) }, '+'))); }))); };
  pinta();
  hoja({ titulo: 'Minibar de ' + nombre, cuerpo: [h('p', { class: 'm' }, 'Elige lo que dejas hoy en esta alpina. Al salir se cuenta y se cobra lo que consuman.'), grupo('Refri'), grupo('Vitrina'), cat.length ? null : vacio('Sin productos', 'Agrega productos en Refri o Vitrina desde Carta y precios.'), resumen, err],
    pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => {
      try { await rpc('minibar_dejar', { p: { estadia, alpina, lineas: Object.entries(q).filter(([, v]) => v > 0).map(([id, cantidad]) => ({ id, cantidad })) } }); c(); toast('Minibar guardado', 'ok'); alGuardar && alGuardar(); ctx.refrescarResumen && ctx.refrescarResumen(); } catch (x) { err.textContent = x.message; } }) }, 'Guardar minibar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Después')] });
}

export function seccionMinibar(ctx, estadia, alpina, alCobrar, nombreAlpina) {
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
        : h('div', null, h('div', { class: 'fila' }, h('div', { class: 'cuerpo' }, h('b', null, est.dejado.length ? 'Lo que se dejó' : 'Aún no se eligió qué dejar'), h('span', { class: 'm' }, est.dejado.length ? est.dejado.map((d) => d.cantidad + '× ' + d.producto).join(' · ') : 'Elige de Refri y Vitrina lo que queda en esta alpina.')), h('button', { class: 'btn chico' + (est.dejado.length ? ' fantasma' : ''), type: 'button', onClick: () => dejarMinibar(ctx, estadia, alpina, nombreAlpina || alpina, est.dejado, cargar) }, est.dejado.length ? 'Cambiar' : 'Elegir')),
        h('div', { class: 'fila consent' }, h('div', { class: 'cuerpo' }, h('b', null, 'Falta contar el minibar'), h('span', { class: 'm' }, 'Hazlo antes del check-out para cobrar lo consumido.')), h('button', { class: 'btn chico', type: 'button', onClick: () => contar(est) }, 'Contar'))));
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }
  llenar(zona, cargando(1)); cargar();
  return raiz;
}
