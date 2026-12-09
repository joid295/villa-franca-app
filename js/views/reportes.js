/* Negocio · Reportes — Cómo va el día y el mes: ventas por área, lo que se gastó, presupuesto y el resumen para el contador. */
import { h, llenar, hoja, toast, conBoton, dinero, vacio, cargando, errorCaja, segmentos, confirmar } from '../ui.js';
import { rpc } from '../api.js';
import { num } from './dinero_comun.js';

const mesActual = () => new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 7);
const mesTxt = (m) => { const t = new Date(m + '-15T12:00:00').toLocaleDateString('es-EC', { month: 'long', year: 'numeric' }); return t.charAt(0).toUpperCase() + t.slice(1); };
const mover = (m, n) => { const d = new Date(m + '-15T12:00:00'); d.setMonth(d.getMonth() + n); return d.toISOString().slice(0, 7); };
const csv = (filas) => '﻿' + filas.map((f) => f.map((c) => '"' + String(c ?? '').replace(/"/g, '""') + '"').join(',')).join('\r\n');
function bajar(nombre, texto) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: 'text/csv;charset=utf-8' })); a.download = nombre; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }

export default async function reportes(ctx) {
  const zona = h('div'), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Reportes')), zona);
  let modo = 'mes', mes = mesActual();
  const cifra = (et, v, cl) => h('div', { class: 'cifra ' + (cl || '') }, h('span', { class: 'xs' }, et), h('b', null, dinero(v)));
  const fila = (et, v, sub) => h('div', { class: 'fila fijo' }, h('div', { class: 'cuerpo' }, h('b', null, et), sub ? h('span', { class: 'm' }, sub) : null), h('b', null, dinero(v)));
  function presupuesto(r) {
    const cats = ['Compras', 'Sueldos', 'Servicios básicos', 'Mantenimiento', 'Publicidad', 'Impuestos', 'Otros']; const ex = {}; (r.presupuesto || []).forEach((x) => { ex[x.categoria] = x.presupuesto; });
    const ins = cats.map((c) => h('input', { class: 'entrada', id: 'pr-' + c, inputmode: 'decimal', value: ex[c] || '' })), err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo: 'Presupuesto de ' + mesTxt(mes), cuerpo: [h('p', { class: 'm' }, 'Cuánto piensas gastar por categoría. Se compara con lo real en el reporte.'), cats.map((c, i) => h('div', { class: 'campo' }, h('label', { for: 'pr-' + c }, c), ins[i])), err],
      pie: (x) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('presupuesto_guardar', { p: { mes, items: cats.map((c, i) => ({ categoria: c, monto: num(ins[i].value) || 0 })) } }); x(); toast('Presupuesto guardado', 'ok'); cargar(); } catch (z) { err.textContent = z.message; } }) }, 'Guardar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => x() }, 'Cancelar')] });
  }
  function exportar(r) {
    const iva = Number(r.iva_pct) / 100, inc = !r.precios_incluyen_iva || /^s/i.test(r.precios_incluyen_iva), v = r.ventas;
    const base = (t) => (inc ? t / (1 + iva) : t), ivaV = (t) => (inc ? t - t / (1 + iva) : t * iva), f = [['Villa Franca del Castillo — Reporte para el contador'], ['Mes', r.mes], ['Los precios ya incluyen IVA', r.precios_incluyen_iva || 'POR CONFIRMAR (se asumió que sí)'], [], ['VENTAS', 'Base', 'IVA ' + r.iva_pct + '%', 'Total']];
    [['Restaurante', v.restaurante], ['Hospedaje', v.hospedaje], ['Piscina', v.piscina], ['Otros', v.otros]].forEach(([n, t]) => { const b = inc ? base(t) : t; f.push([n, b.toFixed(2), (inc ? ivaV(t) : ivaV(t)).toFixed(2), (inc ? t : t + ivaV(t)).toFixed(2)]); });
    f.push([], ['COMPRAS', 'Total', 'IVA pagado'], ['Compras del mes', r.compras.total.toFixed(2), r.compras.iva.toFixed(2)], [], ['GASTOS', 'Total']);
    (r.gastos.por_categoria || []).forEach((g) => f.push([g.categoria, Number(g.total).toFixed(2)])); f.push([], ['Ventas totales', v.total.toFixed(2)], ['Resultado del mes', Number(r.resultado).toFixed(2)]);
    bajar('contador-' + r.mes + '.csv', csv(f)); toast('Archivo listo para el contador', 'ok');
  }
  async function cerrar(r) {
    const ok = await confirmar({ titulo: 'Guardar cierre de ' + mesTxt(mes), texto: 'Se guarda una copia de las cifras de hoy. Si ya había un cierre de este mes, se reemplaza.', ok: 'Guardar cierre' }); if (!ok) return;
    try { await rpc('cierre_mensual', { p: { mes } }); toast('Cierre guardado', 'ok'); cargar(); } catch (z) { toast(z.message, 'error'); }
  }
  async function cargar() {
    try {
      if (modo === 'dia') {
        const d = await rpc('reporte_dia');
        return llenar(zona, ctlBarra(), h('div', { class: 'd-cuerpo' }, h('div', { class: 'cifras rep' }, cifra('Vendido hoy', d.ventas), cifra('Cobrado hoy', d.cobrado), cifra('Gastos hoy', d.gastos)),
          h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Cobros por método'), d.por_metodo.length ? h('div', { class: 'lista' }, d.por_metodo.map((x) => fila(x.metodo, x.total))) : vacio('Sin cobros hoy', 'Cuando se cobre algo aparecerá aquí.')),
          h('p', { class: 'm' }, d.pases_piscina + ' pases de piscina · ' + d.anulaciones + (d.anulaciones === 1 ? ' anulación' : ' anulaciones'))));
      }
      const r = await rpc('reporte_mes', { p: { mes } }), v = r.ventas, fin = ctx.puede('finanzas');
      llenar(zona, ctlBarra(), h('div', { class: 'd-cuerpo' }, h('div', { class: 'cifras rep' }, cifra('Ventas', v.total), cifra('Gastos y compras', r.compras.total + r.gastos.fijos + r.gastos.otros), cifra('Resultado', r.resultado, r.resultado >= 0 ? '' : 'alerta')),
        h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Ventas por área'), h('div', { class: 'lista' }, fila('Restaurante', v.restaurante, r.por_area.map((a) => (a.area === 'Ninguno' ? 'Sin área' : a.area) + ' ' + dinero(a.total)).join(' · ')), fila('Hospedaje', v.hospedaje), fila('Piscina', v.piscina), v.otros ? fila('Otros y ajustes', v.otros) : null)),
        r.top_productos.length ? h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Lo más vendido'), h('div', { class: 'lista' }, r.top_productos.map((p) => fila(p.producto, p.total, 'x' + Number(p.cant))))) : null,
        h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Gastos'), h('div', { class: 'lista' }, fila('Compras de inventario', r.compras.total, 'IVA pagado ' + dinero(r.compras.iva)), r.gastos.por_categoria.filter((g) => g.categoria !== 'Compras').map((g) => fila(g.categoria, g.total)))),
        r.presupuesto.length ? h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Presupuesto'), h('div', { class: 'lista' }, r.presupuesto.filter((p) => p.presupuesto > 0 || p.real > 0).map((p) => h('div', { class: 'fila fijo' }, h('div', { class: 'cuerpo' }, h('b', null, p.categoria), h('span', { class: 'm' }, 'Real ' + dinero(p.real) + ' de ' + dinero(p.presupuesto))), h('span', { class: 'sello ' + (p.real > p.presupuesto && p.presupuesto > 0 ? 'mal' : 'ok') }, p.presupuesto > 0 ? Math.round((p.real / p.presupuesto) * 100) + ' %' : 'Sin tope')))) ) : null,
        r.precios_incluyen_iva ? null : h('p', { class: 'm' }, 'Pendiente de confirmar: si tus precios ya incluyen el IVA. El archivo del contador asume que sí.'),
        h('div', { class: 'acciones-col' }, h('button', { class: 'btn bloque', type: 'button', onClick: () => exportar(r) }, 'Descargar para el contador'), fin ? h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => presupuesto(r) }, 'Presupuesto del mes') : null, fin ? h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => cerrar(r) }, r.cerrado ? 'Actualizar cierre guardado' : 'Guardar cierre del mes') : null)));
    } catch (e) { llenar(zona, ctlBarra(), errorCaja(e, cargar)); }
  }
  function ctlBarra() {
    return h('div', { class: 'barra-ctl' }, segmentos({ opciones: [{ valor: 'mes', texto: 'Mes' }, { valor: 'dia', texto: 'Hoy' }], valor: modo, etiqueta: 'Periodo', alCambiar: (v) => { modo = v; llenar(zona, cargando(4)); cargar(); } }),
      modo === 'mes' ? h('div', { class: 'selector-mes' }, h('button', { class: 'btn chico fantasma', type: 'button', 'aria-label': 'Mes anterior', onClick: () => { mes = mover(mes, -1); cargar(); } }, '‹'), h('b', null, mesTxt(mes)), h('button', { class: 'btn chico fantasma', type: 'button', 'aria-label': 'Mes siguiente', disabled: mes >= mesActual(), onClick: () => { mes = mover(mes, 1); cargar(); } }, '›')) : null);
  }
  llenar(zona, cargando(4)); await cargar();
  return raiz;
}
