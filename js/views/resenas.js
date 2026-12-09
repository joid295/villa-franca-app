/* Clientes · Reseñas — Lo que opinan los huéspedes: se anota la calificación y el comentario, se responde y se decide qué se muestra. */
import { h, llenar, hoja, toast, conBoton, vacio, cargando, errorCaja, hace } from '../ui.js';
import { rpc } from '../api.js';

const estrellas = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
export default async function resenas(ctx) {
  const zona = h('div'), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Reseñas'), h('button', { class: 'btn chico', type: 'button', onClick: () => nueva() }, 'Anotar reseña')), zona);
  let sel = 5;
  function nueva() {
    sel = 5; const nom = h('input', { class: 'entrada', id: 'rs-n', maxlength: '80', autocomplete: 'off' }), com = h('textarea', { class: 'entrada', id: 'rs-c', rows: '4' }), err = h('p', { class: 'err', role: 'alert' }), est = h('div', { class: 'estrellas', role: 'radiogroup', 'aria-label': 'Calificación' });
    const pinta = () => llenar(est, [1, 2, 3, 4, 5].map((n) => h('button', { class: 'btn chico' + (n <= sel ? '' : ' fantasma'), type: 'button', role: 'radio', 'aria-checked': String(n === sel), 'aria-label': n + (n === 1 ? ' estrella' : ' estrellas'), onClick: () => { sel = n; pinta(); } }, '★ ' + n))); pinta();
    hoja({ titulo: 'Anotar reseña', cuerpo: [h('div', { class: 'campo' }, h('label', { for: 'rs-n' }, 'Nombre del huésped'), nom), h('div', { class: 'campo' }, h('span', { class: 'etq' }, 'Calificación'), est), h('div', { class: 'campo' }, h('label', { for: 'rs-c' }, 'Comentario'), com), err],
    pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('resena_registrar', { p: { nombre: nom.value, calificacion: sel, comentario: com.value } }); c(); toast('Reseña guardada', 'ok'); cargar(); } catch (z) { err.textContent = z.message; } }) }, 'Guardar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
  }
  function responder(r) {
    const t = h('textarea', { class: 'entrada', id: 'rs-r', rows: '4' }, r.respuesta || ''), pub = h('input', { type: 'checkbox', id: 'rs-p', checked: !!r.publicada });
    hoja({ titulo: estrellas(r.calificacion) + ' ' + (r.nombre || 'Huésped'), cuerpo: [h('p', null, r.comentario || 'Sin comentario'), h('div', { class: 'campo' }, h('label', { for: 'rs-r' }, 'Tu respuesta'), t), h('label', { class: 'fila fijo', for: 'rs-p' }, pub, h('span', null, ' Mostrarla como reseña destacada'))],
    pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('resena_responder', { p: { id: r.id, respuesta: t.value, publicada: pub.checked } }); c(); toast('Guardado', 'ok'); cargar(); } catch (z) { toast(z.message, 'error'); } }) }, 'Guardar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cerrar')] });
  }
  async function cargar() {
    try {
      const d = await rpc('resena_lista');
      llenar(zona, h('div', { class: 'd-cuerpo' }, d.total ? h('p', { class: 'm' }, 'Promedio ' + Number(d.promedio).toFixed(1) + ' de 5 · ' + d.total + (d.total === 1 ? ' reseña' : ' reseñas')) : null,
        d.lista.length ? h('div', { class: 'lista' }, d.lista.map((r) => h('button', { class: 'fila fila-enlace', type: 'button', onClick: () => responder(r) }, h('div', { class: 'cuerpo' }, h('b', null, estrellas(r.calificacion) + ' ' + (r.nombre || 'Huésped')), h('span', { class: 'm' }, r.comentario || 'Sin comentario'), h('span', { class: 'xs' }, hace(r.fecha) + (r.respuesta ? ' · Respondida' : ''))), r.publicada ? h('span', { class: 'sello ok' }, 'Destacada') : null)))
          : vacio('Aún no hay reseñas', 'Anota las opiniones que te dejen por WhatsApp o en persona.')));
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }
  llenar(zona, cargando(3)); await cargar();
  return raiz;
}
