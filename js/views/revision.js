/* Hospedaje · Revisión de salida y faltantes — Antes del check-out se cuenta lo que debe haber en la alpina (llaves, controles, menaje).
   Lo que falta queda como "faltante": el gerente decide si se cobra a la cuenta, se perdona o lo absorbe la finca. */
import { h, llenar, hoja, toast, conBoton, dinero, vacio, cargando, errorCaja, hace, pedirTexto, confirmar } from '../ui.js';
import { rpc } from '../api.js';
import { num } from './dinero_comun.js';

export async function revisarSalida(ctx, estadia, alpina, nombre, alTerminar) {
  let est; try { est = await rpc('revision_salida_estado', { p_estadia: estadia, p_alpina: alpina }); } catch (e) { toast(e.message, 'error'); return; }
  if (est.revisada) { toast(nombre + ' ya se revisó', 'ok'); return; }
  const q = {}, nota = {}; est.items.forEach((i) => { q[i.id] = i.esperada; });
  const resumen = h('p', { class: 'mb-resumen' }), err = h('p', { class: 'err', role: 'alert' });
  const pinta = () => { const f = est.items.filter((i) => q[i.id] < i.esperada).length; resumen.textContent = f ? f + (f === 1 ? ' cosa falta' : ' cosas faltan') : 'Todo está completo'; };
  const cats = [...new Set(est.items.map((i) => i.categoria))];
  const grupos = cats.map((c) => h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, c), h('div', { class: 'lista' }, est.items.filter((i) => i.categoria === c).map((i) => {
    const n = h('b', { class: 'ct-n' }, String(q[i.id])), fila = h('div', { class: 'fila mb-fila' });
    const mover = (d) => { q[i.id] = Math.min(i.esperada, Math.max(0, q[i.id] + d)); n.textContent = String(q[i.id]); fila.classList.toggle('falta', q[i.id] < i.esperada); pinta(); };
    fila.append(h('div', { class: 'cuerpo' }, h('b', null, i.item), h('span', { class: 'm' }, 'Debe haber ' + i.esperada)),
      h('div', { class: 'ct-den mb-den' }, h('button', { type: 'button', class: 'ct-mas', 'aria-label': 'Hay menos de ' + i.item, onClick: () => mover(-1) }, '−'), n, h('button', { type: 'button', class: 'ct-mas', 'aria-label': 'Hay más de ' + i.item, onClick: () => mover(1) }, '+')));
    return fila; }))));
  pinta();
  hoja({ titulo: 'Revisar ' + nombre, cuerpo: [h('p', { class: 'm' }, 'Cuenta lo que hay. Todo parte completo: toca − solo en lo que falte.'), grupos, resumen, err],
    pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => {
      try { const r = await rpc('revision_salida_guardar', { p: { estadia, alpina, items: est.items.map((i) => ({ id: i.id, encontrada: q[i.id], nota: nota[i.id] || '' })) } }); c(); toast(r.faltaron ? 'Revisión guardada · ' + r.faltaron + (r.faltaron === 1 ? ' faltante' : ' faltantes') : 'Revisión guardada · todo completo', r.faltaron ? 'aviso' : 'ok'); alTerminar && alTerminar(r); } catch (x) { err.textContent = x.message; } }) }, 'Guardar revisión'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
}

/* Antes de un check-out: si falta revisar alguna alpina, se ofrece hacerlo. Devuelve true si se puede seguir con la salida. */
export function revisionAntesDeSalir(ctx, estadia) {
  return new Promise(async (res) => {
    let pend; try { pend = await rpc('revision_pendientes', { p_estadia: estadia }); } catch (e) { return res(true); }
    if (!pend.length) return res(true);
    let listo = false; const fin = (v) => { if (!listo) { listo = true; res(v); } };
    hoja({ titulo: 'Falta revisar la alpina', cuerpo: h('p', null, 'No se ha revisado ' + pend.map((a) => a.nombre).join(' ni ') + '. Contar llaves, controles y menaje antes de salir evita perder cosas sin darte cuenta.'),
      pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: () => { fin(false); c(); revisarSalida(ctx, estadia, pend[0].id, pend[0].nombre, null); } }, 'Revisar ahora'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => { fin(true); c(); } }, 'Salir sin revisar')], alCerrar: () => fin(false) });
  });
}

