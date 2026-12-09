/* Hospedaje · Eventos — bodas, cumpleaños y reuniones. Se arma sobre el plano de la finca: se marcan las zonas que ocupa el evento
   (área común y/o alpinas). Lo marcado se bloquea solo (alpinas) o cierra el pasadía (área común); los cobros entran a Dinero. */
import { h, llenar, toast, conBoton, dinero, vacio, cargando, errorCaja, hoja, confirmar, pedirTexto, segmentos, interruptor, exito } from '../ui.js';
import { rpc } from '../api.js';
import { num as numCrudo } from './dinero_comun.js';
const num = (v) => { const n = numCrudo(v); return Number.isFinite(n) ? n : 0; }; /* vacío o texto raro = 0, nunca NaN */
import { plano, ORDEN_ALPINAS } from './plano.js';
import { fechaCorta } from './clientes.js';

const TIPOS = ['Boda', 'Cumpleaños', 'Corporativo', 'Bautizo o baby shower', 'Otro'];
const hoyEC = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' });
const hhmm = (t) => (t ? String(t).slice(0, 5) : '');
const zonasTxt = (e) => [e.usaComun ? 'Área común' : null, ...(e.alpinaNombres || [])].filter(Boolean).join(' · ');
const rangoTxt = (e) => (e.fecha === e.fechaFin ? fechaCorta(e.fecha) : fechaCorta(e.fecha) + ' al ' + fechaCorta(e.fechaFin)) + (e.horaInicio ? ' · ' + hhmm(e.horaInicio) + (e.horaFin ? '–' + hhmm(e.horaFin) : '') : '');

