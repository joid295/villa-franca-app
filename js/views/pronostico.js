/* Inventario · Pronóstico — Cuántas personas comen en los próximos días y qué comprar para atenderlas.
   Personas = comidas del paquete + eventos con comida + reservas de mesa. Cada insumo tiene un "uso por persona" que se define una vez. */
import { h, llenar, hoja, toast, conBoton, vacio, cargando, errorCaja, segmentos } from '../ui.js';
import { rpc } from '../api.js';

const fmt = (n) => { const v = Number(n) || 0; return Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/\.?0+$/, ''); };
const dia = (f) => new Date(String(f).slice(0, 10) + 'T12:00:00').toLocaleDateString('es-EC', { weekday: 'short', day: 'numeric' });

export default async function pronostico(ctx) {
  const zona = h('div'), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Pronóstico de compras')), zona);
  let dias = 7, d = null;
  function uso(i) {
    const campo = h('input', { class: 'entrada', id: 'pu', inputmode: 'decimal', value: Number(i.uso) ? fmt(i.uso) : '', autocomplete: 'off' }), err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo: i.nombre, cuerpo: [h('p', { class: 'm' }, 'Cuánto se gasta de este insumo por cada persona que come (en ' + i.unidad + '). Ejemplo: arroz 0.15 lb.'), h('div', { class: 'campo' }, h('label', { for: 'pu' }, 'Uso por persona (' + i.unidad + ')'), campo), err],
      pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { const v = parseFloat(String(campo.value).replace(',', '.')); if (!(v >= 0)) { err.textContent = 'Escribe un número.'; return; }
        try { await rpc('insumo_uso_guardar', { p_id: i.id, p_uso: v }); c(); toast('Guardado', 'ok'); await cargar(); } catch (x) { err.textContent = x.message; } }) }, 'Guardar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
  }
  function pintar() {
    const lista = d.insumos, comprar = lista.filter((i) => Number(i.comprar) > 0), sinUso = lista.filter((i) => !(Number(i.uso) > 0));
    const max = Math.max(1, ...d.porDia.map((x) => Number(x.personas)));
    llenar(zona, segmentos({ opciones: [[7, '7 días'], [14, '14 días'], [30, '30 días']].map(([v, t]) => ({ valor: v, texto: t })), valor: dias, etiqueta: 'Periodo', alCambiar: async (v) => { dias = v; await cargar(); } }),
      h('section', { class: 'tarjeta', style: 'margin-top:var(--e4)' }, h('div', { class: 'cab-tarjeta' }, h('h2', null, 'Personas por atender'), h('span', { class: 'm' }, 'próximos ' + d.dias + ' días')), h('p', { class: 'grande' }, fmt(d.personas)),
        h('div', { class: 'pr-barras', role: 'img', 'aria-label': 'Personas por día' }, d.porDia.slice(0, 14).map((x) => h('div', { class: 'pr-b' }, h('i', { style: 'height:' + Math.round((Number(x.personas) / max) * 100) + '%' }), h('span', null, dia(x.fecha).split(' ')[1]))))),
      d.personas > 0 ? null : h('p', { class: 'aviso-fila' }, 'No hay comidas, eventos con comida ni mesas reservadas en estos días. Al registrar reservas con paquete Completo, aparecerán aquí.'),
      h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Comprar'),
        comprar.length ? h('div', { class: 'lista' }, comprar.map((i) => h('button', { class: 'fila fila-enlace', type: 'button', onClick: () => uso(i) }, h('div', { class: 'cuerpo' }, h('b', null, i.nombre), h('span', { class: 'm' }, 'Necesitas ' + fmt(i.necesidad) + ' ' + i.unidad + ' · hay ' + fmt(i.stock) + (i.proveedor ? ' · ' + i.proveedor : ''))), h('span', { class: 'etq' }, fmt(i.comprar) + ' ' + i.unidad))))
          : vacio('Nada que comprar por ahora', d.personas > 0 ? 'El stock alcanza para las personas previstas.' : 'Cuando haya personas previstas, aquí verás qué falta.')),
      sinUso.length ? h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Falta definir el uso por persona (' + sinUso.length + ')'), h('p', { class: 'm' }, 'Sin este dato no puedo calcular cuánto comprar de cada uno. Toca para definirlo.'),
        h('div', { class: 'lista' }, sinUso.map((i) => h('button', { class: 'fila fila-enlace', type: 'button', onClick: () => uso(i) }, h('div', { class: 'cuerpo' }, h('b', null, i.nombre), h('span', { class: 'm' }, 'Stock: ' + fmt(i.stock) + ' ' + i.unidad)), h('span', { class: 'etq' }, 'Definir'))))) : null);
  }
  async function cargar() { try { d = await rpc('pronostico_compras', { p_dias: dias }); pintar(); } catch (e) { llenar(zona, errorCaja(e, cargar)); } }
  llenar(zona, cargando(3)); await cargar();
  return raiz;
}
