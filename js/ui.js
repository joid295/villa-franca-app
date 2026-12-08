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
  hoy: 'M3 20 12 4l9 16H3zM9.5 20v-4.5L12 11.5l2.5 4V20',
  pedido: 'M12 5v14M5 12h14',
  servicio: 'M3 17.5h18M5 17.5a7 7 0 0 1 14 0M12 8.5V6.5M10.5 6.5h3',
  dinero: 'M12 3a9 9 0 1 0 .01 0zM12 7l-3 4h2l-3 4h8l-3-4h2zM12 15v2.5',
  hospedaje: 'M3 19V8M3 15h18v4M21 15v-2.5a3 3 0 0 0-3-3h-7V15M6.8 12.2a1.4 1.4 0 1 0 .01 0',
  cocina: 'M12 3c3 3.5 4.5 6 4.5 8.5a4.5 4.5 0 0 1-9 0C7.5 9 9 6.5 12 3zM12 21v-3',
  reservas: 'M5 5h14v15H5zM5 10h14M9 3v4M15 3v4',
  cuentas: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  mas: 'M6 19v-5M6 7l-3.2 7h6.4zM18 19v-5M18 7l-3.2 7h6.4zM12 20v-9M12 3.5 8.3 11h7.4z',
  atras: 'M15 5l-7 7 7 7',
  buscar: 'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM20 20l-4-4',
  cerrar: 'M6 6l12 12M18 6 6 18',
  check: 'M5 12l5 5 9-10',
  carta: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM9 8h6M9 12h6',
  copa: 'M6 4h12l-6 8zM12 12v7M8 20h8',
  plato: 'M3 17.5h18M5 17.5a7 7 0 0 1 14 0M12 8.5V6.5M10.5 6.5h3',
  botella: 'M10 3h4M10.5 3v5l-2.5 3.5V20h8v-8.5L13.5 8V3M8 14.5h8',
  llave: 'M14 10a4 4 0 1 0-3.9 4L12 16h2v2h2v2h3v-3l-5-5z',
  equipo: 'M9 11a3.5 3.5 0 1 0 .01 0zM2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5M16.5 5.2a3.2 3.2 0 0 1 0 6M18 14.8c2 .6 3.2 2.3 3.5 5.2',
  permisos: 'M12 3l7 3v5.5c0 4.3-2.9 7.6-7 9.5-4.1-1.9-7-5.2-7-9.5V6zM9 12l2.2 2.2L15.5 10',
  modulos: 'M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z',
  bitacora: 'M7 3h10v18H7zM10 8h4M10 12h4M10 16h2'
};
const pino = (x, y, e, c) => `<path d="M${x} ${y - 46 * e}l${-15 * e} ${26 * e}h${8 * e}l${-12 * e} ${20 * e}h${10 * e}l${-14 * e} ${22 * e}h${46 * e}l${-14 * e}${-22 * e}h${10 * e}l${-12 * e}${-20 * e}h${8 * e}z" fill="${c}"/>`;
const PINOS_F = [[20, 214, 1.5], [64, 218, 1.1], [112, 212, 1.7], [168, 220, .8], [640, 216, 1.4], [690, 210, 1.8], [742, 218, 1.2], [786, 212, 1.6]].map(([x, y, e]) => pino(x, y, e, '#050c08')).join('');
const PINOS_M = [[150, 200, 1], [215, 204, .8], [560, 202, 1], [610, 206, .9], [30, 196, .9], [770, 200, .9]].map(([x, y, e]) => pino(x, y, e, '#0b1912')).join('');
const LUCIERNAGAS = [[300, 150], [352, 128], [455, 140], [575, 160], [235, 168], [690, 150]].map(([x, y], i) => `<circle class="luciernaga l${i % 3}" cx="${x}" cy="${y}" r="2.2"/>`).join('');
const PAISAJE = `<svg class="paisaje" viewBox="0 0 800 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="gm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#27483f"/><stop offset="1" stop-color="#10211b"/></linearGradient><linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0cb6f" stop-opacity="0"/><stop offset="1" stop-color="#f0b45a" stop-opacity=".28"/></linearGradient><radialGradient id="gf" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffb04a" stop-opacity=".8"/><stop offset=".45" stop-color="#ff8a2a" stop-opacity=".28"/><stop offset="1" stop-color="#ff7a1c" stop-opacity="0"/></radialGradient></defs>
<path d="M0 150 90 92 160 130 250 70 340 128 430 84 520 134 610 78 700 126 800 96V220H0z" fill="url(#gm)" opacity=".92"/><path d="M0 172 120 128 220 162 330 114 450 166 560 122 680 162 800 132V220H0z" fill="#0a1812"/><rect y="118" width="800" height="102" fill="url(#gb)"/>${PINOS_M}
<ellipse class="brillo-fogata" cx="338" cy="188" rx="128" ry="52" fill="url(#gf)"/>
<path d="M0 198C140 188 260 202 400 196S690 188 800 198V220H0z" fill="#060e09"/>
<g transform="translate(410 108)"><path d="M0 88 52 6l52 82z" fill="#2c1a0d" stroke="#c9a04a" stroke-width="2.6" stroke-linejoin="round"/><path d="M52 30 52 88M26 88 52 40l26 48" stroke="#5a3a1c" stroke-width="1.4" fill="none"/><path class="ventana" d="M52 42 72 86H32z" fill="#ffc65a"/><path d="M52 50v36M42 68h20" stroke="#7a4a12" stroke-width="1.6"/><path d="M4 88h96" stroke="#3b2917" stroke-width="3"/></g>
<g class="llama-g"><path d="M322 196 354 196" stroke="#3b2917" stroke-width="5" stroke-linecap="round"/><path d="M328 197 350 192M350 197 330 192" stroke="#6b4a24" stroke-width="3.5" stroke-linecap="round"/><path class="llama" d="M338 190c-9-8-8-17-1-27 1 7 5 9 8 6 3 6 6 12-7 21z" fill="#ff8a2a"/><path class="llama2" d="M338 190c-5-5-4-11 0-16 1 4 3 5 5 4 1 5 1 8-5 12z" fill="#ffd36a"/></g>
${PINOS_F}${LUCIERNAGAS}</svg>`;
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

