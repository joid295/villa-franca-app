/* Permisos — qué puede hacer cada rol. Cada interruptor se guarda al instante y queda en la bitácora. */
import { h, llenar, cargando, toast, hoja, confirmar, pedirTexto, errorCaja, interruptor, conBoton } from '../ui.js';
import { rpc } from '../api.js';

export default async function permisos(ctx) {
  const zona = h('div'); let m = null, rol = null;
  const raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Permisos')),
    h('p', { class: 'm' }, 'Elige un rol y decide qué puede hacer. Lo que se apaga desaparece del menú de esa gente. El administrador siempre tiene todo.'), zona);

  async function nuevoRol() {
    const nombre = h('input', { class: 'entrada', id: 'nr-n', autocomplete: 'off', maxlength: '24' }), err = h('p', { class: 'err', role: 'alert' });
    let copiar = rol; const sel = h('select', { class: 'entrada', id: 'nr-c' }, h('option', { value: '' }, 'Empezar sin permisos'), m.roles.map((r) => h('option', { value: r.rol, selected: r.rol === copiar }, 'Copiar de ' + r.rol)));
    hoja({ titulo: 'Nuevo rol', cuerpo: [h('div', { class: 'campo' }, h('label', { for: 'nr-n' }, 'Nombre del rol'), nombre), h('div', { class: 'campo' }, h('label', { for: 'nr-c' }, 'Punto de partida'), sel), err],
      pie: (c) => h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('rol_crear', { p_rol: nombre.value, p_copiar: sel.value || null }); rol = nombre.value.trim(); c(); toast('Rol creado', 'ok'); await cargar(true); } catch (x) { err.textContent = x.message; } }) }, 'Crear rol') });
    setTimeout(() => nombre.focus(), 60);
  }

  async function borrar() {
    const r = m.roles.find((x) => x.rol === rol);
    if (r.personas) { toast('Hay ' + r.personas + (r.personas === 1 ? ' persona' : ' personas') + ' con este rol. Cámbiales el rol primero.', 'error'); return; }
    if (!(await confirmar({ titulo: 'Eliminar el rol ' + rol, texto: 'Se borran sus permisos. No afecta a nadie porque nadie lo usa.', ok: 'Eliminar rol', peligro: true }))) return;
    try { await rpc('rol_eliminar', { p_rol: rol }); rol = null; toast('Rol eliminado', 'ok'); await cargar(true); } catch (e) { toast(e.message, 'error'); }
  }

  function pintar() {
    const dado = new Set(m.asignados.filter((a) => a.rol === rol).map((a) => a.permiso));
    const porModulo = new Map(); m.permisos.forEach((p) => { if (!porModulo.has(p.modulo)) porModulo.set(p.modulo, []); porModulo.get(p.modulo).push(p); });
    const r = m.roles.find((x) => x.rol === rol);
    llenar(zona,
      h('div', { class: 'chips roles-barra', role: 'tablist', 'aria-label': 'Roles' }, m.roles.map((x) => h('button', { class: 'chip', type: 'button', role: 'tab', 'aria-selected': String(x.rol === rol), 'aria-pressed': String(x.rol === rol), onClick: () => { rol = x.rol; pintar(); } }, x.rol, h('span', { class: 'xs' }, ' ' + x.personas))), h('button', { class: 'chip mas-rol', type: 'button', onClick: nuevoRol }, '+ Nuevo rol')),
      h('p', { class: 'm' }, r.personas ? r.personas + (r.personas === 1 ? ' persona usa' : ' personas usan') + ' este rol.' : 'Nadie usa este rol todavía.'),
      [...porModulo.entries()].map(([mod, ps]) => { const mo = m.modulos.find((q) => q.modulo === mod); return h('section', { class: 'tarjeta grupo-permisos' }, h('div', { class: 'cab-tarjeta' }, h('h2', null, mo.nombre), !mo.activo ? h('span', { class: 'etiqueta error' }, 'Módulo apagado') : null),
        ps.map((p) => h('div', { class: 'permiso-fila' }, h('div', { class: 'cuerpo' }, h('b', null, p.titulo), h('span', { class: 'xs' }, p.descripcion)),
          interruptor({ activo: dado.has(p.permiso), etiqueta: p.titulo + ' para ' + rol, alCambiar: async (v) => { await rpc('rol_permiso_set', { p_rol: rol, p_permiso: p.permiso, p_permitido: v }); if (v) m.asignados.push({ rol, permiso: p.permiso }); else m.asignados = m.asignados.filter((a) => !(a.rol === rol && a.permiso === p.permiso)); } })))); }),
      h('button', { class: 'btn bloque fantasma peligro', style: 'margin-top:12px', type: 'button', onClick: borrar }, 'Eliminar el rol ' + rol));
  }

  async function cargar(silencio) {
    if (!silencio) zona.replaceChildren(cargando(3));
    try { m = await rpc('permisos_matriz'); if (!rol || !m.roles.some((r) => r.rol === rol)) rol = (m.roles.find((r) => r.rol === 'Gerente') || m.roles[0] || {}).rol; pintar(); }
    catch (e) { llenar(zona, errorCaja(e, () => cargar())); }
  }
  await cargar();
  return raiz;
}
