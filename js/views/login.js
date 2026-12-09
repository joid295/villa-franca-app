/* Entrar — Form (auth): tarjeta centrada, sin menú. Dos pasos: quién eres → tu PIN de 6 dígitos. */
import { h, llenar, inicial, fase, paisaje } from '../ui.js';
import { listaUsuarios, entrar } from '../api.js';

const LARGO = 6, LS_ULT = 'vf2_ultimo_usuario';
const ultimo = () => { try { return localStorage.getItem(LS_ULT) || ''; } catch (e) { return ''; } };

export default async function login(ctx) {
  const raiz = h('main', { class: 'entrada-pantalla', id: 'contenido' });
  let usuarios = null, elegido = null, pin = '', ocupado = false;

  const cabecera = () => [
    h('div', { class: 'escena centrada', 'data-cielo': fase() }, paisaje(), h('div', { class: 'dentro' }, h('div', { class: 'sello' }, h('img', { src: 'img/emblema.png', alt: '' })), h('h1', null, 'Villa Franca'), h('p', { class: 'voz' }, 'del Castillo')))
  ];

  async function pasoNombre(manual) {
    raiz.replaceChildren(...cabecera(), h('div', { class: 'cuerpo-entrada' }, h('p', { class: 'm' }, 'Cargando…')));
    try { usuarios = usuarios || await listaUsuarios(); }
    catch (e) { raiz.replaceChildren(...cabecera(), h('div', { class: 'cuerpo-entrada' }, h('div', { class: 'aviso error', role: 'alert', style: 'text-align:left' }, e.message), h('button', { class: 'btn bloque', style: 'margin-top:12px', type: 'button', onClick: pasoNombre }, 'Reintentar'))); return; }
    const antes = !manual && usuarios.find((u) => u.id === ultimo());
    if (antes) { elegido = antes; pin = ''; pasoPin(); return; }
    llenar(raiz, ...cabecera(), h('div', { class: 'cuerpo-entrada' },
      ctx.aviso ? h('div', { class: 'aviso', role: 'status', style: 'text-align:left;margin-bottom:12px' }, ctx.aviso) : null,
      h('div', { class: 'tarjeta' }, h('h2', null, '¿Quién eres?'), h('div', { class: 'nombres', style: 'margin-top:12px' }, usuarios.map((u) => h('button', { type: 'button', onClick: () => { elegido = u; pin = ''; pasoPin(); } }, h('span', { class: 'av' }, inicial(u.nombre)), u.nombre))))));
  }

  function pasoPin() {
    const puntos = h('div', { class: 'pin-puntos', 'aria-hidden': 'true' });
    const msg = h('p', { class: 'err', role: 'alert', style: 'text-align:center;min-height:1.4em' });
    const pintar = () => puntos.replaceChildren(...Array.from({ length: LARGO }, (_, i) => h('span', { class: i < pin.length ? 'lleno' : '' })));
    async function enviar() {
      if (ocupado || pin.length < LARGO) return;
      ocupado = true; msg.textContent = ''; msg.className = 'm'; msg.textContent = 'Entrando…';
      try { const perfil = await entrar(elegido.id, pin); try { localStorage.setItem(LS_ULT, elegido.id); } catch (e2) { /* sin almacenamiento */ } ctx.entrado(perfil); }
      catch (e) { ocupado = false; pin = ''; pintar(); msg.className = 'err'; msg.textContent = e.message; }
    }
    function digito(d) { if (ocupado || pin.length >= LARGO) return; pin += d; msg.textContent = ''; pintar(); if (pin.length === LARGO) enviar(); }
    function borrar() { if (ocupado) return; pin = pin.slice(0, -1); pintar(); }
    const teclas = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => h('button', { type: 'button', 'aria-label': String(n), onClick: () => digito(String(n)) }, String(n)));
    teclas.push(h('button', { type: 'button', class: 'menor', onClick: () => { pin = ''; elegido = null; try { localStorage.removeItem(LS_ULT); } catch (e2) { /* nada */ } document.removeEventListener('keydown', teclado); pasoNombre(true); } }, 'No soy yo'));
    teclas.push(h('button', { type: 'button', 'aria-label': '0', onClick: () => digito('0') }, '0'));
    teclas.push(h('button', { type: 'button', class: 'menor', 'aria-label': 'Borrar', onClick: borrar }, 'Borrar'));
    function teclado(ev) { if (!document.body.contains(raiz)) return document.removeEventListener('keydown', teclado); if (/^\d$/.test(ev.key)) digito(ev.key); else if (ev.key === 'Backspace') borrar(); }
    document.addEventListener('keydown', teclado);
    raiz.replaceChildren(...cabecera(), h('div', { class: 'cuerpo-entrada' }, h('div', { class: 'tarjeta' }, h('h2', null, 'Hola, ' + elegido.nombre.split(' ')[0]), h('p', { class: 'm' }, 'Escribe tu PIN de 6 números'), puntos, msg, h('div', { class: 'teclado' }, teclas))));
    pintar();
  }
  await pasoNombre();
  return raiz;
}
