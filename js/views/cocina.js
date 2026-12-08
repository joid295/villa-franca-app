/* Cocina — Kanban en tema oscuro: Por empezar → Preparando → Listo. Grande, legible a distancia, se actualiza solo. */
import { h, vacio, toast, pedirTexto, conBoton } from '../ui.js';
import { rpc } from '../api.js';

export default async function cocina(ctx) {
  let destino = ctx.puede('preparar_cocina') && ctx.puede('preparar_barra') ? '' : (ctx.puede('preparar_cocina') ? 'Cocina' : (ctx.puede('preparar_barra') ? 'Barra' : ''));
  let vistas = null, primera = true;
  const tablero = h('div', { class: 'kds' }), raiz = h('main', { class: 'pagina ancha' });
  const pitar = () => { try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(); o.frequency.value = 880; o.connect(a.destination); o.start(); o.stop(a.currentTime + 0.18); } catch (e) { /* sin audio */ } };
  const puedeTocar = (k) => (k.Destino === 'Cocina' ? ctx.puede('preparar_cocina') : ctx.puede('preparar_barra'));

  async function mover(k, estado, btn, motivo) {
    await conBoton(btn, async () => { try { await rpc('comanda_estado', { p: { comanda: k.ID_Comanda, estado, motivo } }); await cargar(); ctx.refrescarResumen(); } catch (e) { toast(e.message, 'error'); } });
  }
  function tarjeta(k) {
    const sig = k.Estado === 'Pendiente' ? ['En preparación', 'Empezar'] : k.Estado === 'En preparación' ? ['Listo', 'Marcar listo'] : ['Entregado', 'Entregado'];
    const entrega = k.Estado === 'Listo';
    const mostrar = entrega ? ctx.puede('vender') : puedeTocar(k);
    return h('article', { class: 'pedido ' + (k.Estado === 'Listo' ? '' : k.nivel) },
      h('header', null, h('b', null, k.Ubicacion || 'Sin lugar'), h('span', { class: 'xs' }, k.Destino + ' · ' + k.minutos + ' min'), k.Prioridad === 'Urgente' ? h('span', { class: 'etiqueta brasa' }, 'URGENTE') : null),
      h('ul', null, k.items.map((i) => h('li', null, h('b', null, i.cantidad + '×'), ' ' + i.descripcion))),
      k.Notas ? h('p', { class: 'nota' }, k.Notas) : null,
      mostrar ? h('div', { class: 'acciones' },
        h('button', { class: 'btn bloque', type: 'button', onClick: (e) => mover(k, sig[0], e.currentTarget) }, sig[1]),
        k.Estado === 'Pendiente' && ctx.puede('vender') ? h('button', { class: 'btn fantasma', type: 'button', onClick: async (e) => { const m = await pedirTexto({ titulo: 'Cancelar pedido', etiqueta: 'Motivo', rapidas: ['Cambió de idea', 'Duplicado'], ok: 'Cancelar pedido' }); if (m) mover(k, 'Cancelado', e.currentTarget, m); } }, 'Cancelar') : null) : null);
  }
  function pintar() {
    const col = (titulo, estado) => { const l = vistas.filter((k) => k.Estado === estado); return h('section', { class: 'kds-col' }, h('h2', null, titulo, h('span', { class: 'cuenta' }, l.length)), l.length ? l.map(tarjeta) : h('p', { class: 'xs' }, 'Nada por aquí')); };
    tablero.replaceChildren(col('Por empezar', 'Pendiente'), col('Preparando', 'En preparación'), col('Listo', 'Listo'));
  }
  const ids = new Set();
  async function cargar() {
    const nuevas = await rpc('comandas_listar', { p: destino ? { destino } : {} });
    const hayNueva = nuevas.some((k) => k.Estado === 'Pendiente' && !ids.has(k.ID_Comanda));
    nuevas.forEach((k) => ids.add(k.ID_Comanda));
    if (hayNueva && !primera) pitar();
    primera = false; vistas = nuevas; pintar();
  }
  const seg = ctx.puede('preparar_cocina') && ctx.puede('preparar_barra') ? h('div', { class: 'seg', role: 'group', 'aria-label': 'Pantalla' }, [['', 'Todo'], ['Cocina', 'Cocina'], ['Barra', 'Barra']].map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(destino === v), onClick: (e) => { destino = v; seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); cargar(); } }, t))) : null;
  raiz.append(h('header', { class: 'cab' }, h('h1', null, destino || 'Cocina y barra')), seg, tablero);
  await cargar(); ctx.cada(5000, () => cargar().catch(() => {}));
  return raiz;
}
