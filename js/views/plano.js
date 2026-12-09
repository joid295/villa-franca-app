/* Plano de zonas (vista superior): el área común a la izquierda y las 4 alpinas en fila a la derecha, con la entrada hacia la piscina.
   Sirve para elegir qué ocupa un evento y para mostrar qué está tomado. El orden de las alpinas se cambia aquí si se reorganiza la finca. */
import { toast } from '../ui.js';

export const ORDEN_ALPINAS = ['ALP-02', 'ALP-03', 'ALP-04', 'ALP-01']; /* de arriba hacia abajo en el plano: Linaje, Ponderosa, Marqueza, Bonanza */
const BASE = { 'ALP-01': 'Bonanza', 'ALP-02': 'Linaje', 'ALP-03': 'Ponderosa', 'ALP-04': 'Marqueza' }; /* nombres por omisión; el formulario los reemplaza con los de la base */
const NS = 'http://www.w3.org/2000/svg';
const sv = (t, a, ...k) => { const e = document.createElementNS(NS, t); Object.entries(a || {}).forEach(([x, v]) => e.setAttribute(x, v)); k.forEach((c) => e.append(c)); return e; };
const tx = (s, x, y, cl, anc) => { const e = sv('text', { x, y, class: cl || 'pl-t', 'text-anchor': anc || 'middle', 'dominant-baseline': 'central' }); e.textContent = s; return e; };

export function plano({ nombres, alToggle }) {
  const el = sv('svg', { class: 'plano', viewBox: '0 0 340 252', role: 'group', 'aria-label': 'Plano de la finca: toca las zonas que ocupa el evento' });
  const zonas = {};
  function zona(id, etiqueta, dibujo) {
    const g = sv('g', { class: 'pl-z', role: 'button', tabindex: '0', 'aria-pressed': 'false', 'aria-label': etiqueta, 'data-id': id }, ...dibujo);
    const tit = sv('title'); tit.textContent = etiqueta; g.prepend(tit);
    const act = () => alToggle && alToggle(id);
    g.addEventListener('click', act); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
    zonas[id] = { g, etiqueta }; el.append(g);
  }
  zona('comun', 'Área común', [
    sv('rect', { class: 'pl-f', x: 6, y: 6, width: 214, height: 240, rx: 14 }), tx('Área común', 18, 22, 'pl-h', 'start'),
    sv('rect', { class: 'pl-s', x: 16, y: 36, width: 62, height: 198, rx: 8 }), tx('Zona', 47, 128, 'pl-m'), tx('social', 47, 143, 'pl-m'),
    sv('rect', { class: 'pl-s', x: 88, y: 36, width: 122, height: 34, rx: 8 }), tx('Billar y juegos', 149, 53, 'pl-m'),
    sv('rect', { class: 'pl-a', x: 88, y: 80, width: 122, height: 76, rx: 8 }), tx('Piscina', 149, 118, 'pl-m'),
    sv('rect', { class: 'pl-s', x: 88, y: 166, width: 122, height: 68, rx: 8 }), tx('Parrilla y jardín', 149, 200, 'pl-m')]);
  ORDEN_ALPINAS.forEach((id, i) => {
    const y = 6 + i * 62, n = (nombres && nombres[id]) || BASE[id] || id;
    zona(id, 'Alpina ' + n, [sv('rect', { class: 'pl-f', x: 238, y, width: 96, height: 54, rx: 10 }), sv('path', { class: 'pl-pta', d: 'M238 ' + (y + 18) + 'v18' }), tx(n, 290, y + 27, 'pl-h')]);
  });
  /* sel: Set de ids marcados · est: respuesta de zonas_estado (qué está ocupado y por qué) */
  function pintar(sel, est) {
    const oc = (id) => id === 'comun' ? (est && est.comun ? 'Evento ' + est.comun.evento : null) : (est && est.alpinas && est.alpinas[id] && est.alpinas[id].ocupada ? est.alpinas[id].motivo : null);
    Object.entries(zonas).forEach(([id, z]) => {
      const m = oc(id), on = sel.has(id);
      z.g.classList.toggle('on', on); z.g.classList.toggle('ocupada', !!m && !on); z.g.setAttribute('aria-pressed', String(on));
      z.g.setAttribute('aria-label', z.etiqueta + (on ? ', marcada' : '') + (m ? ', ocupada: ' + m : ''));
      z.g.dataset.motivo = m || '';
    });
  }
  const aviso = (id) => { const m = zonas[id] && zonas[id].g.dataset.motivo; if (m) toast(zonas[id].etiqueta + ' no está libre: ' + m, 'error'); return !!m; };
  return { el, pintar, aviso };
}

/* Versión de solo lectura para "Hoy": marca las zonas que el evento ocupa. */
export function planoChico(ids, nombres) {
  const p = plano({ nombres }); p.el.classList.add('chico'); p.el.querySelectorAll('.pl-z').forEach((g) => { g.removeAttribute('role'); g.removeAttribute('tabindex'); g.removeAttribute('aria-pressed'); });
  p.pintar(new Set(ids), null); return p.el;
}
