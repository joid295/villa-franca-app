/* Módulos — qué partes de la app están encendidas para todo el negocio. */
import { h, llenar, cargando, errorCaja, interruptor, toast } from '../ui.js';
import { rpc } from '../api.js';

export default async function modulos(ctx) {
  const zona = h('div');
  const raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Módulos')),
    h('p', { class: 'm' }, 'Apaga lo que el negocio no usa. Desaparece del menú de todos, incluido el tuyo, y nadie puede usarlo hasta que lo prendas otra vez. No se borra ningún dato.'), zona);
  async function cargar() {
    zona.replaceChildren(cargando(3));
    try {
      const m = await rpc('permisos_matriz'); const cuenta = (mod) => m.permisos.filter((p) => p.modulo === mod).length;
      llenar(zona, h('div', { class: 'lista' }, m.modulos.map((x) => h('div', { class: 'fila modulo-fila' }, h('div', { class: 'cuerpo' }, h('b', null, x.nombre), h('span', { class: 'xs' }, x.fijo ? 'Siempre activo por seguridad' : cuenta(x.modulo) + (cuenta(x.modulo) === 1 ? ' permiso' : ' permisos'))),
        interruptor({ activo: x.activo, bloqueado: x.fijo, etiqueta: x.nombre, alCambiar: async (v) => { await rpc('modulo_set', { p_modulo: x.modulo, p_activo: v }); toast(x.nombre + (v ? ' encendido' : ' apagado'), 'ok'); } })))));
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }
  await cargar();
  return raiz;
}
