/* Nueva reserva — Form: fechas → alpinas libres → personas y paquete → cliente. El precio se calcula mientras eliges. */
import { h, llenar, dinero, toast, conBoton, exito } from '../ui.js';
import { rpc } from '../api.js';
import { ecFecha } from './reservas.js';
import { confirmacionReserva } from './despedida.js';

const suma = (f, n) => { const d = new Date(Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10)) + n * 864e5); return d.toISOString().slice(0, 10); };
const ORIGENES = ['WhatsApp', 'Instagram', 'Facebook', 'Llamada', 'Presencial'];

export default async function nueva(ctx, [alpina, fecha]) {
  const hoy = ecFecha(Date.now());
  const e = { llegada: fecha && fecha >= hoy ? fecha : hoy, salida: '', elegidas: {}, nombre: '', telefono: '', origen: 'WhatsApp', notas: '' };
  e.salida = suma(e.llegada, 1); if (alpina) e.elegidas[alpina] = { paquete: 'Completo', adultos: 2, ninos: 0, bebes: 0 };
  let libres = [], cot = {}, cargandoDisp = false;
  const zonaFechas = h('div'), zonaAlp = h('div'), zonaCli = h('div'), barra = h('div', { class: 'barra-accion' }), err = h('p', { class: 'err', role: 'alert' });
  const iso = (f, hh) => f + 'T' + hh + ':00-05:00';

  async function disponibilidad() {
    cargandoDisp = true; pintarAlp();
    try { libres = await rpc('disponibilidad', { p_llegada: iso(e.llegada, '15:00'), p_salida: iso(e.salida, '11:00') }); } catch (x) { libres = []; err.textContent = x.message; }
    cargandoDisp = false; Object.keys(e.elegidas).forEach((id) => { const a = libres.find((l) => l.id === id); if (!a || !a.libre) delete e.elegidas[id]; });
    pintarAlp(); cotizar();
  }
  let tmr; function cotizar() { clearTimeout(tmr); tmr = setTimeout(async () => {
    for (const id of Object.keys(e.elegidas)) { const s = e.elegidas[id]; try { cot[id] = await rpc('cotizar_estancia', { p: { alpina: id, paquete: s.paquete, adultos: s.adultos, ninos: s.ninos, bebes: s.bebes, llegada: iso(e.llegada, '15:00'), salida: iso(e.salida, '11:00') } }); } catch (x) { cot[id] = { error: x.message }; } }
    pintarAlp(); pintarBarra(); }, 250); }

  function pintarFechas() {
    const noches = Math.max(0, (Date.parse(e.salida) - Date.parse(e.llegada)) / 864e5);
    llenar(zonaFechas, h('div', { class: 'tarjeta' }, h('h2', null, 'Fechas'),
      h('div', { class: 'dos' }, h('div', { class: 'campo' }, h('label', { for: 'f1' }, 'Llegada'), h('input', { class: 'entrada', id: 'f1', type: 'date', min: hoy, value: e.llegada, onChange: (ev) => { e.llegada = ev.target.value || e.llegada; if (e.salida <= e.llegada) e.salida = suma(e.llegada, 1); pintarFechas(); disponibilidad(); } })),
        h('div', { class: 'campo' }, h('label', { for: 'f2' }, 'Salida'), h('input', { class: 'entrada', id: 'f2', type: 'date', min: suma(e.llegada, 1), value: e.salida, onChange: (ev) => { e.salida = ev.target.value || e.salida; pintarFechas(); disponibilidad(); } }))),
      h('p', { class: 'm', style: 'margin-top:8px' }, noches + (noches === 1 ? ' noche' : ' noches'))));
  }
  const paso = (v, min, max, f) => h('div', { class: 'paso' }, h('button', { type: 'button', 'aria-label': 'Menos', onClick: () => f(Math.max(min, v - 1)) }, '−'), h('output', null, v), h('button', { type: 'button', 'aria-label': 'Más', onClick: () => f(Math.min(max, v + 1)) }, '+'));
  function pintarAlp() {
    llenar(zonaAlp, h('div', { class: 'tarjeta' }, h('h2', null, 'Alpinas'), cargandoDisp ? h('p', { class: 'm' }, 'Buscando disponibilidad…') : h('div', { class: 'chips', style: 'flex-wrap:wrap;margin-top:8px' }, libres.map((a) => h('button', { class: 'chip', type: 'button', disabled: !a.libre, 'aria-pressed': String(!!e.elegidas[a.id]), title: a.libre ? '' : a.motivo, onClick: () => { if (e.elegidas[a.id]) delete e.elegidas[a.id]; else e.elegidas[a.id] = { paquete: 'Completo', adultos: 2, ninos: 0, bebes: 0 }; pintarAlp(); cotizar(); } }, a.nombre + (a.libre ? '' : ' · ocupada')))),
      Object.keys(e.elegidas).map((id) => { const s = e.elegidas[id], a = libres.find((l) => l.id === id) || { nombre: id, capacidad: 8 }, c = cot[id];
        const set = (k) => (v) => { s[k] = v; pintarAlp(); cotizar(); };
        return h('div', { class: 'fila-alp' }, h('div', { class: 'cab-tarjeta' }, h('b', null, a.nombre), c && c.total != null ? h('b', null, dinero(c.total)) : null),
          h('div', { class: 'seg', role: 'group', 'aria-label': 'Paquete', style: 'margin-top:8px' }, ['Básico', 'Completo'].map((p) => h('button', { type: 'button', 'aria-pressed': String(s.paquete === p), onClick: () => set('paquete')(p) }, p))),
          h('div', { class: 'personas' }, [['Adultos', 'adultos', 1], ['Niños 3–11', 'ninos', 0], ['Bebés 0–2', 'bebes', 0]].map(([t, k, mn]) => h('div', null, h('span', { class: 'xs' }, t), paso(s[k], mn, a.capacidad || 8, set(k))))),
          c && c.error ? h('p', { class: 'err' }, c.error) : null);
      }), !libres.some((a) => a.libre) && !cargandoDisp && libres.length ? h('p', { class: 'aviso', style: 'margin-top:12px' }, 'No queda ninguna alpina libre en esas fechas. Prueba otras fechas.') : null));
  }
  /* Si el teléfono ya es de un cliente, se muestra su historial: visitas, última estadía, alergias y fechas especiales. */
  const historial = h('div', { class: 'historial' }); let tH = null, ultimoTel = '';
  function buscarHistorial() {
    clearTimeout(tH); const dig = e.telefono.replace(/\D/g, ''); if (dig.length < 9) { ultimoTel = ''; llenar(historial); return; }
    tH = setTimeout(async () => {
      if (dig === ultimoTel) return; ultimoTel = dig;
      try {
        const c = await rpc('cliente_por_telefono', { p_tel: e.telefono }); if (dig !== e.telefono.replace(/\D/g, '')) return;
        if (!c) { llenar(historial, h('p', { class: 'm' }, 'Cliente nuevo: se guardará su ficha al reservar.')); return; }
        const fc = (f) => new Date(String(f).slice(0, 10) + 'T12:00:00').toLocaleDateString('es-EC', { day: 'numeric', month: 'short' });
        llenar(historial, h('div', { class: 'hist-card' }, h('b', null, c.nombre + ' · ' + (c.visitas ? c.visitas + (c.visitas === 1 ? ' visita' : ' visitas') : 'sin visitas aún')),
          c.ultima ? h('span', { class: 'm' }, 'Última estadía: ' + fc(c.ultima.llegada) + ' al ' + fc(c.ultima.salida) + ' · ' + c.ultima.paquete) : null,
          c.alergias ? h('span', { class: 'hist-alerta' }, 'Alergias: ' + c.alergias) : null, c.preferencias ? h('span', { class: 'm' }, 'Prefiere: ' + c.preferencias) : null, c.notas ? h('span', { class: 'm' }, c.notas) : null,
          c.cumple || c.aniversario ? h('span', { class: 'm' }, [c.cumple ? 'Cumpleaños ' + fc(c.cumple) : '', c.aniversario ? 'Aniversario ' + fc(c.aniversario) : ''].filter(Boolean).join(' · ')) : null,
          !e.nombre.trim() ? h('button', { class: 'btn chico sec', type: 'button', onClick: () => { e.nombre = c.nombre; pintarCliente(); buscarHistorial(); } }, 'Usar el nombre') : null));
      } catch (x) { /* sin permiso o sin red: no se muestra */ }
    }, 350);
  }
  function pintarCliente() {
    llenar(zonaCli, h('div', { class: 'tarjeta' }, h('h2', null, 'Cliente'),
      h('div', { class: 'campo' }, h('label', { for: 'cn' }, 'Nombre'), h('input', { class: 'entrada', id: 'cn', autocomplete: 'off', value: e.nombre, onInput: (ev) => { e.nombre = ev.target.value; } })),
      h('div', { class: 'campo' }, h('label', { for: 'ct' }, 'Teléfono'), h('input', { class: 'entrada', id: 'ct', type: 'tel', inputmode: 'tel', autocomplete: 'off', value: e.telefono, onInput: (ev) => { e.telefono = ev.target.value; buscarHistorial(); } })),
      historial,
      h('div', { class: 'campo' }, h('span', { class: 'etq' }, '¿Cómo llegó?'), h('div', { class: 'chips', style: 'flex-wrap:wrap' }, ORIGENES.map((o) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(e.origen === o), onClick: () => { e.origen = o; pintarCliente(); } }, o)))),
      h('div', { class: 'campo' }, h('label', { for: 'cs' }, 'Notas (opcional)'), h('input', { class: 'entrada', id: 'cs', maxlength: '160', value: e.notas, onInput: (ev) => { e.notas = ev.target.value; } }))));
  }
  function pintarBarra() {
    const ids = Object.keys(e.elegidas), total = ids.reduce((s, id) => s + (cot[id] && cot[id].total ? Number(cot[id].total) : 0), 0), ant = ids.reduce((s, id) => s + (cot[id] && cot[id].anticipoRequerido ? Number(cot[id].anticipoRequerido) : 0), 0);
    llenar(barra, h('div', { class: 'dentro' }, h('div', { style: 'flex:none' }, h('b', null, dinero(total)), h('div', { class: 'xs' }, ids.length ? 'Anticipo ' + dinero(ant) : 'Elige una alpina')),
      h('button', { class: 'btn', type: 'button', onClick: (ev) => crear(ev.currentTarget) }, 'Crear reserva')));
  }
  async function crear(btn) {
    err.textContent = ''; const ids = Object.keys(e.elegidas);
    if (!ids.length) { err.textContent = 'Elige al menos una alpina.'; return; } if (e.nombre.trim().length < 2) { err.textContent = 'Escribe el nombre del cliente.'; document.getElementById('cn').focus(); return; }
    await conBoton(btn, async () => { try {
      const r = await rpc('crear_reserva', { p: { alpinas: ids.map((id) => ({ alpina: id, ...e.elegidas[id] })), llegada: iso(e.llegada, '15:00'), salida: iso(e.salida, '11:00'), origen: e.origen, notas: e.notas, cliente: { nombre: e.nombre.trim(), telefono: e.telefono.trim() } } });
      exito('Reserva creada · anticipo ' + dinero(r.anticipoRequerido)); ctx.refrescarResumen(); ctx.ir('/reservas'); setTimeout(() => confirmacionReserva({ nombre: e.nombre.trim(), telefono: e.telefono.trim(), llegada: e.llegada, salida: e.salida, anticipo: r.anticipoRequerido }), 900);
    } catch (x) { err.textContent = x.message; toast(x.message, 'error'); if (x.codigo === 'NO_DISPONIBLE') disponibilidad(); } });
  }
  pintarFechas(); pintarCliente(); pintarBarra(); disponibilidad();
  return h('main', { class: 'pagina con-barra' }, h('header', { class: 'cab' }, h('a', { class: 'icono-btn volver', href: '#/reservas', 'aria-label': 'Volver a reservas' }, '←'), h('h1', null, 'Nueva reserva')), zonaFechas, h('div', { style: 'margin-top:12px' }, zonaAlp), h('div', { style: 'margin-top:12px' }, zonaCli), err, barra);
}