const MAPA = `<svg class="terreno" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><pattern id="hierba" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M3 9v-4M4.5 9l1-3M7 11v-3" stroke="#9cc06c" stroke-width="1.3" stroke-linecap="round" fill="none"/></pattern></defs>
<rect width="400" height="400" fill="#bcd98f"/><rect width="400" height="400" fill="url(#hierba)" opacity=".55"/>
<path d="M-10 250C70 205 150 262 235 222S350 190 410 228V410H-10z" fill="#a8cb78"/><path d="M-10 330C90 300 180 350 270 316S370 300 410 322V410H-10z" fill="#97bd68"/>
<path d="M36 410C70 330 120 292 170 252S280 168 330 112" stroke="#3a2312" stroke-opacity=".18" stroke-width="30" fill="none" stroke-linecap="round" transform="translate(0 4)"/><path d="M36 410C70 330 120 292 170 252S280 168 330 112" stroke="#f3e2b0" stroke-width="26" fill="none" stroke-linecap="round"/><path d="M36 410C70 330 120 292 170 252S280 168 330 112" stroke="#e2c98a" stroke-width="2.5" stroke-dasharray="2 12" fill="none" stroke-linecap="round"/>
<g><ellipse cx="318" cy="318" rx="70" ry="42" fill="#3a2312" opacity=".2" transform="translate(0 5)"/><ellipse cx="318" cy="318" rx="70" ry="42" fill="#6ec5de" stroke="#3a2312" stroke-width="3.5"/><ellipse cx="318" cy="318" rx="52" ry="29" fill="#8fdcf0"/><path d="M280 316q12-9 24 0t24 0t24 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M292 332q10-7 20 0t20 0" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".8"/></g>
<g stroke="#3a2312" stroke-width="3.5" stroke-linejoin="round"><rect x="40" y="288" width="92" height="58" rx="9" fill="#fff4d6"/><path d="M32 292h108l-12-26H44z" fill="#f08a1c"/><path d="M52 292v10M72 292v10M92 292v10M112 292v10" stroke-width="3"/><rect x="82" y="316" width="22" height="30" rx="4" fill="#8a4a14"/><rect x="52" y="312" width="20" height="16" rx="3" fill="#8fdcf0"/></g>
<g><circle cx="205" cy="312" r="34" fill="#f08a1c" opacity=".22"/><path d="M188 326h34" stroke="#3a2312" stroke-width="5" stroke-linecap="round"/><path d="M192 328l26-8M218 328l-26-8" stroke="#8a4a14" stroke-width="4.5" stroke-linecap="round"/><path d="M205 322c-12-9-10-22-1-33 2 9 7 11 11 7 5 10 3 19-10 26z" fill="#f08a1c" stroke="#3a2312" stroke-width="3" stroke-linejoin="round"/><path d="M205 322c-6-5-5-13 0-19 2 5 4 6 7 4 2 6 1 10-7 15z" fill="#ffd36a"/></g>
<g stroke="#3a2312" stroke-width="3" stroke-linejoin="round"><path d="M16 120 34 84 52 120H42l12 20H14l12-20z" fill="#1f4a2a"/><path d="M356 232 374 196 392 232h-10l12 20h-40l12-20z" fill="#1f4a2a"/><path d="M10 232 26 200 42 232h-9l11 18H8l11-18z" fill="#2f6b3d"/><path d="M168 134 184 104 200 134h-8l10 16h-36l10-16z" fill="#2f6b3d"/><path d="M370 74 386 44 402 74h-8l10 16h-36l10-16z" fill="#2f6b3d"/><path d="M236 378 252 348 268 378h-8l10 16h-36l10-16z" fill="#1f4a2a"/></g>
<g fill="#fff" stroke="#3a2312" stroke-width="1.5"><circle cx="90" cy="258" r="4"/><circle cx="250" cy="270" r="4"/><circle cx="152" cy="378" r="4"/><circle cx="360" cy="150" r="4"/></g><g fill="#f08a1c"><circle cx="90" cy="258" r="1.6"/><circle cx="250" cy="270" r="1.6"/><circle cx="152" cy="378" r="1.6"/><circle cx="360" cy="150" r="1.6"/></g>
<g font-family="Bricolage Grotesque,sans-serif" font-weight="800" font-size="13" fill="#3a2312" text-anchor="middle"><text x="86" y="364">Restaurante</text><text x="205" y="364">Fogata</text><text x="318" y="372">Piscina</text></g></svg>`;
export function mapaVilla() { const t = document.createElement('template'); t.innerHTML = MAPA; return t.content.firstChild; }
const GLIFO = '<svg class="glifo" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4 98 94H2z" /><path d="M50 38 74 84H26z" class="hueco"/></svg>';
export function glifoVF() { const t = document.createElement('template'); t.innerHTML = GLIFO; return t.content.firstChild; }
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

