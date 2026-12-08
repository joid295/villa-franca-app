/* Carta — List / Index para administradores: marcar agotado y editar precios. */
import { h, dinero, vacio, hoja, toast, conBoton } from '../ui.js';
import { rpc } from '../api.js';

export default async function carta(ctx) {
  let datos = (await rpc('carta_obtener')).productos, texto = '';
  const lista = h('div'), raiz = h('main', { class: 'pagina' });
  const nombre = (m) => m.producto + (m.variante ? ' (' + m.variante + ')' : '');
  function pintar() {
    const q = texto.toLowerCase(), v = datos.filter((m) => !q || nombre(m).toLowerCase().includes(q));
    lista.replaceChildren(v.length ? h('div', { class: 'lista' }, v.map((m) => h('div', { class: 'fila' + (m.activo ? '' : ' apagada') },
      h('div', { class: 'cuerpo' }, h('div', { class: 't' }, nombre(m)), h('div', { class: 's' }, m.categoria + ' · ' + dinero(m.precio) + (m.activo ? '' : ' · oculto'))),
      h('button', { class: 'interruptor', type: 'button', role: 'switch', 'aria-checked': String(!m.agotado), 'aria-label': (m.agotado ? 'Marcar disponible ' : 'Marcar agotado ') + nombre(m), onClick: async () => { try { await rpc('menu_agotado', { p: { producto: m.id, agotado: !m.agotado } }); m.agotado = !m.agotado; pintar(); } catch (e) { toast(e.message, 'error'); } } }),
      h('button', { class: 'btn sec chico', type: 'button', onClick: () => editar(m) }, 'Editar')))) : vacio('No hay productos', 'Prueba con otra búsqueda.'));
  }
  function editar(m) {
    let precio = String(m.precio), activo = m.activo; const err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo: nombre(m), cuerpo: [h('div', { class: 'campo' }, h('label', { for: 'ep' }, 'Precio ($)'), h('input', { class: 'entrada', id: 'ep', inputmode: 'decimal', value: precio, onInput: (e) => { precio = e.target.value; } })),
      h('label', { class: 'fila', style: 'padding-left:0' }, h('span', { class: 'cuerpo t' }, 'Visible en el menú'), h('button', { class: 'interruptor', type: 'button', role: 'switch', 'aria-checked': String(activo), 'aria-label': 'Visible en el menú', onClick: (e) => { activo = !activo; e.currentTarget.setAttribute('aria-checked', String(activo)); } })), err],
      pie: (c) => h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { const n = parseFloat(precio.replace(',', '.')); if (!(n >= 0)) { err.textContent = 'Escribe un precio válido.'; return; }
        try { const r = await rpc('producto_guardar', { p: { id: m.id, categoria: m.categoria, producto: m.producto, variante: m.variante, precio: n, activo, destino: m.destino, opciones: m.opciones, notas: m.notas, descripcion: m.descripcion } }); Object.assign(m, { precio: n, activo }); c(); toast('Guardado', 'ok'); pintar(); } catch (x) { err.textContent = x.message; } }) }, 'Guardar cambios') });
  }
  raiz.append(h('header', { class: 'cab' }, h('h1', null, 'Carta')), h('p', { class: 'm' }, 'El interruptor indica si hay disponible hoy.'), h('div', { class: 'busca', style: 'margin:10px 0' }, h('input', { class: 'entrada', type: 'search', 'aria-label': 'Buscar en la carta', placeholder: 'Buscar producto', onInput: (e) => { texto = e.target.value; pintar(); } })), lista);
  pintar(); return raiz;
}
