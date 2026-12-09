/* Cliente de Supabase: sesión con usuario + PIN de 6 dígitos y llamadas a las funciones de la base.
   Sin librerías: una PWA liviana. La seguridad real está en la base (permisos por rol); la clave de aquí es pública por diseño. */
const URL_BASE = 'https://fcrafpmkuqyslwvvtgfb.supabase.co';
const CLAVE = 'sb_publishable_X5_n64vGXF4xN5s_3rT2-g_MsKnC8fP';
const LS = 'vf2_sesion';

export class ApiError extends Error { constructor(codigo, mensaje) { super(mensaje); this.codigo = codigo; } }

const leer = () => { try { return JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { return null; } };
const guardar = (s) => { try { s ? localStorage.setItem(LS, JSON.stringify(s)) : localStorage.removeItem(LS); } catch (e) { /* ignorar */ } };
export const sesionGuardada = () => leer();
export const salir = () => { guardar(null); try { Object.keys(localStorage).filter((k) => k.startsWith(CACHE)).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* ignorar */ } };

/* Modo sin internet: las CONSULTAS (solo lectura) guardan su última respuesta y, si no hay red, se muestra esa copia con un aviso.
   Las ACCIONES (cobrar, pedir, anular…) nunca se guardan ni se reintentan solas: así no se duplica un cobro ni se pierde un pedido sin saberlo. */
const CACHE = 'vf2_c:';
const LECTURAS = new Set('alpinas_lista auditoria_lista bloqueos_listar caja_resumen carta_obtener cliente_ficha cliente_lista clientes_fechas clientes_pendientes comandas_listar compras_listar config_mensajes costos_menu cuenta_listar cuenta_obtener cuenta_de_ubicacion dinero_resumen disponibilidad emergencias_info evento_detalle eventos_hoy eventos_listar zonas_estado equipo_lista estadia_de_reserva estadias_activas gastos_fijos_listar huespedes_listar inventario_listar mant_listar menu_obtener mermas_listar mi_perfil agenda_dia cliente_por_telefono pronostico_compras ajustes_listar mensajes_enviados_listar base_pendiente_mia bases_listar bases_usuarios consumo_listar menu_paquete_listar mesas_dia nomina_periodo personal_lista_corta personal_listar mesas_reservadas_ahora movimientos_listar objetos_listar pagos_pendientes permisos_matriz plantilla_lista por_cobrar proveedores_listar qr_lugares reporte_dia reporte_mes resena_lista reservas_rango resumen_hoy turno_hoy ubicaciones usuario_permisos'.split(' '));
const claveC = (n, a) => CACHE + n + ':' + JSON.stringify(a || {});
export const hayCopia = { desde: null };
const avisarCopia = (t) => { hayCopia.desde = t; try { window.dispatchEvent(new CustomEvent('vf-copia', { detail: t })); } catch (e) { /* ignorar */ } };

// La base responde "CODIGO: mensaje". Se separan para mostrar solo el mensaje, con una acción posible.
function traducir(e) {
  const m = String((e && (e.message || e.msg || e.error_description)) || '');
  const f = m.match(/^([A-Z_]{4,}):\s*([\s\S]*)$/);
  if (f) return new ApiError(f[1], f[2]);
  if (/permission denied|row-level security/i.test(m)) return new ApiError('SIN_PERMISO', 'Tu usuario no tiene permiso para esto.');
  if (/JWT|expired/i.test(m)) return new ApiError('NO_AUTORIZADO', 'Tu sesión venció. Entra de nuevo.');
  return new ApiError('ERROR', m || 'No se pudo completar la acción. Inténtalo otra vez.');
}

let activas = 0;
const barra = (d) => { activas += d; const el = document.getElementById('progreso'); if (el) el.classList.toggle('on', activas > 0); };

async function http(ruta, opc, token) {
  const ctrl = new AbortController(), reloj = setTimeout(() => ctrl.abort(), 20000);
  barra(1);
  try {
    const res = await fetch(URL_BASE + ruta, { ...opc, signal: ctrl.signal, headers: { apikey: CLAVE, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) } });
    const txt = await res.text();
    let cuerpo = null; try { cuerpo = txt ? JSON.parse(txt) : null; } catch (e) { cuerpo = { message: txt }; }
    if (!res.ok) throw traducir(cuerpo || { message: 'Error ' + res.status });
    return cuerpo;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError('RED', e && e.name === 'AbortError' ? 'El servidor tardó demasiado. Inténtalo de nuevo.' : 'Sin conexión. Revisa tu internet e inténtalo de nuevo.');
  } finally { clearTimeout(reloj); barra(-1); }
}

