/* Hoy — Dashboard: el cielo marca la hora; debajo, solo lo que pide una acción y un resumen del día. */
import { h, llenar, toast, conBoton, dinero, saludoHora, fechaLarga, vacio, fase, frase, paisaje, cabana } from '../ui.js';
import { rpc } from '../api.js';
import { ecFecha } from './reservas.js';

export default async function hoy(ctx) {
  const nombre = (ctx.perfil.nombre || '').split(' ')[0];
  const frase_estado = h('p', { class: 'estado-linea' }), cuerpo = h('div', { class: 'hoy-grid' });
  const ocup = h('div');
  const raiz = h('div', null,
    h('header', { class: 'escena', 'data-cielo': fase() }, paisaje(), h('div', { class: 'dentro' }, h('div', { class: 'texto' }, h('h1', null, saludoHora() + ', ' + nombre), h('p', { class: 'fecha' }, fechaLarga()), h('p', { class: 'voz' }, frase()), frase_estado), h('div', { class: 'sello' }, h('img', { src: 'img/emblema.png', alt: 'Villa Franca del Castillo' })))),
    h('main', { class: 'pagina ancha sube' }, ctx.puede('vender') ? h('a', { class: 'btn bloque', href: '#/pedido' }, 'Tomar un pedido') : null, ocup, cuerpo));
  if (ctx.puede('hospedaje')) cargarOcupacion();
  async function cargarOcupacion() {
    try {
      const hoyF = ecFecha(Date.now()), d = await rpc('reservas_rango', { p_desde: hoyF, p_hasta: hoyF });
      const est = (a) => { const vivas = ['Pendiente de anticipo', 'Confirmada', 'En casa']; const r = d.reservas.find((x) => vivas.includes(x.estado) && x.alpinas && x.alpinas.some((y) => y.id === a.id)); const b = d.bloqueos.some((x) => x.alpina === a.id);
        const nom = (r && r.cliente || '').split(' ').slice(0, 2).join(' ');
        if (b) return ['', 'Bloqueada']; if (((ctx.resumen() || {}).limpieza || []).some((l) => l.id === a.id)) return ['limpia', 'Por limpiar']; if (!r) return ['', 'Libre hoy'];
        if (r.estado === 'En casa') return [ecFecha(r.salida) === hoyF ? 'sale' : 'casa', ecFecha(r.salida) === hoyF ? 'Sale hoy · ' + nom : 'En casa · ' + nom];
        return ecFecha(r.llegada) === hoyF ? ['llega', 'Llega hoy · ' + nom] : ['', 'Reservada · ' + nom]; };
      llenar(ocup, h('div', { class: 'divisor' }, h('h2', null, 'La aldea esta noche')), h('div', { class: 'aldea' }, d.alpinas.map((a) => { const [k, tx] = est(a); const c = cabana(); return h('a', { class: 'alp ' + k, href: '#/reservas' }, c, h('b', null, a.nombre), h('span', null, tx)); })));
    } catch (e) { /* sin permiso o sin red: no se muestra */ }
  }

  function pintar(r) {
    r = r || {}; const c = r.comandas || {}, acc = [];
    const listas = c.listas || 0, pend = c.pendientes || 0, prep = c.enPreparacion || 0;
    if (listas && ctx.puede('vender')) acc.push(h('a', { class: 'accion ok', href: '#/cuentas' }, h('span', { class: 'n' }, listas), h('div', { class: 'cuerpo' }, h('div', { class: 't' }, listas === 1 ? 'Pedido listo para entregar' : 'Pedidos listos para entregar'), h('div', { class: 's' }, 'Llévalos a la mesa'))));
    if ((pend || prep) && (ctx.puede('preparar_cocina') || ctx.puede('preparar_barra'))) acc.push(h('a', { class: 'accion', href: '#/cocina' }, h('span', { class: 'n' }, pend), h('div', { class: 'cuerpo' }, h('div', { class: 't' }, pend === 1 ? 'Pedido por empezar' : 'Pedidos por empezar'), h('div', { class: 's' }, prep + ' en preparación'))));
    if (r.porVerificar > 0) acc.push(h('a', { class: 'accion alta', href: '#/verificar' }, h('span', { class: 'n' }, r.porVerificar), h('div', { class: 'cuerpo' }, h('div', { class: 't' }, 'Transferencias por verificar'), h('div', { class: 's' }, 'Confirma en el banco que llegó el dinero'))));
    const nPend = pend + listas + (r.porVerificar || 0);
    frase_estado.textContent = acc.length ? (nPend === 1 ? '1 cosa espera tu atención' : nPend + ' cosas esperan tu atención') : 'Todo en orden por ahora';
    const sec = [];
    if (acc.length) sec.push(h('section', null, h('div', { class: 'divisor' }, h('h2', null, 'Requiere acción')), acc));
    else if (ctx.puede('vender') || ctx.puede('preparar_cocina')) sec.push(h('div', { class: 'todo-bien', style: 'margin-top:16px' }, h('b', null, 'Nada pendiente'), h('span', { class: 'm' }, 'Cuando entre un pedido o un pago, aparecerá aquí.')));
    if (r.cuentas) sec.push(h('a', { class: 'tarjeta tarjeta-enlace', href: '#/cuentas', style: 'margin-top:16px' }, h('div', { class: 'cab-tarjeta' }, h('h2', null, 'Por cobrar'), h('span', { class: 'm' }, r.cuentas.abiertas + (r.cuentas.abiertas === 1 ? ' cuenta abierta' : ' cuentas abiertas'))), h('p', { class: 'grande', style: 'margin-top:8px' }, dinero(r.cuentas.porCobrar))));
    if (r.cobradoHoy) { const e = Number(r.cobradoHoy.efectivo), tr = Number(r.cobradoHoy.transferencia);
      sec.push(h('div', { class: 'tarjeta destacada' }, h('div', { class: 'cab-tarjeta' }, h('h2', null, 'Cobrado hoy'), h('b', { class: 'grande', style: 'font-size:var(--t-xl)' }, dinero(e + tr))),
        h('div', { class: 'cifras', style: 'grid-template-columns:1fr 1fr' }, h('div', { class: 'cifra' }, h('b', { style: 'font-size:1.2rem' }, dinero(e)), h('span', null, 'Efectivo')), h('div', { class: 'cifra' }, h('b', { style: 'font-size:1.2rem' }, dinero(tr)), h('span', null, 'Transferencia'))))); }
    if (r.llegadasHoy) {
      const ir = (x) => () => { try { sessionStorage.setItem('vf_abrir', x.id); } catch (e) { /* ignorar */ } };
      const filaR = (x, accion) => h('a', { class: 'fila fila-enlace', href: '#/reservas', onClick: ir(x) }, h('div', { class: 'cuerpo' }, h('div', { class: 't' }, x.nombre), h('div', { class: 's' }, (x.alpinas || 'Sin alpina') + ' · ' + x.hora)), h('span', { class: 'etiqueta ' + (accion === 'Check-in' ? 'farol' : accion === 'Check-out' ? 'farol' : 'ok') }, accion));
      const lleg = r.llegadasHoy, sal = r.salidasLista || [], lim = r.limpieza || [];
      sec.push(h('div', { class: 'tarjeta movimiento' }, h('div', { class: 'cab-tarjeta' }, h('h2', null, 'Movimiento de hoy'), h('span', { class: 'm' }, lleg.length + (lleg.length === 1 ? ' llegada' : ' llegadas') + ' · ' + (r.salidasHoy || 0) + (r.salidasHoy === 1 ? ' salida' : ' salidas'))),
        lleg.length || sal.length || lim.length ? h('div', { class: 'lista plana' }, lleg.map((x) => filaR(x, x.estado === 'En casa' ? 'En casa' : 'Check-in')), sal.map((x) => filaR(x, 'Check-out')),
          lim.map((a) => h('div', { class: 'fila' }, h('div', { class: 'cuerpo' }, h('div', { class: 't' }, a.nombre), h('div', { class: 's' }, 'Por limpiar')), h('button', { class: 'btn chico sec', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('alpina_estado', { p: { alpina: a.id, estado: 'Disponible' } }); toast(a.nombre + ' lista para recibir huéspedes', 'ok'); await ctx.refrescarResumen(); } catch (er) { toast(er.message, 'error'); } }) }, 'Ya está lista'))))
          : h('p', { class: 'm', style: 'margin-top:6px' }, 'Sin llegadas ni salidas hoy.'))); }
    llenar(cuerpo, sec);
  }
  const alResumen = (e) => pintar(e.detail);
  window.addEventListener('resumen', alResumen); ctx.alLimpiar(() => window.removeEventListener('resumen', alResumen));
  const ini = ctx.resumen(); pintar(ini || {}); if (!ini) await ctx.refrescarResumen();
  const esc = raiz.querySelector('.escena'); if (esc) { let q = 0; const mover = () => { q = 0; esc.style.setProperty('--py', Math.min(40, window.scrollY * .28).toFixed(1)); }; const alScroll = () => { if (!q) q = requestAnimationFrame(mover); }; window.addEventListener('scroll', alScroll, { passive: true }); ctx.alLimpiar(() => window.removeEventListener('scroll', alScroll)); }
  return raiz;
}
