/* Negocio · Panorama — para el dueño: cómo va el mes en una sola pantalla (dinero, ocupación y reseñas), frente al mes anterior. */
import { h, llenar, dinero, cargando, errorCaja, vacio } from '../ui.js';
import { rpc } from '../api.js';
import { ecFecha } from './reservas.js';

const mesDe = (f) => f.slice(0, 7);
const mover = (m, n) => { const d = new Date(m + '-15T12:00:00'); d.setMonth(d.getMonth() + n); return d.toISOString().slice(0, 7); };
const finMes = (m) => { const d = new Date(m + '-01T12:00:00'); d.setMonth(d.getMonth() + 1); d.setDate(0); return d.toISOString().slice(0, 10); };
const dia = (f) => Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10)) / 864e5;
const nombreMes = (m) => { const t = new Date(m + '-15T12:00:00').toLocaleDateString('es-EC', { month: 'long' }); return t.charAt(0).toUpperCase() + t.slice(1); };
const gastosDe = (r) => Number(r.compras.total) + Number(r.gastos.fijos) + Number(r.gastos.otros);

export default async function panorama(ctx) {
  const zona = h('div'), raiz = h('main', { class: 'pagina ancha' }, h('header', { class: 'cab' }, h('h1', null, 'Panorama')), zona);
  const hoy = ecFecha(Date.now()), mes = mesDe(hoy), previo = mover(mes, -1);
  /* Noches de alpina ocupadas entre dos fechas (la salida no cuenta como noche). */
  function noches(d, desde, hasta) {
    let n = 0; (d.reservas || []).forEach((r) => { if (!['Confirmada', 'En casa', 'Finalizada', 'Pendiente de anticipo'].includes(r.estado)) return;
      const a = Math.max(dia(ecFecha(r.llegada)), dia(desde)), b = Math.min(dia(ecFecha(r.salida)) - 1, dia(hasta)); if (b >= a) n += (b - a + 1) * ((r.alpinas || []).length || 1); });
    return n;
  }
  const barra = (et, v, max, cl) => h('div', { class: 'pan-barra' }, h('span', null, et), h('div', { class: 'pan-pista' }, h('i', { class: cl || '', style: 'width:' + (max > 0 ? Math.max(2, Math.round((v / max) * 100)) : 0) + '%' })), h('b', null, dinero(v)));
  const delta = (a, b) => { if (!(b > 0)) return ''; const p = Math.round(((a - b) / b) * 100); return (p >= 0 ? '▲ ' : '▼ ') + Math.abs(p) + '% frente a ' + nombreMes(previo).toLowerCase(); };
  async function cargar() {
    try {
      const fin = finMes(mes), ini = mes + '-01';
      const [ra, rp, rango, rev] = await Promise.all([rpc('reporte_mes', { p: { mes } }), rpc('reporte_mes', { p: { mes: previo } }), rpc('reservas_rango', { p_desde: ini, p_hasta: fin }), rpc('resena_lista').catch(() => null)]);
      const vA = Number(ra.ventas.total), vP = Number(rp.ventas.total), gA = gastosDe(ra), gP = gastosDe(rp), res = vA - gA, tope = Math.max(vA, vP, gA, gP, 1);
      const nAlp = (rango.alpinas || []).length || 4, trans = dia(hoy) - dia(ini) + 1, resto = dia(fin) - dia(hoy);
      const usadas = noches(rango, ini, hoy), cap = nAlp * trans, pct = cap ? Math.round((usadas / cap) * 100) : 0;
      const futuras = resto > 0 ? noches(rango, ecFecha(Date.parse(hoy + 'T12:00:00Z') + 864e5), fin) : 0, capF = nAlp * resto;
      llenar(zona, h('div', { class: 'd-cuerpo' },
        h('section', { class: 'pan-heroe ' + (res >= 0 ? '' : 'alerta') }, h('span', { class: 'xs' }, 'Resultado de ' + nombreMes(mes).toLowerCase() + ' hasta hoy'), h('b', null, dinero(res)), h('span', { class: 'm' }, 'Vendido ' + dinero(vA) + ' − gastado ' + dinero(gA))),
        h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Dinero'),
          h('div', { class: 'pan-barras' }, barra('Ventas ' + nombreMes(mes), vA, tope, 'v'), barra('Gastos ' + nombreMes(mes), gA, tope, 'g'), barra('Ventas ' + nombreMes(previo), vP, tope, 'p'), barra('Gastos ' + nombreMes(previo), gP, tope, 'p')),
          h('p', { class: 'm' }, [delta(vA, vP) && 'Ventas ' + delta(vA, vP), delta(gA, gP) && 'Gastos ' + delta(gA, gP)].filter(Boolean).join(' · ') || 'Aún no hay un mes anterior con qué comparar.'),
          h('a', { class: 'btn chico fantasma', href: '#/reportes' }, 'Ver el detalle en Reportes')),
        h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Ocupación'),
          h('div', { class: 'cifras rep' }, h('div', { class: 'cifra' }, h('span', { class: 'xs' }, 'Del 1 a hoy'), h('b', null, pct + '%')), h('div', { class: 'cifra' }, h('span', { class: 'xs' }, 'Noches vendidas'), h('b', null, String(usadas))),
            resto > 0 ? h('div', { class: 'cifra' }, h('span', { class: 'xs' }, 'Ya reservado hasta fin de mes'), h('b', null, capF ? Math.round((futuras / capF) * 100) + '%' : '0%')) : null),
          h('p', { class: 'm' }, 'Una noche cuenta por cada alpina ocupada. Con ' + nAlp + ' alpinas, cada día tiene ' + nAlp + ' noches posibles.')),
        h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Reseñas'),
          rev && rev.total ? h('div', { class: 'cifras rep' }, h('div', { class: 'cifra' }, h('span', { class: 'xs' }, 'Promedio'), h('b', null, Number(rev.promedio).toFixed(1) + ' / 5')), h('div', { class: 'cifra' }, h('span', { class: 'xs' }, 'Registradas'), h('b', null, String(rev.total))))
            : vacio('Aún no hay reseñas', 'Cuando registres opiniones de huéspedes, el promedio aparece aquí.'),
          ctx.puede('resenas') ? h('a', { class: 'btn chico fantasma', href: '#/resenas' }, 'Ver reseñas') : null)));
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }
  llenar(zona, cargando(4)); await cargar();
  return raiz;
}
