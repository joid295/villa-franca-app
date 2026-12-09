/* Clientes · Mensajes — Textos listos para WhatsApp. Se usan desde la ficha de cada cliente; aquí se editan. */
import { h, llenar, hoja, toast, conBoton, vacio, cargando, errorCaja, segmentos, hace } from '../ui.js';
import { rpc } from '../api.js';

const MOMENTOS = ['Antes', 'Durante', 'Después', 'Fecha especial', 'General'];
export default async function mensajes(ctx) {
  const zona = h('div'), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Mensajes'), h('button', { class: 'btn chico', type: 'button', onClick: () => editar(null) }, 'Nuevo mensaje')),
    h('p', { class: 'm' }, 'Escribe {nombre}, {llegada}, {salida}, {anticipo}, {ubicacion} o {enlace_resenas} y se rellenan solos al enviar.'), zona);
  function editar(x) {
    const v = x || { momento: 'General', activa: true }, nom = h('input', { class: 'entrada', id: 'pl-n', value: v.nombre || '', maxlength: '60' }), txt = h('textarea', { class: 'entrada', id: 'pl-t', rows: '6' }, v.texto || ''), err = h('p', { class: 'err', role: 'alert' });
    const mom = h('select', { class: 'entrada', id: 'pl-m' }, MOMENTOS.map((m) => h('option', { value: m, selected: m === v.momento }, m))), act = h('input', { type: 'checkbox', id: 'pl-a', checked: v.activa !== false });
    hoja({ titulo: x ? 'Editar mensaje' : 'Nuevo mensaje', cuerpo: [h('div', { class: 'campo' }, h('label', { for: 'pl-n' }, 'Nombre'), nom), h('div', { class: 'campo' }, h('label', { for: 'pl-m' }, 'Cuándo se usa'), mom), h('div', { class: 'campo' }, h('label', { for: 'pl-t' }, 'Texto'), txt),
      x ? h('label', { class: 'fila fijo', for: 'pl-a' }, act, h('span', null, ' Disponible al escribir a un cliente')) : null, err],
    pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('plantilla_guardar', { p: { id: v.id || '', nombre: nom.value, momento: mom.value, texto: txt.value, activa: act.checked } }); c(); toast('Mensaje guardado', 'ok'); cargar(); } catch (z) { err.textContent = z.message; } }) }, 'Guardar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
  }
  async function cargar() {
    try {
      const d = await rpc('plantilla_lista'), por = {}; d.forEach((p) => { (por[p.momento] = por[p.momento] || []).push(p); });
      let env = []; try { env = await rpc('mensajes_enviados_listar'); } catch (_) { /* sin historial */ }
      llenar(zona, d.length ? h('div', { class: 'd-cuerpo' }, MOMENTOS.filter((m) => por[m]).map((m) => h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, m), h('div', { class: 'lista' }, por[m].map((p) => h('button', { class: 'fila fila-enlace' + (p.activa ? '' : ' anulado'), type: 'button', onClick: () => editar(p) }, h('div', { class: 'cuerpo' }, h('b', null, p.nombre), h('span', { class: 'm' }, p.texto.slice(0, 90) + (p.texto.length > 90 ? '…' : ''))), p.activa ? null : h('span', { class: 'sello' }, 'Apagado'))))))) : vacio('Sin mensajes', 'Crea el primero.'), h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Enviados'), env.length ? h('div', { class: 'lista' }, env.map((m) => h('div', { class: 'fila' }, h('div', { class: 'cuerpo' }, h('b', null, (m.cliente || 'Cliente') + (m.plantilla ? ' · ' + m.plantilla : '')), h('span', { class: 'm' }, m.texto.slice(0, 100) + (m.texto.length > 100 ? '…' : '')), h('span', { class: 'xs' }, (m.por || '') + ' · ' + hace(m.enviado)))))) : vacio('Aún no se ha enviado ninguno', 'Aparecerán aquí al abrir WhatsApp desde un cliente.')));
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }
  llenar(zona, cargando(4)); await cargar();
  return raiz;
}
