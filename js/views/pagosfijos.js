/* Dinero · Pagos fijos — Lo que se paga cada mes (luz, internet, sueldos). Avisa antes de vencer y pagar descuenta de la cuenta elegida. */
import { h, llenar, hoja, toast, conBoton, dinero, vacio, cargando, errorCaja, interruptor } from '../ui.js';
import { rpc } from '../api.js';
import { CATEGORIAS, num } from './dinero_comun.js';

const ESTADO = { Vencido: 'mal', 'Próximo': 'aviso', Pagado: 'ok', Pendiente: '' };
export default async function pagosfijos(ctx) {
  const zona = h('div'), btn = h('button', { class: 'btn chico', type: 'button' }, 'Agregar pago fijo'), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Pagos fijos'), btn), zona);
  let lugares = [];
  const selLugares = (id, def) => h('select', { class: 'entrada', id }, lugares.filter((l) => l.id !== 'CD-04').map((l) => h('option', { value: l.id, selected: l.id === def }, l.nombre)));
  const fecha = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('es-EC', { day: 'numeric', month: 'short' });

  function editar(g) {
    const n = h('input', { class: 'entrada', id: 'gf-n', value: g ? g.nombre : '', autocomplete: 'off', maxlength: '60' }), m = h('input', { class: 'entrada', id: 'gf-m', inputmode: 'decimal', value: g ? g.monto_aprox : '' }),
      d = h('input', { class: 'entrada', id: 'gf-d', inputmode: 'numeric', value: g ? g.dia_mes : '5' }), a = h('input', { class: 'entrada', id: 'gf-a', inputmode: 'numeric', value: g ? g.aviso_dias : '3' }),
      c = h('select', { class: 'entrada', id: 'gf-c' }, [...CATEGORIAS.Gasto].map((x) => h('option', { value: x, selected: g && g.categoria === x }, x))), cu = selLugares('gf-cu', g ? g.id_cuenta_dinero : 'CD-02'), err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo: g ? 'Editar pago fijo' : 'Nuevo pago fijo', cuerpo: [h('div', { class: 'campo' }, h('label', { for: 'gf-n' }, 'Nombre'), n), h('div', { class: 'campo' }, h('label', { for: 'gf-m' }, 'Monto aproximado'), m),
      h('div', { class: 'campo' }, h('label', { for: 'gf-d' }, 'Día del mes en que vence (1–28)'), d), h('div', { class: 'campo' }, h('label', { for: 'gf-a' }, 'Avisar con cuántos días de anticipación'), a),
      h('div', { class: 'campo' }, h('label', { for: 'gf-c' }, 'Categoría'), c), h('div', { class: 'campo' }, h('label', { for: 'gf-cu' }, 'Se paga desde'), cu, err)],
    pie: (x) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => {
      const monto = num(m.value), dia = parseInt(d.value, 10), av = parseInt(a.value, 10);
      if (n.value.trim().length < 3) { err.textContent = 'Escribe el nombre del pago.'; return; } if (!(monto > 0)) { err.textContent = 'Escribe un monto mayor a cero.'; return; } if (!(dia >= 1 && dia <= 28)) { err.textContent = 'El día debe estar entre 1 y 28.'; return; }
      try { await rpc('gasto_fijo_guardar', { p: { id: g ? g.id : null, nombre: n.value.trim(), monto, dia, aviso: Number.isFinite(av) ? av : 3, categoria: c.value, cuenta: cu.value } }); x(); toast('Guardado', 'ok'); ctx.refrescarResumen(); cargar(); } catch (z) { err.textContent = z.message; }
    }) }, 'Guardar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => x() }, 'Cancelar')] });
  }
  function pagar(g) {
    const m = h('input', { class: 'entrada', id: 'gp-m', inputmode: 'decimal', value: g.monto_aprox }), cu = selLugares('gp-c', g.id_cuenta_dinero), err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo: 'Pagar ' + g.nombre, cuerpo: [h('p', { class: 'm' }, 'Vence el ' + fecha(g.vence) + '. El monto real puede ser distinto al aproximado.'), h('div', { class: 'campo' }, h('label', { for: 'gp-m' }, 'Monto pagado'), m), h('div', { class: 'campo' }, h('label', { for: 'gp-c' }, 'Sale de'), cu, err)],
      pie: (x) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => {
        const monto = num(m.value); if (!(monto > 0)) { err.textContent = 'Escribe el monto pagado.'; return; }
        try { await rpc('gasto_fijo_pagar', { p: { id: g.id, monto, cuenta: cu.value } }); x(); toast('Pago registrado', 'ok'); ctx.refrescarResumen(); cargar(); } catch (z) { err.textContent = z.message; }
      }) }, 'Registrar pago'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => x() }, 'Cancelar')] });
  }
  async function cargar() {
    try {
      const d = await rpc('gastos_fijos_listar'), act = d.filter((g) => g.activo), off = d.filter((g) => !g.activo);
      const fila = (g) => h('div', { class: 'fila fijo' + (g.activo ? '' : ' anulado') }, h('div', { class: 'cuerpo' }, h('b', null, g.nombre), h('span', { class: 'm' }, dinero(g.monto_aprox) + ' · día ' + g.dia_mes + ' · ' + g.cuenta), g.ultimo_pago ? h('span', { class: 'xs' }, 'Último pago ' + fecha(String(g.ultimo_pago).slice(0, 10))) : null),
        g.activo ? h('span', { class: 'sello ' + (ESTADO[g.estado] || '') }, g.estado === 'Vencido' ? 'Vencido hace ' + Math.abs(g.dias) + ' d' : g.estado === 'Próximo' ? 'Vence en ' + g.dias + ' d' : g.estado === 'Pagado' ? 'Pagado' : 'Vence ' + fecha(g.vence)) : null,
        h('div', { class: 'fijo-acc' }, g.activo && g.estado !== 'Pagado' ? h('button', { class: 'btn chico', type: 'button', onClick: () => pagar(g) }, 'Pagar') : null,
          h('button', { class: 'btn chico fantasma', type: 'button', onClick: () => editar(g) }, 'Editar'),
          interruptor({ activo: g.activo, etiqueta: (g.activo ? 'Pausar ' : 'Activar ') + g.nombre, alCambiar: async (v) => { await rpc('gasto_fijo_activo', { p_id: g.id, p_activo: v }); ctx.refrescarResumen(); cargar(); } })));
      llenar(zona, h('div', { class: 'd-cuerpo' }, act.length ? h('div', { class: 'lista' }, act.map(fila)) : vacio('Sin pagos fijos', 'Agrega luz, internet o sueldos para que la app te avise antes de que venzan.', h('button', { class: 'btn', type: 'button', onClick: () => editar(null) }, 'Agregar pago fijo')),
        off.length ? h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Pausados'), h('div', { class: 'lista' }, off.map(fila))) : null));
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }
  lugares = (await rpc('dinero_resumen')).lugares || []; btn.addEventListener('click', () => editar(null));
  llenar(zona, cargando(3)); await cargar();
  return raiz;
}
