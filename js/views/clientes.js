/* Clientes · Ficha de cada persona que nos visita: contacto, alergias, fechas especiales, historial y un botón para escribirle por WhatsApp con un mensaje listo. */
import { h, llenar, hoja, toast, conBoton, dinero, vacio, cargando, errorCaja } from '../ui.js';
import { rpc } from '../api.js';

export const tel593 = (t) => { const d = String(t || '').replace(/\D/g, ''); if (!d) return ''; return d.startsWith('593') ? d : '593' + d.replace(/^0/, ''); };
export const fechaCorta = (f) => (f ? new Date(String(f).slice(0, 10) + 'T12:00:00').toLocaleDateString('es-EC', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
/* Rellena {nombre}, {llegada}… ; lo que no se sabe queda marcado para que no salga un mensaje roto. */
export function armar(texto, datos) { const falta = []; const s = texto.replace(/\{(\w+)\}/g, (m, k) => { if (datos[k]) return datos[k]; falta.push(k); return m; }); return { texto: s, falta }; }
export async function enviarWA(ctx, cliente, reserva, cfg) {
  const pl = await rpc('plantilla_lista'); const act = pl.filter((x) => x.activa);
  const datos = { nombre: (cliente.nombre || '').split(' ')[0], llegada: reserva ? fechaCorta(reserva.llegada) : '', salida: reserva ? fechaCorta(reserva.salida) : '', ubicacion: cfg.ubicacion || '', enlace_resenas: cfg.resenas || '' };
  const area = h('textarea', { class: 'entrada', id: 'wa-t', rows: '6' }), aviso = h('p', { class: 'm' }), sel = h('select', { class: 'entrada', id: 'wa-p', onChange: () => pon() }, act.map((x) => h('option', { value: x.id }, x.nombre + ' · ' + x.momento)));
  function pon() { const x = act.find((y) => y.id === sel.value); if (!x) return; const r = armar(x.texto, datos); area.value = r.texto; aviso.textContent = r.falta.length ? 'Completa a mano: ' + [...new Set(r.falta)].map((k) => '{' + k + '}').join(', ') : ''; }
  pon();
  hoja({ titulo: 'Escribir a ' + cliente.nombre, cuerpo: [h('div', { class: 'campo' }, h('label', { for: 'wa-p' }, 'Mensaje'), sel), h('div', { class: 'campo' }, h('label', { for: 'wa-t' }, 'Texto (puedes editarlo)'), area, aviso)],
    pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: () => { if (!tel593(cliente.telefono)) { toast('Este cliente no tiene teléfono', 'error'); return; } window.open('https://wa.me/' + tel593(cliente.telefono) + '?text=' + encodeURIComponent(area.value), '_blank', 'noopener'); const pl1 = act.find((y) => y.id === sel.value); rpc('mensaje_registrar', { p: { cliente: cliente.nombre, plantilla: pl1 ? pl1.nombre : '', texto: area.value } }).catch(() => {}); c(); } }, 'Abrir WhatsApp'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
}

export default async function clientes(ctx) {
  const zona = h('div'), fechas = h('div'), buscar = h('input', { class: 'entrada', type: 'search', placeholder: 'Nombre, teléfono o código', 'aria-label': 'Buscar cliente', autocomplete: 'off' }),
    nuevoB = h('button', { class: 'btn chico', type: 'button', onClick: () => editar(null) }, 'Nuevo cliente'),
    raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Clientes'), nuevoB), h('div', { class: 'campo' }, buscar), fechas, zona);
  const cfg = { ubicacion: '', resenas: '' }; let t = null;
  function editar(f) {
    const v = f || {}, c = {}; const campo = (k, et, ex) => { c[k] = h('input', { class: 'entrada', id: 'cl-' + k, value: v[k] || '', autocomplete: 'off', ...(ex || {}) }); return h('div', { class: 'campo' }, h('label', { for: 'cl-' + k }, et), c[k]); };
    const err = h('p', { class: 'err', role: 'alert' }), notas = h('textarea', { class: 'entrada', id: 'cl-notas', rows: '3' }, v.notas || ''), alergias = h('textarea', { class: 'entrada', id: 'cl-alergias', rows: '2' }, v.alergias || ''), pref = h('textarea', { class: 'entrada', id: 'cl-pref', rows: '2' }, v.preferencias || '');
    const sens = f ? ('cedula_pasaporte' in f) : true;
    hoja({ titulo: f ? 'Editar cliente' : 'Nuevo cliente', cuerpo: [campo('nombre', 'Nombre completo'), h('div', { class: 'fila-2' }, campo('telefono', 'Teléfono', { inputmode: 'tel' }), campo('ciudad', 'Ciudad')),
      sens ? campo('email', 'Correo (opcional)', { type: 'email' }) : null, sens ? campo('cedula_pasaporte', 'Cédula o pasaporte') : null,
      h('div', { class: 'fila-2' }, campo('fecha_cumpleanos', 'Cumpleaños', { type: 'date' }), campo('fecha_aniversario', 'Aniversario', { type: 'date' })),
      h('div', { class: 'campo' }, h('label', { for: 'cl-alergias' }, 'Alergias'), alergias), h('div', { class: 'campo' }, h('label', { for: 'cl-pref' }, 'Preferencias'), pref), h('div', { class: 'campo' }, h('label', { for: 'cl-notas' }, 'Notas'), notas),
      sens ? h('div', { class: 'fila-2' }, campo('contacto_emergencia_nombre', 'Contacto de emergencia'), campo('contacto_emergencia_telefono', 'Teléfono de emergencia', { inputmode: 'tel' })) : null, err],
    pie: (x) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { const p = { id: v.id || '', alergias: alergias.value, preferencias: pref.value, notas: notas.value }; Object.keys(c).forEach((k) => { p[k] = c[k].value; });
      try { const id = await rpc('cliente_guardar', { p }); x(); toast('Cliente guardado', 'ok'); cargar(); if (f) ficha(id); } catch (z) { err.textContent = z.message; } }) }, 'Guardar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => x() }, 'Cancelar')] });
  }
  async function ficha(id) {
    try {
      const f = await rpc('cliente_ficha', { p_id: id }), ult = (f.reservas || [])[0];
      const dato = (et, val) => (val ? h('div', { class: 'fila fijo' }, h('div', { class: 'cuerpo' }, h('span', { class: 'xs' }, et), h('b', null, val))) : null);
      hoja({ titulo: f.nombre, cuerpo: [h('p', { class: 'm' }, f.id + ' · ' + f.estadias + (f.estadias === 1 ? ' estadía' : ' estadías') + ' · ' + dinero(f.gastado) + ' pagados'),
        f.alergias ? h('p', { class: 'sello mal' }, 'Alergias: ' + f.alergias) : null,
        h('div', { class: 'lista' }, dato('Teléfono', f.telefono), dato('Ciudad', f.ciudad), dato('Correo', f.email), dato('Cédula / pasaporte', f.cedula_pasaporte), dato('Cumpleaños', fechaCorta(f.fecha_cumpleanos)), dato('Aniversario', fechaCorta(f.fecha_aniversario)), dato('Preferencias', f.preferencias), dato('Notas', f.notas),
          dato('Emergencia', [f.contacto_emergencia_nombre, f.contacto_emergencia_telefono].filter(Boolean).join(' · '))),
        (f.reservas || []).length ? h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Reservas'), h('div', { class: 'lista' }, f.reservas.map((r) => h('div', { class: 'fila fijo' }, h('div', { class: 'cuerpo' }, h('b', null, fechaCorta(r.llegada) + ' → ' + fechaCorta(r.salida)), h('span', { class: 'm' }, r.noches + ' noches · ' + dinero(r.total))), h('span', { class: 'sello' }, r.estado))))) : null,
        (f.resenas || []).length ? h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Reseñas'), h('div', { class: 'lista' }, f.resenas.map((r) => h('div', { class: 'fila fijo' }, h('div', { class: 'cuerpo' }, h('b', null, '★'.repeat(r.calificacion) + '☆'.repeat(5 - r.calificacion)), h('span', { class: 'm' }, r.comentario || 'Sin comentario')))))) : null],
      pie: (c) => [ctx.puede('mensajes') && f.telefono ? h('button', { class: 'btn bloque', type: 'button', onClick: () => { c(); enviarWA(ctx, f, ult, cfg); } }, 'Escribir por WhatsApp') : null, h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => { c(); editar(f); } }, 'Editar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cerrar')] });
    } catch (e) { toast(e.message, 'error'); }
  }
  async function cargar() {
    try {
      const d = await rpc('cliente_lista', { p: { q: buscar.value } });
      llenar(zona, d.length ? h('div', { class: 'lista' }, d.map((c) => h('button', { class: 'fila fila-enlace', type: 'button', onClick: () => ficha(c.id) }, h('div', { class: 'cuerpo' }, h('b', null, c.nombre), h('span', { class: 'm' }, [c.telefono, c.ciudad].filter(Boolean).join(' · ') || 'Sin contacto')), c.alergias ? h('span', { class: 'sello mal' }, 'Alergia') : null, h('span', { class: 'xs' }, c.visitas + (c.visitas === 1 ? ' visita' : ' visitas')))))
        : vacio(buscar.value ? 'Sin resultados' : 'Aún no hay clientes', buscar.value ? 'Prueba con otro nombre o teléfono.' : 'Se crean al hacer una reserva o puedes agregarlos aquí.', buscar.value ? null : h('button', { class: 'btn', type: 'button', onClick: () => editar(null) }, 'Nuevo cliente')));
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }
  async function proximas() {
    try {
      const d = await rpc('clientes_fechas', { p: { dias: 14 } }); if (!d.length) return llenar(fechas);
      llenar(fechas, h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Fechas especiales próximas'), h('div', { class: 'lista' }, d.map((x) => h('button', { class: 'fila fila-enlace', type: 'button', onClick: () => ficha(x.id) }, h('div', { class: 'cuerpo' }, h('b', null, x.nombre), h('span', { class: 'm' }, x.tipo + ' · ' + (x.en_dias === 0 ? 'hoy' : x.en_dias === 1 ? 'mañana' : 'en ' + x.en_dias + ' días')))))))); 
    } catch (e) { llenar(fechas); }
  }
  buscar.addEventListener('input', () => { clearTimeout(t); t = setTimeout(cargar, 250); });
  try { const c = await rpc('config_mensajes'); cfg.ubicacion = c.Ubicacion_Texto || ''; cfg.resenas = c.Enlace_Resenas_Google || ''; } catch (e) { /* sin configuración: se completa a mano */ }
  llenar(zona, cargando(4)); await Promise.all([cargar(), proximas()]);
  return raiz;
}
