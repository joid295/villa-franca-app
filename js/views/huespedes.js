/* Hospedaje · Huéspedes de una estadía: quién duerme en la alpina, su documento y sus alergias, y el consentimiento de datos. */
import { h, llenar, hoja, toast, conBoton, confirmar, interruptor, cargando, errorCaja } from '../ui.js';
import { rpc } from '../api.js';

export function seccionHuespedes(ctx, estadia, alpina, titular) {
  const zona = h('div', { class: 'huespedes' }), raiz = h('section', { class: 'seccion' }, h('h2', null, 'Huéspedes'), zona);
  let est = null;
  function editar(g) {
    const n = h('input', { class: 'entrada', id: 'hu-n', autocomplete: 'off', maxlength: '80', value: g ? g.nombre : '' }), ed = h('input', { class: 'entrada', id: 'hu-e', inputmode: 'numeric', maxlength: '3', value: g && g.edad != null ? g.edad : '' }),
      doc = h('input', { class: 'entrada', id: 'hu-d', autocomplete: 'off', maxlength: '20', inputmode: 'numeric', value: g ? g.documento || '' : '' }), al = h('input', { class: 'entrada', id: 'hu-a', autocomplete: 'off', maxlength: '160', value: g ? g.alergias || '' : '', placeholder: 'Si no tiene, déjalo vacío' }), err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo: g ? 'Editar huésped' : 'Agregar huésped', cuerpo: [h('div', { class: 'campo' }, h('label', { for: 'hu-n' }, 'Nombre completo'), n), h('div', { class: 'campo' }, h('label', { for: 'hu-e' }, 'Edad'), ed), h('div', { class: 'campo' }, h('label', { for: 'hu-d' }, 'Cédula o pasaporte'), doc), h('div', { class: 'campo' }, h('label', { for: 'hu-a' }, 'Alergias o cuidados'), al, err)],
      pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => {
        if (n.value.trim().length < 3) { err.textContent = 'Escribe el nombre completo.'; n.focus(); return; }
        try { await rpc('huespedes_guardar', { p: { id: g ? g.id : null, estadia, alpina, nombre: n.value.trim(), edad: ed.value.trim(), documento: doc.value, alergias: al.value, titular: g ? g.titular : !est.huespedes.length } }); c(); cargar(); } catch (x) { err.textContent = x.message; }
      }) }, 'Guardar'), g && !g.titular ? h('button', { class: 'btn bloque peligro', type: 'button', onClick: async () => { c(); if (await confirmar({ titulo: 'Quitar a ' + g.nombre, texto: 'Se quita de esta estadía.', ok: 'Quitar huésped', peligro: true })) { try { await rpc('huesped_quitar', { p_id: g.id }); cargar(); } catch (x) { toast(x.message, 'error'); } } } }, 'Quitar huésped') : null] });
    setTimeout(() => n.focus(), 80);
  }
  async function cargar() {
    try {
      est = await rpc('huespedes_listar', { p_estadia: estadia }); const hs = est.huespedes;
      llenar(zona, hs.length ? h('div', { class: 'lista' }, hs.map((g) => h('button', { class: 'fila fila-mov', type: 'button', onClick: () => editar(g) }, h('div', { class: 'cuerpo' }, h('b', null, g.nombre + (g.titular ? ' · titular' : '')), h('span', { class: 'm' }, [g.categoria, g.edad != null ? g.edad + ' años' : null, g.documento].filter(Boolean).join(' · ') || 'Sin datos'), g.alergias ? h('span', { class: 'alerta-alergia' }, 'Alergia: ' + g.alergias) : null)))) : h('p', { class: 'm' }, 'Aún no se registra a nadie. Empieza por quien hizo la reserva' + (titular ? ' (' + titular + ')' : '') + '.'),
        h('button', { class: 'btn sec', type: 'button', onClick: () => editar(null) }, hs.length ? 'Agregar huésped' : 'Registrar titular'),
        h('div', { class: 'fila consent' }, h('div', { class: 'cuerpo' }, h('b', null, 'Autoriza el uso de sus datos'), h('span', { class: 'm' }, 'El huésped aceptó que guardemos su cédula y alergias para atenderlo.')), interruptor({ activo: est.consentimiento, etiqueta: 'Consentimiento de datos', alCambiar: async (v) => { await rpc('estadia_consentimiento', { p_estadia: estadia, p_valor: v }); } })));
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }
  llenar(zona, cargando(2)); cargar();
  return raiz;
}
