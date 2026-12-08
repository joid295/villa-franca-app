/* Piezas de interfaz compartidas: crear elementos, hojas, avisos, formato. Nada de innerHTML con datos: todo entra como texto. */
export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'value') el.value = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  const poner = (x) => { if (x === null || x === undefined || x === false) return; if (Array.isArray(x)) x.forEach(poner); else el.append(x.nodeType ? x : document.createTextNode(String(x))); };
  kids.forEach(poner);
  return el;
}

export function llenar(el, ...kids) { const f = []; const a = (x) => { if (x === null || x === undefined || x === false) return; if (Array.isArray(x)) x.forEach(a); else f.push(x.nodeType ? x : document.createTextNode(String(x))); }; kids.forEach(a); el.replaceChildren(...f); return el; }

const ICONOS = {
  hoy: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
  pedido: 'M12 5v14M5 12h14',
  servicio: 'M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 2-2.5 5-2.5 8h2.5v10',
  dinero: 'M12 3v18M16 7.5c0-1.7-1.8-3-4-3s-4 1.3-4 3 1.8 2.8 4 3.5 4 1.8 4 3.5-1.8 3-4 3-4-1.3-4-3',
  hospedaje: 'M3 20h18M5 20V9l7-5 7 5v11M10 20v-5h4v5',
  cocina: 'M12 3c3 3.5 4.5 6 4.5 8.5a4.5 4.5 0 0 1-9 0C7.5 9 9 6.5 12 3zM12 21v-3',
  reservas: 'M5 5h14v15H5zM5 10h14M9 3v4M15 3v4',
  cuentas: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  mas: 'M5 12h.01M12 12h.01M19 12h.01',
  atras: 'M15 5l-7 7 7 7',
  buscar: 'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM20 20l-4-4',
  cerrar: 'M6 6l12 12M18 6 6 18',
  check: 'M5 12l5 5 9-10',
  carta: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM9 8h6M9 12h6',
  llave: 'M14 10a4 4 0 1 0-3.9 4L12 16h2v2h2v2h3v-3l-5-5z'
};
const PAISAJE = '<svg class="paisaje" viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><g id="p"><path d="M0 0 14 46H4L18 84H6L22 126H-22L-6 84H-18L-4 46H-14Z" /><rect x="-3" y="124" width="6" height="14"/></g></defs><g fill="#16301c"> <use href="#p" transform="translate(30 90) scale(1.1)"/><use href="#p" transform="translate(92 110) scale(.9)"/><use href="#p" transform="translate(150 96) scale(1.05)"/> <use href="#p" transform="translate(236 118) scale(.8)"/><use href="#p" transform="translate(330 124) scale(.7)"/><use href="#p" transform="translate(400 120) scale(.75)"/> <use href="#p" transform="translate(780 118) scale(.75)"/><use href="#p" transform="translate(850 124) scale(.7)"/><use href="#p" transform="translate(1010 104) scale(.95)"/><use href="#p" transform="translate(1080 88) scale(1.15)"/><use href="#p" transform="translate(1150 108) scale(.9)"/></g><g fill="#0f2214"> <use href="#p" transform="translate(60 120) scale(.95)"/><use href="#p" transform="translate(190 130) scale(.8)"/><use href="#p" transform="translate(1040 120) scale(.9)"/><use href="#p" transform="translate(1120 130) scale(.8)"/></g><g transform="translate(600 62)"> <path d="M0 0 108 150H-108Z" fill="#2b1a0c"/> <path d="M0 22 80 146H-80Z" fill="#3a2410"/> <path class="ventana" d="M0 40 36 100H-36Z" fill="#f2b04a"/><path d="M0 40 36 100H-36Z" fill="#ffd98a" opacity=".55"/> <path d="M-2 40V100M-18 70H18" stroke="#2b1a0c" stroke-width="3"/> <rect x="-126" y="146" width="252" height="8" fill="#1d1208"/> <rect x="-96" y="118" width="14" height="30" fill="#f2b04a"/><rect x="82" y="118" width="14" height="30" fill="#f2b04a"/></g><g class="llama-g" transform="translate(468 150)"><ellipse cx="0" cy="4" rx="34" ry="8" fill="#3a2a1c"/><path class="llama" d="M-16 0c-8-18 0-28 6-40 2 10 8 12 4 26 8-8 12-22 8-34 14 12 20 30 10 48z" fill="#f08a24"/><path class="llama2" d="M-8 0c-4-12 2-18 6-26 2 8 6 8 3 16 5-4 6-12 4-20 8 8 10 18 4 30z" fill="#ffd36a"/><circle cx="-26" cy="3" r="6" fill="#4b4036"/><circle cx="26" cy="3" r="6" fill="#4b4036"/><circle cx="-14" cy="6" r="5" fill="#5a4d41"/><circle cx="14" cy="6" r="5" fill="#5a4d41"/></g><rect x="0" y="152" width="1200" height="70" fill="#0f2214"/></svg>';
export function paisaje() { const t = document.createElement('template'); t.innerHTML = PAISAJE; return t.content.firstChild; }
const CABANA = '<svg class="mini-cabana" viewBox="0 0 120 80" aria-hidden="true"><path d="M60 8 100 66H20Z" fill="#3a2410"/><path d="M60 30 80 62H40Z" fill="#f2b04a"/><path d="M10 66h100" stroke="#1c3822" stroke-width="4" stroke-linecap="round"/><path d="M14 66 22 40 30 66M96 66 104 34 112 66" fill="#1c3822"/></svg>';
export function minicabana() { const t = document.createElement('template'); t.innerHTML = CABANA; return t.content.firstChild; }
export function icono(nombre) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'i'); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', ICONOS[nombre] || ''); s.append(p);
  return s;
}

