/* Servicio · Mesas — reservas de mesa por día y hora. El mesero de turno recibe un aviso 30 minutos antes
   y en Pedido las mesas reservadas aparecen marcadas. Una mesa no se puede reservar dos veces en la misma franja. */
import { h, llenar, toast, conBoton, vacio, cargando, errorCaja, hoja, confirmar, pedirTexto } from '../ui.js';
import { rpc } from '../api.js';
import { tel593, fechaCorta } from './clientes.js';

const hoyEC = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' });
const mover = (f, n) => { const d = new Date(f + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const hhmm = (t) => String(t || '').slice(0, 5);
const minutos = (t) => { const [a, b] = hhmm(t).split(':').map(Number); return a * 60 + b; };
const etiquetaDia = (f) => { const t = new Date(f + 'T12:00:00').toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' }); return (f === hoyEC() ? 'Hoy · ' : '') + t.charAt(0).toUpperCase() + t.slice(1); };

export default async function mesas(ctx) {
  let dia = hoyEC(), datos = null;
  const puedeAdmin = ctx.esAdmin() || ctx.puede('finanzas');
  const zona = h('div'), selector = h('div', { class: 'selector-mes' });
  const raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Mesas'), h('div', { class: 'cab-acc' }, puedeAdmin ? h('button', { class: 'btn chico fantasma', type: 'button', onClick: administrar }, 'Administrar mesas') : null, h('button', { class: 'btn chico', type: 'button', onClick: () => formulario() }, 'Reservar mesa'))), selector, zona);

  function pintarSelector() {
    const f = h('input', { class: 'entrada', type: 'date', 'aria-label': 'Día', style: 'max-width:170px' }); f.value = dia; f.addEventListener('change', () => { if (f.value) { dia = f.value; cargar(); } });
    llenar(selector, h('button', { class: 'btn chico fantasma', type: 'button', 'aria-label': 'Día anterior', onClick: () => { dia = mover(dia, -1); cargar(); } }, '‹'), h('div', { class: 'ev-dato' }, h('b', null, etiquetaDia(dia)), f), h('button', { class: 'btn chico fantasma', type: 'button', 'aria-label': 'Día siguiente', onClick: () => { dia = mover(dia, 1); cargar(); } }, '›'));
  }

  function fila(r) {
    const viva = r.estado === 'Reservada', pas = r.estado !== 'Reservada';
    return h('button', { class: 'fila fila-enlace' + (pas ? ' anulado' : ''), type: 'button', onClick: () => detalle(r) },
      h('div', { class: 'mesa-hora' }, hhmm(r.hora)),
      h('div', { class: 'cuerpo' }, h('b', null, r.nombre), h('span', { class: 'm' }, (r.mesaNombres || []).join(' y ') + ' · ' + r.personas + (r.personas === 1 ? ' persona' : ' personas') + (r.notas ? ' · ' + r.notas : ''))),
      viva ? null : h('span', { class: 'etq' + (r.estado === 'Llegó' ? ' ok' : '') }, r.estado));
  }

  async function cargar() {
    pintarSelector(); llenar(zona, cargando(3));
    try {
      datos = await rpc('mesas_dia', { p_fecha: dia });
      const vivas = datos.reservas.filter((r) => r.estado === 'Reservada' || r.estado === 'Llegó'), personas = vivas.reduce((s, r) => s + r.personas, 0);
      llenar(zona, datos.reservas.length ? [h('p', { class: 'm' }, vivas.length + (vivas.length === 1 ? ' reserva' : ' reservas') + ' · ' + personas + ' personas'), vivas.length || !datos.reservas.some((r) => r.estado === 'Atendida') ? h('div', { class: 'lista' }, datos.reservas.filter((r) => r.estado !== 'Cancelada' && r.estado !== 'No llegó').map(fila)) : null, datos.reservas.some((r) => r.estado === 'Cancelada' || r.estado === 'No llegó') ? h('details', { class: 'plegable' }, h('summary', null, 'Canceladas y no llegaron (' + datos.reservas.filter((r) => r.estado === 'Cancelada' || r.estado === 'No llegó').length + ')'), h('div', { class: 'lista' }, datos.reservas.filter((r) => r.estado === 'Cancelada' || r.estado === 'No llegó').map(fila))) : null]
        : vacio('Sin reservas este día', 'Toca "Reservar mesa" para agregar una.', h('button', { class: 'btn', type: 'button', onClick: () => formulario() }, 'Reservar mesa')));
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }

  function detalle(r) {
    const viva = r.estado === 'Reservada', hoy = r.fecha === hoyEC();
    const wa = () => { if (!tel593(r.telefono)) { toast('Esta reserva no tiene teléfono', 'error'); return; } window.open('https://wa.me/' + tel593(r.telefono) + '?text=' + encodeURIComponent('Hola ' + r.nombre.split(' ')[0] + ', te confirmamos tu mesa en Villa Franca del Castillo el ' + fechaCorta(r.fecha) + ' a las ' + hhmm(r.hora) + ' para ' + r.personas + (r.personas === 1 ? ' persona' : ' personas') + '. ¡Te esperamos!'), '_blank', 'noopener'); };
    hoja({ titulo: r.nombre, cuerpo: [h('p', { class: 'm' }, fechaCorta(r.fecha) + ' · ' + hhmm(r.hora) + ' · ' + r.personas + (r.personas === 1 ? ' persona' : ' personas')),
      h('div', { class: 'ev-datos' }, h('div', { class: 'ev-dato' }, h('span', { class: 'm' }, 'Mesa'), h('b', null, (r.mesaNombres || []).join(' y '))), h('div', { class: 'ev-dato' }, h('span', { class: 'm' }, 'Estado'), h('b', null, r.estado)), r.telefono ? h('div', { class: 'ev-dato' }, h('span', { class: 'm' }, 'Teléfono'), h('b', null, r.telefono)) : null),
      r.notas ? h('p', null, r.notas) : null, r.motivo ? h('p', { class: 'm' }, r.motivo) : null],
    pie: (c) => viva ? [
      hoy ? h('button', { class: 'btn bloque', type: 'button', onClick: () => { c(); estado(r, 'Llegó', null, true); } }, 'Llegó · abrir pedido') : null,
      r.telefono ? h('button', { class: 'btn bloque sec', type: 'button', onClick: wa }, 'Confirmar por WhatsApp') : null,
      h('button', { class: 'btn bloque sec', type: 'button', onClick: () => { c(); formulario(r); } }, 'Editar'),
      hoy ? h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => { c(); estado(r, 'No llegó'); } }, 'No llegó') : null,
      h('button', { class: 'btn bloque fantasma peligro', type: 'button', onClick: async () => { c(); const m = await pedirTexto({ titulo: 'Cancelar reserva de ' + r.nombre, etiqueta: 'Motivo', rapidas: ['El cliente canceló', 'Cambió el plan'], ok: 'Cancelar reserva' }); if (m) estado(r, 'Cancelada', m); } }, 'Cancelar reserva')] : [h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cerrar')] });
  }
  async function estado(r, e, motivo, abrir) {
    try { await rpc('mesa_reserva_estado', { p_id: r.id, p_estado: e, p_motivo: motivo || null }); toast('Reserva: ' + e.toLowerCase(), 'ok'); if (abrir && r.mesaNombres && r.mesaNombres[0]) { ctx.ir('/pedido/' + encodeURIComponent(r.mesaNombres[0])); return; } cargar(); }
    catch (x) { toast(x.message, 'error'); }
  }


  /* Administrar mesas: agregar, renombrar, cambiar de zona o desactivar. Una mesa nueva trae su propio QR. */
  async function administrar() {
    let lista; try { lista = await rpc('mesas_admin_listar'); } catch (x) { toast(x.message, 'error'); return; }
    const v = hoja({ titulo: 'Mesas del local', cuerpo: [h('p', { class: 'm' }, 'Las mesas desactivadas no aparecen en Pedido ni se pueden reservar. Cada mesa tiene su QR en Más → Códigos QR.'),
      h('div', { class: 'lista' }, lista.map((m) => h('button', { class: 'fila fila-enlace' + (m.activa ? '' : ' anulado'), type: 'button', onClick: () => { v.cerrar(); editarMesa(m); } }, h('div', { class: 'cuerpo' }, h('b', null, m.nombre), h('span', { class: 'm' }, m.zona + (m.activa ? '' : ' · desactivada'))))))],
      pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: () => { c(); editarMesa(null); } }, 'Agregar mesa'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cerrar')] });
  }
  function editarMesa(m) {
    const nom = h('input', { class: 'entrada', id: 'ms-n', value: m ? m.nombre : '', autocomplete: 'off' }), zon = h('input', { class: 'entrada', id: 'ms-z', value: m ? m.zona : 'Salón', list: 'ms-zonas', autocomplete: 'off' }), err = h('p', { class: 'err', role: 'alert' });
    const lz = h('datalist', { id: 'ms-zonas' }, ['Salón', 'Terraza', 'Jardín'].map((z) => h('option', { value: z }))); let activa = m ? m.activa : true;
    const act = m ? h('label', { class: 'fila', style: 'min-height:56px' }, h('div', { class: 'cuerpo' }, h('b', null, 'Mesa en uso'), h('span', { class: 'm' }, 'Apágala si la quitas del local.')), h('input', { type: 'checkbox', checked: activa, onChange: (e) => { activa = e.target.checked; } })) : null;
    hoja({ titulo: m ? 'Editar ' + m.nombre : 'Agregar mesa', cuerpo: [h('div', { class: 'campo' }, h('label', { for: 'ms-n' }, 'Nombre'), nom), h('div', { class: 'campo' }, h('label', { for: 'ms-z' }, 'Zona'), zon, lz), act, err],
      pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { err.textContent = ''; try { await rpc('mesa_guardar', { p: { id: m ? m.id : null, nombre: nom.value, zona: zon.value, activa } }); c(); toast(m ? 'Mesa guardada' : 'Mesa agregada · imprime su QR en Códigos QR', 'ok'); ctx.refrescarResumen(); cargar(); } catch (x) { err.textContent = x.message; } }) }, 'Guardar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
  }

  /* Formulario: las mesas ocupadas en esa franja aparecen apagadas (según las reservas del día elegido). */
  async function formulario(r) {
    let del = r ? { reservas: datos && datos.reservas && r.fecha === dia ? datos.reservas : [] } : { reservas: datos ? datos.reservas : [] }, dur = (datos && datos.duracion) || 120, lista = (datos && datos.mesas) || [];
    if (!lista.length) { try { const d = await rpc('mesas_dia', { p_fecha: dia }); lista = d.mesas; del = d; dur = d.duracion; } catch (x) { toast(x.message, 'error'); return; } }
    const sel = new Set(r ? r.mesas : []);
    const inp = (id, t, v, ex) => { const i = h('input', Object.assign({ class: 'entrada', id, type: t, autocomplete: 'off' }, ex || {})); i.value = v == null ? '' : v; return i; };
    const nombre = inp('rm-n', 'text', r && r.nombre), tel = inp('rm-t', 'tel', r && r.telefono, { inputmode: 'tel' }), f = inp('rm-f', 'date', r ? r.fecha : dia, { min: hoyEC() }), hr = inp('rm-h', 'time', r ? hhmm(r.hora) : '19:00'), pers = inp('rm-p', 'text', r ? String(r.personas) : '', { inputmode: 'numeric' });
    const notas = inp('rm-no', 'text', r && r.notas, { maxlength: '120' }), err = h('p', { class: 'err', role: 'alert' }), chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Mesas' });
    const ocupada = (id) => { if (!hr.value) return false; return (del.reservas || []).some((x) => (x.estado === 'Reservada' || x.estado === 'Llegó') && x.mesas.includes(id) && (!r || x.id !== r.id) && Math.abs(minutos(x.hora) - minutos(hr.value)) < dur); };
    function pintar() { chips.replaceChildren(...lista.map((m) => { const oc = ocupada(m.id); return h('button', { class: 'chip', type: 'button', 'aria-pressed': String(sel.has(m.id)), disabled: oc && !sel.has(m.id), title: oc ? 'Reservada en esa franja' : null, onClick: () => { if (sel.has(m.id)) sel.delete(m.id); else sel.add(m.id); pintar(); } }, m.nombre + (oc ? ' · ocupada' : '')); })); }
    async function recargar() { if (!f.value) return; try { del = await rpc('mesas_dia', { p_fecha: f.value }); dur = del.duracion; [...sel].forEach((id) => { if (ocupada(id)) sel.delete(id); }); pintar(); } catch (x) { toast(x.message, 'error'); } }
    function todas() { lista.forEach((m) => { if (!ocupada(m.id)) sel.add(m.id); }); pintar(); }
    f.addEventListener('change', recargar); hr.addEventListener('change', () => { [...sel].forEach((id) => { if (ocupada(id)) sel.delete(id); }); pintar(); });
    pintar();
    hoja({ titulo: r ? 'Editar reserva' : 'Reservar mesa', cuerpo: [
      h('div', { class: 'campo' }, h('label', { for: 'rm-n' }, 'Nombre'), nombre), h('div', { class: 'campo' }, h('label', { for: 'rm-t' }, 'Teléfono (opcional)'), tel),
      h('div', { class: 'fila-2' }, h('div', { class: 'campo' }, h('label', { for: 'rm-f' }, 'Día'), f), h('div', { class: 'campo' }, h('label', { for: 'rm-h' }, 'Hora'), hr)),
      h('div', { class: 'campo' }, h('label', { for: 'rm-p' }, 'Personas'), pers),
      h('div', { class: 'campo' }, h('span', { class: 'etq' }, 'Mesas'), chips, h('button', { class: 'btn chico fantasma', type: 'button', onClick: todas }, 'Juntar todas las mesas libres'), h('p', { class: 'm' }, 'Para un grupo grande, junta varias mesas. Cada reserva ocupa la mesa ' + Math.round(dur / 60 * 10) / 10 + ' h.')),
      h('div', { class: 'campo' }, h('label', { for: 'rm-no' }, 'Nota (opcional)'), notas), err],
    pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => {
      err.textContent = '';
      try { await rpc('mesa_reservar', { p: { id: r ? r.id : null, nombre: nombre.value, telefono: tel.value, fecha: f.value, hora: hr.value, personas: Math.round(Number(pers.value) || 0), mesas: [...sel], notas: notas.value } }); c(); toast(r ? 'Reserva actualizada' : 'Mesa reservada', 'ok'); if (f.value !== dia) dia = f.value; cargar(); }
      catch (x) { err.textContent = x.message; }
    }) }, r ? 'Guardar cambios' : 'Reservar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
  }

  await cargar();
  return raiz;
}
