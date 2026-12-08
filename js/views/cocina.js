/* Cocina — Kanban en tema oscuro: Por empezar → Preparando → Listo. Grande, legible a distancia, se actualiza solo. */
import { h, vacio, toast, pedirTexto, conBoton } from '../ui.js';
import { rpc } from '../api.js';

export default async function cocina(ctx) {
  let destino = ctx.puede('preparar_cocina') && ctx.puede('preparar_barra') ? '' : (ctx.puede('preparar_cocina') ? 'Cocina' : (ctx.puede('preparar_barra') ? 'Barra' : ''));
  let vistas = null, primera = true;
  const tablero = h('div', { class: 'kds' }), raiz = h('main', { class: 'pagina ancha' });
  let sonido = localStorage.getItem('vf2_sonido') !== 'no', luz = null;
  const pitar = () => { if (!sonido) return; try { navigator.vibrate && navigator.vibrate(200); } catch (e) { /* sin vibración */ } };
  const pitarAudio = () => { if (!sonido) return; try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(); o.frequency.value = 880; o.connect(a.destination); o.start(); o.stop(a.currentTime + 0.18); } catch (e) { /* sin audio */ } };
  const puedeTocar = (k) => (k.Destino === 'Cocina' ? ctx.puede('preparar_cocina') : ctx.puede('preparar_barra'));

  async function mover(k, estado, btn, motivo) {
    await conBoton(btn, async () => { try { await rpc('comanda_estado', { p: { comanda: k.ID_Comanda, estado, motivo } }); await cargar(); ctx.refrescarResumen(); } catch (e) { toast(e.message, 'error'); } });
  }
  const vistos = new Set(); let arranque = true;
  function tarjeta(k) {
    const nuevo = !arranque && !vistos.has(k.ID_Comanda); vistos.add(k.ID_Comanda);
    const sig = k.Estado === 'Pendiente' ? ['En preparación', 'Empezar'] : k.Estado === 'En preparación' ? ['Listo', 'Marcar listo'] : ['Entregado', 'Entregado'];
    const entrega = k.Estado === 'Listo';
    const mostrar = entrega ? ctx.puede('vender') : puedeTocar(k);
    return h('article', { class: 'pedido ' + (k.Estado === 'Listo' ? '' : k.nivel) + (nuevo ? ' nuevo' : ''), 'data-destino': k.Destino },
      h('header', null, h('b', null, k.Ubicacion || 'Sin lugar'), h('span', { class: 'xs' }, k.Destino), h('span', { class: 'tiempo' }, k.minutos + ' min'), k.Prioridad === 'Urgente' ? h('span', { class: 'etiqueta farol' }, 'URGENTE') : null),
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
    if (hayNueva && !primera) { pitar(); pitarAudio(); }
    primera = false; vistas = nuevas; pintar();
  }
  const seg = ctx.puede('preparar_cocina') && ctx.puede('preparar_barra') ? h('div', { class: 'seg', role: 'group', 'aria-label': 'Pantalla' }, [['', 'Todo'], ['Cocina', 'Cocina'], ['Barra', 'Barra']].map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(destino === v), onClick: (e) => { destino = v; seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); cargar(); } }, t))) : null;
  const bSon = h('button', { class: 'chip', type: 'button', 'aria-pressed': String(sonido), onClick: () => { sonido = !sonido; localStorage.setItem('vf2_sonido', sonido ? 'si' : 'no'); bSon.setAttribute('aria-pressed', String(sonido)); bSon.textContent = sonido ? 'Sonido activado' : 'Sonido apagado'; if (sonido) pitarAudio(); } }, sonido ? 'Sonido activado' : 'Sonido apagado');
  const bPan = h('button', { class: 'chip', type: 'button', onClick: () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); } }, 'Pantalla completa');
  const pedirLuz = async () => { try { if (navigator.wakeLock && !document.hidden) luz = await navigator.wakeLock.request('screen'); } catch (e) { /* sin permiso */ } };
  pedirLuz(); document.addEventListener('visibilitychange', pedirLuz); ctx.alLimpiar(() => { document.removeEventListener('visibilitychange', pedirLuz); if (luz) luz.release().catch(() => {}); });
  raiz.append(h('header', { class: 'cab' }, h('h1', null, destino || 'Cocina y barra')), h('div', { class: 'cocina-barra' }, seg, bSon, bPan), tablero);
  await cargar(); arranque = false; ctx.cada(5000, () => cargar().catch(() => {}));
  return raiz;
}