export function seccionRevision(ctx, estadia, alpina, nombre) {
  const zona = h('div'), raiz = h('section', { class: 'seccion' }, h('h2', null, 'Revisión de salida'), zona);
  async function cargar() {
    try {
      const est = await rpc('revision_salida_estado', { p_estadia: estadia, p_alpina: alpina });
      llenar(zona, h('div', { class: 'fila' }, h('div', { class: 'cuerpo' }, h('b', null, est.revisada ? (est.faltaron ? 'Revisada · ' + est.faltaron + (est.faltaron === 1 ? ' faltante' : ' faltantes') : 'Revisada · todo completo') : 'Falta revisar'), h('span', { class: 'm' }, est.revisada ? 'Los faltantes están en Hospedaje → Faltantes.' : 'Cuenta llaves, controles y menaje antes del check-out.')),
        est.revisada ? null : h('button', { class: 'btn chico', type: 'button', onClick: () => revisarSalida(ctx, estadia, alpina, nombre, cargar) }, 'Revisar')));
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }
  llenar(zona, cargando(1)); cargar(); return raiz;
}

/* Vista: Hospedaje → Faltantes */
export default async function faltantes(ctx) {
  const zona = h('div'), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Faltantes'), h('button', { class: 'btn chico fantasma', type: 'button', onClick: () => precios() }, 'Precios')), zona);
  let d = null;
  function precios() {
    if (!d || !d.puede_decidir) { toast('Solo el gerente cambia los precios de reposición', 'error'); return; }
    const ins = d.precios.map((p) => h('input', { class: 'entrada', id: 'rp-' + p.item, inputmode: 'decimal', value: p.precio ?? '', 'aria-label': p.item }));
    hoja({ titulo: 'Precio de reposición', cuerpo: [h('p', { class: 'm' }, 'Lo que cuesta reponer cada cosa. Se propone al registrar un faltante (puedes cambiarlo al cobrar).'), d.precios.map((p, i) => h('div', { class: 'campo' }, h('label', { for: 'rp-' + p.item }, p.item + ' · ' + p.categoria), ins[i]))],
      pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('reposicion_precios_guardar', { p: { items: d.precios.map((p, i) => ({ item: p.item, precio: ins[i].value === '' ? '' : String(num(ins[i].value)) })) } }); c(); toast('Precios guardados', 'ok'); cargar(); } catch (x) { toast(x.message, 'error'); } }) }, 'Guardar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
  }
  async function cobrar(f) {
    const m = h('input', { class: 'entrada', id: 'fc-m', inputmode: 'decimal', value: f.monto > 0 ? f.monto : '' }), err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo: 'Cobrar ' + f.cantidad + '× ' + f.item, cuerpo: [h('p', { class: 'm' }, f.alpina + '. Se suma a la cuenta del huésped antes del check-out.'), h('div', { class: 'campo' }, h('label', { for: 'fc-m' }, 'Monto a cobrar'), m, err)],
      pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('falta_decidir', { p: { id: f.id, decision: 'Cobrar', monto: num(m.value) } }); c(); toast('Cobro agregado a la cuenta', 'ok'); ctx.refrescarResumen(); cargar(); } catch (x) { err.textContent = x.message; } }) }, 'Agregar a la cuenta'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
  }
  async function cerrar(f, decision) {
    const m = await pedirTexto({ titulo: (decision === 'Perdonar' ? 'Perdonar ' : 'Absorber ') + f.cantidad + '× ' + f.item, etiqueta: 'Motivo', rapidas: decision === 'Perdonar' ? ['Cliente frecuente', 'Cortesía de la casa'] : ['Se dañó por uso normal', 'Se encontró después'], ok: decision });
    if (!m) return; try { await rpc('falta_decidir', { p: { id: f.id, decision, motivo: m } }); toast('Listo', 'ok'); cargar(); } catch (x) { toast(x.message, 'error'); }
  }
  const SELLO = { Pendiente: 'aviso', Cobrado: 'ok', Perdonado: '', Absorbido: '' };
  async function cargar() {
    try {
      d = await rpc('faltantes_listar'); const pe = d.lista.filter((f) => f.estado === 'Pendiente'), re = d.lista.filter((f) => f.estado !== 'Pendiente');
      const fila = (f) => h('div', { class: 'fila fijo' + (f.estado === 'Pendiente' ? '' : ' anulado') }, h('div', { class: 'cuerpo' }, h('b', null, f.cantidad + '× ' + f.item), h('span', { class: 'm' }, f.alpina + ' · ' + hace(f.fecha) + (f.monto > 0 ? ' · ' + dinero(f.monto) : '') + (f.motivo ? ' · ' + f.motivo : ''))), h('span', { class: 'sello ' + SELLO[f.estado] }, f.estado),
        f.estado === 'Pendiente' ? h('div', { class: 'fijo-acc' }, f.en_casa ? h('button', { class: 'btn chico', type: 'button', onClick: () => cobrar(f) }, 'Cobrar') : null, d.puede_decidir ? [h('button', { class: 'btn chico fantasma', type: 'button', onClick: () => cerrar(f, 'Perdonar') }, 'Perdonar'), h('button', { class: 'btn chico fantasma', type: 'button', onClick: () => cerrar(f, 'Absorber') }, 'Absorber')] : null) : null);
      llenar(zona, h('div', { class: 'd-cuerpo' }, pe.length ? h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Por resolver'), h('div', { class: 'lista' }, pe.map(fila))) : vacio('Sin faltantes por resolver', 'Cuando una revisión de salida encuentre algo que falta, aparecerá aquí.'),
        re.length ? h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Resueltos'), h('div', { class: 'lista' }, re.map(fila))) : null));
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }
  llenar(zona, cargando(3)); await cargar();
  return raiz;
}
