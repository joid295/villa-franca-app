/* Más — Settings: tu perfil, cambiar PIN y salir. */
import { h, inicial, hoja, toast, conBoton } from '../ui.js';
import { cambiarPin } from '../api.js';

export default async function mas(ctx) {
  const p = ctx.perfil;
  function pin() {
    let a = '', b = ''; const err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo: 'Cambiar PIN', cuerpo: [h('div', { class: 'campo' }, h('label', { for: 'p1' }, 'Nuevo PIN (6 números)'), h('input', { class: 'entrada', id: 'p1', type: 'password', inputmode: 'numeric', maxlength: '6', autocomplete: 'new-password', onInput: (e) => { a = e.target.value; } })),
      h('div', { class: 'campo' }, h('label', { for: 'p2' }, 'Repite el PIN'), h('input', { class: 'entrada', id: 'p2', type: 'password', inputmode: 'numeric', maxlength: '6', autocomplete: 'new-password', onInput: (e) => { b = e.target.value; } }), err)],
      pie: (c) => h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { if (!/^\d{6}$/.test(a)) { err.textContent = 'El PIN debe tener 6 números.'; return; } if (a !== b) { err.textContent = 'Los PIN no coinciden.'; return; }
        try { await cambiarPin(a); c(); toast('PIN cambiado', 'ok'); } catch (x) { err.textContent = x.message; } }) }, 'Guardar PIN') });
  }
  return h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Más')),
    h('div', { class: 'tarjeta', style: 'display:flex;gap:12px;align-items:center' }, h('span', { class: 'av' }, inicial(p.nombre)), h('div', null, h('b', null, p.nombre), h('div', { class: 'm' }, p.roles.join(', ')))),
    h('div', { class: 'lista', style: 'margin-top:12px' },
      ctx.esAdmin() ? h('a', { class: 'fila fila-enlace', href: '#/carta' }, h('div', { class: 'cuerpo t' }, 'Carta y disponibilidad')) : null,
      ctx.puede('verificar_pagos') ? h('a', { class: 'fila fila-enlace', href: '#/verificar' }, h('div', { class: 'cuerpo t' }, 'Transferencias por verificar')) : null,
      h('button', { class: 'fila fila-enlace', type: 'button', onClick: pin }, h('div', { class: 'cuerpo t' }, 'Cambiar PIN'))),
    h('button', { class: 'btn bloque fantasma', style: 'margin-top:16px', type: 'button', onClick: ctx.cerrarSesion }, 'Cerrar sesión'),
    h('p', { class: 'xs', style: 'text-align:center;margin-top:16px' }, 'Villa Franca v' + ctx.version));
}