async function token() {
  const s = leer();
  if (!s) return null;
  if (s.expira - 60000 > Date.now()) return s.token;
  try {
    const r = await http('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s.refresh }) });
    guardar({ ...s, token: r.access_token, refresh: r.refresh_token, expira: r.expires_at * 1000 });
    return r.access_token;
  } catch (e) { if (e.codigo === 'RED') return s.token; guardar(null); return null; }
}

export const listaUsuarios = () => http('/rest/v1/rpc/usuarios_login', { method: 'POST', body: '{}' });

export async function entrar(usuario, pin) {
  /* El PIN lo revisa una función del servidor que cuenta los intentos: 5 fallos bloquean 10 minutos. */
  let res, d = null;
  try {
    res = await fetch(URL_BASE + '/functions/v1/login', { method: 'POST', headers: { apikey: CLAVE, 'Content-Type': 'application/json' }, body: JSON.stringify({ usuario: String(usuario).trim().toLowerCase(), pin: String(pin) }) });
    d = await res.json().catch(() => null);
  } catch (e) { throw new ApiError('RED', 'Sin conexión. Revisa tu internet e inténtalo de nuevo.'); }
  if (res.status === 429) { const m = Math.max(1, Math.ceil(((d && d.segundos) || 600) / 60)); throw new ApiError('BLOQUEADO', 'Demasiados intentos. Espera ' + m + (m === 1 ? ' minuto' : ' minutos') + ' o pide al administrador que te desbloquee.'); }
  if (res.status === 401) { const r = d && d.restantes; throw new ApiError('CREDENCIALES', 'Usuario o PIN incorrecto.' + (r > 0 && r <= 3 ? ' Te quedan ' + r + (r === 1 ? ' intento.' : ' intentos.') : (r === 0 ? ' Tu usuario se bloqueó unos minutos.' : ''))); }
  if (!res.ok || !d || !d.access_token) throw new ApiError('ERROR', 'No pudimos entrar ahora. Inténtalo otra vez en un momento.');
  let perfil;
  try { perfil = await http('/rest/v1/rpc/mi_perfil', { method: 'POST', body: '{}' }, d.access_token); }
  catch (e) { throw new ApiError('CREDENCIALES', 'Este usuario está desactivado. Habla con el administrador.'); }
  guardar({ token: d.access_token, refresh: d.refresh_token, expira: d.expires_at * 1000, perfil });
  return perfil;
}

export async function rpc(nombre, args) {
  const t = await token();
  if (!t) throw new ApiError('NO_AUTORIZADO', 'Tu sesión venció. Entra de nuevo.');
  const lectura = LECTURAS.has(nombre), k = claveC(nombre, args);
  try {
    const r = await http('/rest/v1/rpc/' + nombre, { method: 'POST', body: JSON.stringify(args || {}) }, t);
    if (lectura) { try { localStorage.setItem(k, JSON.stringify({ t: Date.now(), d: r })); } catch (e) { /* sin espacio: se omite */ } if (hayCopia.desde) avisarCopia(null); }
    return r;
  } catch (e) {
    if (e.codigo === 'RED') {
      if (lectura) { let c = null; try { c = JSON.parse(localStorage.getItem(k) || 'null'); } catch (x) { /* ignorar */ } if (c) { avisarCopia(c.t); return c.d; } }
      else throw new ApiError('RED', 'Sin conexión. Esta acción necesita internet para no duplicar cobros ni pedidos: inténtalo cuando vuelva la señal.');
    }
    throw e;
  }
}

/* Llamadas sin sesión: solo para las funciones públicas del QR (menú, pedir, llamar). */
export function rpcPublico(nombre, args) { return http('/rest/v1/rpc/' + nombre, { method: 'POST', body: JSON.stringify(args || {}) }, CLAVE); }

export async function cambiarPin(nuevo) {
  if (!/^\d{6}$/.test(nuevo)) throw new ApiError('VALIDACION', 'El PIN debe tener 6 dígitos.');
  if (/^(\d)\1{5}$/.test(nuevo) || '0123456789876543210'.includes(nuevo)) throw new ApiError('VALIDACION', 'Elige un PIN menos obvio (nada de 111111 ni 123456).');
  const t = await token();
  if (!t) throw new ApiError('NO_AUTORIZADO', 'Tu sesión venció. Entra de nuevo.');
  await http('/rest/v1/rpc/cambiar_pin', { method: 'POST', body: JSON.stringify({ p_nuevo: nuevo }) }, t);
}