export function ramita(clase) {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 120 200'); s.setAttribute('class', 'ramita ' + (clase || '')); s.setAttribute('aria-hidden', 'true');
  const t = document.createElementNS(NS, 'path'); t.setAttribute('d', 'M60 196 Q48 120 72 14'); t.setAttribute('fill', 'none'); t.setAttribute('stroke', '#8a6a3a'); t.setAttribute('stroke-width', '2.2'); s.append(t);
  [[176, -1, 30, '#a8793a'], [150, 1, 34, '#8f9a55'], [124, -1, 36, '#a8793a'], [98, 1, 36, '#8f9a55'], [72, -1, 32, '#a8793a'], [48, 1, 28, '#8f9a55'], [26, -1, 22, '#a8793a']].forEach(([y, lado, largo, color], i) => {
    const x = 60 + (196 - y) * -0.07 + (y < 100 ? (100 - y) * 0.12 : 0), l = document.createElementNS(NS, 'ellipse');
    l.setAttribute('cx', x + lado * largo * 0.55); l.setAttribute('cy', y); l.setAttribute('rx', largo * 0.5); l.setAttribute('ry', largo * 0.2); l.setAttribute('fill', color); l.setAttribute('opacity', '.85'); l.setAttribute('transform', `rotate(${lado * -28} ${x} ${y})`); s.append(l);
  });
  const p = document.createElementNS(NS, 'ellipse'); p.setAttribute('cx', 72); p.setAttribute('cy', 12); p.setAttribute('rx', 7); p.setAttribute('ry', 13); p.setAttribute('fill', '#8f9a55'); p.setAttribute('opacity', '.85'); s.append(p);
  return s;
}
export function frase() { const hr = new Date().getHours(); return hr < 5 ? 'La fogata sigue encendida.' : hr < 12 ? 'La finca ya despertó.' : hr < 19 ? 'Buena tarde para una escapada.' : 'La noche es de la fogata.'; }
export function fase() { const hr = new Date().getHours(); return hr < 5 ? 'noche' : hr < 8 ? 'alba' : hr < 17 ? 'dia' : hr < 19 ? 'tarde' : 'noche'; }
export const dinero = (n) => '$' + (Number(n) || 0).toFixed(2);
export const entero = (n) => String(Math.round(Number(n) || 0));
export function saludoHora() { const hr = new Date().getHours(); return hr < 12 ? 'Buenos días' : hr < 19 ? 'Buenas tardes' : 'Buenas noches'; }
export const fechaLarga = () => { const t = new Date().toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' }); return t.charAt(0).toUpperCase() + t.slice(1); };
export const inicial = (n) => (String(n || '?').trim()[0] || '?').toUpperCase();

export function toast(texto, tipo) {
  const cont = document.getElementById('toasts'), t = h('div', { class: 'toast ' + (tipo || ''), role: tipo === 'error' ? 'alert' : 'status' }, texto);
  cont.append(t); vibrar(tipo === 'error' ? [30, 50, 30] : 10); setTimeout(() => { t.classList.add('sale'); setTimeout(() => t.remove(), 200); }, tipo === 'error' ? 6000 : 3000);
}

export function cargando(n) { const c = h('div', { 'aria-busy': 'true', 'aria-label': 'Cargando' }); for (let i = 0; i < (n || 3); i++) c.append(h('div', { class: 'esq' })); return c; }

export function vacio(titulo, texto, accion) { return h('div', { class: 'vacio' }, minicabana(), h('strong', null, titulo), texto ? h('p', null, texto) : null, accion || null); }

export function errorCaja(e, reintentar) {
  return h('div', { class: 'aviso error', role: 'alert' }, h('strong', null, 'No pudimos cargar esto. '), (e && e.message) || 'Inténtalo otra vez.',
    reintentar ? h('div', { style: 'margin-top:8px' }, h('button', { class: 'btn chico sec', type: 'button', onClick: reintentar }, 'Reintentar')) : null);
}

/* Hoja inferior accesible (usa <dialog>: foco atrapado, Esc cierra). cuerpo/pie reciben la hoja para cerrarla. */
export function hoja({ titulo, cuerpo, pie, alCerrar }) {
  const d = h('dialog', { class: 'hoja', 'aria-label': titulo });
  const cerrar = (v) => { if (d.dataset.cerrando) return; d.dataset.cerrando = '1'; d.dataset.valor = v === undefined ? '' : String(v); if (reducido()) { d.close(); return; } d.classList.add('sale'); setTimeout(() => d.close(), 170); };
  d.append(h('div', { class: 'hoja-cab' }, h('h2', null, titulo), h('button', { class: 'icono-btn', type: 'button', 'aria-label': 'Cerrar', onClick: () => cerrar() }, icono('cerrar'))));
  d.append(h('div', { class: 'hoja-cuerpo' }, typeof cuerpo === 'function' ? cuerpo(cerrar) : cuerpo));
  if (pie) d.append(h('div', { class: 'hoja-pie' }, typeof pie === 'function' ? pie(cerrar) : pie));
  d.addEventListener('click', (ev) => { if (ev.target === d) cerrar(); });
  d.addEventListener('close', () => { d.remove(); if (alCerrar) alCerrar(); });
  document.body.append(d); d.showModal();
  return { cerrar, el: d };
}

export function confirmar({ titulo, texto, ok, peligro }) {
  return new Promise((res) => {
    let hecho = false;
    hoja({ titulo, cuerpo: h('p', null, texto), pie: (c) => [
      h('button', { class: 'btn bloque' + (peligro ? ' peligro solido' : ''), type: 'button', onClick: () => { hecho = true; c(); } }, ok || 'Confirmar'),
      h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Mejor no')
    ], alCerrar: () => res(hecho) });
  });
}

/* Pide un texto (motivo, nota) con opciones rápidas. Devuelve el texto o null. */
export function pedirTexto({ titulo, etiqueta, rapidas, ok, min }) {
  return new Promise((res) => {
    let valor = null;
    const campo = h('input', { class: 'entrada', id: 'pt', autocomplete: 'off', maxlength: '120' });
    const err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo, cuerpo: [
      rapidas ? h('div', { class: 'chips', style: 'margin-top:8px' }, rapidas.map((r) => h('button', { class: 'chip', type: 'button', onClick: () => { campo.value = r; campo.focus(); } }, r))) : null,
      h('div', { class: 'campo' }, h('label', { for: 'pt' }, etiqueta), campo, err)
    ], pie: (c) => [
      h('button', { class: 'btn bloque', type: 'button', onClick: () => { const v = campo.value.trim(); if (v.length < (min || 3)) { err.textContent = 'Escribe al menos ' + (min || 3) + ' letras.'; campo.setAttribute('aria-invalid', 'true'); return; } valor = v; c(); } }, ok || 'Guardar'),
      h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')
    ], alCerrar: () => res(valor) });
    setTimeout(() => campo.focus(), 60);
  });
}

