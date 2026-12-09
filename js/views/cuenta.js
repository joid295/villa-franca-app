/* Cuenta — Detail / Record: lo consumido, lo cobrado y lo que falta. La acción principal (Cobrar) siempre a mano. */
import { h, llenar, dinero, vacio, hoja, toast, confirmar, pedirTexto, conBoton, exito } from '../ui.js';
import { rpc } from '../api.js';
import { panelLista } from './cuentas.js';

export default async function cuenta(ctx, [id]) {
  const detalleEl = h('section', { class: 'split-det' }), raiz = h('main', { class: 'pagina split ver-det con-barra' });
  async function cargar() {
    const d = await rpc('cuenta_obtener', { p: { id } });
    pintar(d);
  }
  function pintar(d) {
    const c = d.cuenta, abierta = c.Estado === 'Abierta';
    const items = d.items.filter((i) => i.Estado === 'Activo');
    const listas = d.comandas.filter((k) => k.Estado === 'Listo');
    const pagos = d.pagos.filter((p) => p.Estado !== 'Anulado');
    llenar(detalleEl, 
      h('header', { class: 'cab' }, h('a', { class: 'icono-btn volver', href: '#/cuentas', 'aria-label': 'Volver a cuentas' }, '←'), h('h1', null, c.Nombre_Cuenta), h('span', { class: 'etiqueta' + (abierta ? ' farol' : '') }, c.Estado)),
      listas.map((k) => h('div', { class: 'aviso', style: 'display:flex;align-items:center;gap:12px;margin-bottom:10px' }, h('span', { style: 'flex:1' }, h('b', null, k.Destino + ' listo'), ' — llévalo a la mesa.'),
        h('button', { class: 'btn chico', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('comanda_estado', { p: { comanda: k.ID_Comanda, estado: 'Entregado' } }); toast('Entregado', 'ok'); ctx.refrescarResumen(); await cargar(); } catch (x) { toast(x.message, 'error'); } }) }, 'Marcar entregado'))),
      h('div', { class: 'recibo' }, c.Estado === 'Pagada' ? h('div', { class: 'sello-pagado' }, 'PAGADO') : null,
        h('div', { class: 'recibo-cab' }, h('b', null, c.Nombre_Cuenta), h('span', null, 'Abierta ' + c.Fecha_Apertura.slice(11, 16))),
        items.length ? items.map((i) => h('div', { class: 'linea-recibo' }, h('div', { class: 'nom' }, i.Cantidad + '× ' + i.Descripcion, h('span', { class: 'sub' }, (i.Destino ? i.Destino + ' · ' : '') + i.Fecha_Hora.slice(11, 16))), h('span', { class: 'punt' }), h('span', { class: 'monto' }, dinero(i.Subtotal)),
          abierta ? h('button', { class: 'btn peligro chico acc', type: 'button', 'aria-label': 'Anular ' + i.Descripcion, onClick: () => anularLinea(i) }, 'Anular') : null))
          : vacio('Aún no hay consumo', 'Agrega el primer pedido a esta cuenta.', abierta ? h('a', { class: 'btn', href: '#/pedido/' + encodeURIComponent(c.Nombre_Cuenta) }, 'Agregar pedido') : null),
        h('div', { class: 'recibo-total' }, h('span', null, 'Total'), h('b', null, dinero(c.Total))),
        pagos.length ? h('div', { class: 'recibo-pagos' }, pagos.map((p) => h('div', null, h('span', null, p.Metodo + (p.Estado === 'Registrado' && p.Metodo === 'Transferencia' ? ' (por verificar)' : '') + (p.Referencia_Transferencia ? ' · ' + p.Referencia_Transferencia : '')), h('span', null, dinero(p.Monto), ' ', h('button', { class: 'btn fantasma chico', type: 'button', onClick: () => anularPago(p) }, 'Anular'))))) : null),
      Number(c.Saldo) > 0 && pagos.length ? h('p', { class: 'm' }, 'Falta cobrar ' + dinero(c.Saldo)) : null,
      ctx.esAdmin() && abierta ? h('div', { style: 'display:flex;gap:8px;margin-top:16px' },
        h('button', { class: 'btn sec', type: 'button', onClick: descuento }, 'Dar descuento'),
        h('button', { class: 'btn fantasma', type: 'button', onClick: cerrarAdmin }, 'Cerrar cuenta')) : null,
      abierta && Number(c.Saldo) > 0 ? h('div', { class: 'barra-accion' }, h('div', { class: 'dentro' },
        h('a', { class: 'btn sec', href: '#/pedido/' + encodeURIComponent(c.Nombre_Cuenta) }, 'Agregar'),
        h('button', { class: 'btn', type: 'button', onClick: () => cobrar() }, 'Cobrar ' + dinero(c.Saldo)))) : null);

    async function anularLinea(i) {
      const m = await pedirTexto({ titulo: 'Anular ' + i.Descripcion, etiqueta: '¿Por qué se anula?', rapidas: ['Se equivocó', 'No lo quiso', 'Error al tomar'], ok: 'Anular ítem' });
      if (!m) return;
      try { await rpc('item_anular', { p: { item: i.ID_Item, motivo: m } }); toast('Ítem anulado', 'ok'); ctx.refrescarResumen(); await cargar(); } catch (x) { toast(x.message, 'error'); }
    }
    async function anularPago(p) {
      const m = await pedirTexto({ titulo: 'Anular pago de ' + dinero(p.Monto), etiqueta: 'Motivo', rapidas: ['Me equivoqué', 'La transferencia no llegó'], ok: 'Anular pago' });
      if (!m) return;
      try { await rpc('pago_anular', { p_id: p.ID_Pago, p_motivo: m }); toast('Pago anulado', 'ok'); ctx.refrescarResumen(); await cargar(); } catch (x) { toast(x.message, 'error'); }
    }
    async function descuento() {
      let monto = 0, motivo = '';
      const err = h('p', { class: 'err', role: 'alert' });
      hoja({ titulo: 'Dar descuento', cuerpo: [h('div', { class: 'campo' }, h('label', { for: 'dm' }, 'Monto a descontar ($)'), h('input', { class: 'entrada', id: 'dm', inputmode: 'decimal', onInput: (e) => { monto = parseFloat(e.target.value.replace(',', '.')); } })),
        h('div', { class: 'campo' }, h('label', { for: 'dq' }, 'Motivo'), h('input', { class: 'entrada', id: 'dq', onInput: (e) => { motivo = e.target.value.trim(); } }), err)],
        pie: (cerrar) => h('button', { class: 'btn bloque', type: 'button', onClick: async (e) => { if (!(monto > 0) || motivo.length < 3) { err.textContent = 'Escribe un monto y un motivo.'; return; }
          await conBoton(e.currentTarget, async () => { try { await rpc('ajuste_agregar', { p: { cuenta: id, monto: -monto, motivo } }); cerrar(); toast('Descuento aplicado', 'ok'); await cargar(); } catch (x) { err.textContent = x.message; } }); } }, 'Aplicar descuento') });
    }
    async function cerrarAdmin() {
      const m = await pedirTexto({ titulo: 'Cerrar cuenta', etiqueta: 'Motivo (se perdona el saldo)', rapidas: ['Cliente se fue'], ok: 'Cerrar cuenta' });
      if (!m) return;
      try { await rpc('cuenta_cerrar_admin', { p: { cuenta: id, motivo: m } }); toast('Cuenta cerrada', 'ok'); ctx.refrescarResumen(); await cargar(); } catch (x) { toast(x.message, 'error'); }
    }
    function cobrar(prev) {
      let metodo = 'Efectivo', recibido = '', ref = '', partes = prev ? prev.partes : 1; const hechas = prev ? prev.hechas : 0;
      const saldo = Number(c.Saldo), r2 = (v) => Math.round(v * 100) / 100, deber = () => (partes > 1 && partes - hechas > 1 ? Math.min(saldo, r2(saldo / (partes - hechas))) : saldo), cuerpo = h('div'), err = h('p', { class: 'err', role: 'alert' });
      const num = (v) => parseFloat(String(v).replace(',', '.')) || 0;
      const pintarC = () => {
        const cambio = Math.max(0, num(recibido) - deber());
        llenar(cuerpo, 
          h('div', { class: 'seg', role: 'group', 'aria-label': 'Forma de pago' }, ['Efectivo', 'Transferencia'].map((m) => h('button', { type: 'button', 'aria-pressed': String(metodo === m), onClick: () => { metodo = m; pintarC(); } }, m))),
          h('div', { class: 'total-grande' }, h('span', null, partes > 1 ? 'Persona ' + (hechas + 1) + ' de ' + partes : 'A cobrar'), h('b', null, dinero(deber()))),
          metodo === 'Efectivo' ? h('div', { class: 'campo' }, h('label', { for: 'rc' }, 'Recibido ($)'), h('input', { class: 'entrada', id: 'rc', inputmode: 'decimal', value: recibido, onInput: (e) => { recibido = e.target.value; const cb = document.getElementById('cb'); if (cb) cb.textContent = num(recibido) > deber() ? 'Cambio: ' + dinero(num(recibido) - deber()) : ''; } }),
            h('div', { class: 'rapidos' }, [['Exacto', deber()], ...[5, 10, 20, 50].filter((v) => v >= deber()).slice(0, 3).map((v) => [dinero(v), v])].map(([t, v]) => h('button', { class: 'chip', type: 'button', onClick: () => { recibido = String(v); pintarC(); } }, t))),
            h('p', { class: 'm', id: 'cb', style: 'font-weight:700' }, cambio > 0 ? 'Cambio: ' + dinero(cambio) : ''))
            : h('div', { class: 'campo' }, h('label', { for: 'rf' }, 'Número de comprobante'), h('input', { class: 'entrada', id: 'rf', autocomplete: 'off', value: ref, onInput: (e) => { ref = e.target.value.trim(); } }), h('p', { class: 'm' }, 'Un gerente confirmará que el dinero llegó.')),
          hechas === 0 ? h('div', { class: 'dividir' }, h('span', null, h('b', null, 'Dividir entre'), h('div', { class: 'xs' }, partes > 1 ? dinero(saldo / partes) + ' por persona · cada una paga y la cuenta sigue abierta' : 'Cada persona paga su parte')),
            h('div', { class: 'paso' }, h('button', { type: 'button', 'aria-label': 'Menos personas', onClick: () => { partes = Math.max(1, partes - 1); pintarC(); } }, '−'), h('output', null, partes), h('button', { type: 'button', 'aria-label': 'Más personas', onClick: () => { partes = Math.min(20, partes + 1); pintarC(); } }, '+'))) : null,
          err);
      };
      pintarC();
      hoja({ titulo: 'Cobrar ' + c.Nombre_Cuenta, cuerpo, pie: (cerrar) => h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => {
        err.textContent = '';
        const monto = metodo === 'Efectivo' ? Math.min(deber(), num(recibido) || deber()) : deber();
        const p = { cuenta: id, metodo, monto };
        if (metodo === 'Transferencia') { if (!ref) { err.textContent = 'Escribe el número del comprobante.'; return; } p.referencia = ref; }
        try { await rpc('pago_registrar', { p }); cerrar(); ctx.refrescarResumen(); await cargar(); if (partes > 1 && hechas + 1 < partes && Number(c.Saldo) > 0.005) { toast('Parte ' + (hechas + 1) + ' de ' + partes + ' cobrada', 'ok'); cobrar({ partes, hechas: hechas + 1 }); } else exito('Cobro registrado'); }
        catch (x) { err.textContent = x.message; }
      }) }, 'Registrar cobro') });
    }
  }
  raiz.append(await panelLista(ctx, id), detalleEl);
  await cargar(); ctx.cada(8000, () => cargar().catch(() => {}));
  return raiz;
}
