/* Operación · Turno — Rutina de apertura y cierre del día y las novedades que se pasan de un turno al siguiente. */
import { h, llenar, hoja, toast, conBoton, vacio, cargando, errorCaja, interruptor, hace, pedirTexto } from '../ui.js';
import { rpc } from '../api.js';

export default async function turno(ctx) {
  const zona = h('div'), bE = h('button', { class: 'btn chico fantasma', type: 'button' }, 'Editar tareas'), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Turno'), bE), zona);
  let d = null; const hoy = new Date().getHours(), primero = hoy >= 16 ? 'Cierre' : 'Apertura';
  const hora = (iso) => new Date(iso).toLocaleTimeString('es-EC', { timeZone: 'America/Guayaquil', hour: '2-digit', minute: '2-digit' });

  async function marcar(i) { try { await rpc('rutina_marcar', { p: { item: i.id, hecho: !i.hecho } }); ctx.refrescarResumen(); await cargar(); } catch (x) { toast(x.message, 'error'); } }
  function editar() {
    const cuerpo = h('div'), pintar = () => llenar(cuerpo, ['Apertura', 'Cierre'].map((m) => h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, m), h('div', { class: 'lista' }, d.items.filter((i) => i.momento === m).map((i) => h('div', { class: 'fila fijo' + (i.activo ? '' : ' anulado') }, h('div', { class: 'cuerpo' }, h('b', null, i.texto)),
      h('div', { class: 'fijo-acc' }, h('button', { class: 'btn chico fantasma', type: 'button', onClick: async () => { const t = await pedirTexto({ titulo: 'Editar tarea', etiqueta: 'Tarea', ok: 'Guardar' }); if (!t) return; try { await rpc('rutina_item_guardar', { p: { id: i.id, texto: t } }); await cargar(); pintar(); } catch (x) { toast(x.message, 'error'); } } }, 'Cambiar texto'),
        interruptor({ activo: i.activo, etiqueta: (i.activo ? 'Pausar ' : 'Activar ') + i.texto, alCambiar: async (v) => { await rpc('rutina_item_guardar', { p: { id: i.id, texto: i.texto, activo: v } }); await cargar(); } }))))),
      h('button', { class: 'btn chico fantasma', type: 'button', style: 'margin-top:8px', onClick: async () => { const t = await pedirTexto({ titulo: 'Nueva tarea de ' + m.toLowerCase(), etiqueta: 'Tarea', ok: 'Agregar' }); if (!t) return; try { await rpc('rutina_item_guardar', { p: { momento: m, texto: t } }); await cargar(); pintar(); } catch (x) { toast(x.message, 'error'); } } }, 'Agregar tarea'))));
    pintar(); hoja({ titulo: 'Tareas del turno', cuerpo: [cuerpo], pie: (c) => h('button', { class: 'btn bloque', type: 'button', onClick: () => c() }, 'Listo') });
  }
  function bloque(m) {
    const l = d.items.filter((i) => i.momento === m && i.activo), n = l.filter((i) => i.hecho).length;
    return h('section', { class: 'grupo-d' }, h('div', { class: 'divisor' }, h('h2', null, m === 'Apertura' ? 'Apertura' : 'Cierre'), h('span', { class: 'sello ' + (n === l.length && l.length ? 'ok' : 'aviso') }, n + '/' + l.length)),
      l.length ? h('div', { class: 'lista' }, l.map((i) => h('button', { class: 'fila fila-enlace chequeo' + (i.hecho ? ' hecho' : ''), type: 'button', 'aria-pressed': String(i.hecho), onClick: () => marcar(i) },
        h('span', { class: 'caja-check', 'aria-hidden': 'true' }, i.hecho ? '✓' : ''), h('div', { class: 'cuerpo' }, h('b', null, i.texto), i.hecho ? h('span', { class: 'xs' }, (i.por || '') + ' · ' + hora(i.hora)) : null)))) : vacio('Sin tareas', 'Agrega las tareas de ' + m.toLowerCase() + '.'));
  }
  function novedad() {
    const t = h('textarea', { class: 'entrada', id: 'nv-t', rows: '3', maxlength: '300' }), im = h('input', { type: 'checkbox', id: 'nv-i' }), err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo: 'Nueva novedad', cuerpo: [h('div', { class: 'campo' }, h('label', { for: 'nv-t' }, 'Qué debe saber el siguiente turno'), t), h('label', { class: 'check', for: 'nv-i' }, im, ' Es importante'), err],
      pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('novedad_agregar', { p: { texto: t.value, importante: im.checked } }); c(); toast('Novedad publicada', 'ok'); cargar(); } catch (x) { err.textContent = x.message; } }) }, 'Publicar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
  }
  async function cargar() {
    try {
      d = await rpc('turno_hoy'); bE.hidden = !ctx.esAdmin() && !ctx.puede('resolver_mantenimiento');
      const orden = primero === 'Apertura' ? ['Apertura', 'Cierre'] : ['Cierre', 'Apertura'];
      llenar(zona, h('div', { class: 'd-cuerpo' }, orden.map(bloque),
        h('section', { class: 'grupo-d' }, h('div', { class: 'divisor' }, h('h2', null, 'Novedades'), h('button', { class: 'btn chico', type: 'button', onClick: novedad }, 'Agregar')),
          d.novedades.length ? h('div', { class: 'lista' }, d.novedades.map((n) => h('div', { class: 'fila' }, h('div', { class: 'cuerpo' }, h('b', null, n.texto), h('span', { class: 'm' }, (n.autor || '') + ' · ' + hace(n.creado))), n.importante ? h('span', { class: 'sello mal' }, 'Importante') : null)))
            : h('p', { class: 'm' }, 'Sin novedades. Anota aquí lo que el siguiente turno deba saber.'))));
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }
  bE.addEventListener('click', editar); llenar(zona, cargando(3)); await cargar();
  return raiz;
}
