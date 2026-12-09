/* Dinero · Caja — Abrir y cerrar el turno. El cierre es a ciegas: quien cuenta no ve lo que "debería" haber; la diferencia la ve quien verifica. */
import { h, llenar, hoja, toast, conBoton, dinero, vacio, cargando, errorCaja, exito, hace } from '../ui.js';
import { rpc } from '../api.js';
import { contador, hojaMovimiento, diaTexto, horaTexto, num } from './dinero_comun.js';

export default async function caja(ctx) {
  const zona = h('div', { class: 'd-cuerpo' }), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Caja')), zona);
  let est = null, basePend = null, bases = null;
  const lugaresCaja = [{ id: 'CD-01', nombre: 'Caja' }];

  function abrir() {
    let base = NaN; const ct = contador(null, (v) => { base = v; }); const err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo: 'Abrir caja', cuerpo: [h('p', { class: 'm' }, 'Cuenta el efectivo con el que empieza el turno.'), ct.el, err],
      pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => {
        base = ct.valor(); if (!(base >= 0)) { err.textContent = 'Escribe cuánto efectivo hay (puede ser 0).'; return; }
        try { await rpc('turno_abrir', { p: { base } }); c(); toast('Caja abierta', 'ok'); ctx.refrescarResumen(); await cargar(); } catch (x) { err.textContent = x.message; }
      }) }, 'Abrir caja'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
    setTimeout(() => ct.foco(), 80);
  }

  /* Cierre en tres pasos: contar → cuánto se queda → revisar. */
  function cerrar() {
    let paso = 1, declarado = NaN, deja = 0, notas = '';
    const cuerpo = h('div'), pie = h('div', { class: 'hoja-pie-int' }), ct = contador(null, (v) => { declarado = v; });
    const dejaIn = h('input', { class: 'entrada', id: 'cj-deja', inputmode: 'decimal', autocomplete: 'off', value: String(est.turno.base || 0) });
    const notaIn = h('input', { class: 'entrada', id: 'cj-nota', autocomplete: 'off', maxlength: '160' });
    const err = h('p', { class: 'err', role: 'alert' });
    const pasos = h('ol', { class: 'pasos-cierre' }, ['Antes', 'Contar', 'Dejar', 'Revisar'].map((t, i) => h('li', { 'data-i': i + 1 }, t)));
    let cerrarHoja = () => {};
    function ir(n) {
      paso = n; err.textContent = ''; [...pasos.children].forEach((li, i) => { li.classList.toggle('on', i + 1 === n); li.classList.toggle('hecho', i + 1 < n); });
      if (n === 1) {
        const lista = h('div', { class: 'lista' }, h('p', { class: 'm', style: 'padding:var(--e3)' }, 'Revisando el turno…')), ok1 = h('input', { type: 'checkbox', id: 'cc1' }), ok2 = h('input', { type: 'checkbox', id: 'cc2' });
        const fila = (bien, t, d) => h('div', { class: 'fila' }, h('span', { class: 'cc-mark ' + (bien ? 'ok' : 'falta'), 'aria-hidden': 'true' }, bien ? '✓' : '!'), h('div', { class: 'cuerpo' }, h('b', null, t), h('span', { class: 'm' }, d)));
        Promise.all([rpc('cuenta_listar', { p: { estado: 'Abierta' } }).catch(() => []), rpc('comandas_listar', { p: {} }).catch(() => [])]).then(([ab, cm]) => {
          const pend = cm.filter((k) => ['Pendiente', 'En preparación', 'Listo'].includes(k.Estado)).length, tot = ab.reduce((t2, c2) => t2 + Number(c2.Saldo || 0), 0);
          llenar(lista, fila(!ab.length, ab.length ? ab.length + (ab.length === 1 ? ' cuenta abierta' : ' cuentas abiertas') + ' · ' + dinero(tot) : 'No hay cuentas abiertas', ab.length ? 'Cóbralas o déjalas anotadas para el siguiente turno.' : 'Todo cobrado.'), fila(!pend, pend ? pend + (pend === 1 ? ' pedido sin entregar' : ' pedidos sin entregar') : 'No hay pedidos sin entregar', pend ? 'Revisa Cocina antes de cerrar.' : 'Cocina al día.'));
        });
        llenar(cuerpo, h('p', { class: 'm' }, 'Antes de contar, revisa esto. No bloquea el cierre, pero evita diferencias.'), lista,
          h('label', { class: 'check', for: 'cc1' }, ok1, ' Cada transferencia del turno tiene su comprobante'), h('label', { class: 'check', for: 'cc2' }, ok2, ' Guardé los vales y facturas del turno'), err);
        llenar(pie, h('button', { class: 'btn bloque', type: 'button', onClick: () => { if (!ok1.checked || !ok2.checked) { err.textContent = 'Marca las dos casillas para continuar.'; return; } ir(2); } }, 'Continuar a contar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => cerrarHoja() }, 'Cancelar'));
      }
      if (n === 2) { llenar(cuerpo, h('p', { class: 'm' }, 'Cuenta todo el efectivo que hay en la caja ahora.'), ct.el, err); llenar(pie, h('button', { class: 'btn bloque', type: 'button', onClick: () => { declarado = ct.valor(); if (!(declarado >= 0)) { err.textContent = 'Escribe el total contado.'; return; } ir(3); } }, 'Continuar')); }
      if (n === 3) { llenar(cuerpo, h('p', { class: 'm' }, 'Total contado: ' + dinero(declarado) + '. ¿Cuánto se queda en la caja para el próximo turno?'), h('div', { class: 'campo' }, h('label', { for: 'cj-deja' }, 'Se queda en la caja'), dejaIn), h('div', { class: 'campo' }, h('label', { for: 'cj-nota' }, 'Nota (opcional)'), notaIn), err);
        llenar(pie, h('button', { class: 'btn bloque', type: 'button', onClick: () => { deja = num(dejaIn.value); if (!(deja >= 0)) { err.textContent = 'Escribe cuánto se queda (puede ser 0).'; return; } if (deja > declarado) { err.textContent = 'No puede quedarse más de lo que contaste (' + dinero(declarado) + ').'; return; } notas = notaIn.value.trim(); ir(4); } }, 'Revisar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => ir(2) }, 'Volver')); setTimeout(() => dejaIn.select(), 60); }
      if (n === 4) { llenar(cuerpo, h('dl', { class: 'resumen-cierre' }, h('div', null, h('dt', null, 'Contaste'), h('dd', null, dinero(declarado))), h('div', null, h('dt', null, 'Se queda en la caja'), h('dd', null, dinero(deja))), h('div', null, h('dt', null, 'Pasa a efectivo guardado'), h('dd', null, dinero(declarado - deja)))), h('p', { class: 'm' }, 'Al cerrar, otra persona revisará el conteo. Esto no se puede deshacer.'), err);
        llenar(pie, h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('turno_cerrar', { p: { declarado, deja, notas: notas || null } }); cerrarHoja(); exito('Caja cerrada'); ctx.refrescarResumen(); await cargar(); } catch (x) { err.textContent = x.message; } }) }, 'Cerrar caja'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => ir(3) }, 'Volver')); }
    }
    const hj = hoja({ titulo: 'Cerrar caja', cuerpo: [pasos, cuerpo], pie: pie }); cerrarHoja = hj.cerrar; ir(1);
  }

  async function verificar(t) {
    try { await rpc('turno_verificar', { p_id: t.id }); toast('Cierre verificado', 'ok'); ctx.refrescarResumen(); await cargar(); } catch (x) { toast(x.message, 'error'); }
  }

  const sello = (t) => {
    if (t.esperado == null) return h('span', { class: 'sello' }, t.verificado ? 'Verificado' : 'Por verificar');
    const d = Number(t.diferencia || 0);
    return h('span', { class: 'sello ' + (d === 0 ? 'ok' : 'mal') }, d === 0 ? 'Cuadra' : (d < 0 ? 'Falta ' : 'Sobra ') + dinero(Math.abs(d)));
  };

  function pintar() {
    const t = est.turno, abierta = est.abierto;
    const estado = abierta
      ? h('section', { class: 'turno abierta' }, h('span', { class: 'et' }, 'Turno abierto'), h('b', { class: 'tn' }, 'Desde las ' + horaTexto(t.hora_apertura)), h('p', { class: 'det' }, 'La abrió ' + (t.es_mio ? 'tú' : t.abrio) + ' con ' + dinero(t.base) + ' · ' + hace(t.hora_apertura)),
        h('div', { class: 'turno-acc' }, est.puede_operar ? h('button', { class: 'btn', type: 'button', onClick: cerrar }, 'Cerrar caja') : null, est.puede_operar ? h('button', { class: 'btn sec', type: 'button', onClick: () => hojaMovimiento({ lugares: lugaresCaja, fijo: { tipo: 'Gasto', origen: 'CD-01', limite: est.limite_gasto || 30 }, alGuardar: () => { ctx.refrescarResumen(); cargar(); } }) }, 'Gasto desde la caja') : null))
      : h('section', { class: 'turno' }, h('span', { class: 'et' }, 'Caja cerrada'), h('b', { class: 'tn' }, est.puede_operar ? 'Lista para abrir' : 'Sin turno abierto'), h('p', { class: 'det' }, est.puede_operar ? 'Cuenta el efectivo inicial y empieza el turno.' : 'Quien tenga permiso de caja puede abrirla.'),
        est.puede_operar ? h('div', { class: 'turno-acc' }, h('button', { class: 'btn', type: 'button', onClick: abrir }, 'Abrir caja')) : null);
    const hist = est.historial || [];
    llenar(zona, basePend ? tarjetaBase() : null, estado, bases ? seccionBases() : null, h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Cierres anteriores'),
      hist.length ? h('div', { class: 'lista' }, hist.map((x) => h('div', { class: 'fila cierre' }, h('div', { class: 'cuerpo' }, h('b', null, diaTexto(x.hora_cierre) + ' · ' + horaTexto(x.hora_cierre)), h('span', { class: 'm' }, 'Cerró ' + (x.es_mio ? 'tú' : x.cerro) + ' · contó ' + dinero(x.declarado) + ' · dejó ' + dinero(x.deja) + (x.verifico ? ' · verificó ' + x.verifico : '')), x.esperado != null ? h('span', { class: 'xs' }, 'Esperado ' + dinero(x.esperado)) : null),
        sello(x), !x.verificado && est.puede_verificar && !x.es_mio ? h('button', { class: 'btn chico', type: 'button', onClick: () => verificar(x) }, 'Verificar') : null))) : vacio('Aún no hay cierres', 'Cuando se cierre el primer turno aparecerá aquí.')));
  }
  /* Base asignada: quien abre la caja cuenta lo que le entregaron; recién ahí el dinero pasa de Efectivo guardado a Caja. */
  function tarjetaBase() {
    return h('section', { class: 'tarjeta base-asignada' }, h('b', null, 'Te asignaron una base de ' + dinero(basePend.monto)), h('p', { class: 'm' }, 'La asignó ' + (basePend.quien || 'la administración') + (basePend.nota ? ' · ' + basePend.nota : '') + '. Cuenta lo que recibiste antes de abrir la caja.'),
      h('button', { class: 'btn', type: 'button', onClick: recibirBase }, 'Recibir base'));
  }
  function recibirBase() {
    let v = NaN; const ct = contador(null, (x) => { v = x; }), err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo: 'Recibir base de caja', cuerpo: [h('p', { class: 'm' }, 'Cuenta el efectivo que te entregaron.'), ct.el, err],
      pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => {
        v = ct.valor(); if (!(v >= 0)) { err.textContent = 'Escribe cuánto recibiste.'; return; }
        try { const r = await rpc('base_recibir', { p: { id: basePend.id, contado: v } }); c(); toast(Number(r.diferencia) === 0 ? 'Base recibida. Ahora abre la caja.' : 'Base recibida con diferencia de ' + dinero(Math.abs(r.diferencia)) + '. Ahora abre la caja.', 'ok'); ctx.refrescarResumen(); await cargar(); } catch (x) { err.textContent = x.message; }
      }) }, 'Confirmar lo recibido'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
    setTimeout(() => ct.foco(), 80);
  }
  /* Para finanzas: asignar una base a quien va a abrir la caja y ver su estado. */
  function seccionBases() {
    return h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Bases de caja'),
      h('button', { class: 'btn bloque sec', type: 'button', onClick: asignarBase }, 'Asignar base'),
      bases.length ? h('div', { class: 'lista', style: 'margin-top:12px' }, bases.map((b) => h('div', { class: 'fila' + (b.estado === 'Anulada' ? ' anulado' : '') }, h('div', { class: 'cuerpo' }, h('b', null, dinero(b.monto) + ' · ' + b.para), h('span', { class: 'm' }, b.estado === 'Confirmada' ? 'Recibió ' + dinero(b.contado) + (Number(b.contado) !== Number(b.monto) ? ' (diferencia ' + dinero(Number(b.contado) - Number(b.monto)) + ')' : '') + ' · ' + hace(b.confirmada) : b.estado + ' · ' + hace(b.creada) + (b.nota ? ' · ' + b.nota : ''))),
        b.estado === 'Pendiente' ? h('button', { class: 'btn chico fantasma', type: 'button', onClick: async () => { try { await rpc('base_anular', { p_id: b.id }); toast('Base anulada', 'ok'); await cargar(); } catch (x) { toast(x.message, 'error'); } } }, 'Anular') : h('span', { class: 'etq' + (b.estado === 'Confirmada' ? ' ok' : '') }, b.estado)))) : null);
  }
  async function asignarBase() {
    let gente = []; try { gente = await rpc('bases_usuarios'); } catch (x) { toast(x.message, 'error'); return; }
    let para = null; const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Quién abre la caja' }), monto = h('input', { class: 'entrada', id: 'bs-m', inputmode: 'decimal', autocomplete: 'off' }), nota = h('input', { class: 'entrada', id: 'bs-n', autocomplete: 'off', maxlength: '120' }), err = h('p', { class: 'err', role: 'alert' });
    const pintarC = () => chips.replaceChildren(...gente.map((g) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(para === g.id), onClick: () => { para = g.id; pintarC(); } }, g.nombre))); pintarC();
    hoja({ titulo: 'Asignar base de caja', cuerpo: [h('p', { class: 'm' }, 'El dinero sale de Efectivo guardado cuando la persona cuenta lo que recibió.'), h('div', { class: 'campo' }, h('span', { class: 'etq' }, 'Quién abre la caja'), gente.length ? chips : h('p', { class: 'm' }, 'Nadie tiene permiso de caja todavía.')),
      h('div', { class: 'campo' }, h('label', { for: 'bs-m' }, 'Monto ($)'), monto), h('div', { class: 'campo' }, h('label', { for: 'bs-n' }, 'Nota (opcional)'), nota), err],
    pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => {
      err.textContent = ''; if (!para) { err.textContent = 'Elige quién abre la caja.'; return; }
      try { await rpc('base_asignar', { p: { para, monto: String(num(monto.value) || 0), nota: nota.value } }); c(); toast('Base asignada. Se le avisó a la persona.', 'ok'); await cargar(); } catch (x) { err.textContent = x.message; }
    }) }, 'Asignar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
  }
  async function cargar() {
    try { est = await rpc('caja_estado'); basePend = est.puede_operar && !est.abierto ? await rpc('base_pendiente_mia').catch(() => null) : null; bases = ctx.puede('finanzas') ? await rpc('bases_listar').catch(() => null) : null; pintar(); } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }
  llenar(zona, cargando(3)); await cargar(); ctx.cada(20000, () => cargar());
  return raiz;
}