export default async function eventos(ctx) {
  const zona = h('div'), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Eventos'), h('button', { class: 'btn chico', type: 'button', onClick: () => formulario() }, 'Nuevo evento')), zona);
  let verHistorial = false;

  function fila(e) {
    const saldo = Number(e.total) - Number(e.pagado), hoy = hoyEC(), ahora = e.estado === 'Confirmado' && e.fecha <= hoy && hoy <= e.fechaFin;
    return h('button', { class: 'fila fila-enlace', type: 'button', onClick: () => detalle(e) },
      h('div', { class: 'cuerpo' }, h('b', null, e.nombre), h('span', { class: 'm' }, rangoTxt(e)), h('span', { class: 'm' }, zonasTxt(e) + (e.personas ? ' · ' + e.personas + ' personas' : ''))),
      h('div', { class: 'ev-der' }, ahora ? h('span', { class: 'etq ok' }, 'Hoy') : e.estado !== 'Confirmado' ? h('span', { class: 'etq' }, e.estado) : null,
        e.estado === 'Cancelado' ? null : h('b', { class: saldo > 0 ? 'mal' : 'bien' }, saldo > 0 ? 'Debe ' + dinero(saldo) : 'Pagado')));
  }

  async function cargar() {
    try {
      const lista = await rpc('eventos_listar', { p: { historial: verHistorial } }), hoy = hoyEC();
      const ahora = lista.filter((e) => e.fecha <= hoy && hoy <= e.fechaFin && !verHistorial).reverse(), prox = lista.filter((e) => e.fecha > hoy && !verHistorial).reverse();
      llenar(zona,
        verHistorial ? h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Anteriores'), lista.length ? h('div', { class: 'lista' }, lista.map(fila)) : vacio('Sin eventos anteriores', 'Los eventos de los últimos 6 meses aparecerán aquí.'))
          : [ahora.length ? h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Hoy'), h('div', { class: 'lista' }, ahora.map(fila))) : null,
            h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Próximos'), prox.length ? h('div', { class: 'lista' }, prox.map(fila)) : vacio('No hay eventos próximos', 'Crea uno y marca en el plano qué zonas ocupa.', h('button', { class: 'btn', type: 'button', onClick: () => formulario() }, 'Nuevo evento')))],
        h('button', { class: 'btn bloque fantasma', type: 'button', style: 'margin-top:16px', onClick: () => { verHistorial = !verHistorial; llenar(zona, cargando(3)); cargar(); } }, verHistorial ? 'Ver próximos' : 'Ver anteriores'));
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }

  async function detalle(e) {
    let pagos = []; try { pagos = await rpc('evento_detalle', { p_id: e.id }); } catch (x) { toast(x.message, 'error'); return; }
    const saldo = Number(e.total) - Number(e.pagado), activo = e.estado === 'Confirmado', cierra = e.fechaFin >= hoyEC();
    const d = (a, b) => h('div', { class: 'ev-dato' }, h('span', { class: 'm' }, a), h('b', null, b));
    hoja({ titulo: e.nombre, cuerpo: [
      h('p', { class: 'm' }, e.tipo + ' · ' + e.cliente + (e.telefono ? ' · ' + e.telefono : '')),
      h('div', { class: 'ev-datos' }, d('Fecha', rangoTxt(e)), d('Zonas', zonasTxt(e)), d('Personas', e.personas ? String(e.personas) : '—'),
        d('Acordado', dinero(e.montoFijo) + (e.conComida ? ' + ' + dinero(e.montoPersona) + ' × ' + e.personasComida : '')), d('Total', dinero(e.total)), d('Cobrado', dinero(e.pagado)), d(saldo > 0 ? 'Falta cobrar' : 'Saldo', saldo > 0 ? dinero(saldo) : 'Al día')),
      e.notas ? h('p', null, e.notas) : null,
      e.estado === 'Cancelado' ? h('p', { class: 'aviso-fila mal' }, 'Cancelado: ' + (e.motivoCancelacion || '')) : null,
      h('h3', { class: 'titulo-seccion' }, 'Cobros'),
      pagos.length ? h('div', { class: 'lista' }, pagos.map((p) => h('div', { class: 'fila' }, h('div', { class: 'cuerpo' }, h('b', null, p.concepto || 'Cobro'), h('span', { class: 'm' }, new Date(p.fecha).toLocaleDateString('es-EC', { day: 'numeric', month: 'short' }) + ' · ' + p.metodo + (p.referencia ? ' · ' + p.referencia : ''))), h('b', null, dinero(p.monto))))) : h('p', { class: 'm' }, 'Aún no hay cobros.')],
    pie: (c) => activo ? [
      saldo > 0 ? h('button', { class: 'btn bloque', type: 'button', onClick: () => { c(); cobrar(e, saldo); } }, 'Cobrar') : null,
      h('button', { class: 'btn bloque sec', type: 'button', onClick: () => { c(); formulario(e); } }, 'Editar'),
      !cierra || e.fecha <= hoyEC() ? h('button', { class: 'btn bloque sec', type: 'button', onClick: async () => { c(); await cerrarEvento(e, saldo); } }, 'Marcar como realizado') : null,
      h('button', { class: 'btn bloque fantasma peligro', type: 'button', onClick: async () => { c(); await cancelar(e); } }, 'Cancelar evento')] : [h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cerrar')] });
  }

  function cobrar(e, saldo) {
    let metodo = 'Efectivo';
    const monto = h('input', { class: 'entrada', id: 'ec-m', inputmode: 'decimal', autocomplete: 'off' }), ref = h('input', { class: 'entrada', id: 'ec-r', autocomplete: 'off' }), con = h('input', { class: 'entrada', id: 'ec-c', autocomplete: 'off' }), err = h('p', { class: 'err', role: 'alert' });
    monto.value = String(saldo); con.value = Number(e.pagado) > 0 ? 'Saldo' : 'Anticipo';
    const campoRef = h('div', { class: 'campo', hidden: true }, h('label', { for: 'ec-r' }, 'Número de comprobante'), ref);
    const seg = segmentos({ etiqueta: 'Forma de pago', opciones: [{ valor: 'Efectivo', texto: 'Efectivo' }, { valor: 'Transferencia', texto: 'Transferencia' }], valor: metodo, alCambiar: async (v) => { metodo = v; campoRef.hidden = v !== 'Transferencia'; } }); seg.classList.add('dos');
    hoja({ titulo: 'Cobrar · ' + e.nombre, cuerpo: [h('p', { class: 'm' }, 'Falta cobrar ' + dinero(saldo) + '. El dinero entra a Caja (efectivo) o Banco (transferencia).'),
      h('div', { class: 'chips', style: 'margin-top:8px' }, ['Anticipo', 'Saldo', 'Pago completo'].map((t) => h('button', { class: 'chip', type: 'button', onClick: () => { con.value = t; if (t !== 'Anticipo') monto.value = String(saldo); } }, t))),
      h('div', { class: 'campo' }, h('label', { for: 'ec-m' }, 'Monto'), monto), h('div', { class: 'campo' }, h('label', { for: 'ec-c' }, 'Concepto'), con), h('div', { class: 'campo' }, h('span', { class: 'etq' }, 'Forma de pago'), seg), campoRef, err],
    pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (ev) => conBoton(ev.currentTarget, async () => {
      err.textContent = '';
      try { const r = await rpc('evento_cobrar', { p: { id_evento: e.id, monto: String(num(monto.value)), metodo, referencia: ref.value, concepto: con.value } }); c(); exito('Cobro registrado' + (r.saldo > 0 ? ' · falta ' + dinero(r.saldo) : ' · evento pagado')); ctx.refrescarResumen(); cargar(); }
      catch (x) { err.textContent = x.message; if (x.codigo === 'CAJA_CERRADA') err.append(' ', h('a', { href: '#/caja' }, 'Ir a caja')); }
    }) }, 'Registrar cobro'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
  }

  async function cerrarEvento(e, saldo) {
    if (!(await confirmar({ titulo: 'Marcar como realizado', texto: saldo > 0 ? 'Todavía faltan ' + dinero(saldo) + ' por cobrar. Al cerrar el evento ya no podrás editarlo ni cobrarle desde aquí.' : 'El evento queda cerrado y sus alpinas se liberan.', ok: 'Marcar como realizado' }))) return;
    try { await rpc('evento_finalizar', { p_id: e.id }); toast('Evento realizado', 'ok'); ctx.refrescarResumen(); cargar(); } catch (x) { toast(x.message, 'error'); }
  }
  async function cancelar(e) {
    const m = await pedirTexto({ titulo: 'Cancelar ' + e.nombre, etiqueta: 'Motivo', rapidas: ['El cliente canceló', 'Cambió la fecha'], ok: 'Cancelar evento' }); if (!m) return;
    try { const r = await rpc('evento_cancelar', { p_id: e.id, p_motivo: m }); toast(Number(r.cobrado) > 0 ? 'Cancelado. Ya se habían cobrado ' + dinero(r.cobrado) + ': devuélvelos desde Dinero → Movimientos.' : 'Evento cancelado', 'ok'); ctx.refrescarResumen(); cargar(); } catch (x) { toast(x.message, 'error'); }
  }

  /* Formulario: nuevo evento o edición. El plano marca las zonas y avisa cuáles están ocupadas en esas fechas. */
  async function formulario(e) {
    const s = e ? { fecha: e.fecha, fechaFin: e.fechaFin, sel: new Set([...(e.usaComun ? ['comun'] : []), ...e.alpinas]), conComida: e.conComida } : { fecha: hoyEC(), fechaFin: hoyEC(), sel: new Set(['comun']), conComida: false };
    const inp = (id, t, v, extra) => { const i = h('input', Object.assign({ class: 'entrada', id, type: t || 'text', autocomplete: 'off' }, extra || {})); i.value = v == null ? '' : v; return i; };
    const nombre = inp('ev-n', 'text', e && e.nombre), cliente = inp('ev-c', 'text', e && e.cliente), tel = inp('ev-t', 'tel', e && e.telefono, { inputmode: 'tel' });
    const tipo = h('select', { class: 'entrada', id: 'ev-ti' }, TIPOS.map((t) => h('option', { value: t }, t))); tipo.value = e ? e.tipo : 'Boda';
    const f1 = inp('ev-f1', 'date', s.fecha), f2 = inp('ev-f2', 'date', s.fechaFin), hi = inp('ev-hi', 'time', e && hhmm(e.horaInicio)), hf = inp('ev-hf', 'time', e && hhmm(e.horaFin));
    const pers = inp('ev-p', 'text', e && e.personas ? String(e.personas) : '', { inputmode: 'numeric' }), fijo = inp('ev-fj', 'text', e ? String(e.montoFijo) : '', { inputmode: 'decimal' });
    const pp = inp('ev-pp', 'text', e && e.conComida ? String(e.montoPersona) : '', { inputmode: 'decimal' }), pc = inp('ev-pc', 'text', e && e.conComida ? String(e.personasComida) : '', { inputmode: 'numeric' });
    const notas = h('textarea', { class: 'entrada', id: 'ev-no', rows: '2' }); notas.value = (e && e.notas) || '';
    const totalEl = h('b', { class: 'pase-total' }), err = h('p', { class: 'err', role: 'alert' }), ocupadas = h('div'), bloqueComida = h('div', { hidden: !s.conComida });
    let est = null;
    const pl = plano({ nombres: {}, alToggle: (id) => { if (!s.sel.has(id) && pl.aviso(id)) return; if (s.sel.has(id)) s.sel.delete(id); else s.sel.add(id); pl.pintar(s.sel, est); resumen(); } });
    const total = () => num(fijo.value) + (s.conComida ? num(pp.value) * Math.round(num(pc.value)) : 0);
    function resumen() {
      totalEl.textContent = dinero(total());
      const z = [...s.sel]; const nombresZ = z.map((id) => id === 'comun' ? 'el área común' : 'la alpina ' + ((est && est.alpinas && est.alpinas[id] && est.alpinas[id].nombre) || id));
      ocupadas.replaceChildren(h('p', { class: 'm' }, z.length ? 'Ocupa ' + nombresZ.join(', ') + '.' + (s.sel.has('comun') ? ' Ese día no se venderán pasadías.' : '') + (z.some((id) => id !== 'comun') ? ' Las alpinas marcadas quedan bloqueadas para reservas.' : '') : 'Marca en el plano qué zonas ocupa el evento.'));
    }
    async function zonas() {
      if (!f1.value || !f2.value || f2.value < f1.value) return;
      try { est = await rpc('zonas_estado', { p_desde: f1.value, p_hasta: f2.value, p_excepto: e ? e.id : null }); const nom = {}; Object.entries(est.alpinas).forEach(([id, a]) => { nom[id] = a.nombre; });
        pl.el.querySelectorAll('.pl-z').forEach((g) => { const id = g.dataset.id; if (id !== 'comun' && nom[id]) { const t = g.querySelector('text'); if (t) t.textContent = nom[id]; } });
        pl.pintar(s.sel, est); resumen(); } catch (x) { toast(x.message, 'error'); }
    }
    [f1, f2].forEach((i) => i.addEventListener('change', () => { if (f2.value < f1.value) f2.value = f1.value; zonas(); }));
    [fijo, pp, pc].forEach((i) => i.addEventListener('input', resumen));
    const tg = interruptor({ activo: s.conComida, etiqueta: 'Se sirve comida', alCambiar: async (v) => { s.conComida = v; bloqueComida.hidden = !v; resumen(); } });
    bloqueComida.append(h('div', { class: 'fila-2' }, h('div', { class: 'campo' }, h('label', { for: 'ev-pp' }, 'Valor por persona'), pp), h('div', { class: 'campo' }, h('label', { for: 'ev-pc' }, 'Personas que comen'), pc)));
    hoja({ titulo: e ? 'Editar evento' : 'Nuevo evento', cuerpo: [
      h('div', { class: 'campo' }, h('label', { for: 'ev-n' }, 'Nombre del evento'), nombre), h('div', { class: 'campo' }, h('label', { for: 'ev-ti' }, 'Tipo'), tipo),
      h('div', { class: 'campo' }, h('label', { for: 'ev-c' }, 'Quién lo contrata'), cliente), h('div', { class: 'campo' }, h('label', { for: 'ev-t' }, 'Teléfono (opcional)'), tel),
      h('div', { class: 'fila-2' }, h('div', { class: 'campo' }, h('label', { for: 'ev-f1' }, 'Desde'), f1), h('div', { class: 'campo' }, h('label', { for: 'ev-f2' }, 'Hasta'), f2)),
      h('div', { class: 'fila-2' }, h('div', { class: 'campo' }, h('label', { for: 'ev-hi' }, 'Hora de inicio'), hi), h('div', { class: 'campo' }, h('label', { for: 'ev-hf' }, 'Hora de fin'), hf)),
      h('div', { class: 'campo' }, h('label', { for: 'ev-p' }, 'Personas esperadas'), pers),
      h('h3', { class: 'titulo-seccion' }, 'Qué ocupa'), h('p', { class: 'm' }, 'Toca las zonas. Las que están tomadas esos días aparecen apagadas.'), pl.el, ocupadas,
      h('h3', { class: 'titulo-seccion' }, 'Cobro'),
      h('div', { class: 'campo' }, h('label', { for: 'ev-fj' }, 'Monto acordado'), fijo),
      h('div', { class: 'fila' }, h('div', { class: 'cuerpo' }, h('b', null, 'Se sirve comida'), h('span', { class: 'm' }, 'Suma un valor por cada persona que come')), tg), bloqueComida,
      h('div', { class: 'pase-resumen' }, h('span', null, 'Total del evento'), totalEl),
      h('div', { class: 'campo' }, h('label', { for: 'ev-no' }, 'Notas (opcional)'), notas), err],
    pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (ev) => conBoton(ev.currentTarget, async () => {
      err.textContent = '';
      try {
        const alp = [...s.sel].filter((id) => id !== 'comun');
        await rpc('evento_guardar', { p: { id: e ? e.id : null, nombre: nombre.value, tipo: tipo.value, cliente_nombre: cliente.value, telefono: tel.value, fecha: f1.value, fecha_fin: f2.value, hora_inicio: hi.value, hora_fin: hf.value,
          personas: Math.round(num(pers.value)), usa_comun: s.sel.has('comun'), alpinas: alp, monto_fijo: String(num(fijo.value)), con_comida: s.conComida, monto_persona: String(s.conComida ? num(pp.value) : 0), personas_comida: s.conComida ? Math.round(num(pc.value)) : 0, notas: notas.value } });
        c(); toast(e ? 'Evento actualizado' : 'Evento creado', 'ok'); ctx.refrescarResumen(); cargar();
      } catch (x) { err.textContent = x.message; }
    }) }, e ? 'Guardar cambios' : 'Crear evento'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
    pl.pintar(s.sel, null); resumen(); zonas();
  }

  llenar(zona, cargando(3)); await cargar();
  return raiz;
}
