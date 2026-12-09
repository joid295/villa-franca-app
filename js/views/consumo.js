/* Más · Consumo del personal — lo que el equipo consume del restaurante se anota a su nombre y se descuenta del sueldo al pagar la nómina.
   Lo puede anotar quien vende (mesero, caja); ver, perdonar y descontar es de Dinero → Personal. */
import { h, toast, conBoton, hoja, dinero, exito } from '../ui.js';
import { rpc } from '../api.js';
import { num as numCrudo } from './dinero_comun.js';
const num = (v) => { const n = numCrudo(v); return Number.isFinite(n) ? n : 0; };

export async function anotarConsumo(ctx, alGuardar) {
  let gente = []; try { gente = await rpc('personal_lista_corta'); } catch (x) { toast(x.message, 'error'); return; }
  let quien = null;
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Persona' }), detalle = h('input', { class: 'entrada', id: 'cp-d', autocomplete: 'off', maxlength: '140' }), monto = h('input', { class: 'entrada', id: 'cp-m', inputmode: 'decimal', autocomplete: 'off' }), err = h('p', { class: 'err', role: 'alert' });
  const pintar = () => chips.replaceChildren(...gente.map((g) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(quien === g.id), onClick: () => { quien = g.id; pintar(); } }, g.nombre)));
  pintar();
  hoja({ titulo: 'Anotar consumo del personal', cuerpo: [h('p', { class: 'm' }, 'Se anota a nombre de la persona y se descuenta de su sueldo.'), h('div', { class: 'campo' }, h('span', { class: 'etq' }, 'Quién consumió'), chips),
    h('div', { class: 'campo' }, h('label', { for: 'cp-d' }, 'Qué consumió'), detalle), h('div', { class: 'campo' }, h('label', { for: 'cp-m' }, 'Valor ($)'), monto), err],
  pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => {
    err.textContent = ''; if (!quien) { err.textContent = 'Elige quién consumió.'; return; }
    try { await rpc('consumo_registrar', { p: { id_persona: quien, detalle: detalle.value, monto: String(num(monto.value)) } }); c(); exito('Consumo anotado · ' + dinero(num(monto.value))); if (alGuardar) alGuardar(); } catch (x) { err.textContent = x.message; }
  }) }, 'Anotar consumo'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
}

export default async function consumo(ctx) {
  return h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Consumo del personal')),
    h('p', { class: 'm' }, 'Cuando alguien del equipo consume algo del restaurante, anótalo aquí a su nombre. Se descuenta del sueldo cuando se paga la nómina.'),
    h('button', { class: 'btn bloque', type: 'button', style: 'margin-top:16px', onClick: () => anotarConsumo(ctx) }, 'Anotar consumo'),
    ctx.puede('finanzas') ? h('a', { class: 'btn bloque fantasma', href: '#/personal', style: 'margin-top:8px' }, 'Ver consumos y nómina') : null);
}
