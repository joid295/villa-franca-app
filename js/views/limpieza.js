/* Limpieza — estado de cada alpina: ocupada, por limpiar, lista o en mantenimiento. */
import { h, llenar, vacio, cargando, toast, pedirTexto, hoja, conBoton } from '../ui.js';
import { rpc } from '../api.js';

export default async function limpieza(ctx) {
  const zona = h('div'), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Limpieza')), h('p', { class: 'm' }, 'Marca cada alpina cuando esté lista para recibir huéspedes.'), zona);
  const poner = async (a, estado, motivo) => { try { await rpc('alpina_estado', { p: { alpina: a.id, estado, motivo } }); toast(a.nombre + ': ' + estado.toLowerCase(), 'ok'); ctx.refrescarResumen(); await cargar(true); } catch (er) { toast(er.message, 'error'); } };
  /* Lista de lo que debe quedar en la alpina: se marca cada cosa; lo que falta se reporta al equipo de hospedaje. El check-out revisa esta misma lista. */
  async function lista(a) {
    let items; try { items = await rpc('limpieza_items', { p_alpina: a.id }); } catch (er) { toast(er.message, 'error'); return; }
    if (!items.length) { poner(a, 'Disponible'); return; }
    const ok = new Set(), resumen = h('p', { class: 'mb-resumen' }), todo = h('button', { class: 'btn fantasma chico', type: 'button' }, 'Marcar todo');
    const pinta = () => { const f = items.length - ok.size; resumen.textContent = f ? 'Faltan por marcar: ' + f : 'Todo está en su lugar'; resumen.classList.toggle('falta', f > 0); };
    const cats = [...new Set(items.map((i) => i.categoria))], filas = {};
    const grupos = cats.map((c) => h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, c), h('div', { class: 'lista' }, items.filter((i) => i.categoria === c).map((i) => {
      const b = h('button', { type: 'button', class: 'fila fila-enlace chk', 'aria-pressed': 'false', onClick: () => { ok.has(i.id) ? ok.delete(i.id) : ok.add(i.id); b.setAttribute('aria-pressed', String(ok.has(i.id))); pinta(); } }, h('i', { class: 'chk-caja', 'aria-hidden': 'true' }), h('div', { class: 'cuerpo' }, h('b', null, i.item), h('span', { class: 'm' }, 'Dejar ' + i.cantidad)));
      filas[i.id] = b; return b; }))));
    todo.onclick = () => { items.forEach((i) => { ok.add(i.id); filas[i.id].setAttribute('aria-pressed', 'true'); }); pinta(); };
    pinta();
    hoja({ titulo: a.nombre + ' · lista de limpieza', cuerpo: [h('p', { class: 'm' }, 'Marca lo que dejaste en su lugar. Lo que no marques se avisa a hospedaje como faltante.'), todo, grupos, resumen],
      pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { const r = await rpc('limpieza_confirmar', { p: { alpina: a.id, dejados: [...ok] } }); c(); toast(r.faltan.length ? a.nombre + ' lista · faltan ' + r.faltan.length : a.nombre + ' lista', 'ok'); ctx.refrescarResumen(); await cargar(true); } catch (er) { toast(er.message, 'error'); } }) }, 'Confirmar alpina lista'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
  }
  function tarjeta(a) {
    const clase = { Ocupada: 'ok', Limpieza: 'farol', Mantenimiento: 'error', Disponible: 'ok' }[a.estado] || '';
    const acciones = a.estado === 'Limpieza' ? [h('button', { class: 'btn chico', type: 'button', onClick: () => lista(a) }, 'Revisar y dejar lista')]
      : a.estado === 'Disponible' ? [h('button', { class: 'btn fantasma chico', type: 'button', onClick: () => poner(a, 'Limpieza') }, 'Pasar a limpieza'), h('button', { class: 'btn fantasma chico', type: 'button', onClick: async () => { const m = await pedirTexto({ titulo: 'Mantenimiento de ' + a.nombre, etiqueta: 'Qué hay que arreglar', rapidas: ['Plomería', 'Electricidad', 'Jacuzzi'], ok: 'Marcar en mantenimiento' }); if (m) poner(a, 'Mantenimiento', m); } }, 'Mantenimiento')]
      : a.estado === 'Mantenimiento' ? [h('button', { class: 'btn chico', type: 'button', onClick: () => poner(a, 'Disponible') }, 'Volver a disponible')] : [h('span', { class: 'xs' }, 'Se libera con el check-out')];
    return h('div', { class: 'fila fila-limpia' }, h('div', { class: 'cuerpo' }, h('b', null, a.nombre), h('span', { class: 'm' }, a.tipo + ' · hasta ' + a.capacidad + (a.motivo ? ' · ' + a.motivo : ''))), h('span', { class: 'etiqueta ' + clase }, a.estado === 'Limpieza' ? 'Por limpiar' : a.estado), h('div', { class: 'acc-limpia' }, acciones));
  }
  async function cargar(silencio) { if (!silencio) zona.replaceChildren(cargando(2)); const d = await rpc('alpinas_lista'); llenar(zona, d.length ? h('div', { class: 'lista' }, d.map(tarjeta)) : vacio('No hay alpinas registradas', 'Agrégalas desde la administración.')); }
  await cargar(); ctx.cada(20000, () => cargar(true).catch(() => {}));
  return raiz;
}
