/* Limpieza — estado de cada alpina: ocupada, por limpiar, lista o en mantenimiento. */
import { h, llenar, vacio, cargando, toast, pedirTexto } from '../ui.js';
import { rpc } from '../api.js';

export default async function limpieza(ctx) {
  const zona = h('div'), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Limpieza')), h('p', { class: 'm' }, 'Marca cada alpina cuando esté lista para recibir huéspedes.'), zona);
  const poner = async (a, estado, motivo) => { try { await rpc('alpina_estado', { p: { alpina: a.id, estado, motivo } }); toast(a.nombre + ': ' + estado.toLowerCase(), 'ok'); ctx.refrescarResumen(); await cargar(true); } catch (er) { toast(er.message, 'error'); } };
  function tarjeta(a) {
    const clase = { Ocupada: 'ok', Limpieza: 'farol', Mantenimiento: 'error', Disponible: 'ok' }[a.estado] || '';
    const acciones = a.estado === 'Limpieza' ? [h('button', { class: 'btn chico', type: 'button', onClick: () => poner(a, 'Disponible') }, 'Ya está lista')]
      : a.estado === 'Disponible' ? [h('button', { class: 'btn fantasma chico', type: 'button', onClick: () => poner(a, 'Limpieza') }, 'Pasar a limpieza'), h('button', { class: 'btn fantasma chico', type: 'button', onClick: async () => { const m = await pedirTexto({ titulo: 'Mantenimiento de ' + a.nombre, etiqueta: 'Qué hay que arreglar', rapidas: ['Plomería', 'Electricidad', 'Jacuzzi'], ok: 'Marcar en mantenimiento' }); if (m) poner(a, 'Mantenimiento', m); } }, 'Mantenimiento')]
      : a.estado === 'Mantenimiento' ? [h('button', { class: 'btn chico', type: 'button', onClick: () => poner(a, 'Disponible') }, 'Volver a disponible')] : [h('span', { class: 'm' }, 'Hay huéspedes. Se libera con el check-out.')];
    return h('article', { class: 'tarjeta limpieza-' + a.estado.toLowerCase() }, h('div', { class: 'cab-tarjeta' }, h('h2', null, a.nombre), h('span', { class: 'etiqueta ' + clase }, a.estado === 'Limpieza' ? 'Por limpiar' : a.estado)),
      h('p', { class: 'm' }, a.tipo + ' · hasta ' + a.capacidad + ' personas' + (a.motivo ? ' · ' + a.motivo : '')), h('div', { class: 'acciones-estadia' }, acciones));
  }
  async function cargar(silencio) { if (!silencio) zona.replaceChildren(cargando(2)); const d = await rpc('alpinas_lista'); llenar(zona, d.length ? h('div', { class: 'rejilla' }, d.map(tarjeta)) : vacio('No hay alpinas registradas', 'Agrégalas desde la administración.')); }
  await cargar(); ctx.cada(20000, () => cargar(true).catch(() => {}));
  return raiz;
}
