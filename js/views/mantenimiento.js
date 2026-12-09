/* Operación · Mantenimiento — Problemas que se reportan (y pueden bloquear una alpina) y las revisiones periódicas: extintores, detectores de humo, jacuzzis, piscina. */
import { h, llenar, hoja, toast, conBoton, dinero, vacio, cargando, errorCaja, segmentos, hace } from '../ui.js';
import { rpc } from '../api.js';
import { num } from './dinero_comun.js';

const PRI = { Urgente: 'mal', Alta: 'mal', Media: 'aviso', Baja: '' }, EST = { Vencido: 'mal', 'Próximo': 'aviso', 'Al día': 'ok', 'Sin fecha': '' };
const AREAS = ['Piscina', 'Cocina', 'Restaurante', 'Zonas comunes', 'Parqueadero', 'Otro'];
const fecha = (iso) => new Date(String(iso).slice(0, 10) + 'T12:00:00').toLocaleDateString('es-EC', { day: 'numeric', month: 'short' });
export default async function mantenimiento(ctx) {
  const zona = h('div'), btn = h('button', { class: 'btn chico', type: 'button' }, 'Reportar problema'), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Mantenimiento'), btn), zona);
  let d = null, vista = 'problemas';

  function reportar() {
    let pri = 'Media'; const err = h('p', { class: 'err', role: 'alert' }), des = h('textarea', { class: 'entrada', id: 'mt-d', rows: '3', maxlength: '300' }), eq = h('input', { class: 'entrada', id: 'mt-e', maxlength: '60', autocomplete: 'off' }),
      sel = h('select', { class: 'entrada', id: 'mt-a' }, h('optgroup', { label: 'Alpinas' }, d.alpinas.map((a) => h('option', { value: 'A:' + a.id }, a.nombre))), h('optgroup', { label: 'Otras zonas' }, AREAS.map((a) => h('option', { value: 'Z:' + a }, a)))),
      bl = h('input', { type: 'checkbox', id: 'mt-b' }), dias = h('input', { class: 'entrada', id: 'mt-n', inputmode: 'numeric', value: '3', style: 'max-width:90px' }), zb = h('div');
    const pintarB = () => { zb.replaceChildren(); if (d.puede_resolver && sel.value.startsWith('A:')) zb.append(h('label', { class: 'check', for: 'mt-b' }, bl, ' Bloquear esta alpina para reservas'), h('div', { class: 'campo' }, h('label', { for: 'mt-n' }, 'Cuántos días (desde hoy)'), dias)); }; sel.addEventListener('change', pintarB); pintarB();
    hoja({ titulo: 'Reportar un problema', cuerpo: [h('div', { class: 'campo' }, h('label', { for: 'mt-a' }, 'Dónde es'), sel), h('div', { class: 'campo' }, h('label', { for: 'mt-e' }, 'Qué equipo o cosa (opcional)'), eq), h('div', { class: 'campo' }, h('label', { for: 'mt-d' }, 'Qué pasa'), des),
      h('div', { class: 'campo' }, h('span', { class: 'etq' }, 'Qué tan urgente es'), segmentos({ opciones: ['Baja', 'Media', 'Alta', 'Urgente'].map((x) => ({ valor: x, texto: x })), valor: pri, etiqueta: 'Prioridad', alCambiar: async (v) => { pri = v; } })), zb, err],
    pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { const v = sel.value;
      try { await rpc('ticket_crear', { p: { alpina: v.startsWith('A:') ? v.slice(2) : '', area: v.startsWith('Z:') ? v.slice(2) : '', equipo: eq.value, descripcion: des.value, prioridad: pri, bloquea: bl.checked && v.startsWith('A:'), dias: parseInt(dias.value, 10) || 3 } }); c(); toast('Problema reportado', 'ok'); ctx.refrescarResumen(); cargar(); } catch (x) { err.textContent = x.message; } }) }, 'Reportar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
  }
  function ticket(t) {
    const asg = h('input', { class: 'entrada', id: 'tk-a', value: t.asignado || '', maxlength: '60' }), cos = h('input', { class: 'entrada', id: 'tk-c', inputmode: 'decimal', value: t.costo || '' }), nota = h('input', { class: 'entrada', id: 'tk-n', maxlength: '200' }), err = h('p', { class: 'err', role: 'alert' });
    const act = (estado) => (e) => conBoton(e.currentTarget, async () => { const c = cos.value ? num(cos.value) : null; if (cos.value && !(c >= 0)) { err.textContent = 'Revisa el costo.'; return; }
      try { await rpc('ticket_actualizar', { p: { id: t.id, estado, asignado: asg.value, costo: c, nota: nota.value } }); document.querySelector('dialog[open] .icono-btn')?.click(); toast(estado === 'Resuelto' ? 'Resuelto' + (t.bloquea ? ': la alpina se desbloqueó' : '') : 'En proceso', 'ok'); ctx.refrescarResumen(); cargar(); } catch (x) { err.textContent = x.message; } });
    hoja({ titulo: t.area + (t.equipo ? ' · ' + t.equipo : ''), cuerpo: [h('p', null, t.descripcion), h('p', { class: 'm' }, 'Prioridad ' + t.prioridad + ' · ' + t.estado + ' · ' + (t.por || '') + ' ' + hace(t.creado)), t.bloquea ? h('p', { class: 'sello mal', style: 'display:inline-block' }, 'Alpina bloqueada') : null,
      t.estado !== 'Resuelto' && d.puede_resolver ? [h('div', { class: 'campo' }, h('label', { for: 'tk-a' }, 'Quién lo arregla'), asg), h('div', { class: 'campo' }, h('label', { for: 'tk-c' }, 'Costo (si ya se sabe)'), cos), h('div', { class: 'campo' }, h('label', { for: 'tk-n' }, 'Nota'), nota, err)] : t.nota ? h('p', { class: 'm' }, 'Nota: ' + t.nota) : null],
    pie: (c) => [t.estado !== 'Resuelto' && d.puede_resolver ? h('button', { class: 'btn bloque', type: 'button', onClick: act('Resuelto') }, 'Marcar resuelto') : null, t.estado === 'Abierto' && d.puede_resolver ? h('button', { class: 'btn bloque sec', type: 'button', onClick: act('En proceso') }, 'Ponerlo en proceso') : null, h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cerrar')] });
  }
  function revision(m) {
    const nota = h('input', { class: 'entrada', id: 'rv-n', maxlength: '200' }), err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo: m.elemento, cuerpo: [h('p', { class: 'm' }, [m.ubicacion, m.frecuencia ? 'Cada ' + m.frecuencia + ' días' : 'Sin frecuencia definida', m.ultima ? 'Última vez ' + fecha(m.ultima) : 'Nunca registrada'].filter(Boolean).join(' · ')), h('div', { class: 'campo' }, h('label', { for: 'rv-n' }, 'Notas de la revisión (opcional)'), nota, err)],
      pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('periodico_hecho', { p: { id: m.id, notas: nota.value } }); c(); toast('Revisión registrada', 'ok'); ctx.refrescarResumen(); cargar(); } catch (x) { err.textContent = x.message; } }) }, 'Registrar revisión de hoy'),
        d.puede_resolver ? h('button', { class: 'btn bloque sec', type: 'button', onClick: () => { c(); setTimeout(() => ajustar(m), 80); } }, 'Definir frecuencia') : null, h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
  }
  function ajustar(m) {
    const f = h('input', { class: 'entrada', id: 'aj-f', inputmode: 'numeric', value: m && m.frecuencia || '' }), r = h('input', { class: 'entrada', id: 'aj-r', value: m && m.responsable || '', maxlength: '40' }), p = h('input', { class: 'entrada', id: 'aj-p', type: 'date', value: m && m.proxima ? String(m.proxima).slice(0, 10) : '' }),
      n = h('input', { class: 'entrada', id: 'aj-n', maxlength: '60' }), err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo: m ? m.elemento : 'Nuevo elemento', cuerpo: [!m ? h('div', { class: 'campo' }, h('label', { for: 'aj-n' }, 'Nombre'), n) : null, h('div', { class: 'campo' }, h('label', { for: 'aj-f' }, 'Cada cuántos días se revisa'), f), h('div', { class: 'campo' }, h('label', { for: 'aj-p' }, 'Próxima revisión'), p), h('div', { class: 'campo' }, h('label', { for: 'aj-r' }, 'Responsable'), r, err)],
      pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('periodico_guardar', { p: { id: m ? m.id : null, elemento: n.value, frecuencia: f.value, proxima: p.value, responsable: r.value } }); c(); toast('Guardado', 'ok'); ctx.refrescarResumen(); cargar(); } catch (x) { err.textContent = x.message; } }) }, 'Guardar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
  }
  function pintar() {
    const t = d.tickets, ab = t.filter((x) => x.estado !== 'Resuelto'), cer = t.filter((x) => x.estado === 'Resuelto'), per = d.periodicos, ver = per.length > 0 || ctx.puede('mantenimiento');
    const filaT = (x) => h('button', { class: 'fila fila-enlace' + (x.estado === 'Resuelto' ? ' anulado' : ''), type: 'button', onClick: () => ticket(x) }, h('div', { class: 'cuerpo' }, h('b', null, x.area + (x.equipo ? ' · ' + x.equipo : '')), h('span', { class: 'm' }, x.descripcion), h('span', { class: 'xs' }, x.estado + ' · ' + hace(x.creado) + (x.costo > 0 ? ' · ' + dinero(x.costo) : ''))), x.bloquea ? h('span', { class: 'sello mal' }, 'Bloquea') : null, x.estado !== 'Resuelto' ? h('span', { class: 'sello ' + PRI[x.prioridad] }, x.prioridad) : null);
    const filaP = (m) => h('button', { class: 'fila fila-enlace', type: 'button', onClick: () => revision(m) }, h('div', { class: 'cuerpo' }, h('b', null, m.elemento), h('span', { class: 'm' }, [m.ubicacion, m.frecuencia ? 'Cada ' + m.frecuencia + ' d' : 'Sin frecuencia', m.ultima ? 'Última ' + fecha(m.ultima) : 'Sin registro'].filter(Boolean).join(' · '))),
      h('span', { class: 'sello ' + EST[m.estado] }, m.estado === 'Vencido' ? 'Vencida hace ' + Math.abs(m.dias) + ' d' : m.estado === 'Próximo' ? 'En ' + m.dias + ' d' : m.estado));
    llenar(zona, h('div', { class: 'd-cuerpo' }, ver ? segmentos({ opciones: [{ valor: 'problemas', texto: 'Problemas' + (ab.length ? ' (' + ab.length + ')' : '') }, { valor: 'revisiones', texto: 'Revisiones' }], valor: vista, etiqueta: 'Qué ver', alCambiar: async (v) => { vista = v; pintar(); } }) : null,
      vista === 'problemas' ? [ab.length ? h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Abiertos'), h('div', { class: 'lista' }, ab.map(filaT))) : vacio('Nada roto', 'Si algo se daña, repórtalo y el equipo lo ve enseguida.', h('button', { class: 'btn', type: 'button', onClick: reportar }, 'Reportar problema')),
        cer.length ? h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Resueltos'), h('div', { class: 'lista' }, cer.map(filaT))) : null]
        : [h('div', { class: 'lista' }, per.map(filaP)), d.puede_resolver ? h('button', { class: 'btn chico fantasma', type: 'button', style: 'margin-top:12px', onClick: () => ajustar(null) }, 'Agregar elemento') : null]));
  }
  async function cargar() { try { d = await rpc('mant_listar'); pintar(); } catch (e) { llenar(zona, errorCaja(e, cargar)); } }
  btn.addEventListener('click', () => { if (d) reportar(); }); llenar(zona, cargando(3)); await cargar();
  return raiz;
}
