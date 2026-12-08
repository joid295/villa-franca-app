/* Piezas compartidas del área Dinero: hoja para registrar movimientos, contador de billetes y fechas. */
import { h, hoja, toast, conBoton, segmentos, dinero } from '../ui.js';
import { rpc } from '../api.js';

export const CATEGORIAS = { Gasto: ['Compras', 'Servicios', 'Sueldos', 'Mantenimiento', 'Transporte', 'Otros'], Ingreso: ['Aporte', 'Otros ingresos'], Traspaso: [] };
const ZONA = 'America/Guayaquil';
export const diaClave = (iso) => new Date(iso).toLocaleDateString('en-CA', { timeZone: ZONA });
export const diaTexto = (iso) => {
  const k = diaClave(iso), hoy = diaClave(Date.now()), ayer = diaClave(Date.now() - 864e5);
  if (k === hoy) return 'Hoy'; if (k === ayer) return 'Ayer';
  const t = new Date(iso).toLocaleDateString('es-EC', { timeZone: ZONA, weekday: 'long', day: 'numeric', month: 'long' }); return t.charAt(0).toUpperCase() + t.slice(1);
};
export const horaTexto = (iso) => new Date(iso).toLocaleTimeString('es-EC', { timeZone: ZONA, hour: '2-digit', minute: '2-digit' });
export const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN; };

/* Contador de efectivo: escribe el total o cuenta billete por billete. */
const DENOM = [['Billetes', 'b', [100, 50, 20, 10, 5, 1]], ['Monedas', 'm', [1, 0.5, 0.25, 0.1, 0.05, 0.01]]];
export function contador(inicial, alCambiar) {
  const cant = {}, total = h('input', { class: 'entrada', id: 'ct-total', inputmode: 'decimal', autocomplete: 'off', value: inicial != null ? String(inicial) : '', 'aria-label': 'Total contado' });
  const filas = DENOM.map(([nombre, pre, ds]) => h('div', { class: 'ct-grupo' }, h('h3', null, nombre), h('div', { class: 'ct-rejilla' }, ds.map((d) => {
    const id = pre + d, n = h('b', { class: 'ct-n' }, '0'); cant[id] = 0;
    const caja = h('div', { class: 'ct-den' });
    const act = (dx) => {
      cant[id] = Math.max(0, cant[id] + dx); n.textContent = String(cant[id]); caja.classList.toggle('con', cant[id] > 0);
      const s = DENOM.reduce((t, [, q, lista]) => t + lista.reduce((u, v) => u + v * cant[q + v], 0), 0);
      total.value = (Math.round(s * 100) / 100).toFixed(2); alCambiar && alCambiar(num(total.value));
    };
    caja.append(h('span', null, d >= 1 ? '$' + d : Math.round(d * 100) + '¢'),
      h('button', { type: 'button', class: 'ct-mas', 'aria-label': 'Quitar uno de ' + (nombre === 'Billetes' ? 'billete' : 'moneda') + ' ' + d, onClick: () => act(-1) }, '−'), n,
      h('button', { type: 'button', class: 'ct-mas', 'aria-label': 'Sumar uno de ' + (nombre === 'Billetes' ? 'billete' : 'moneda') + ' ' + d, onClick: () => act(1) }, '+'));
    return caja;
  }))));
  total.addEventListener('input', () => alCambiar && alCambiar(num(total.value)));
  const el = h('div', { class: 'contador' }, h('div', { class: 'campo' }, h('label', { for: 'ct-total' }, 'Total en efectivo'), total), h('details', { class: 'ct-det' }, h('summary', null, 'Contar billete por billete'), filas));
  return { el, valor: () => num(total.value), foco: () => total.focus() };
}