/* Interruptor accesible (role=switch). alCambiar(nuevo) puede lanzar error: se revierte solo. */
export function interruptor({ activo, etiqueta, bloqueado, alCambiar }) {
  const b = h('button', { class: 'interruptor', type: 'button', role: 'switch', 'aria-checked': String(!!activo), 'aria-label': etiqueta, disabled: !!bloqueado });
  b.append(h('span', { class: 'perilla' }));
  b.addEventListener('click', async () => {
    const nuevo = b.getAttribute('aria-checked') !== 'true';
    b.setAttribute('aria-checked', String(nuevo)); b.setAttribute('aria-busy', 'true');
    try { await alCambiar(nuevo); } catch (e) { b.setAttribute('aria-checked', String(!nuevo)); toast(e.message, 'error'); } finally { b.removeAttribute('aria-busy'); }
  });
  return b;
}

/* Selector de tres estados: opciones [{valor, texto}] con una activa. */
export function segmentos({ opciones, valor, etiqueta, alCambiar }) {
  const g = h('div', { class: 'segmentos', role: 'group', 'aria-label': etiqueta });
  const pintar = (v) => g.replaceChildren(...opciones.map((o) => h('button', { type: 'button', 'aria-pressed': String(o.valor === v), onClick: async () => { const antes = v; v = o.valor; pintar(v); try { await alCambiar(o.valor); } catch (e) { v = antes; pintar(v); toast(e.message, 'error'); } } }, o.texto)));
  pintar(valor); return g;
}

export function hace(iso) {
  if (!iso) return 'Nunca ha entrado';
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 90) return 'hace un momento'; if (s < 3600) return 'hace ' + Math.round(s / 60) + ' min'; if (s < 86400) return 'hace ' + Math.round(s / 3600) + ' h';
  const d = Math.round(s / 86400); return d === 1 ? 'ayer' : 'hace ' + d + ' días';
}
