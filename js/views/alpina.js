/* Ficha de alpina — la cabaña grande con su aura: estado, quién está, qué viene y las acciones que corresponden. */
import { h, llenar, dinero, cargando, toast, conBoton, confirmar, pedirTexto, exito, vacio, hoja } from '../ui.js';
import { rpc } from '../api.js';
import { ecFecha } from './reservas.js';
import { seccionHuespedes } from './huespedes.js';
import { seccionMinibar } from './minibar.js';
import { despedida } from './despedida.js';
import { seccionRevision, revisionAntesDeSalir } from './revision.js';

const GRANDE = '<svg class="aura" viewBox="0 0 320 300" aria-hidden="true"><defs><radialGradient id="ag" cx="50%" cy="58%" r="52%"><stop offset="0" stop-color="var(--luz)" stop-opacity=".55"/><stop offset=".6" stop-color="var(--luz)" stop-opacity=".12"/><stop offset="1" stop-color="var(--luz)" stop-opacity="0"/></radialGradient></defs><circle cx="160" cy="170" r="150" fill="url(#ag)"/><circle class="anillo a1" cx="160" cy="170" r="118" /><circle class="anillo a2" cx="160" cy="170" r="92" /><circle class="anillo a3" cx="160" cy="170" r="66" /><g class="pinos"><path d="M40 238 58 190 76 238 66 238 80 262H36L50 238z"/><path d="M262 238 282 182 302 238 290 238 306 264H258L274 238z"/><path d="M20 250 32 214 44 250z"/></g><g class="cab"><path class="sombra" d="M62 248h196" /><path class="techo" d="M160 78 238 232H82z" /><path class="tabla" d="M124 150h72M108 180h104M93 210h134"/><path class="vano" d="M160 122 204 214H116z" /><path class="cruz" d="M160 134v80M138 180h44M122 196h76"/><path class="viga" d="M160 78 238 232M160 78 82 232" /><path class="terraza" d="M66 232h188v9H66zM74 241v9M246 241v9M110 241v9M210 241v9"/><path class="baranda" d="M70 232v-12M98 232v-12M222 232v-12M250 232v-12M70 220h28M222 220h28"/><circle class="chispa c1" cx="116" cy="92" r="2.4"/><circle class="chispa c2" cx="212" cy="70" r="2"/><circle class="chispa c3" cx="248" cy="130" r="2.2"/></g><g class="fuego"><circle cx="280" cy="236" r="22" class="halo"/><path class="llama" d="M280 246c-9-6-7-14-1-22 1 5 5 5 6 2 4 7 3 14-5 20z"/></g></svg>';
const aura = () => { const t = document.createElement('template'); t.innerHTML = GRANDE; return t.content.firstChild; };
const hora = (s) => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + ' · ' + s.slice(11, 16) : '—';

