/* Operación · Objetos — Lo que los huéspedes olvidan. Se anota dónde se encontró y a quién se entrega, para no perder el rastro. */
import { h, llenar, hoja, toast, conBoton, vacio, cargando, errorCaja, hace, pedirTexto } from '../ui.js';
import { rpc } from '../api.js';

const SELLO = { Guardado: 'aviso', Entregado: 'ok', Desechado: '' };
export default async function objetos(ctx) {
  const zona = h('div'), btn = h('button', { class: 'btn chico', type: 'button' }, 'Registrar objeto'), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Objetos olvidados'), btn), zona);
  let d = null;
  function nuevo() {
    const des = h('input', { class: 'entrada', id: 'ob-d', maxlength: '120', autocomplete: 'off' }), lug = h('input', { class: 'entrada', id: 'ob-l', maxlength: '60', autocomplete: 'off' }), cli = h('input', { class: 'entrada', id: 'ob-c', maxlength: '60', autocomplete: 'off' }), tel = h('input', { class: 'entrada', id: 'ob-t', inputmode: 'tel', maxlength: '30' }),
      alp = h('select', { class: 'entrada', id: 'ob-a' }, h('option', { value: '' }, 'No sé / otra zona'), d.alpinas.map((a) => h('option', { value: a.id }, a.nombre))), err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo: 'Registrar objeto', cuerpo: [h('div', { class: 'campo' }, h('label', { for: 'ob-d' }, 'Qué es'), des), h('div', { class: 'campo' }, h('label', { for: 'ob-a' }, 'Alpina donde se encontró'), alp), h('div', { class: 'campo' }, h('label', { for: 'ob-l' }, 'Lugar exacto (opcional)'), lug),
      h('div', { class: 'fila-2' }, h('div', { class: 'campo' }, h('label', { for: 'ob-c' }, 'De quién es (si se sabe)'), cli), h('div', { class: 'campo' }, h('label', { for: 'ob-t' }, 'Teléfono'), tel)), err],
    pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('objeto_registrar', { p: { descripcion: des.value, alpina: alp.value, lugar: lug.value, cliente: cli.value, telefono: tel.value } }); c(); toast('Objeto guardado', 'ok'); ctx.refrescarResumen(); cargar(); } catch (x) { err.textContent = x.message; } }) }, 'Guardar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
  }
  async function entregar(o) {
    const a = await pedirTexto({ titulo: 'Entregar ' + o.descripcion, etiqueta: 'A quién se entregó', ok: 'Marcar entregado' }); if (!a) return;
    try { await rpc('objeto_cerrar', { p: { id: o.id, estado: 'Entregado', entregado_a: a } }); toast('Entregado', 'ok'); ctx.refrescarResumen(); cargar(); } catch (x) { toast(x.message, 'error'); }
  }
  async function desechar(o) {
    const n = await pedirTexto({ titulo: 'Desechar ' + o.descripcion, etiqueta: 'Motivo', rapidas: ['Nadie lo reclamó', 'En mal estado'], ok: 'Desechar' }); if (!n) return;
    try { await rpc('objeto_cerrar', { p: { id: o.id, estado: 'Desechado', nota: n } }); toast('Marcado como desechado', 'ok'); ctx.refrescarResumen(); cargar(); } catch (x) { toast(x.message, 'error'); }
  }
  async function cargar() {
    try {
      d = await rpc('objetos_listar'); const g = d.lista.filter((o) => o.estado === 'Guardado'), c = d.lista.filter((o) => o.estado !== 'Guardado');
      const fila = (o) => h('div', { class: 'fila fijo' + (o.estado === 'Desechado' ? ' anulado' : '') }, h('div', { class: 'cuerpo' }, h('b', null, o.descripcion), h('span', { class: 'm' }, [o.alpina, o.lugar, o.cliente ? 'De ' + o.cliente : null, o.telefono].filter(Boolean).join(' · ') || 'Sin lugar anotado'), h('span', { class: 'xs' }, (o.por ? o.por + ' · ' : '') + hace(o.creado) + (o.entregado_a ? ' · Entregado a ' + o.entregado_a : ''))),
        h('span', { class: 'sello ' + SELLO[o.estado] }, o.estado), o.estado === 'Guardado' && d.puede_cerrar ? h('div', { class: 'fijo-acc' }, h('button', { class: 'btn chico', type: 'button', onClick: () => entregar(o) }, 'Entregar'), h('button', { class: 'btn chico fantasma', type: 'button', onClick: () => desechar(o) }, 'Desechar')) : null);
      llenar(zona, h('div', { class: 'd-cuerpo' }, g.length ? h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Guardados'), h('div', { class: 'lista' }, g.map(fila))) : vacio('Nada guardado', 'Cuando limpieza o un mesero encuentre algo que un huésped olvidó, regístralo aquí.', h('button', { class: 'btn', type: 'button', onClick: nuevo }, 'Registrar objeto')),
        c.length ? h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Cerrados'), h('div', { class: 'lista' }, c.map(fila))) : null));
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }
  btn.addEventListener('click', () => { if (d) nuevo(); }); llenar(zona, cargando(3)); await cargar();
  return raiz;
}
