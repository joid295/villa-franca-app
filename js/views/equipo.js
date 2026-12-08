/* Equipo — quién usa la app, con qué rol y qué más puede hacer. Solo administrador. */
import { h, llenar, vacio, cargando, toast, hoja, confirmar, inicial, conBoton, errorCaja, segmentos, hace } from '../ui.js';
import { rpc } from '../api.js';

const sinTildes = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const sugerir = (n) => { const p = sinTildes(n.toLowerCase()).replace(/[^a-z ]/g, '').trim().split(/\s+/).filter(Boolean); return p.length > 1 ? p[0] + '.' + p[p.length - 1] : (p[0] || ''); };
const pinAzar = () => { let p; do { p = String(Math.floor(100000 + Math.random() * 900000)); } while (/^(\d)\1{5}$/.test(p) || '01234567890'.includes(p) || '09876543210'.includes(p)); return p; };

export default async function equipo(ctx) {
  const zona = h('div'); let lista = [], roles = [];
  const raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Equipo'), h('button', { class: 'btn chico', type: 'button', onClick: () => formulario() }, 'Agregar persona')),
    h('p', { class: 'm' }, 'Cada persona entra con su usuario y un PIN de 6 números. El rol decide qué ve en su menú.'), zona);

  function chipsRoles(sel, alCambiar) {
    const c = h('div', { class: 'chips' });
    const pintar = () => c.replaceChildren(...[...roles, 'Administrador'].map((r) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(sel.has(r)), onClick: () => { sel.has(r) ? sel.delete(r) : sel.add(r); pintar(); if (alCambiar) alCambiar(); } }, r)));
    pintar(); return c;
  }

  function formulario(p) {
    const nuevo = !p, sel = new Set(p ? p.roles : []); let tocoUsuario = false;
    const nombre = h('input', { class: 'entrada', id: 'e-n', autocomplete: 'off', maxlength: '60', value: p ? p.nombre : '' });
    const usuario = h('input', { class: 'entrada', id: 'e-u', autocomplete: 'off', autocapitalize: 'none', maxlength: '30', value: p ? p.usuario : '', disabled: !nuevo });
    const pin = h('input', { class: 'entrada', id: 'e-p', inputmode: 'numeric', maxlength: '6', autocomplete: 'off', value: nuevo ? pinAzar() : '' });
    const err = h('p', { class: 'err', role: 'alert' });
    nombre.addEventListener('input', () => { if (nuevo && !tocoUsuario) usuario.value = sugerir(nombre.value); });
    usuario.addEventListener('input', () => { tocoUsuario = true; });
    hoja({ titulo: nuevo ? 'Agregar persona' : 'Editar a ' + p.nombre, cuerpo: [
      h('div', { class: 'campo' }, h('label', { for: 'e-n' }, 'Nombre'), nombre),
      h('div', { class: 'campo' }, h('label', { for: 'e-u' }, 'Usuario para entrar'), usuario, nuevo ? h('p', { class: 'xs' }, 'Solo letras minúsculas, números, punto o guion. No se puede cambiar después.') : null),
      h('div', { class: 'campo' }, h('label', null, 'Roles'), chipsRoles(sel), h('p', { class: 'xs' }, 'Puede tener más de uno. Se suman sus permisos.')),
      nuevo ? h('div', { class: 'campo' }, h('label', { for: 'e-p' }, 'PIN temporal'), pin, h('p', { class: 'xs' }, 'Díselo en persona. Luego cada quien lo cambia en Más.')) : null, err],
      pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => {
        err.textContent = '';
        try {
          if (nuevo) { await rpc('equipo_crear', { p_usuario: usuario.value, p_nombre: nombre.value, p_roles: [...sel], p_pin: pin.value }); c(); await cargar(true); listo(usuario.value.trim().toLowerCase(), pin.value); }
          else { await rpc('equipo_editar', { p_usuario: p.usuario, p_nombre: nombre.value, p_roles: [...sel] }); c(); toast('Cambios guardados', 'ok'); await cargar(true); }
        } catch (x) { err.textContent = x.message; }
      }) }, nuevo ? 'Crear usuario' : 'Guardar cambios')] });
  }

  function listo(u, pin) {
    hoja({ titulo: 'Usuario creado', cuerpo: [h('p', null, 'Pásale estos datos a la persona:'), h('div', { class: 'tarjeta datos-acceso' }, h('div', null, h('span', { class: 'm' }, 'Usuario'), h('b', null, u)), h('div', null, h('span', { class: 'm' }, 'PIN temporal'), h('b', { class: 'pin-grande' }, pin))), h('p', { class: 'xs' }, 'Este PIN no se vuelve a mostrar. Si se pierde, restablécelo desde su ficha.')], pie: (c) => h('button', { class: 'btn bloque', type: 'button', onClick: () => c() }, 'Listo') });
  }

  async function nuevoPin(p) {
    const pin = h('input', { class: 'entrada', id: 'r-p', inputmode: 'numeric', maxlength: '6', autocomplete: 'off', value: pinAzar() }), err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo: 'Restablecer PIN de ' + p.nombre, cuerpo: [h('div', { class: 'campo' }, h('label', { for: 'r-p' }, 'PIN nuevo (6 números)'), pin, err), h('p', { class: 'xs' }, 'Se le quita cualquier bloqueo. Pídele que lo cambie al entrar.')],
      pie: (c) => h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('equipo_reset_pin', { p_usuario: p.usuario, p_pin: pin.value }); c(); toast('PIN restablecido', 'ok'); await cargar(true); } catch (x) { err.textContent = x.message; } }) }, 'Guardar PIN') });
  }

  async function permisosDe(p) {
    const cuerpo = h('div', null, cargando(3));
    hoja({ titulo: 'Permisos de ' + p.nombre, cuerpo });
    try {
      const d = await rpc('usuario_permisos', { p_usuario: p.usuario });
      const grupos = new Map(); d.permisos.forEach((x) => { if (!grupos.has(x.modulo)) grupos.set(x.modulo, []); grupos.get(x.modulo).push(x); });
      const mods = (await rpc('permisos_matriz')).modulos; const nombreMod = (m) => (mods.find((q) => q.modulo === m) || {}).nombre || m;
      llenar(cuerpo, h('p', { class: 'm' }, 'Por defecto tiene lo de su rol (' + d.roles.join(', ') + '). Aquí puedes darle o quitarle algo solo a esta persona.'),
        [...grupos.entries()].map(([m, ps]) => h('section', { class: 'grupo-permisos' }, h('h3', null, nombreMod(m)), ps.map((x) => h('div', { class: 'permiso-fila' }, h('div', { class: 'cuerpo' }, h('b', null, x.titulo), h('span', { class: 'xs' }, x.rol ? 'Su rol sí lo permite' : 'Su rol no lo permite')),
          segmentos({ etiqueta: x.titulo, valor: x.ajuste === null ? 'rol' : x.ajuste ? 'si' : 'no', opciones: [{ valor: 'rol', texto: 'Según rol' }, { valor: 'si', texto: 'Permitir' }, { valor: 'no', texto: 'Quitar' }],
            alCambiar: async (v) => { await rpc('usuario_permiso_set', { p_usuario: p.usuario, p_permiso: x.permiso, p_valor: v === 'rol' ? null : v === 'si' }); } }))))));
    } catch (e) { llenar(cuerpo, errorCaja(e)); }
  }

  function ficha(p) {
    const bloq = p.bloqueado_hasta ? Math.max(1, Math.ceil((new Date(p.bloqueado_hasta) - Date.now()) / 60000)) : 0;
    const acc = (t, f, extra) => h('button', { class: 'fila fila-enlace' + (extra || ''), type: 'button', onClick: f }, h('div', { class: 'cuerpo t' }, t));
    hoja({ titulo: p.nombre, cuerpo: (c) => [
      h('p', { class: 'm' }, '@' + p.usuario + ' · ' + p.roles.join(', ') + ' · ' + (p.activo ? 'Entró ' + hace(p.ultimo_acceso).toLowerCase() : 'Desactivado')),
      bloq ? h('div', { class: 'aviso', role: 'status' }, 'Bloqueado por intentos fallidos (' + bloq + ' min).') : null,
      h('div', { class: 'lista' },
        acc('Editar nombre y roles', () => { c(); formulario(p); }),
        p.roles.includes('Administrador') ? null : acc('Permisos de esta persona' + (p.ajustes ? ' (' + p.ajustes + ' ajustes)' : ''), () => { c(); permisosDe(p); }),
        acc('Restablecer PIN', () => { c(); nuevoPin(p); }),
        bloq ? acc('Quitar bloqueo ahora', async () => { try { await rpc('equipo_desbloquear', { p_usuario: p.usuario }); c(); toast('Desbloqueado', 'ok'); await cargar(true); } catch (e) { toast(e.message, 'error'); } }) : null,
        acc(p.activo ? 'Desactivar usuario' : 'Volver a activar', async () => {
          if (p.activo && !(await confirmar({ titulo: 'Desactivar a ' + p.nombre, texto: 'Ya no podrá entrar a la app. Su historial se conserva y puedes reactivarlo cuando quieras.', ok: 'Desactivar', peligro: true }))) return;
          try { await rpc('equipo_estado', { p_usuario: p.usuario, p_activo: !p.activo }); c(); toast(p.activo ? 'Usuario desactivado' : 'Usuario activado', 'ok'); await cargar(true); } catch (e) { toast(e.message, 'error'); } }, p.activo ? ' peligro' : ''))] });
  }

  function fila(p) {
    const bloq = p.bloqueado_hasta && new Date(p.bloqueado_hasta) > Date.now();
    return h('button', { class: 'fila fila-enlace persona' + (p.activo ? '' : ' inactiva'), type: 'button', onClick: () => ficha(p) },
      h('span', { class: 'av' }, inicial(p.nombre)),
      h('div', { class: 'cuerpo' }, h('b', null, p.nombre), h('div', { class: 'chips-roles' }, p.roles.map((r) => h('span', { class: 'etiqueta' + (r === 'Administrador' ? ' farol' : '') }, r)), !p.activo ? h('span', { class: 'etiqueta error' }, 'Desactivado') : null, bloq ? h('span', { class: 'etiqueta error' }, 'Bloqueado') : null), h('span', { class: 'xs' }, p.activo ? 'Entró ' + hace(p.ultimo_acceso) : 'No puede entrar')));
  }

  async function cargar(silencio) {
    if (!silencio) zona.replaceChildren(cargando(3));
    try { const [l, m] = await Promise.all([rpc('equipo_lista'), rpc('permisos_matriz')]); lista = l; roles = m.roles.map((r) => r.rol);
      llenar(zona, lista.length ? h('div', { class: 'lista' }, lista.map(fila)) : vacio('Aún no hay personas', 'Agrega a tu equipo para que cada quien entre con su usuario.')); }
    catch (e) { llenar(zona, errorCaja(e, () => cargar())); }
  }
  await cargar();
  return raiz;
}
