/* Hoy — Dashboard: el cielo marca la hora; debajo, solo lo que pide una acción y un resumen del día. */
import { h, llenar, icono, toast, conBoton, dinero, saludoHora, fechaLarga, vacio, fase, frase, paisaje, cabana, mapaVilla, glifoVF } from '../ui.js';
import { rpc } from '../api.js';
import { ecFecha } from './reservas.js';
import { planoChico } from './plano.js';

export default async function hoy(ctx) {
  const nombre = (ctx.perfil.nombre || '').split(' ')[0];
  const frase_estado = h('p', { class: 'estado-linea' }), cuerpo = h('div', { class: 'hoy-grid' });
  const miTurno = h('div', { class: 'mi-turno-zona' }), ocup = h('div'), evHoy = h('div'), mesasHoy = h('div'), turnoEl = h('div', { class: 'turno-zona' });
  const heroe = h('section', { class: 'heroe' }, glifoVF(), h('span', { class: 'et' }, 'Cobrado hoy'), h('div', { class: 'monto' }), h('p', { class: 'det' }, 'Aún no hay cobros hoy'), h('div', { class: 'semana' }));
  const atajos = h('nav', { class: 'atajos', 'aria-label': 'Atajos', hidden: !(ctx.puede('vender') || ctx.puede('hospedaje')) },
    ctx.puede('vender') ? h('a', { class: 'a1', href: '#/pedido' }, h('i', null, icono('pedido')), 'Pedido') : null,
    ctx.puede('vender') ? h('a', { class: 'a2', href: '#/cuentas' }, h('i', null, icono('cuentas')), 'Cobrar') : null,
    ctx.puede('vender') ? h('a', { class: 'a5', href: '#/pasadia' }, h('i', null, icono('servicio')), 'Pasadía') : null,
    ctx.puede('hospedaje') ? h('a', { class: 'a3', href: '#/reservas/nueva' }, h('i', null, icono('reservas')), 'Reservar') : null,
    ctx.puede('vender') && (ctx.puede('preparar_cocina') || ctx.puede('preparar_barra')) ? h('a', { class: 'a4', href: '#/cocina' }, h('i', null, icono('cocina')), 'Cocina') : (ctx.puede('hospedaje') ? h('a', { class: 'a4', href: '#/encasa' }, h('i', null, icono('hospedaje')), 'En casa') : null));
  const modo = ctx.puede('verificar_pagos') ? 'dinero' : ctx.puede('vender') ? 'mesero' : 'cocina';
  function pintarHeroe(r) {
    r = r || {}; const c = r.comandas || {}; const m = heroe.querySelector('.monto'), et = heroe.querySelector('.et'), det = heroe.querySelector('.det'); heroe.dataset.modo = modo;
    if (modo === 'dinero') { const e = Number((r.cobradoHoy || {}).efectivo || 0), tr = Number((r.cobradoHoy || {}).transferencia || 0), total = e + tr; const [en, de] = total.toFixed(2).split('.'); et.textContent = 'Cobrado hoy'; llenar(m, '$' + en, h('small', null, '.' + de)); det.textContent = total > 0 ? 'Efectivo ' + dinero(e) + ' · Transferencia ' + dinero(tr) : 'Aún no hay cobros hoy'; }
    else if (modo === 'mesero') { const n = Number(c.listas || 0); et.textContent = n === 1 ? 'Pedido listo para llevar' : 'Pedidos listos para llevar'; m.textContent = String(n); const ab = r.cuentas ? Number(r.cuentas.abiertas || 0) : 0; det.textContent = ab ? ab + (ab === 1 ? ' cuenta abierta' : ' cuentas abiertas') + ' en el salón' : 'No hay cuentas abiertas'; }
    else { const n = Number(c.pendientes || 0); et.textContent = n === 1 ? 'Pedido por empezar' : 'Pedidos por empezar'; m.textContent = String(n); det.textContent = (c.enPreparacion || 0) + ' en preparación · ' + (c.listas || 0) + ' listos'; }
  }
  pintarHeroe({});
  const raiz = h('div', null,
    h('header', { class: 'cab-hoy' }, h('span', { class: 'avatar' }, (nombre[0] || 'V').toUpperCase()), h('div', { class: 'quien' }, h('span', null, saludoHora()), h('b', null, nombre)), frase_estado),
    turnoEl, miTurno, heroe, atajos,
    h('main', { class: 'pagina ancha sube' }, evHoy, mesasHoy, ...(modo === 'dinero' ? [cuerpo, ocup] : [ocup, cuerpo])));
  if (ctx.puede('vender')) cargarMiTurno();
  if (ctx.puede('hospedaje')) cargarOcupacion();
  cargarEventos(); if (ctx.puede('vender')) cargarMesas();
  /* Turno de servicio a un toque: las llamadas de mesa llegan solo a quien lo marcó. */
  async function cargarMiTurno() {
    try {
      const t = await rpc('turno_servicio'), yo = t.equipo.find((x) => x.id === t.yo_id); if (!yo) { llenar(miTurno); return; }
      const pintarT = (on) => llenar(miTurno, h('button', { class: 'mi-turno' + (on ? ' activo' : ''), type: 'button', 'aria-pressed': String(on), onClick: async (e) => { const b = e.currentTarget; b.disabled = true; try { await rpc('turno_servicio_set', { p: { usuario: t.yo_id, en_turno: !on } }); toast(on ? 'Turno terminado' : 'Turno marcado · recibes las llamadas', 'ok'); pintarT(!on); } catch (x) { toast(x.message, 'error'); b.disabled = false; } } }, h('i', null), h('b', null, on ? 'Estás de turno' : 'Marcar mi turno'), h('span', null, on ? 'Toca para terminar' : 'Para recibir llamadas de mesa')));
      pintarT(!!yo.en_turno);
    } catch (x) { llenar(miTurno); }
  }
  /* Reservas de mesa de hoy: cuántas faltan por llegar y la próxima. */
  async function cargarMesas() {
    try {
      const d = await rpc('mesas_dia', { p_fecha: ecFecha(Date.now()) }), pend = d.reservas.filter((r) => r.estado === 'Reservada'); if (!pend.length) { llenar(mesasHoy); return; }
      const s = pend[0], n = pend.reduce((t, r) => t + r.personas, 0);
      llenar(mesasHoy, h('a', { class: 'aviso-fila', href: '#/mesas', style: 'text-decoration:none;color:inherit;margin-bottom:var(--e4)' }, h('b', null, pend.length + (pend.length === 1 ? ' reserva de mesa por llegar' : ' reservas de mesa por llegar')), h('span', { class: 'm' }, 'Próxima: ' + String(s.hora).slice(0, 5) + ' · ' + s.nombre + ' · ' + (s.mesaNombres || []).join(' y ') + ' · ' + n + ' personas en total')));
    } catch (x) { /* sin permiso o sin red */ }
  }
  /* Evento en curso: quién, qué zonas ocupa (plano) y qué cambia hoy en la operación. */
  async function cargarEventos() {
    try {
      const ev = await rpc('eventos_hoy'); if (!ev.length) { llenar(evHoy); return; }
      llenar(evHoy, ev.map((e) => h('section', { class: 'tarjeta ev-hoy' },
        h('div', { class: 'ev-hoy-t' }, h('span', { class: 'etq ok' }, 'Evento hoy'), h('b', null, e.nombre), h('span', { class: 'm' }, [e.tipo, e.horaInicio ? String(e.horaInicio).slice(0, 5) + (e.horaFin ? '–' + String(e.horaFin).slice(0, 5) : '') : null, e.personas ? e.personas + ' personas' : null].filter(Boolean).join(' · '))),
        planoChico([...(e.usaComun ? ['comun'] : []), ...e.alpinas], {}),
        e.usaComun ? h('p', { class: 'aviso-fila' }, 'El área común es del evento: no se venden pasadías y la piscina es solo para ellos.') : h('p', { class: 'm' }, 'El área común sigue abierta para los huéspedes.'),
        Number(e.saldo) > 0 && ctx.puede('hospedaje') ? h('a', { class: 'btn chico sec', href: '#/eventos' }, 'Falta cobrar $' + Number(e.saldo).toFixed(2)) : null)));
    } catch (x) { /* sin permiso o sin red: no se muestra */ }
  }
  async function cargarOcupacion() {
    try {
      const hoyF = ecFecha(Date.now()), d = await rpc('reservas_rango', { p_desde: hoyF, p_hasta: hoyF });
      const est = (a) => { const vivas = ['Pendiente de anticipo', 'Confirmada', 'En casa']; const r = d.reservas.find((x) => vivas.includes(x.estado) && x.alpinas && x.alpinas.some((y) => y.id === a.id)); const b = d.bloqueos.some((x) => x.alpina === a.id);
        const nom = (r && r.cliente || '').split(' ').slice(0, 2).join(' ');
        if (b) return ['', 'Bloqueada']; if (((ctx.resumen() || {}).limpieza || []).some((l) => l.id === a.id)) return ['limpia', 'Por limpiar']; if (!r) return ['', 'Libre hoy'];
        if (r.estado === 'En casa') return [ecFecha(r.salida) === hoyF ? 'sale' : 'casa', ecFecha(r.salida) === hoyF ? 'Sale hoy · ' + nom : 'En casa · ' + nom];
        return ecFecha(r.llegada) === hoyF ? ['llega', 'Llega hoy · ' + nom] : ['', 'Reservada · ' + nom]; };
      llenar(ocup, h('section', { class: 'villa' }, h('div', { class: 'cab-v' }, h('h2', null, 'Las alpinas'), h('span', null, 'esta noche')), h('div', { class: 'cabanas' }, d.alpinas.map((a) => { const [k, tx] = est(a); return h('a', { class: 'alp ' + k, href: '#/alpina/' + a.id }, cabana(), h('b', null, a.nombre), h('span', null, tx)); }))));
      pintarSemana(d);
    } catch (e) { /* sin permiso o sin red: no se muestra */ }
  }

  async function pintarSemana() {
    try {
      const hoyD = new Date(); const dow = (hoyD.getDay() + 6) % 7; const lun = new Date(hoyD); lun.setDate(hoyD.getDate() - dow); const dom = new Date(lun); dom.setDate(lun.getDate() + 6);
      const f = (x) => ecFecha(x.getTime()); const sem = await rpc('reservas_rango', { p_desde: f(lun), p_hasta: f(dom) });
      const dias = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
      llenar(heroe.querySelector('.semana'), dias.map((l, n) => { const dia = new Date(lun); dia.setDate(lun.getDate() + n); const ds = f(dia); const ocu = new Set(); (sem.reservas || []).forEach((r) => { if (!['Confirmada', 'En casa', 'Pendiente de anticipo'].includes(r.estado)) return; if (ecFecha(r.llegada) <= ds && ds < ecFecha(r.salida)) (r.alpinas || []).forEach((y) => ocu.add(y.id)); }); return h('div', { class: 'dia' + (n === dow ? ' hoy' : ''), title: ocu.size + ' de 4 alpinas' }, h('i', { style: '--n:' + (ocu.size / 4) }), h('b', null, l)); }));
    } catch (e) { /* sin permiso */ }
  }

  function pintar(r) {
    r = r || {}; const c = r.comandas || {}, acc = [];
    const listas = c.listas || 0, pend = c.pendientes || 0, prep = c.enPreparacion || 0;
    if (listas && ctx.puede('vender')) acc.push(h('a', { class: 'accion ok', href: '#/cuentas' }, h('span', { class: 'n' }, listas), h('div', { class: 'cuerpo' }, h('div', { class: 't' }, listas === 1 ? 'Pedido listo para entregar' : 'Pedidos listos para entregar'), h('div', { class: 's' }, 'Llévalos a la mesa'))));
    if ((pend || prep) && (ctx.puede('preparar_cocina') || ctx.puede('preparar_barra'))) acc.push(h('a', { class: 'accion', href: '#/cocina' }, h('span', { class: 'n' }, pend), h('div', { class: 'cuerpo' }, h('div', { class: 't' }, pend === 1 ? 'Pedido por empezar' : 'Pedidos por empezar'), h('div', { class: 's' }, prep + ' en preparación'))));
    if (r.porVerificar > 0) acc.push(h('a', { class: 'accion alta', href: '#/verificar' }, h('span', { class: 'n' }, r.porVerificar), h('div', { class: 'cuerpo' }, h('div', { class: 't' }, 'Por verificar'), h('div', { class: 's' }, 'Transferencias y cierres de caja'))));
    if (r.clientes && (r.clientes.pedidos > 0 || r.clientes.llamadas > 0)) acc.unshift(h('a', { class: 'accion alta', href: '#/avisos' }, h('span', { class: 'n' }, r.clientes.pedidos + r.clientes.llamadas), h('div', { class: 'cuerpo' }, h('div', { class: 't' }, 'Clientes esperando'), h('div', { class: 's' }, (r.clientes.pedidos ? r.clientes.pedidos + (r.clientes.pedidos === 1 ? ' pedido por QR' : ' pedidos por QR') : '') + (r.clientes.pedidos && r.clientes.llamadas ? ' · ' : '') + (r.clientes.llamadas ? r.clientes.llamadas + (r.clientes.llamadas === 1 ? ' llamada' : ' llamadas') : '')))));
    if (r.fijos && r.fijos.vencidos > 0) acc.push(h('a', { class: 'accion alta', href: '#/pagosfijos' }, h('span', { class: 'n' }, r.fijos.vencidos), h('div', { class: 'cuerpo' }, h('div', { class: 't' }, r.fijos.vencidos === 1 ? 'Pago fijo vencido' : 'Pagos fijos vencidos'), h('div', { class: 's' }, 'Revisa cuáles faltan por pagar'))));
    if (r.caja && r.caja.abierta === false && ctx.puede('turno_caja') && (r.cuentas || r.cobradoHoy)) acc.push(h('a', { class: 'accion', href: '#/caja' }, h('span', { class: 'n' }, '·'), h('div', { class: 'cuerpo' }, h('div', { class: 't' }, 'La caja está cerrada'), h('div', { class: 's' }, 'Ábrela para empezar el turno'))));
    let opN = 0; const hr = new Date().getHours();
    if (r.turno) { const m = hr >= 16 ? ['cierre', 'Cierre del día'] : ['apertura', 'Apertura del día'], t = r.turno[m[0]];
      if (t && t.total > 0) { const falta = t.hechos < t.total, pct = Math.round((t.hechos / t.total) * 100); if (falta) opN += 1;
        llenar(turnoEl, h('a', { class: 'turno-card' + (falta ? ' pide' : ' listo'), href: '#/turno' }, h('div', { class: 'tc-txt' }, h('span', { class: 'tc-et' }, falta ? 'Turno · pendiente' : 'Turno · al día'), h('b', null, m[1]), h('span', { class: 'm' }, falta ? (t.total - t.hechos) + (t.total - t.hechos === 1 ? ' tarea por marcar' : ' tareas por marcar') : 'Todas las tareas marcadas')),
          h('div', { class: 'tc-prog', role: 'img', 'aria-label': pct + ' por ciento hecho' }, h('i', { style: 'width:' + pct + '%' })), h('span', { class: 'tc-n' }, t.hechos + '/' + t.total))); } else llenar(turnoEl); }
    if (r.mant && (r.mant.urgentes > 0 || r.mant.vencidos > 0)) { opN += r.mant.urgentes + r.mant.vencidos; acc.push(h('a', { class: 'accion alta', href: '#/mantenimiento' }, h('span', { class: 'n' }, r.mant.urgentes + r.mant.vencidos), h('div', { class: 'cuerpo' }, h('div', { class: 't' }, 'Mantenimiento'), h('div', { class: 's' }, [r.mant.urgentes ? r.mant.urgentes + (r.mant.urgentes === 1 ? ' problema urgente' : ' problemas urgentes') : '', r.mant.vencidos ? r.mant.vencidos + (r.mant.vencidos === 1 ? ' revisión vencida' : ' revisiones vencidas') : ''].filter(Boolean).join(' · '))))); }
    if (r.stock && r.stock.bajos > 0) { opN += 1; acc.push(h('a', { class: 'accion alta', href: '#/stock' }, h('span', { class: 'n' }, r.stock.bajos), h('div', { class: 'cuerpo' }, h('div', { class: 't' }, r.stock.bajos === 1 ? 'Insumo con stock bajo' : 'Insumos con stock bajo'), h('div', { class: 's' }, 'Por debajo del mínimo: toca comprar')))); }
    if (r.compras && r.compras.vencidas > 0) { opN += 1; acc.push(h('a', { class: 'accion alta', href: '#/stock' }, h('span', { class: 'n' }, r.compras.vencidas), h('div', { class: 'cuerpo' }, h('div', { class: 't' }, r.compras.vencidas === 1 ? 'Compra por pagar vencida' : 'Compras por pagar vencidas'), h('div', { class: 's' }, 'Pasó la fecha de pago al proveedor')))); }
    if (r.objetos > 0) { acc.push(h('a', { class: 'accion', href: '#/objetos' }, h('span', { class: 'n' }, r.objetos), h('div', { class: 'cuerpo' }, h('div', { class: 't' }, r.objetos === 1 ? 'Objeto olvidado guardado' : 'Objetos olvidados guardados'), h('div', { class: 's' }, 'Pendientes de entregar')))); }
    const nPend = pend + listas + (r.porVerificar || 0) + (r.fijos ? Number(r.fijos.vencidos || 0) : 0) + (r.clientes ? Number(r.clientes.pedidos || 0) + Number(r.clientes.llamadas || 0) : 0) + opN;
    frase_estado.textContent = acc.length ? (nPend === 1 ? '1 cosa espera tu atención' : nPend + ' cosas esperan tu atención') : 'Todo en orden por ahora';
    const sec = [];
    if (r.cuentas) sec.push(h('a', { class: 'tarjeta tarjeta-enlace', href: '#/cuentas', style: 'margin-top:16px' }, h('div', { class: 'cab-tarjeta' }, h('h2', null, 'Por cobrar'), h('span', { class: 'm' }, r.cuentas.abiertas + (r.cuentas.abiertas === 1 ? ' cuenta abierta' : ' cuentas abiertas'))), h('p', { class: 'grande', style: 'margin-top:8px' }, dinero(r.cuentas.porCobrar))));
    pintarHeroe(r);
    /* Llegadas, salidas y limpieza entran a la misma cola que los avisos: una sola lista, ordenada por urgencia. */
    if (r.llegadasHoy) {
      const ir = (x) => () => { try { sessionStorage.setItem('vf_abrir', x.id); } catch (e) { /* ignorar */ } };
      const fila = (x, cl, glifo, tit, sub) => h('a', { class: 'accion ' + cl, href: '#/reservas', 'data-p': glifo === 'sale' ? 3 : 4, onClick: ir(x) }, h('span', { class: 'n' }, glifo === 'sale' ? '←' : glifo === 'casa' ? '·' : '→'), h('div', { class: 'cuerpo' }, h('div', { class: 't' }, tit), h('div', { class: 's' }, sub)));
      (r.salidasLista || []).forEach((x) => acc.push(fila(x, 'alta', 'sale', 'Check-out · ' + x.nombre, (x.alpinas || 'Sin alpina') + ' · sale ' + x.hora)));
      r.llegadasHoy.filter((x) => x.estado !== 'En casa').forEach((x) => acc.push(fila(x, '', 'llega', 'Check-in · ' + x.nombre, (x.alpinas || 'Sin alpina') + ' · llega ' + x.hora)));
      (r.limpieza || []).forEach((a) => acc.push(h('div', { class: 'accion sin-flecha', 'data-p': 5 }, h('span', { class: 'n' }, '✦'), h('div', { class: 'cuerpo' }, h('div', { class: 't' }, a.nombre + ' por limpiar'), h('div', { class: 's' }, 'Márcala cuando esté lista')),
        h('button', { class: 'btn chico sec', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('alpina_estado', { p: { alpina: a.id, estado: 'Disponible' } }); toast(a.nombre + ' lista para recibir huéspedes', 'ok'); await ctx.refrescarResumen(); } catch (er) { toast(er.message, 'error'); } }) }, 'Ya está lista'))));
    }
    const PRIO = { '#/avisos': 1, '#/cuentas': 2, '#/cocina': modo === 'cocina' ? 1 : 2, '#/caja': 3, '#/verificar': 4, '#/mantenimiento': 6, '#/stock': 7, '#/pagosfijos': 7, '#/objetos': 9 };
    const prio = (el) => Number(el.dataset.p || PRIO[el.getAttribute('href')] || 8);
    acc.sort((x, y) => prio(x) - prio(y));
    const nTot = acc.length; frase_estado.textContent = nTot ? (nTot === 1 ? '1 cosa espera tu atención' : nTot + ' cosas esperan tu atención') : 'Todo en orden por ahora';
    if (acc.length) { const [primero, ...resto] = acc; primero.classList.add('ahora-1');
      sec.unshift(h('section', { class: 'cola-ahora' }, h('div', { class: 'divisor' }, h('h2', null, 'Qué hago ahora'), h('span', { class: 'm' }, 'En orden de urgencia')), primero, resto.slice(0, 3), resto.length > 3 ? h('details', { class: 'plegable mas-acc' }, h('summary', null, 'Ver ' + (resto.length - 3) + ' más'), resto.slice(3)) : null)); }
    else if (ctx.puede('vender') || ctx.puede('preparar_cocina') || ctx.puede('hospedaje')) sec.unshift(h('div', { class: 'todo-bien', style: 'margin-top:16px' }, h('b', null, 'Nada pendiente'), h('span', { class: 'm' }, 'Cuando entre un pedido, un pago o una llegada, aparecerá aquí.')));
    llenar(cuerpo, sec);
  }
  const alResumen = (e) => pintar(e.detail);
  window.addEventListener('resumen', alResumen); ctx.alLimpiar(() => window.removeEventListener('resumen', alResumen));
  const ini = ctx.resumen(); pintar(ini || {}); if (!ini) await ctx.refrescarResumen();
  const esc = raiz.querySelector('.escena'); if (esc) { let q = 0; const mover = () => { q = 0; esc.style.setProperty('--py', Math.min(40, window.scrollY * .28).toFixed(1)); }; const alScroll = () => { if (!q) q = requestAnimationFrame(mover); }; window.addEventListener('scroll', alScroll, { passive: true }); ctx.alLimpiar(() => window.removeEventListener('scroll', alScroll)); }
  return raiz;
}
