/* Bitácora — quién hizo qué y cuándo. Nada se borra: todo cambio importante queda aquí. */
import { h, llenar, vacio, cargando, errorCaja } from '../ui.js';
import { rpc } from '../api.js';

const ACCION = { crear_usuario: 'Creó un usuario', editar_usuario: 'Editó un usuario', activar_usuario: 'Activó un usuario', desactivar_usuario: 'Desactivó un usuario', reset_pin: 'Restableció un PIN', cambiar_pin: 'Cambió su PIN', desbloquear_usuario: 'Quitó un bloqueo',
  permiso_rol: 'Cambió un permiso de rol', permiso_usuario: 'Cambió un permiso personal', crear_rol: 'Creó un rol', eliminar_rol: 'Eliminó un rol', modulo: 'Cambió un módulo', alpina_estado: 'Cambió el estado de una alpina', checkin: 'Check-in', checkout: 'Check-out', pago_registrado: 'Registró un pago', reserva_creada: 'Creó una reserva' };
const cuando = (iso) => new Date(iso).toLocaleString('es-EC', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const detalle = (a) => { const n = a.valor_nuevo; if (!n) return ''; if ('permitido' in n) return n.permitido ? 'Permitido' : 'Quitado'; if ('activo' in n) return n.activo ? 'Encendido' : 'Apagado'; if (n.roles) return n.roles.join(', '); return ''; };

export default async function bitacora(ctx) {
  const zona = h('div'); let t;
  const buscar = h('input', { class: 'entrada', id: 'b-q', type: 'search', placeholder: 'Buscar por persona o acción', autocomplete: 'off', 'aria-label': 'Buscar en la bitácora' });
  const raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Bitácora')), h('p', { class: 'm' }, 'Lo importante que pasa en el negocio: pagos, check-in y check-out, cambios de usuarios, permisos y módulos. Se guarda quién, cuándo y qué.'), h('div', { class: 'campo' }, buscar), zona);
  async function cargar() {
    zona.replaceChildren(cargando(3));
    try { const d = await rpc('auditoria_lista', { p_limite: 120, p_buscar: buscar.value.trim() || null });
      llenar(zona, d.length ? h('div', { class: 'lista bitacora-lista' }, d.map((a) => h('div', { class: 'fila' }, h('div', { class: 'cuerpo' }, h('b', null, ACCION[String(a.accion).replace(/ /g, '_')] || String(a.accion).replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())), h('span', { class: 'm' }, a.quien + (a.id_registro ? ' · ' + a.id_registro : '') + (detalle(a) ? ' · ' + detalle(a) : '')), a.motivo ? h('span', { class: 'xs' }, a.motivo) : null), h('span', { class: 'xs fecha' }, cuando(a.fecha_hora))))) : vacio('Sin resultados', 'No hay movimientos con ese texto.'));
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }
  buscar.addEventListener('input', () => { clearTimeout(t); t = setTimeout(cargar, 300); });
  await cargar();
  return raiz;
}
