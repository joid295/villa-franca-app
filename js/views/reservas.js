/* Reservas — Calendar: una fila por alpina, un día por columna. Toca una reserva para verla o una celda libre para reservar. */
import { h, llenar, dinero, vacio, hoja, toast, pedirTexto, conBoton, cargando, exito, confirmar } from '../ui.js';
import { rpc } from '../api.js';
import { dejarMinibar } from './minibar.js';
import { despedida } from './despedida.js';
import { revisionAntesDeSalir } from './revision.js';

const CW = 34, DIAS = 14, EC = 5 * 3600e3;
export const ecFecha = (t) => new Date((typeof t === 'number' ? t : new Date(t).getTime()) - EC).toISOString().slice(0, 10);
const aDia = (f) => Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10)) / 864e5;
const suma = (f, n) => new Date((aDia(f) + n) * 864e5).toISOString().slice(0, 10);
const corto = (f) => new Date(aDia(f) * 864e5).toLocaleDateString('es-EC', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const SEM = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
const COLOR = { 'Confirmada': 'conf', 'Pendiente de anticipo': 'pend', 'En casa': 'casa', 'Finalizada': 'fin' };

export default async function reservas(ctx) {
  const hoy = ecFecha(Date.now()); let inicio = suma(hoy, -1);
  const raiz = h('main', { class: 'pagina ancha' }), zona = h('div');
  const titulo = h('p', { class: 'm', 'aria-live': 'polite' });

  const zonaBloq = h('section', { class: 'seccion bloqueos' }), zonaCred = h('section', { class: 'seccion bloqueos' });
  async function cargarCreditos() {
    try {
      const c = (await rpc('creditos_listar')).filter((x) => x.estado === 'Vigente');
      llenar(zonaCred, c.length ? [h('h2', null, 'Créditos de clientes'), h('div', { class: 'lista' }, c.map((x) => h('div', { class: 'fila' }, h('div', { class: 'cuerpo' }, h('b', null, x.cliente + ' · ' + dinero(x.monto)), h('span', { class: 'm' }, 'Anticipo de ' + x.origen + ' · vale hasta el ' + corto(x.vence)))))), h('p', { class: 'm' }, 'Para usarlo: abre la nueva reserva del cliente y toca "Usar crédito".')] : null);
    } catch (e) { /* sin permiso: no se muestra */ }
  }
  async function cargarBloqueos() {
    try {
      const b = await rpc('bloqueos_listar');
      llenar(zonaBloq, b.length ? [h('h2', null, 'Alpinas bloqueadas'), h('div', { class: 'lista' }, b.map((x) => h('div', { class: 'fila' }, h('div', { class: 'cuerpo' }, h('b', null, x.nombre + ' · ' + corto(x.desde) + (x.hasta !== x.desde ? ' – ' + corto(x.hasta) : '')), h('span', { class: 'm' }, x.motivo + ' · ' + x.quien)),
        h('button', { class: 'btn chico fantasma', type: 'button', onClick: async () => { if (!(await confirmar({ titulo: 'Levantar bloqueo de ' + x.nombre, texto: 'La alpina vuelve a poder reservarse en esas fechas.', ok: 'Levantar bloqueo' }))) return; try { await rpc('levantar_bloqueo', { p_id: x.id }); toast('Bloqueo levantado', 'ok'); cargar(true); cargarBloqueos(); } catch (e) { toast(e.message, 'error'); } } }, 'Levantar'))))] : null);
    } catch (e) { /* sin permiso: no se muestra */ }
  }
  function bloquear() {
    const alps = (ultimo && ultimo.alpinas) || [], hoyF = hoy;
    const sel = h('select', { class: 'entrada', id: 'bl-a' }, alps.map((a) => h('option', { value: a.id }, a.nombre))), d1 = h('input', { class: 'entrada', id: 'bl-d', type: 'date', value: hoyF }), d2 = h('input', { class: 'entrada', id: 'bl-h', type: 'date', value: hoyF }), mo = h('input', { class: 'entrada', id: 'bl-m', autocomplete: 'off', maxlength: '120' }), err = h('p', { class: 'err', role: 'alert' });
    d1.addEventListener('change', () => { if (d2.value < d1.value) d2.value = d1.value; });
    hoja({ titulo: 'Bloquear una alpina', cuerpo: [h('p', { class: 'm' }, 'Una alpina bloqueada no se puede reservar en esas fechas (mantenimiento, uso propio, evento).'), h('div', { class: 'campo' }, h('label', { for: 'bl-a' }, 'Alpina'), sel), h('div', { class: 'campo' }, h('label', { for: 'bl-d' }, 'Primer día'), d1), h('div', { class: 'campo' }, h('label', { for: 'bl-h' }, 'Último día'), d2), h('div', { class: 'campo' }, h('label', { for: 'bl-m' }, 'Motivo'), mo, err)],
      pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('bloqueo_crear', { p: { alpina: sel.value, desde: d1.value, hasta: d2.value, motivo: mo.value } }); c(); toast('Alpina bloqueada', 'ok'); cargar(true); cargarBloqueos(); } catch (x) { err.textContent = x.message; } }) }, 'Bloquear alpina'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
  }
  async function cargar(silencio) {
    if (!silencio) zona.replaceChildren(cargando(2));
    const d = await rpc('reservas_rango', { p_desde: inicio, p_hasta: suma(inicio, DIAS - 1) });
    pintar(d);
  }
  let ultimo = null;
  function pintar(d) {
    ultimo = d;
    const prev = zona.querySelector('.cal'), sl = prev ? prev.scrollLeft : 0;
    titulo.textContent = corto(inicio) + ' – ' + corto(suma(inicio, DIAS - 1));
    const dias = Array.from({ length: DIAS }, (_, i) => suma(inicio, i));
    const cab = h('div', { class: 'cal-fila cal-cab' }, h('div', { class: 'cal-et' }), h('div', { class: 'cal-dias' }, dias.map((f) => {
      const dow = new Date(aDia(f) * 864e5).getUTCDay();
      return h('div', { class: 'cal-d' + (f === hoy ? ' hoy' : '') + (dow === 0 || dow === 6 ? ' fin' : '') }, h('span', null, SEM[dow]), h('b', null, +f.slice(8)));
    })));
    const filas = d.alpinas.map((a) => {
      const bar = [];
      d.bloqueos.filter((b) => b.alpina === a.id).forEach((b) => { const i0 = Math.max(0, aDia(b.desde) - aDia(inicio)), i1 = Math.min(DIAS, aDia(b.hasta) - aDia(inicio) + 1); if (i1 > i0) bar.push(h('button', { class: 'bar bloq', type: 'button', style: `left:calc(${i0 / DIAS * 100}% + 2px);width:calc(${(i1 - i0) / DIAS * 100}% - 4px)`, 'aria-label': 'Bloqueada: ' + b.motivo, onClick: () => detalleBloqueo(b, a) }, i1 - i0 < 3 ? 'Bloq.' : 'Bloqueada · ' + b.motivo)); });
      d.reservas.filter((r) => r.alpinas && r.alpinas.some((x) => x.id === a.id)).forEach((r) => {
        const i0 = aDia(ecFecha(r.llegada)) - aDia(inicio) + .5, i1 = aDia(ecFecha(r.salida)) - aDia(inicio) + .5, x0 = Math.max(0, i0), x1 = Math.min(DIAS, i1);
        if (x1 > x0) bar.push(h('button', { class: 'bar ' + (COLOR[r.estado] || 'conf'), type: 'button', style: `left:calc(${x0 / DIAS * 100}% + 2px);width:calc(${(x1 - x0) / DIAS * 100}% - 4px)`, 'aria-label': r.cliente + ', ' + r.estado, onClick: () => detalle(r) }, r.cliente.split(' ')[0]));
      });
      return h('div', { class: 'cal-fila' }, h('div', { class: 'cal-et' }, h('b', null, a.nombre), h('span', { class: 'xs' }, a.tipo)),
        h('div', { class: 'cal-dias' }, dias.map((f) => h('button', { class: 'cal-c' + (f === hoy ? ' hoy' : ''), type: 'button', 'aria-label': 'Reservar ' + a.nombre + ' el ' + corto(f), onClick: () => ctx.ir('/reservas/nueva/' + a.id + '/' + f) })), bar));
    });
    llenar(zona, h('div', { class: 'cal', tabindex: '0', 'aria-label': 'Calendario de reservas' }, h('div', { class: 'cal-in', style: `min-width:calc(var(--et) + ${DIAS * CW}px)` }, cab, filas)),
      h('div', { class: 'leyenda', style: 'flex-wrap:wrap' }, h('span', null, h('i', { class: 'k conf' }), 'Confirmada'), h('span', null, h('i', { class: 'k pend' }), 'Falta anticipo'), h('span', null, h('i', { class: 'k casa' }), 'En casa'), h('span', null, h('i', { class: 'k bloq' }), 'Bloqueada')),
      d.reservas.length ? h('section', { class: 'seccion proximas' }, h('h2', null, 'Estancias de estas dos semanas'), h('div', { class: 'lista' }, d.reservas.slice().sort((a, b) => ecFecha(a.llegada).localeCompare(ecFecha(b.llegada))).map((r) => h('button', { class: 'fila', type: 'button', onClick: () => detalle(r) },
        h('div', { class: 'cuerpo' }, h('div', { class: 't' }, r.cliente), h('div', { class: 's' }, (r.alpinas || []).map((x) => (d.alpinas.find((a) => a.id === x.id) || {}).nombre || '').join(', ') + ' · ' + corto(ecFecha(r.llegada)) + ' → ' + corto(ecFecha(r.salida)))),
        h('span', { class: 'etiqueta ' + (r.estado === 'Pendiente de anticipo' ? 'farol' : 'ok') }, r.estado))))) : h('div', { style: 'margin-top:16px' }, vacio('No hay reservas en estas fechas', 'Toca una celda del calendario para crear la primera.')));
    const cal = zona.querySelector('.cal'); if (cal) cal.scrollLeft = sl;
  }

  function reprogramar(r) {
    const ll = h('input', { class: 'entrada', type: 'date', id: 'rp-ll', value: ecFecha(r.llegada), min: hoy }), sa = h('input', { class: 'entrada', type: 'date', id: 'rp-sa', value: ecFecha(r.salida), min: hoy }), mo = h('input', { class: 'entrada', id: 'rp-mo', maxlength: '120', autocomplete: 'off' }), err = h('p', { class: 'err', role: 'alert' });
    const quedan = 2 - (r.reprogramaciones || 0);
    hoja({ titulo: 'Reprogramar a ' + r.cliente, cuerpo: [h('p', { class: 'm' }, 'El anticipo se mantiene. Se puede hasta el día de la llegada y 2 veces por reserva: quedan ' + quedan + '. Los precios se recalculan con las nuevas fechas.'), h('div', { class: 'fila-2' }, h('div', { class: 'campo' }, h('label', { for: 'rp-ll' }, 'Nueva llegada'), ll), h('div', { class: 'campo' }, h('label', { for: 'rp-sa' }, 'Nueva salida'), sa)), h('div', { class: 'campo' }, h('label', { for: 'rp-mo' }, 'Motivo (opcional)'), mo), err],
      pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { if (!ll.value || !sa.value) { err.textContent = 'Elige las dos fechas.'; return; }
        try { const x = await rpc('reprogramar_reserva', { p: { reserva: r.id, llegada: ll.value + 'T' + hora(r.llegada) + ':00-05:00', salida: sa.value + 'T' + hora(r.salida) + ':00-05:00', motivo: mo.value } }); c(); toast('Reprogramada · total ' + dinero(x.total) + (x.quedan ? '' : ' · ya no se puede reprogramar más'), 'ok'); ctx.refrescarResumen(); cargar(); } catch (z) { err.textContent = z.message; } }) }, 'Reprogramar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
  }
  async function usarCredito(r) {
    let l; try { l = (await rpc('creditos_listar', { p: { cliente: r.id_cliente } })).filter((x) => x.estado === 'Vigente'); } catch (e) { toast(e.message, 'error'); return; }
    if (!l.length) { toast('Este cliente no tiene crédito vigente', 'error'); return; }
    hoja({ titulo: 'Crédito de ' + r.cliente, cuerpo: [h('p', { class: 'm' }, 'Se pasa el anticipo anterior a esta reserva. No entra ni sale dinero de caja.'), h('div', { class: 'lista' }, l.map((x) => h('button', { class: 'fila fila-enlace', type: 'button', onClick: async () => { try { await rpc('credito_aplicar', { p: { credito: x.id, reserva: r.id } }); cerrarHoja(); toast('Crédito aplicado · ' + dinero(x.monto), 'ok'); cargar(); cargarCreditos(); } catch (e) { toast(e.message, 'error'); } } }, h('div', { class: 'cuerpo' }, h('b', null, dinero(x.monto)), h('span', { class: 'm' }, 'De ' + x.origen + ' · vale hasta el ' + corto(x.vence))), h('span', { class: 'xs' }, 'Usar'))))],
      pie: (c) => { cerrarHoja = c; return h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cerrar'); } });
  }
  let cerrarHoja = () => {};

  /* Recorrido de la estadía: dónde va y qué sigue. Es lo primero que se ve al abrir la ficha. */
  function pasosEstadia(r, falta) {
    const casa = r.estado === 'En casa', fin = r.estado === 'Finalizada';
    const pasos = [['Anticipo', falta <= 0.005 || casa || fin], ['Check-in', casa || fin], ['En casa', fin], ['Check-out', fin]];
    const sig = pasos.findIndex((x) => !x[1]);
    return h('ol', { class: 'recorrido', 'aria-label': 'Recorrido de la estadía' }, pasos.map((x, i) => h('li', { class: x[1] ? 'hecho' : i === sig ? 'sigue' : '' }, h('i', null, x[1] ? '✓' : String(i + 1)), h('span', null, x[0]))));
  }
  function detalle(r) {
    const falta = Math.max(0, Number(r.anticipoRequerido) - Number(r.pagado));
    const puedeReprog = (r.estado === 'Pendiente de anticipo' || r.estado === 'Confirmada') && (r.reprogramaciones || 0) < 2 && hoy <= ecFecha(r.llegada);
    hoja({ titulo: r.cliente, cuerpo: (cerrar) => [
      h('p', null, h('span', { class: 'etiqueta ' + (r.estado === 'Confirmada' ? 'ok' : r.estado === 'En casa' ? 'ok' : 'farol') }, r.estado)),
      pasosEstadia(r, falta),
      h('div', { class: 'lista datos', style: 'margin-top:12px' },
        fila('Llegada', corto(ecFecha(r.llegada)) + ' · ' + hora(r.llegada)), fila('Salida', corto(ecFecha(r.salida)) + ' · ' + hora(r.salida) + ' (' + r.noches + (r.noches === 1 ? ' noche)' : ' noches)')),
        ...(r.alpinas || []).map((a) => fila(a.nombre, a.paquete + ' · ' + a.adultos + ' ad.' + (a.ninos ? ', ' + a.ninos + ' niños' : '') + (a.bebes ? ', ' + a.bebes + ' bebés' : ''), true)),
        fila('Total', dinero(r.total)), fila('Pagado', dinero(r.pagado)), fila('Anticipo requerido', dinero(r.anticipoRequerido), true)),
      r.notas ? h('p', { class: 'm', style: 'margin-top:12px' }, r.notas) : null,
      r.telefono ? h('a', { class: 'btn sec bloque', style: 'margin-top:12px', href: 'https://wa.me/593' + r.telefono.replace(/\D/g, '').replace(/^0/, ''), target: '_blank', rel: 'noopener' }, 'Escribir por WhatsApp') : null],
      pie: (cerrar) => [
        r.estado === 'Pendiente de anticipo' || r.estado === 'Confirmada' ? h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { const x = await rpc('checkin_reserva', { p: { reserva: r.id } }); cerrar(); ctx.refrescarResumen(); cargar(); entradaHecha(r, x); } catch (er) { toast(er.message, 'error'); } }) }, 'Hacer check-in') : null,
        falta > 0 && r.estado !== 'En casa' && r.estado !== 'Finalizada' ? h('button', { class: 'btn sec bloque', type: 'button', onClick: () => { cerrar(); cobrarAnticipo(r, falta); } }, 'Cobrar anticipo ' + dinero(falta)) : null,
        r.estado === 'En casa' ? h('div', { class: 'estadia-caja', 'data-reserva': r.id }, cargando(1)) : null,
        r.estado === 'Finalizada' ? null : h('details', { class: 'plegable mas-op' }, h('summary', null, 'Más opciones'),
        puedeReprog ? h('button', { class: 'btn sec bloque', type: 'button', onClick: () => { cerrar(); reprogramar(r); } }, 'Reprogramar' + (2 - (r.reprogramaciones || 0) === 1 ? ' (última vez)' : '')) : null,
        r.estado === 'Pendiente de anticipo' || r.estado === 'Confirmada' ? h('button', { class: 'btn sec bloque', type: 'button', onClick: () => { cerrar(); usarCredito(r); } }, 'Usar crédito del cliente') : null,
        r.estado !== 'En casa' ? h('button', { class: 'btn peligro bloque', type: 'button', onClick: async () => { const m = await pedirTexto({ titulo: 'Cancelar reserva de ' + r.cliente, etiqueta: 'Motivo', rapidas: ['El cliente canceló', 'No pagó el anticipo'], ok: 'Cancelar reserva' }); if (!m) return; try { await rpc('cambiar_estado_reserva', { p_id: r.id, p_estado: 'Cancelada', p_motivo: m }); cerrar(); toast(Number(r.anticipoPagado) > 0 ? 'Reserva cancelada · el anticipo quedó como crédito por un mes' : 'Reserva cancelada', 'ok'); cargar(); cargarCreditos(); } catch (e) { toast(e.message, 'error'); } } }, 'Cancelar reserva') : null)] });
    if (r.estado === 'En casa') estadiaEnHoja(r);
    function fila(a, b, ancha) { return h('div', { class: 'fila' + (ancha ? ' ancha' : ''), style: 'min-height:48px' }, h('div', { class: 'cuerpo' }, h('div', { class: 's' }, a), h('div', { class: 't' }, b))); }
  }
  const hora = (t) => new Date(new Date(t).getTime() - EC).toISOString().slice(11, 16);

  async function estadiaEnHoja(r) {
    await Promise.resolve(); const caja = document.querySelector('.estadia-caja[data-reserva="' + r.id + '"]'); if (!caja) return;
    try {
      const e = await rpc('estadia_de_reserva', { p_reserva: r.id }); if (!e) { caja.replaceChildren(); return; }
      const dueda = e.cuentas.reduce((t, c) => t + Math.max(0, Number(c.saldo)), 0), dlg = caja.closest('dialog');
      caja.replaceChildren(
        h('div', { class: 'lista', style: 'margin-bottom:12px' }, e.cuentas.map((c) => h('a', { class: 'fila fila-enlace', href: '#/cuenta/' + c.id, onClick: () => dlg && dlg.close() }, h('div', { class: 'cuerpo' }, h('div', { class: 't' }, c.nombre), h('div', { class: 's' }, 'Consumo y hospedaje ' + dinero(c.total))), h('span', { class: 'etiqueta ' + (Number(c.saldo) > 0.005 ? 'farol' : 'ok') }, Number(c.saldo) > 0.005 ? 'Falta ' + dinero(c.saldo) : 'Al día')))),
        h('p', { class: 'm', style: 'margin-bottom:12px' }, 'Código de estadía: ', h('b', null, e.codigo || '—'), ' · entró ' + e.checkIn.slice(0, 16).replace('T', ' ')),
        h('button', { class: dueda > 0.005 ? 'btn sec bloque' : 'btn bloque', type: 'button', onClick: (ev) => conBoton(ev.currentTarget, () => salida(e, dlg)) }, 'Hacer check-out'));
    } catch (er) { caja.replaceChildren(h('p', { class: 'err' }, er.message)); }
  }
  async function salida(e, dlg, confirmaComandas) {
    if (!confirmaComandas && !(await revisionAntesDeSalir(ctx, e.estadia))) return;
    try { const rco = await rpc('checkout_estadia', { p: { estadia: e.estadia, confirmaComandas: !!confirmaComandas } }); if (dlg) dlg.close(); exito('Check-out hecho · la alpina pasa a limpieza'); ctx.refrescarResumen(); despedida(rco); cargar(); }
    catch (er) {
      if (er.codigo === 'COMANDAS_ABIERTAS') { if (await confirmar({ titulo: 'Hay pedidos sin entregar', texto: er.message.replace(/^COMANDAS_ABIERTAS: ?/, ''), ok: 'Salir de todos modos' })) return salida(e, dlg, true); return; }
      toast(er.message.replace(/^SALDO_PENDIENTE: ?/, ''), 'error'); }
  }
  function entradaHecha(r, x) {
    const msg = encodeURIComponent('Hola ' + r.cliente.split(' ')[0] + ', bienvenido a Villa Franca del Castillo. Tu código de estadía es ' + x.codigo + '. Con él puedes pedir desde tu alpina.');
    hoja({ titulo: 'Check-in hecho', cuerpo: [h('p', null, r.cliente + ' ya está en casa.'), h('div', { class: 'cifra', style: 'text-align:center;margin:16px 0' }, h('span', { class: 'm' }, 'Código de estadía'), h('b', { style: 'display:block;font-size:var(--t-2xl);letter-spacing:.2em' }, x.codigo)),
      r.telefono ? h('a', { class: 'btn sec bloque', href: 'https://wa.me/593' + r.telefono.replace(/\D/g, '').replace(/^0/, '') + '?text=' + msg, target: '_blank', rel: 'noopener' }, 'Enviar código por WhatsApp') : null,
      (r.alpinas || []).map((a) => h('button', { class: 'btn bloque', type: 'button', style: 'margin-top:8px', onClick: () => dejarMinibar(ctx, x.estadia, a.id, a.nombre || a.id, [], null) }, 'Dejar minibar · ' + (a.nombre || a.id)))],
      pie: (c) => h('button', { class: 'btn bloque', type: 'button', onClick: () => c() }, 'Listo') });
  }

  function cobrarAnticipo(r, falta) {
    let metodo = 'Efectivo', monto = String(falta), ref = ''; const cuerpo = h('div'), err = h('p', { class: 'err', role: 'alert' });
    const pintarC = () => llenar(cuerpo,
      h('div', { class: 'seg', role: 'group', 'aria-label': 'Forma de pago' }, ['Efectivo', 'Transferencia'].map((m) => h('button', { type: 'button', 'aria-pressed': String(metodo === m), onClick: () => { metodo = m; pintarC(); } }, m))),
      h('div', { class: 'campo' }, h('label', { for: 'am' }, 'Monto ($)'), h('input', { class: 'entrada', id: 'am', inputmode: 'decimal', value: monto, onInput: (e) => { monto = e.target.value; } })),
      metodo === 'Transferencia' ? h('div', { class: 'campo' }, h('label', { for: 'ar' }, 'Número de comprobante'), h('input', { class: 'entrada', id: 'ar', value: ref, onInput: (e) => { ref = e.target.value.trim(); } })) : null, err);
    pintarC();
    hoja({ titulo: 'Anticipo de ' + r.cliente, cuerpo, pie: (c) => h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => {
      const n = parseFloat(String(monto).replace(',', '.')); if (!(n > 0)) { err.textContent = 'Escribe el monto.'; return; }
      const p = { reserva: r.id, metodo, monto: n }; if (metodo === 'Transferencia') { if (!ref) { err.textContent = 'Escribe el número del comprobante.'; return; } p.referencia = ref; }
      try { await rpc('pago_registrar', { p }); c(); toast('Anticipo registrado', 'ok'); ctx.refrescarResumen(); cargar(); } catch (x) { err.textContent = x.message; } }) }, 'Registrar anticipo') });
  }
  function detalleBloqueo(b, a) {
    hoja({ titulo: a.nombre + ' bloqueada', cuerpo: [h('p', null, b.motivo), h('p', { class: 'm' }, corto(b.desde) + ' – ' + corto(b.hasta))],
      pie: (c) => ctx.esAdmin() ? h('button', { class: 'btn sec bloque', type: 'button', onClick: async () => { try { await rpc('levantar_bloqueo', { p_id: b.id }); c(); toast('Bloqueo levantado', 'ok'); cargar(); } catch (e) { toast(e.message, 'error'); } } }, 'Levantar bloqueo') : null });
  }

  const nav = h('div', { class: 'cal-nav' },
    h('button', { class: 'chip', type: 'button', 'aria-label': 'Semana anterior', onClick: () => { inicio = suma(inicio, -7); cargar(); } }, '‹ Semana'),
    h('button', { class: 'chip', type: 'button', onClick: () => { inicio = suma(hoy, -1); cargar(); } }, 'Hoy'),
    h('button', { class: 'chip', type: 'button', 'aria-label': 'Semana siguiente', onClick: () => { inicio = suma(inicio, 7); cargar(); } }, 'Semana ›'), titulo);
  raiz.append(h('header', { class: 'cab' }, h('h1', null, 'Reservas'), h('div', { class: 'cab-acc' }, h('button', { class: 'btn chico fantasma', type: 'button', onClick: bloquear }, 'Bloquear'), h('a', { class: 'btn chico', href: '#/reservas/nueva' }, 'Reservar'))), nav, zona, zonaBloq, zonaCred);
  await cargar(); cargarBloqueos(); cargarCreditos(); try { const ab = sessionStorage.getItem('vf_abrir'); if (ab) { sessionStorage.removeItem('vf_abrir'); const rr = ultimo && ultimo.reservas.find((x) => x.id === ab); if (rr) detalle(rr); } } catch (e) { /* ignorar */ }
  ctx.cada(30000, () => cargar(true).catch(() => {}));
  return raiz;
}