export default async function alpina(ctx, id) {
  id = decodeURIComponent(id || '');
  const zona = h('div'), raiz = h('main', { class: 'pagina ficha' }, h('a', { class: 'volver', href: '#/' }, '‹ Hoy'), zona);
  async function cargar(silencio) {
    if (!silencio) zona.replaceChildren(cargando(2));
    const hoyF = ecFecha(Date.now()), fin = ecFecha(Date.now() + 45 * 864e5);
    const [lista, act, rango] = await Promise.all([rpc('alpinas_lista'), rpc('estadias_activas'), rpc('reservas_rango', { p_desde: hoyF, p_hasta: fin })]);
    const a = lista.find((x) => x.id === id);
    if (!a) { llenar(zona, vacio('No encontramos esa alpina', 'Puede que se haya desactivado.', h('a', { class: 'btn', href: '#/' }, 'Volver a Hoy'))); return; }
    const e = act.find((x) => (x.alpinas || '').split(/,\s*|\s·\s/).includes(a.nombre) || String(x.alpinas || '').includes(a.nombre));
    const vivas = ['Pendiente de anticipo', 'Confirmada'];
    const prox = (rango.reservas || []).filter((r) => vivas.includes(r.estado) && (r.alpinas || []).some((y) => y.id === a.id)).sort((x, y) => String(x.llegada).localeCompare(String(y.llegada)))[0];
    const k = e ? 'casa' : a.estado === 'Limpieza' ? 'limpia' : a.estado === 'Mantenimiento' || a.estado === 'Bloqueada' ? 'mant' : 'libre';
    const rotulo = e ? 'En casa' : { limpia: 'Por limpiar', mant: a.estado, libre: 'Libre' }[k];
    const debe = e && Number(e.saldo) > 0.005;
    async function poner(estado, motivo) { try { await rpc('alpina_estado', { p: { alpina: a.id, estado, motivo: motivo || null } }); ctx.refrescarResumen(); await cargar(true); } catch (er) { toast(er.message, 'error'); } }
    async function salida(confirma) {
      if (!confirma && !(await revisionAntesDeSalir(ctx, e.estadia))) return;
      try { const rco = await rpc('checkout_estadia', { p: { estadia: e.estadia, confirmaComandas: !!confirma } }); exito('Check-out hecho · pasa a limpieza'); ctx.refrescarResumen(); despedida(rco); await cargar(true); }
      catch (er) { if (er.codigo === 'COMANDAS_ABIERTAS') { if (await confirmar({ titulo: 'Hay pedidos sin entregar', texto: er.message, ok: 'Salir de todos modos' })) return salida(true); return; } toast(er.message, 'error'); }
    }
    function cambiar() {
      const libres = lista.filter((x) => x.estado === 'Disponible' && x.id !== a.id), err = h('p', { class: 'err', role: 'alert' }); let elegida = libres[0] && libres[0].id;
      if (!libres.length) { toast('No hay otra alpina disponible ahora.', 'error'); return; }
      const sel = h('select', { class: 'entrada', id: 'ca-s' }, libres.map((x) => h('option', { value: x.id }, x.nombre + ' · ' + x.tipo + ' · hasta ' + x.capacidad)));
      hoja({ titulo: 'Cambiar de alpina', cuerpo: [h('p', { class: 'm' }, 'Pasa a ' + e.cliente + ' de ' + a.nombre + ' a otra alpina disponible. No se cobra diferencia: la cuenta y el pedido se mantienen. ' + a.nombre + ' queda por limpiar.'), h('div', { class: 'campo' }, h('label', { for: 'ca-s' }, 'Nueva alpina'), sel, err)],
        pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (ev) => conBoton(ev.currentTarget, async () => { try { await rpc('estadia_cambiar_alpina', { p: { estadia: e.estadia, desde: a.id, hacia: sel.value } }); c(); ctx.refrescarResumen(); ctx.ir('/alpina/' + sel.value); } catch (x) { err.textContent = x.message; } }) }, 'Cambiar de alpina'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
    }
    const acciones = [];
    if (e) {
      (e.cuentas || []).slice(0, 1).forEach((c) => { acciones.push(h('a', { class: 'btn', href: '#/pedido/' + encodeURIComponent(c.nombre) }, 'Tomar pedido')); acciones.push(h('a', { class: 'btn sec', href: '#/cuenta/' + c.id }, 'Ver cuenta')); });
      acciones.push(h('button', { class: 'btn sec', type: 'button', onClick: () => cambiar() }, 'Cambiar de alpina'));
      acciones.push(h('button', { class: 'btn sec', type: 'button', onClick: (ev) => conBoton(ev.currentTarget, () => salida()) }, 'Check-out'));
    } else if (k === 'limpia') acciones.push(h('button', { class: 'btn', type: 'button', onClick: (ev) => conBoton(ev.currentTarget, () => poner('Disponible')) }, 'Ya está lista'));
    else if (k === 'mant') acciones.push(h('button', { class: 'btn', type: 'button', onClick: (ev) => conBoton(ev.currentTarget, () => poner('Disponible')) }, 'Volver a disponible'));
    else {
      acciones.push(h('a', { class: 'btn', href: '#/reservas/nueva' }, 'Nueva reserva'));
      acciones.push(h('button', { class: 'btn sec', type: 'button', onClick: () => poner('Limpieza') }, 'Pasar a limpieza'));
      acciones.push(h('button', { class: 'btn fantasma', type: 'button', onClick: async () => { const m = await pedirTexto({ titulo: 'Mantenimiento de ' + a.nombre, etiqueta: '¿Qué hay que arreglar?', ok: 'Marcar' }); if (m) poner('Mantenimiento', m); } }, 'Mantenimiento'));
    }
    const dato = (t, v) => h('div', { class: 'dato' }, h('b', null, v), h('span', null, t));
    llenar(zona,
      h('section', { class: 'cielo-alpina ' + k }, aura(), h('div', { class: 'rotulo' }, h('h1', null, a.nombre), h('span', { class: 'estado' }, rotulo), h('p', null, a.tipo + ' · hasta ' + a.capacidad + ' personas'))),
      h('div', { class: 'ficha-cols' },
        h('div', { class: 'col' },
          e ? h('section', { class: 'tarjeta' }, h('div', { class: 'cab-tarjeta' }, h('h2', null, e.cliente), h('span', { class: 'etiqueta ' + (debe ? 'farol' : 'ok') }, debe ? 'Falta ' + dinero(e.saldo) : 'Al día')),
            h('div', { class: 'datos' }, dato('Entró', hora(e.checkIn)), dato('Sale', hora(e.salida)), dato('Código', e.codigo || '—'), dato('Total', dinero(e.total))))
          : h('section', { class: 'tarjeta' }, h('div', { class: 'cab-tarjeta' }, h('h2', null, prox ? 'Próxima llegada' : 'Sin reservas próximas')),
            prox ? h('div', { class: 'datos' }, dato('Huésped', (prox.cliente || '').split(' ').slice(0, 2).join(' ')), dato('Llega', ecFecha(prox.llegada).split('-').reverse().slice(0, 2).join('/')), dato('Sale', ecFecha(prox.salida).split('-').reverse().slice(0, 2).join('/')), dato('Estado', prox.estado === 'Confirmada' ? 'Confirmada' : 'Falta anticipo')) : h('p', { class: 'm' }, 'En los próximos 45 días esta alpina está libre.')),
          a.motivo ? h('p', { class: 'nota' }, a.motivo) : null,
          e ? seccionHuespedes(ctx, e.estadia, a.id, e.cliente) : null,
          e ? seccionMinibar(ctx, e.estadia, a.id, () => { ctx.refrescarResumen(); cargar(true); }, a.nombre) : null,
          e ? seccionRevision(ctx, e.estadia, a.id, a.nombre) : null),
        h('div', { class: 'col acciones-ficha' }, acciones)));
  }
  await cargar(); ctx.cada(20000, () => cargar(true).catch(() => {}));
  return raiz;
}