/* Hoja para registrar un gasto, ingreso o traspaso. `lugares` = [{id,nombre}]; `fijo` = {tipo,origen,limite} restringe la hoja. */
export function hojaMovimiento({ lugares, fijo, alGuardar }) {
  let tipo = (fijo && fijo.tipo) || 'Gasto', cat = '';
  const monto = h('input', { class: 'entrada', id: 'mv-m', inputmode: 'decimal', autocomplete: 'off', placeholder: '0.00' });
  const concepto = h('input', { class: 'entrada', id: 'mv-c', autocomplete: 'off', maxlength: '120' });
  const sel = (id, def) => h('select', { class: 'entrada', id }, lugares.map((l) => h('option', { value: l.id, selected: l.id === def }, l.nombre)));
  const origen = sel('mv-o', (fijo && fijo.origen) || 'CD-01'), destino = sel('mv-d', 'CD-02');
  const zonaCat = h('div', { class: 'chips' }), zonaO = h('div', { class: 'campo' }), zonaD = h('div', { class: 'campo' }), err = h('p', { class: 'err', role: 'alert' });
  const pintar = () => {
    zonaO.replaceChildren(h('label', { for: 'mv-o' }, tipo === 'Gasto' ? 'Sale de' : 'Desde'), origen); zonaO.hidden = tipo === 'Ingreso';
    zonaD.replaceChildren(h('label', { for: 'mv-d' }, tipo === 'Ingreso' ? 'Entra a' : 'Hacia'), destino); zonaD.hidden = tipo === 'Gasto';
    zonaCat.replaceChildren(...CATEGORIAS[tipo].map((c) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(c === cat), onClick: () => { cat = cat === c ? '' : c; pintar(); } }, c)));
    zonaCat.hidden = !CATEGORIAS[tipo].length;
  };
  const guardar = h('button', { class: 'btn bloque', type: 'button' });
  const rotulo = () => { guardar.textContent = tipo === 'Gasto' ? 'Guardar gasto' : tipo === 'Ingreso' ? 'Guardar ingreso' : 'Guardar traspaso'; };
  pintar(); rotulo();
  const sg = fijo ? null : segmentos({ etiqueta: 'Tipo de movimiento', opciones: [{ valor: 'Gasto', texto: 'Gasto' }, { valor: 'Ingreso', texto: 'Ingreso' }, { valor: 'Traspaso', texto: 'Traspaso' }], valor: tipo, alCambiar: async (v) => { tipo = v; cat = ''; pintar(); rotulo(); } });
  hoja({ titulo: fijo ? 'Gasto desde la caja' : 'Registrar movimiento', cuerpo: [sg,
    fijo && fijo.limite ? h('p', { class: 'm' }, 'Desde la caja solo se pagan gastos de hasta ' + dinero(fijo.limite) + '. Para más, lo registra el administrador.') : null,
    h('div', { class: 'campo' }, h('label', { for: 'mv-m' }, 'Monto'), monto), zonaO, zonaD, zonaCat,
    h('div', { class: 'campo' }, h('label', { for: 'mv-c' }, 'Concepto'), concepto, err)],
  pie: (c) => { guardar.onclick = (e) => conBoton(guardar, async () => {
    const m = num(monto.value); err.textContent = '';
    if (!(m > 0)) { err.textContent = 'Escribe un monto mayor a cero.'; monto.focus(); return; }
    if (concepto.value.trim().length < 3) { err.textContent = 'Escribe en qué se usó o de dónde viene (mínimo 3 letras).'; concepto.focus(); return; }
    if (tipo === 'Traspaso' && origen.value === destino.value) { err.textContent = 'Elige dos lugares distintos.'; return; }
    const p = { tipo, monto: m, categoria: cat || null, concepto: concepto.value.trim() };
    if (tipo !== 'Ingreso') p.origen = origen.value; if (tipo !== 'Gasto') p.destino = destino.value;
    try { await rpc('movimiento_registrar', { p }); toast('Registrado', 'ok'); c(); alGuardar && alGuardar(); } catch (x) { err.textContent = x.message; }
  }); return [guardar, h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')]; } });
}