/* Ejecuta una acción con el botón ocupado y avisa los errores sin perder lo escrito. */
export async function conBoton(btn, fn) {
  btn.setAttribute('aria-busy', 'true');
  try { return await fn(); } finally { btn.removeAttribute('aria-busy'); }
}

const CASITA = '<svg class="casita" viewBox="0 0 100 84" aria-hidden="true"><path class="tejado" d="M50 4 96 76H4Z"/><path class="vent" d="M50 34 69 72H31Z"/><path class="cruz" d="M50 40v32M41 58h18"/><path class="suelo" d="M0 78h100"/><g class="humo"><circle cx="76" cy="14" r="3"/><circle cx="82" cy="6" r="2.2"/></g></svg>';
export function cabana() { const t = document.createElement('template'); t.innerHTML = CASITA; return t.content.firstChild; }

/* Movimiento con propósito: cada animación confirma una acción, orienta o llama la atención. Respeta "reducir movimiento". */
export const reducido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const vibrar = (p) => { try { if (navigator.vibrate && !reducido()) navigator.vibrate(p); } catch (e) { /* sin vibración */ } };
export function animarCifras(raiz) {
  if (reducido()) return;
  raiz.querySelectorAll('.grande, .total-grande b, .cifra b').forEach((el) => {
    if (el.dataset.animado) return; const m = /^\$([\d,]+\.\d{2})$/.exec(el.textContent.trim()); if (!m) return;
    el.dataset.animado = '1'; const meta = Number(m[1].replace(/,/g, '')), t0 = performance.now();
    const paso = (t) => { const k = Math.min(1, (t - t0) / 800), e = 1 - Math.pow(1 - k, 3); el.textContent = dinero(meta * e); if (k < 1) requestAnimationFrame(paso); else el.textContent = dinero(meta); }; requestAnimationFrame(paso);
  });
}
const CHECK = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="aro" cx="32" cy="32" r="28"/><path class="visto" d="M19 33l9 9 18-20"/></svg>';
export function exito(texto) {
  const t = document.createElement('template'); t.innerHTML = CHECK; vibrar([18, 40, 18]);
  const el = h('div', { class: 'exito', role: 'status' }, t.content.firstChild, h('p', null, texto)); document.body.append(el);
  setTimeout(() => el.classList.add('sale'), 950); setTimeout(() => el.remove(), 1200);
}
