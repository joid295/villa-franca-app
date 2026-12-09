/* Inventario · Compras — Lo que se compra y cómo se paga. Al pagar sale el dinero de la cuenta elegida; a crédito queda por pagar. Sube el stock y actualiza el costo. */
import { h, llenar, hoja, toast, conBoton, dinero, vacio, cargando, errorCaja, segmentos, pedirTexto } from '../ui.js';
import { rpc } from '../api.js';
import { num } from './dinero_comun.js';

const SELLO = { Pagada: 'ok', Pendiente: 'aviso', Anulada: 'mal' };
const fecha = (iso) => new Date(String(iso).slice(0, 10) + 'T12:00:00').toLocaleDateString('es-EC', { day: 'numeric', month: 'short' });
export default async function compras(ctx) {
  const zona = h('div'), bN = h('button', { class: 'btn chico', type: 'button' }, 'Nueva compra');
  const raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Compras'), bN), zona);
  let inv = null, provs = [], filtro = '';

  function proveedor(p, volver) {
    const n = h('input', { class: 'entrada', id: 'pv-n', value: p ? p.nombre : '', maxlength: '60', autocomplete: 'off' }), t = h('input', { class: 'entrada', id: 'pv-t', value: p && p.telefono || '', inputmode: 'tel', maxlength: '30' }),
      pr = h('input', { class: 'entrada', id: 'pv-p', value: p && p.productos || '', maxlength: '120' }), cr = h('input', { type: 'checkbox', id: 'pv-c', checked: !!(p && p.credito) }), err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo: p ? p.nombre : 'Proveedor nuevo', cuerpo: [h('div', { class: 'campo' }, h('label', { for: 'pv-n' }, 'Nombre'), n), h('div', { class: 'campo' }, h('label', { for: 'pv-t' }, 'Teléfono'), t), h('div', { class: 'campo' }, h('label', { for: 'pv-p' }, 'Qué nos vende'), pr),
      h('label', { class: 'check', for: 'pv-c' }, cr, ' Nos da crédito (se paga después)'), err],
    pie: (x) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { if (n.value.trim().length < 2) { err.textContent = 'Escribe el nombre.'; return; }
      try { await rpc('proveedor_guardar', { p: { id: p ? p.id : null, nombre: n.value.trim(), telefono: t.value, productos: pr.value, credito: cr.checked } }); provs = await rpc('proveedores_listar'); x(); toast('Guardado', 'ok'); if (volver) volver(); } catch (z) { err.textContent = z.message; } }) }, 'Guardar'),
    h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => x() }, 'Cancelar')] });
  }
  function proveedores() {
    hoja({ titulo: 'Proveedores', cuerpo: [h('div', { class: 'lista' }, provs.map((p) => h('button', { class: 'fila fila-enlace', type: 'button', onClick: () => { document.querySelector('dialog[open] .icono-btn')?.click(); setTimeout(() => proveedor(p, proveedores), 80); } }, h('div', { class: 'cuerpo' }, h('b', null, p.nombre), h('span', { class: 'm' }, [p.productos, p.telefono, p.credito ? 'Da crédito' : ''].filter(Boolean).join(' · ') || p.tipo)))))],
      pie: (x) => [h('button', { class: 'btn bloque', type: 'button', onClick: () => { x(); setTimeout(() => proveedor(null, proveedores), 80); } }, 'Agregar proveedor')] });
  }

  function nueva() {
    const E = { prov: '', forma: 'Efectivo', lineas: [] }; const err = h('p', { class: 'err', role: 'alert' });
    const selP = h('select', { class: 'entrada', id: 'nc-p' }, h('option', { value: '' }, 'Sin proveedor'), provs.map((p) => h('option', { value: p.id }, p.nombre)));
    const fac = h('input', { class: 'entrada', id: 'nc-f', maxlength: '40', autocomplete: 'off' }), iva = h('input', { class: 'entrada', id: 'nc-i', inputmode: 'decimal', placeholder: '0.00' });
    const fe = h('input', { class: 'entrada', id: 'nc-d', type: 'date', max: new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' }), value: new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' }) });
    const ven = h('input', { class: 'entrada', id: 'nc-v', type: 'date' });
    const zonaL = h('div', { class: 'lista' }), zonaT = h('p', { class: 'total-compra' }), zonaV = h('div', { class: 'campo' }, h('label', { for: 'nc-v' }, 'Pagar antes del (opcional)'), ven);
    const selI = h('select', { class: 'entrada', id: 'nc-it' }, h('optgroup', { label: 'Insumos de cocina' }, inv.insumos.filter((i) => i.activo).map((i) => h('option', { value: 'I:' + i.id }, i.nombre + ' (' + i.unidad + ')'))),
      inv.productos.length ? h('optgroup', { label: 'Vitrina y refri' }, inv.productos.map((i) => h('option', { value: 'P:' + i.id }, i.nombre))) : null, h('optgroup', { label: 'Otro' }, h('option', { value: 'G:' }, 'Otro gasto (transporte, hielo…)')));
    const desc = h('input', { class: 'entrada', id: 'nc-ds', maxlength: '60', placeholder: 'Qué es' }), cant = h('input', { class: 'entrada', id: 'nc-c', inputmode: 'decimal', placeholder: 'Cantidad' }), cos = h('input', { class: 'entrada', id: 'nc-co', inputmode: 'decimal', placeholder: 'Costo por unidad' });
    const buscar = (v) => v.startsWith('I:') ? inv.insumos.find((i) => i.id === v.slice(2)) : v.startsWith('P:') ? inv.productos.find((i) => i.id === v.slice(2)) : null;
    const alElegir = () => { const it = buscar(selI.value); desc.hidden = !selI.value.startsWith('G:'); if (it && it.costo > 0) cos.value = it.costo; else if (it) cos.value = ''; }; selI.addEventListener('change', alElegir); alElegir();
    const sub = () => E.lineas.reduce((s, l) => s + Math.round(l.cantidad * l.costo * 100) / 100, 0);
    const pintar = () => { zonaT.textContent = ''; const t = sub() + (num(iva.value) || 0);
      llenar(zonaL, E.lineas.map((l, i) => h('div', { class: 'fila' }, h('div', { class: 'cuerpo' }, h('b', null, l.nombre), h('span', { class: 'm' }, l.cantidad + ' × ' + dinero(l.costo))), h('b', null, dinero(l.cantidad * l.costo)), h('button', { class: 'icono-btn', type: 'button', 'aria-label': 'Quitar ' + l.nombre, onClick: () => { E.lineas.splice(i, 1); pintar(); } }, '×'))));
      zonaT.append('Total ', h('b', null, dinero(t))); zonaV.hidden = E.forma !== 'Crédito'; };
    iva.addEventListener('input', pintar);
    const agregar = () => { const v = selI.value, c = num(cant.value), co = num(cos.value); err.textContent = '';
      if (!(c > 0)) { err.textContent = 'Escribe la cantidad.'; return; } if (!(co >= 0)) { err.textContent = 'Escribe el costo por unidad.'; return; } if (v.startsWith('G:') && desc.value.trim().length < 3) { err.textContent = 'Escribe qué es el gasto.'; return; }
      const it = buscar(v); E.lineas.push({ tipo: v[0] === 'I' ? 'Insumo' : v[0] === 'P' ? 'Producto' : 'Gasto', id: v.slice(2) || null, nombre: it ? it.nombre : desc.value.trim(), descripcion: desc.value.trim(), cantidad: c, costo: co }); cant.value = ''; desc.value = ''; alElegir(); pintar(); cant.focus(); };
    hoja({ titulo: 'Nueva compra', cuerpo: [h('div', { class: 'fila-2' }, h('div', { class: 'campo' }, h('label', { for: 'nc-p' }, 'Proveedor'), selP), h('div', { class: 'campo' }, h('label', { for: 'nc-d' }, 'Fecha'), fe)),
      h('div', { class: 'campo' }, h('span', { class: 'etq' }, 'Cómo se pagó'), segmentos({ opciones: [{ valor: 'Efectivo', texto: 'Efectivo' }, { valor: 'Transferencia', texto: 'Transferencia' }, { valor: 'Crédito', texto: 'A crédito' }], valor: 'Efectivo', etiqueta: 'Forma de pago', alCambiar: async (v) => { E.forma = v; pintar(); } })), zonaV,
      h('h3', { class: 'titulo-seccion' }, 'Qué compraste'), zonaL,
      h('div', { class: 'campo' }, h('label', { for: 'nc-it' }, 'Agregar ítem'), selI), desc, h('div', { class: 'fila-2' }, cant, cos), h('button', { class: 'btn chico bloque sec', type: 'button', onClick: agregar }, 'Agregar a la compra'),
      h('div', { class: 'fila-2' }, h('div', { class: 'campo' }, h('label', { for: 'nc-f' }, 'N.º de factura (opcional)'), fac), h('div', { class: 'campo' }, h('label', { for: 'nc-i' }, 'IVA aparte (si aplica)'), iva)), zonaT, err],
    pie: (x) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { err.textContent = ''; if (!E.lineas.length) { err.textContent = 'Agrega al menos un ítem.'; return; }
      try { const r = await rpc('compra_registrar', { p: { proveedor: selP.value, forma_pago: E.forma, fecha: fe.value, factura: fac.value, iva: num(iva.value) || 0, vencimiento: E.forma === 'Crédito' ? ven.value : '', items: E.lineas.map((l) => ({ tipo: l.tipo, id: l.id, descripcion: l.descripcion, cantidad: l.cantidad, costo: l.costo })) } });
        x(); toast(r.estado === 'Pagada' ? 'Compra registrada y pagada' : 'Compra registrada: queda por pagar', 'ok'); ctx.refrescarResumen(); cargar(); } catch (z) { err.textContent = z.message; } }) }, 'Registrar compra'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => x() }, 'Cancelar')] });
    pintar();
  }
  async function pagar(c) {
    let lugares = []; try { lugares = (await rpc('dinero_resumen')).lugares || []; } catch (x) { toast(x.message, 'error'); return; }
    const cu = h('select', { class: 'entrada', id: 'cp-c' }, lugares.filter((l) => l.id !== 'CD-04').map((l) => h('option', { value: l.id, selected: l.id === 'CD-02' }, l.nombre))), err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo: 'Pagar a ' + c.proveedor, cuerpo: [h('p', null, 'Se descontarán ', h('b', null, dinero(c.total)), ' de la cuenta que elijas.'), h('div', { class: 'campo' }, h('label', { for: 'cp-c' }, 'Sale de'), cu, err)],
      pie: (x) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('compra_pagar', { p: { id: c.id, cuenta: cu.value } }); x(); toast('Pago registrado', 'ok'); ctx.refrescarResumen(); cargar(); } catch (z) { err.textContent = z.message; } }) }, 'Registrar pago'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => x() }, 'Cancelar')] });
  }
  async function anular(c) {
    const m = await pedirTexto({ titulo: 'Anular compra', etiqueta: 'Motivo', rapidas: ['Error al registrar', 'Se devolvió la compra'], ok: 'Anular compra' }); if (!m) return;
    try { await rpc('compra_anular', { p: { id: c.id, motivo: m } }); toast('Compra anulada: el stock y el dinero se revirtieron', 'ok'); ctx.refrescarResumen(); cargar(); } catch (x) { toast(x.message, 'error'); }
  }
  function detalle(c) {
    hoja({ titulo: c.proveedor + ' · ' + fecha(c.fecha), cuerpo: [h('div', { class: 'lista' }, c.items.map((i) => h('div', { class: 'fila' }, h('div', { class: 'cuerpo' }, h('b', null, i.descripcion), h('span', { class: 'm' }, Number(i.cantidad) + ' × ' + dinero(i.costo))), h('b', null, dinero(i.total))))),
      h('p', { class: 'm' }, [c.factura ? 'Factura ' + c.factura : null, c.iva > 0 ? 'IVA ' + dinero(c.iva) : null, c.forma_pago, c.estado === 'Pendiente' ? 'Vence ' + fecha(c.vencimiento) : c.fecha_pago ? 'Pagada ' + fecha(c.fecha_pago) : null].filter(Boolean).join(' · ')), h('p', { class: 'total-compra' }, 'Total ', h('b', null, dinero(c.total)))],
    pie: (x) => [c.estado === 'Pendiente' && ctx.puede('finanzas') ? h('button', { class: 'btn bloque', type: 'button', onClick: () => { x(); pagar(c); } }, 'Pagar ahora') : null,
      c.estado !== 'Anulada' && ctx.esAdmin() ? h('button', { class: 'btn bloque fantasma peligro', type: 'button', onClick: () => { x(); anular(c); } }, 'Anular compra') : null, h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => x() }, 'Cerrar')] });
  }
  async function cargar() {
    try {
      const [l, i, p] = await Promise.all([rpc('compras_listar', { p: { estado: filtro } }), rpc('inventario_listar'), rpc('proveedores_listar')]); inv = i; provs = p; const pp = i.por_pagar;
      llenar(zona, h('div', { class: 'd-cuerpo' }, pp.n ? h('div', { class: 'aviso-fila' + (pp.vencidas ? ' mal' : '') }, h('b', null, dinero(pp.total) + ' por pagar'), h('span', { class: 'm' }, pp.n + (pp.n === 1 ? ' compra a crédito' : ' compras a crédito') + (pp.vencidas ? ' · ' + pp.vencidas + ' vencida' + (pp.vencidas === 1 ? '' : 's') : ''))) : null,
        segmentos({ opciones: [{ valor: '', texto: 'Todas' }, { valor: 'Pendiente', texto: 'Por pagar' }], valor: filtro, etiqueta: 'Filtrar compras', alCambiar: async (v) => { filtro = v; cargar(); } }),
        l.length ? h('div', { class: 'lista' }, l.map((c) => h('button', { class: 'fila fila-enlace' + (c.estado === 'Anulada' ? ' anulado' : ''), type: 'button', onClick: () => detalle(c) },
          h('div', { class: 'cuerpo' }, h('b', null, c.proveedor), h('span', { class: 'm' }, fecha(c.fecha) + ' · ' + c.items.length + (c.items.length === 1 ? ' ítem' : ' ítems') + ' · ' + c.forma_pago)),
          c.estado === 'Pendiente' ? h('span', { class: 'sello ' + (c.dias < 0 ? 'mal' : 'aviso') }, c.dias < 0 ? 'Vencida hace ' + Math.abs(c.dias) + ' d' : 'Vence ' + fecha(c.vencimiento)) : h('span', { class: 'sello ' + SELLO[c.estado] }, c.estado), h('b', null, dinero(c.total)))))
          : vacio(filtro ? 'Nada por pagar' : 'Aún no hay compras', filtro ? 'Todo está al día.' : 'Registra cada compra para que el stock, el costo y el dinero cuadren solos.', filtro ? null : h('button', { class: 'btn', type: 'button', onClick: nueva }, 'Nueva compra')),
        h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Proveedores'), h('div', { class: 'lista' }, h('button', { class: 'fila fila-enlace', type: 'button', onClick: proveedores }, h('div', { class: 'cuerpo' }, h('b', null, 'Ver y editar proveedores'), h('span', { class: 'm' }, provs.length + (provs.length === 1 ? ' registrado' : ' registrados')))))))); 
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }
  bN.addEventListener('click', () => { if (inv) nueva(); });
  llenar(zona, cargando(3)); await cargar();
  return raiz;
}
