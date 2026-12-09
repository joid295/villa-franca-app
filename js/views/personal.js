/* Dinero · Personal — sueldos del mes (nómina), consumos del personal por descontar y la lista de personas con su sueldo.
   Pagar un sueldo descuenta los consumos pendientes y registra el egreso en Caja o Banco. */
import { h, llenar, toast, conBoton, dinero, vacio, cargando, errorCaja, hoja, segmentos, pedirTexto, confirmar, exito } from '../ui.js';
import { rpc } from '../api.js';
import { num as numCrudo } from './dinero_comun.js';
import { anotarConsumo } from './consumo.js';
import { fechaCorta } from './clientes.js';
const num = (v) => { const n = numCrudo(v); return Number.isFinite(n) ? n : 0; };
const mesActual = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' }).slice(0, 7);
const sumaMes = (m, n) => { const [a, b] = m.split('-').map(Number); const d = new Date(a, b - 1 + n, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
const nombreMes = (m) => { const t = new Date(m + '-01T12:00:00').toLocaleDateString('es-EC', { month: 'long', year: 'numeric' }); return t.charAt(0).toUpperCase() + t.slice(1); };

export default async function personal(ctx) {
  let vista = 'nomina', mes = mesActual();
  const zona = h('div'), barra = h('div', { class: 'barra-ctl' }), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Personal')), barra, zona);

  function pintarBarra() {
    const seg = segmentos({ etiqueta: 'Vista', opciones: [{ valor: 'nomina', texto: 'Sueldos' }, { valor: 'consumos', texto: 'Consumos' }, { valor: 'personas', texto: 'Personas' }], valor: vista, alCambiar: async (v) => { vista = v; pintarBarra(); cargar(); } });
    llenar(barra, seg, vista === 'personas' ? null : h('div', { class: 'selector-mes' }, h('button', { class: 'btn chico fantasma', type: 'button', 'aria-label': 'Mes anterior', onClick: () => { mes = sumaMes(mes, -1); cargar(); pintarBarra(); } }, '‹'), h('b', null, nombreMes(mes)), h('button', { class: 'btn chico fantasma', type: 'button', 'aria-label': 'Mes siguiente', onClick: () => { mes = sumaMes(mes, 1); cargar(); pintarBarra(); } }, '›')));
  }

  async function cargar() {
    llenar(zona, cargando(3));
    try { if (vista === 'nomina') await pintarNomina(); else if (vista === 'consumos') await pintarConsumos(); else await pintarPersonas(); } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }

  async function pintarNomina() {
    const filas = await rpc('nomina_periodo', { p_periodo: mes }), pagadas = filas.filter((f) => f.pagada), total = filas.reduce((s, f) => s + Number(f.sueldo), 0), pagado = pagadas.reduce((s, f) => s + Number(f.neto), 0);
    llenar(zona, h('div', { class: 'resumen-fila compacta' }, h('p', { class: 'dato' }, h('span', { class: 'm' }, 'Sueldos del mes'), h('b', null, dinero(total))), h('p', { class: 'dato' }, h('span', { class: 'm' }, 'Pagado'), h('b', null, dinero(pagado))), h('p', { class: 'dato' }, h('span', { class: 'm' }, 'Falta pagar'), h('b', null, dinero(filas.filter((f) => !f.pagada).reduce((s, f) => s + Math.max(0, Number(f.sueldo) - Number(f.consumos)), 0))))),
      filas.length ? h('div', { class: 'lista', style: 'margin-top:16px' }, filas.map((f) => h('div', { class: 'fila' }, h('div', { class: 'cuerpo' }, h('b', null, f.nombre), h('span', { class: 'm' }, f.pagada ? 'Pagado el ' + fechaCorta(f.fechaPago) + ' · neto ' + dinero(f.neto) : Number(f.sueldo) > 0 ? 'Sueldo ' + dinero(f.sueldo) + (Number(f.consumos) > 0 ? ' · consumos −' + dinero(f.consumos) : '') : 'Sin sueldo habitual · escribe el monto al pagar')),
        f.pagada ? h('span', { class: 'etq ok' }, 'Pagado') : h('button', { class: 'btn chico', type: 'button', onClick: () => pagar(f) }, 'Pagar')))) : vacio('No hay personal', 'Agrega a las personas en la vista "Personas".'));
  }
  function pagar(f) {
    let cuenta = 'CD-01'; const otros = h('input', { class: 'entrada', id: 'np-o', inputmode: 'decimal', autocomplete: 'off' }), nota = h('input', { class: 'entrada', id: 'np-n', autocomplete: 'off' }), err = h('p', { class: 'err', role: 'alert' }), neto = h('b', { class: 'pase-total' });
    const sue = h('input', { class: 'entrada', id: 'np-s', inputmode: 'decimal', autocomplete: 'off', value: Number(f.sueldo) > 0 ? String(f.sueldo) : '' });
    const calc = () => { neto.textContent = dinero(num(sue.value) - Number(f.consumos) - num(otros.value)); }; otros.addEventListener('input', calc); sue.addEventListener('input', calc); calc();
    const seg = segmentos({ etiqueta: 'Pagar desde', opciones: [{ valor: 'CD-01', texto: 'Caja' }, { valor: 'CD-02', texto: 'Banco' }], valor: cuenta, alCambiar: async (v) => { cuenta = v; } }); seg.classList.add('dos');
    hoja({ titulo: 'Pagar a ' + f.nombre + ' · ' + nombreMes(mes), cuerpo: [h('div', { class: 'campo' }, h('label', { for: 'np-s' }, 'Sueldo de este mes ($)'), sue, h('span', { class: 'm' }, 'Cámbialo si este mes cobra más o menos (horas extra, faltas, bono). Solo afecta este pago.')), h('div', { class: 'ev-datos' }, h('div', { class: 'ev-dato' }, h('span', { class: 'm' }, 'Consumos por descontar'), h('b', null, '−' + dinero(f.consumos)))),
      h('div', { class: 'campo' }, h('label', { for: 'np-o' }, 'Otros descuentos ($, opcional)'), otros), h('div', { class: 'campo' }, h('label', { for: 'np-n' }, 'Nota (opcional)'), nota), h('div', { class: 'campo' }, h('span', { class: 'etq' }, 'Pagar desde'), seg),
      h('div', { class: 'pase-resumen' }, h('span', null, 'Se paga'), neto), err],
    pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => {
      err.textContent = ''; try { const r = await rpc('nomina_pagar', { p: { periodo: mes, id_persona: f.id, sueldo: String(num(sue.value)), otros_descuentos: String(num(otros.value)), cuenta, notas: nota.value } }); c(); exito('Pagado · ' + dinero(r.neto)); ctx.refrescarResumen(); cargar(); } catch (x) { err.textContent = x.message; if (x.codigo === 'CAJA_CERRADA') err.append(' ', h('a', { href: '#/caja' }, 'Ir a caja')); }
    }) }, 'Registrar pago'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
  }

  async function pintarConsumos() {
    const lista = await rpc('consumo_listar', { p: { periodo: mes } }), pend = lista.filter((c) => c.estado === 'Pendiente').reduce((s, c) => s + Number(c.monto), 0);
    llenar(zona, h('button', { class: 'btn bloque sec', type: 'button', onClick: () => anotarConsumo(ctx, cargar) }, 'Anotar consumo'),
      lista.length ? [h('p', { class: 'm', style: 'margin-top:12px' }, 'Por descontar este mes: ' + dinero(pend)), h('div', { class: 'lista' }, lista.map((c) => h('div', { class: 'fila' + (c.estado === 'Pendiente' ? '' : ' anulado') }, h('div', { class: 'cuerpo' }, h('b', null, c.persona + ' · ' + c.detalle), h('span', { class: 'm' }, fechaCorta(c.fecha) + ' · ' + c.quien + (c.estado !== 'Pendiente' ? ' · ' + c.estado + (c.motivo ? ': ' + c.motivo : '') : ''))), h('b', null, dinero(c.monto)),
        c.estado === 'Pendiente' ? h('button', { class: 'btn chico fantasma', type: 'button', onClick: () => decidir(c) }, 'Quitar') : null)))] : vacio('Sin consumos este mes', 'Lo que el equipo consuma aparecerá aquí hasta que se descuente.'));
  }
  async function decidir(c) {
    const m = await pedirTexto({ titulo: 'Quitar consumo de ' + c.persona + ' (' + dinero(c.monto) + ')', etiqueta: 'Motivo', rapidas: ['Se perdona', 'Estaba mal anotado'], ok: 'Quitar del descuento' }); if (!m) return;
    try { await rpc('consumo_decidir', { p_id: c.id, p_decision: /mal anotado|error/i.test(m) ? 'Anulado' : 'Perdonado', p_motivo: m }); toast('Consumo quitado', 'ok'); cargar(); } catch (x) { toast(x.message, 'error'); }
  }

  async function pintarPersonas() {
    const gente = await rpc('personal_listar');
    llenar(zona, h('button', { class: 'btn bloque sec', type: 'button', onClick: () => editar() }, 'Agregar persona'), h('div', { class: 'lista', style: 'margin-top:12px' }, gente.map((g) => h('button', { class: 'fila fila-enlace' + (g.activo ? '' : ' apagada'), type: 'button', onClick: () => editar(g) }, h('div', { class: 'cuerpo' }, h('b', null, g.nombre), h('span', { class: 'm' }, [g.cargo || g.tipo, Number(g.sueldo) > 0 ? 'Sueldo ' + dinero(g.sueldo) : 'Sin sueldo', Number(g.pendiente) > 0 ? 'debe ' + dinero(g.pendiente) + ' en consumos' : null, g.activo ? null : 'Inactivo'].filter(Boolean).join(' · '))))))); 
  }
  function editar(g) {
    const inp = (id, v, ex) => { const i = h('input', Object.assign({ class: 'entrada', id, autocomplete: 'off' }, ex || {})); i.value = v == null ? '' : v; return i; };
    const nombre = inp('pe-n', g && g.nombre), cargo = inp('pe-c', g && g.cargo), sueldo = inp('pe-s', g ? String(g.sueldo) : '', { inputmode: 'decimal' }), err = h('p', { class: 'err', role: 'alert' }); let activo = g ? g.activo : true;
    const seg = segmentos({ etiqueta: 'Estado', opciones: [{ valor: 'si', texto: 'Activo' }, { valor: 'no', texto: 'Inactivo' }], valor: activo ? 'si' : 'no', alCambiar: async (v) => { activo = v === 'si'; } }); seg.classList.add('dos');
    hoja({ titulo: g ? 'Editar ' + g.nombre : 'Agregar persona', cuerpo: [h('div', { class: 'campo' }, h('label', { for: 'pe-n' }, 'Nombre'), nombre), h('div', { class: 'campo' }, h('label', { for: 'pe-c' }, 'Cargo (opcional)'), cargo), h('div', { class: 'campo' }, h('label', { for: 'pe-s' }, 'Sueldo mensual ($)'), sueldo), g ? h('div', { class: 'campo' }, h('span', { class: 'etq' }, 'Estado'), seg) : null, err],
    pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { err.textContent = ''; try { await rpc('personal_guardar', { p: { id: g ? g.id : null, nombre: nombre.value, cargo: cargo.value, sueldo: String(num(sueldo.value)), activo } }); c(); toast('Guardado', 'ok'); cargar(); } catch (x) { err.textContent = x.message; } }) }, 'Guardar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
  }

  pintarBarra(); await cargar();
  return raiz;
}
