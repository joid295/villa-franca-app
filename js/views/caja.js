/* Dinero · Caja — Abrir y cerrar el turno. El cierre es a ciegas: quien cuenta no ve lo que "debería" haber; la diferencia la ve quien verifica. */
import { h, llenar, hoja, toast, conBoton, dinero, vacio, cargando, errorCaja, exito, hace } from '../ui.js';
import { rpc } from '../api.js';
import { contador, hojaMovimiento, diaTexto, horaTexto, num } from './dinero_comun.js';

export default async function caja(ctx) {
  const zona = h('div', { class: 'd-cuerpo' }), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Caja')), zona);
  let est = null;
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
    const pasos = h('ol', { class: 'pasos-cierre' }, ['Contar', 'Dejar', 'Revisar'].map((t, i) => h('li', { 'data-i': i + 1 }, t)));
    let cerrarHoja = () => {};
    function ir(n) {
      paso = n; err.textContent = ''; [...pasos.children].forEach((li, i) => { li.classList.toggle('on', i + 1 === n); li.classList.toggle('hecho', i + 1 < n); });
      if (n === 1) { llenar(cuerpo, h('p', { class: 'm' }, 'Cuenta todo el efectivo que hay en la caja ahora.'), ct.el, err); llenar(pie, h('button', { class: 'btn bloque', type: 'button', onClick: () => { declarado = ct.valor(); if (!(declarado >= 0)) { err.textContent = 'Escribe el total contado.'; return; } ir(2); } }, 'Continuar')); }
      if (n === 2) { llenar(cuerpo, h('p', { class: 'm' }, 'Total contado: ' + dinero(declarado) + '. ¿Cuánto se queda en la caja para el próximo turno?'), h('div', { class: 'campo' }, h('label', { for: 'cj-deja' }, 'Se queda en la caja'), dejaIn), h('div', { class: 'campo' }, h('label', { for: 'cj-nota' }, 'Nota (opcional)'), notaIn), err);
        llenar(pie, h('button', { class: 'btn bloque', type: 'button', onClick: () => { deja = num(dejaIn.value); if (!(deja >= 0)) { err.textContent = 'Escribe cuánto se queda (puede ser 0).'; return; } if (deja > declarado) { err.textContent = 'No puede quedarse más de lo que contaste (' + dinero(declarado) + ').'; return; } notas = notaIn.value.trim(); ir(3); } }, 'Revisar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => ir(1) }, 'Volver')); setTimeout(() => dejaIn.select(), 60); }
      if (n === 3) { llenar(cuerpo, h('dl', { class: 'resumen-cierre' }, h('div', null, h('dt', null, 'Contaste'), h('dd', null, dinero(declarado))), h('div', null, h('dt', null, 'Se queda en la caja'), h('dd', null, dinero(deja))), h('div', null, h('dt', null, 'Pasa a efectivo guardado'), h('dd', null, dinero(declarado - deja)))), h('p', { class: 'm' }, 'Al cerrar, otra persona revisará el conteo. Esto no se puede deshacer.'), err);
        llenar(pie, h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('turno_cerrar', { p: { declarado, deja, notas: notas || null } }); cerrarHoja(); exito('Caja cerrada'); ctx.refrescarResumen(); await cargar(); } catch (x) { err.textContent = x.message; } }) }, 'Cerrar caja'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => ir(2) }, 'Volver')); }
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
    llenar(zona, estado, h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Cierres anteriores'),
      hist.length ? h('div', { class: 'lista' }, hist.map((x) => h('div', { class: 'fila cierre' }, h('div', { class: 'cuerpo' }, h('b', null, diaTexto(x.hora_cierre) + ' · ' + horaTexto(x.hora_cierre)), h('span', { class: 'm' }, 'Cerró ' + (x.es_mio ? 'tú' : x.cerro) + ' · contó ' + dinero(x.declarado) + ' · dejó ' + dinero(x.deja) + (x.verifico ? ' · verificó ' + x.verifico : '')), x.esperado != null ? h('span', { class: 'xs' }, 'Esperado ' + dinero(x.esperado)) : null),
        sello(x), !x.verificado && est.puede_verificar && !x.es_mio ? h('button', { class: 'btn chico', type: 'button', onClick: () => verificar(x) }, 'Verificar') : null))) : vacio('Aún no hay cierres', 'Cuando se cierre el primer turno aparecerá aquí.')));
  }
  async function cargar() { try { est = await rpc('caja_estado'); pintar(); } catch (e) { llenar(zona, errorCaja(e, cargar)); } }
  llenar(zona, cargando(3)); await cargar(); ctx.cada(20000, () => cargar());
  return raiz;
}
