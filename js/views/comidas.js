/* Servicio · Comidas — el paquete Completo incluye desayuno y cena. Aquí se ve qué toca servir cada día, qué eligió cada alpina,
   las alergias y el estado (pendiente, en preparación, servida). Las comidas se crean solas desde las reservas con paquete Completo. */
import { h, llenar, toast, conBoton, vacio, cargando, errorCaja, hoja, interruptor } from '../ui.js';
import { rpc } from '../api.js';

const hoyEC = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' });
const mover = (f, n) => { const d = new Date(f + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const etiquetaDia = (f) => { const t = new Date(f + 'T12:00:00').toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' }); return (f === hoyEC() ? 'Hoy · ' : '') + t.charAt(0).toUpperCase() + t.slice(1); };
const resumenElec = (el) => (el || []).map((e) => e.cantidad + '× ' + e.nombre + (e.nota ? ' (' + e.nota + ')' : '')).join(' · ');

export default async function comidas(ctx) {
  let dia = hoyEC(), menu = [];
  const zona = h('div'), selector = h('div', { class: 'selector-mes' });
  const raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Comidas del paquete'), h('button', { class: 'btn chico sec', type: 'button', onClick: () => verMenu() }, 'Menú')), selector, zona);

  function pintarSelector() {
    const f = h('input', { class: 'entrada', type: 'date', 'aria-label': 'Día', min: mover(hoyEC(), -1), max: mover(hoyEC(), 90), style: 'max-width:170px' }); f.value = dia; f.addEventListener('change', () => { if (f.value) { dia = f.value; cargar(); } });
    llenar(selector, h('button', { class: 'btn chico fantasma', type: 'button', 'aria-label': 'Día anterior', disabled: dia <= mover(hoyEC(), -1), onClick: () => { dia = mover(dia, -1); cargar(); } }, '‹'), h('div', { class: 'ev-dato' }, h('b', null, etiquetaDia(dia)), f), h('button', { class: 'btn chico fantasma', type: 'button', 'aria-label': 'Día siguiente', disabled: dia >= mover(hoyEC(), 90), onClick: () => { dia = mover(dia, 1); cargar(); } }, '›'));
  }

  function tarjeta(c) {
    const act = c.estado === 'Pendiente' || c.estado === 'En preparación', elegidos = (c.elecciones || []).reduce((s, e) => s + e.cantidad, 0), falta = c.personas - elegidos;
    const alerg = [c.alergias, c.alergiasCliente].filter(Boolean).join(' · ');
    return h('div', { class: 'tarjeta comida' + (act ? '' : ' anulado') },
      h('div', { class: 'fila fijo' }, h('div', { class: 'cuerpo' }, h('b', null, c.alpina + ' · ' + c.cliente), h('span', { class: 'm' }, c.personas + (c.personas === 1 ? ' persona' : ' personas') + (c.hora ? ' · ' + c.hora : ''))), h('span', { class: 'etq' + (c.estado === 'Servida' ? ' ok' : '') }, c.estado)),
      alerg ? h('p', { class: 'aviso-fila mal' }, h('b', null, 'Alergias'), h('span', null, alerg)) : null,
      elegidos ? h('p', null, resumenElec(c.elecciones)) : h('p', { class: 'm' }, 'Aún no eligió platos.'),
      elegidos && falta > 0 ? h('p', { class: 'm' }, 'Faltan elegir ' + falta + (falta === 1 ? ' plato' : ' platos') + '.') : null, c.notas ? h('p', { class: 'm' }, c.notas) : null,
      act ? h('div', { class: 'acciones' }, h('button', { class: 'btn chico sec', type: 'button', onClick: () => elegir(c) }, 'Elegir platos'),
        c.estado === 'Pendiente' && ctx.puede('preparar_cocina') ? h('button', { class: 'btn chico sec', type: 'button', onClick: () => estado(c, 'En preparación') }, 'Empezar') : null,
        ctx.puede('preparar_cocina') || ctx.puede('hospedaje') ? h('button', { class: 'btn chico', type: 'button', onClick: () => estado(c, 'Servida') }, 'Servida') : null) : null);
  }
  async function estado(c, e) { try { await rpc('agenda_estado', { p_id: c.id, p_estado: e }); toast(e === 'Servida' ? 'Comida servida' : 'En preparación', 'ok'); cargar(); } catch (x) { toast(x.message, 'error'); } }

  async function cargar() {
    pintarSelector(); llenar(zona, cargando(3));
    try {
      const [lista, m] = await Promise.all([rpc('agenda_dia', { p_fecha: dia }), rpc('menu_paquete_listar')]); menu = m;
      const grupo = (nombre) => {
        const l = lista.filter((c) => c.comida === nombre); if (!l.length) return null;
        const vivas = l.filter((c) => c.estado !== 'Cancelada' && c.estado !== 'Servida'), tot = {}; vivas.forEach((c) => (c.elecciones || []).forEach((e) => { tot[e.nombre] = (tot[e.nombre] || 0) + e.cantidad; }));
        const sin = vivas.reduce((s, c) => s + Math.max(0, c.personas - (c.elecciones || []).reduce((a, e) => a + e.cantidad, 0)), 0), pers = vivas.reduce((s, c) => s + c.personas, 0);
        return h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, nombre), h('p', { class: 'm' }, pers + ' personas por servir' + (Object.keys(tot).length ? ' · ' + Object.entries(tot).map(([n, q]) => q + '× ' + n).join(', ') : '') + (sin ? ' · ' + sin + ' sin elegir' : '')), l.map(tarjeta));
      };
      llenar(zona, lista.length ? [grupo('Desayuno'), grupo('Cena')] : vacio('No hay comidas del paquete este día', 'Aparecen solas cuando hay huéspedes con paquete Completo: cena la noche que duermen y desayuno la mañana siguiente.'));
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }

  /* Elegir platos de una comida: contador por plato, notas rápidas y alergias. */
  function elegir(c) {
    const platos = menu.filter((p) => p.comida === c.comida && p.tipo === 'Plato' && p.activo), cant = {}, nota = {};
    (c.elecciones || []).forEach((e) => { cant[e.id] = e.cantidad; nota[e.id] = e.nota || ''; });
    let personas = c.personas;
    const inp = (id, v, ex) => { const i = h('input', Object.assign({ class: 'entrada', id, autocomplete: 'off' }, ex || {})); i.value = v == null ? '' : v; return i; };
    const hora = inp('co-h', c.hora, { type: 'time' }), alerg = inp('co-a', c.alergias), notas = inp('co-n', c.notas), err = h('p', { class: 'err', role: 'alert' }), pers = inp('co-p', String(c.personas), { inputmode: 'numeric', style: 'max-width:90px' }), lista = h('div'), cuenta = h('p', { class: 'm' });
    const total = () => Object.values(cant).reduce((s, q) => s + q, 0);
    function pintar() {
      cuenta.textContent = total() + ' de ' + (Math.round(Number(pers.value)) || 0) + ' platos elegidos';
      lista.replaceChildren(...platos.map((p) => h('div', { class: 'plato-sel' },
        h('div', { class: 'fila fijo' }, h('div', { class: 'cuerpo' }, h('b', null, p.nombre), h('span', { class: 'm' }, p.agotado ? 'Agotado hoy' : p.descripcion || '')),
          h('div', { class: 'cant' }, h('button', { class: 'btn chico fantasma', type: 'button', 'aria-label': 'Quitar uno de ' + p.nombre, disabled: !cant[p.id], onClick: () => { cant[p.id] = Math.max(0, (cant[p.id] || 0) - 1); if (!cant[p.id]) delete cant[p.id]; pintar(); } }, '−'), h('b', null, String(cant[p.id] || 0)),
            h('button', { class: 'btn chico fantasma', type: 'button', 'aria-label': 'Agregar uno de ' + p.nombre, disabled: p.agotado, onClick: () => { cant[p.id] = (cant[p.id] || 0) + 1; pintar(); } }, '+'))),
        cant[p.id] ? h('div', null, p.notas.length ? h('div', { class: 'chips' }, p.notas.map((n) => h('button', { class: 'chip', type: 'button', onClick: () => { nota[p.id] = nota[p.id] && nota[p.id].split(', ').includes(n) ? nota[p.id].split(', ').filter((x) => x !== n).join(', ') : [nota[p.id], n].filter(Boolean).join(', '); pintar(); } }, n))) : null,
          (() => { const i = h('input', { class: 'entrada', 'aria-label': 'Nota para ' + p.nombre, placeholder: 'Nota para cocina', autocomplete: 'off' }); i.value = nota[p.id] || ''; i.addEventListener('input', () => { nota[p.id] = i.value; }); return i; })()) : null)));
    }
    pers.addEventListener('input', pintar); pintar();
    hoja({ titulo: c.comida + ' · ' + c.alpina, cuerpo: [h('p', { class: 'm' }, c.cliente + '. Los acompañamientos van incluidos en cada plato.'),
      h('div', { class: 'fila-2' }, h('div', { class: 'campo' }, h('label', { for: 'co-p' }, 'Personas'), pers), h('div', { class: 'campo' }, h('label', { for: 'co-h' }, 'Hora pedida'), hora)),
      cuenta, lista, h('div', { class: 'campo' }, h('label', { for: 'co-a' }, 'Alergias o restricciones'), alerg), h('div', { class: 'campo' }, h('label', { for: 'co-n' }, 'Notas (opcional)'), notas), err],
    pie: (cerrar) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => {
      err.textContent = '';
      try { await rpc('agenda_guardar', { p: { id: c.id, personas: Math.round(Number(pers.value) || 0), hora: hora.value, alergias: alerg.value, notas: notas.value, elecciones: platos.filter((p) => cant[p.id]).map((p) => ({ id: p.id, nombre: p.nombre, cantidad: cant[p.id], nota: (nota[p.id] || '').trim() })) } }); cerrar(); toast('Comida guardada', 'ok'); cargar(); }
      catch (x) { err.textContent = x.message; }
    }) }, 'Guardar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => cerrar() }, 'Cancelar')] });
  }

  /* Menú del paquete: marcar lo agotado hoy y (gerencia) agregar o editar platos. */
  function verMenu() {
    const puedeEditar = ctx.puede('hospedaje'), cont = h('div');
    function pintar() {
      cont.replaceChildren(...['Desayuno', 'Cena'].map((c) => h('section', { class: 'grupo-d' }, h('h3', { class: 'titulo-seccion' }, c),
        h('div', { class: 'lista' }, menu.filter((p) => p.comida === c).map((p) => h('div', { class: 'fila' + (p.activo ? '' : ' apagada') },
          h('div', { class: 'cuerpo' }, h('b', null, p.nombre), h('span', { class: 'm' }, p.tipo + (p.activo ? '' : ' · fuera del menú'))),
          p.tipo === 'Plato' && p.activo ? interruptor({ activo: !p.agotado, etiqueta: 'Disponible hoy: ' + p.nombre, alCambiar: async (v) => { try { await rpc('menu_paquete_agotado', { p_id: p.id, p_agotado: !v }); p.agotado = !v; } catch (x) { toast(x.message, 'error'); throw x; } } }) : null,
          puedeEditar ? h('button', { class: 'btn chico fantasma', type: 'button', onClick: () => editarPlato(p) }, 'Editar') : null))))));
    }
    pintar();
    hoja({ titulo: 'Menú del paquete', cuerpo: [h('p', { class: 'm' }, 'Apaga un plato si se acabó hoy; mañana vuelve solo.'), cont, puedeEditar ? h('button', { class: 'btn bloque sec', type: 'button', style: 'margin-top:12px', onClick: () => editarPlato() }, 'Agregar plato') : null], pie: (c) => [h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cerrar')] });
  }
  function editarPlato(p) {
    let comida = p ? p.comida : 'Cena', tipo = p ? p.tipo : 'Plato', activo = p ? p.activo : true;
    const inp = (id, v) => { const i = h('input', { class: 'entrada', id, autocomplete: 'off' }); i.value = v || ''; return i; };
    const nombre = inp('mp-n', p && p.nombre), desc = inp('mp-d', p && p.descripcion), notas = inp('mp-t', p && p.notas.join(', ')), err = h('p', { class: 'err', role: 'alert' });
    const sc = h('select', { class: 'entrada', id: 'mp-c' }, ['Desayuno', 'Cena'].map((o) => h('option', { value: o }, o))); sc.value = comida; const st = h('select', { class: 'entrada', id: 'mp-ti' }, ['Plato', 'Acompañamiento'].map((o) => h('option', { value: o }, o))); st.value = tipo;
    const sa = h('select', { class: 'entrada', id: 'mp-a' }, [['si', 'En el menú'], ['no', 'Fuera del menú']].map(([v, t]) => h('option', { value: v }, t))); sa.value = activo ? 'si' : 'no';
    hoja({ titulo: p ? 'Editar ' + p.nombre : 'Agregar plato', cuerpo: [h('div', { class: 'campo' }, h('label', { for: 'mp-n' }, 'Nombre'), nombre), h('div', { class: 'fila-2' }, h('div', { class: 'campo' }, h('label', { for: 'mp-c' }, 'Comida'), sc), h('div', { class: 'campo' }, h('label', { for: 'mp-ti' }, 'Tipo'), st)),
      h('div', { class: 'campo' }, h('label', { for: 'mp-d' }, 'Descripción (opcional)'), desc), h('div', { class: 'campo' }, h('label', { for: 'mp-t' }, 'Notas rápidas, separadas por coma'), notas), p ? h('div', { class: 'campo' }, h('label', { for: 'mp-a' }, 'Estado'), sa) : null, err],
    pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => {
      err.textContent = ''; try { await rpc('menu_paquete_guardar', { p: { id: p ? p.id : null, nombre: nombre.value, comida: sc.value, tipo: st.value, descripcion: desc.value, notas: notas.value.split(',').map((s) => s.trim()).filter(Boolean), activo: sa.value === 'si' } }); c(); toast('Plato guardado', 'ok'); menu = await rpc('menu_paquete_listar'); cargar(); } catch (x) { err.textContent = x.message; }
    }) }, 'Guardar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
  }

  await cargar();
  return raiz;
}
