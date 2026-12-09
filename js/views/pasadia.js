/* Servicio · Pasadía — Venta rápida de pases de piscina: cuántos entran, cómo pagan y listo. Lo vendido hoy queda debajo. */
import { h, llenar, toast, conBoton, dinero, vacio, cargando, errorCaja, segmentos, exito, pedirTexto } from '../ui.js';
import { rpc } from '../api.js';
import { horaTexto } from './dinero_comun.js';

export default async function pasadia(ctx) {
  const zona = h('div', { class: 'd-cuerpo' }), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Pasadía')), zona);
  let est = null, ad = 0, ni = 0, metodo = 'Efectivo', ref = '';
  const precio = (t) => Number((est.precios || {})[t] || 0), total = () => ad * precio('Adulto') + ni * precio('Niño');
  function paso(etq, sub, get, set) {
    const n = h('b', { class: 'ct-n' }, String(get())), sal = h('span', { class: 'pase-sub' }, sub);
    const mover = (d) => { set(Math.max(0, Math.min(200, get() + d))); n.textContent = String(get()); pintarTotal(); };
    return h('div', { class: 'pase-fila' }, h('div', { class: 'cuerpo' }, h('b', null, etq), sal), h('div', { class: 'ct-den mb-den pase-den' }, h('button', { type: 'button', class: 'ct-mas', 'aria-label': 'Quitar ' + etq, onClick: () => mover(-1) }, '−'), n, h('button', { type: 'button', class: 'ct-mas', 'aria-label': 'Sumar ' + etq, onClick: () => mover(1) }, '+')));
  }
  const totalEl = h('b', { class: 'pase-total' }), btn = h('button', { class: 'btn bloque', type: 'button' }, 'Cobrar'), err = h('p', { class: 'err', role: 'alert' });
  const campoRef = h('div', { class: 'campo', hidden: true }, h('label', { for: 'ps-r' }, 'Número de comprobante'), h('input', { class: 'entrada', id: 'ps-r', autocomplete: 'off', onInput: (e) => { ref = e.target.value.trim(); } }));
  function pintarTotal() { totalEl.textContent = dinero(total()); btn.textContent = total() > 0 ? 'Cobrar ' + dinero(total()) : 'Cobrar'; btn.disabled = total() <= 0; }
  btn.addEventListener('click', (e) => conBoton(btn, async () => {
    err.textContent = '';
    try { const r = await rpc('pase_vender', { p: { adultos: ad, ninos: ni, metodo, referencia: ref } }); exito('Pase cobrado · ' + dinero(r.total)); ad = 0; ni = 0; ref = ''; ctx.refrescarResumen(); await cargar(); }
    catch (x) { err.textContent = x.message; if (x.codigo === 'CAJA_CERRADA') err.append(' ', h('a', { href: '#/caja' }, 'Ir a caja')); }
  }));
  async function anular(p) {
    const m = await pedirTexto({ titulo: 'Anular pase de ' + dinero(p.total), etiqueta: 'Motivo', rapidas: ['Error al cobrar', 'No entró'], ok: 'Anular pase' }); if (!m) return;
    try { await rpc('pase_anular', { p_id: p.id, p_motivo: m }); toast('Pase anulado', 'ok'); ctx.refrescarResumen(); cargar(); } catch (x) { toast(x.message, 'error'); }
  }
  async function cargar() {
    try {
      est = await rpc('pasadia_estado'); let evs = []; try { evs = (await rpc('eventos_hoy')).filter((e) => e.usaComun); } catch (x) { /* sin permiso */ } const cerrado = evs.length > 0; const vendidos = est.hoy.filter((x) => x.estado === 'Vendido'), suma = vendidos.reduce((s, x) => s + Number(x.total), 0), pers = vendidos.reduce((s, x) => s + x.adultos + x.ninos, 0);
      const seg = segmentos({ etiqueta: 'Forma de pago', opciones: [{ valor: 'Efectivo', texto: 'Efectivo' }, { valor: 'Transferencia', texto: 'Transferencia' }], valor: metodo, alCambiar: async (v) => { metodo = v; campoRef.hidden = v !== 'Transferencia'; } }); seg.classList.add('dos');
      campoRef.hidden = metodo !== 'Transferencia';
      llenar(zona,
        cerrado ? h('p', { class: 'aviso-fila mal' }, h('b', null, 'Hoy no se venden pasadías'), h('span', null, 'El área común está ocupada por el evento "' + evs[0].nombre + '".')) : null,
        cerrado ? null : h('section', { class: 'tarjeta pase-caja' }, paso('Adultos', dinero(precio('Adulto')) + ' cada uno', () => ad, (v) => { ad = v; }), paso('Niños', dinero(precio('Niño')) + ' cada uno', () => ni, (v) => { ni = v; }),
          h('div', { class: 'pase-resumen' }, h('span', null, 'Total'), totalEl), seg, campoRef, err, btn,
          !est.cajaAbierta && metodo === 'Efectivo' ? h('p', { class: 'm' }, 'La caja está cerrada: para cobrar en efectivo hay que abrirla primero.') : null),
        h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Vendido hoy'), vendidos.length ? h('p', { class: 'm' }, pers + (pers === 1 ? ' persona' : ' personas') + ' · ' + dinero(suma)) : null,
          est.hoy.length ? h('div', { class: 'lista' }, est.hoy.map((p) => h('div', { class: 'fila' + (p.estado === 'Anulado' ? ' anulado' : '') }, h('div', { class: 'cuerpo' }, h('b', null, [p.adultos ? p.adultos + (p.adultos === 1 ? ' adulto' : ' adultos') : null, p.ninos ? p.ninos + (p.ninos === 1 ? ' niño' : ' niños') : null].filter(Boolean).join(' · ')), h('span', { class: 'm' }, horaTexto(p.hora) + ' · ' + p.metodo + ' · ' + p.quien + (p.estado === 'Anulado' ? ' · Anulado: ' + p.motivo : ''))), h('b', { class: 'mv-monto' }, dinero(p.total)), est.puedeAnular && p.estado === 'Vendido' ? h('button', { class: 'btn chico fantasma', type: 'button', onClick: () => anular(p) }, 'Anular') : null))) : vacio('Aún no hay pases hoy', 'Los pases que cobres aparecerán aquí.')));
      pintarTotal();
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }
  llenar(zona, cargando(3)); await cargar();
  return raiz;
}
