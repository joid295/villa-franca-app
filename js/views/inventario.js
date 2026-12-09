/* Inventario · Stock — Qué hay, qué se está acabando y cuánto vale. Insumos de cocina y productos de vitrina/refri; el conteo físico ajusta el sistema. */
import { h, llenar, hoja, toast, conBoton, dinero, vacio, cargando, errorCaja, segmentos, confirmar } from '../ui.js';
import { rpc } from '../api.js';
import { num } from './dinero_comun.js';

const ESTADO = { Agotado: 'mal', Bajo: 'aviso', OK: '' };
const fmt = (n) => { const v = Number(n) || 0; return Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/\.?0+$/, ''); };
const CATS = ['Proteínas', 'Lácteos y huevos', 'Carbohidratos', 'Verduras y frutas', 'Despensa', 'Bebidas', 'Combustible', 'Descartables y limpieza'];

export default async function inventario(ctx) {
  const zona = h('div'), btnN = h('button', { class: 'btn chico fantasma', type: 'button' }, 'Insumo nuevo'), btnC = h('button', { class: 'btn chico', type: 'button' }, 'Contar');
  const raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Stock'), h('div', { class: 'cab-acc' }, btnN, btnC)), zona);
  let d = null, vista = 'insumos', proveedores = [], contando = false; const cambios = new Map();

  function editar(i) {
    const n = h('input', { class: 'entrada', id: 'in-n', value: i ? i.nombre : '', maxlength: '60', autocomplete: 'off' }), u = h('input', { class: 'entrada', id: 'in-u', value: i ? i.unidad : 'lb', maxlength: '20' }),
      m = h('input', { class: 'entrada', id: 'in-m', inputmode: 'decimal', value: i ? fmt(i.minimo) : '0' }), c = h('select', { class: 'entrada', id: 'in-c' }, CATS.map((x) => h('option', { value: x, selected: i && i.categoria === x }, x))),
      pr = h('select', { class: 'entrada', id: 'in-p' }, h('option', { value: '' }, 'Sin proveedor fijo'), proveedores.map((p) => h('option', { value: p.id, selected: i && i.proveedor === p.id }, p.nombre))), err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo: i ? i.nombre : 'Insumo nuevo', cuerpo: [h('div', { class: 'campo' }, h('label', { for: 'in-n' }, 'Nombre'), n), h('div', { class: 'fila-2' }, h('div', { class: 'campo' }, h('label', { for: 'in-u' }, 'Unidad'), u), h('div', { class: 'campo' }, h('label', { for: 'in-m' }, 'Avisar cuando quede (mínimo)'), m)),
      h('div', { class: 'campo' }, h('label', { for: 'in-c' }, 'Categoría'), c), h('div', { class: 'campo' }, h('label', { for: 'in-p' }, 'Proveedor habitual'), pr, err)],
    pie: (x) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => {
      const min = num(m.value); if (n.value.trim().length < 2) { err.textContent = 'Escribe el nombre.'; return; } if (!(min >= 0)) { err.textContent = 'El mínimo debe ser 0 o más.'; return; }
      try { await rpc('insumo_guardar', { p: { id: i ? i.id : null, nombre: n.value.trim(), unidad: u.value.trim(), minimo: min, categoria: c.value, proveedor: pr.value } }); x(); toast('Guardado', 'ok'); cargar(); } catch (z) { err.textContent = z.message; }
    }) }, 'Guardar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => x() }, 'Cancelar')] });
  }
  async function guardarConteo() {
    const items = [...cambios.values()]; if (!items.length) { contando = false; pintar(); return; }
    if (!(await confirmar({ titulo: 'Guardar conteo', texto: 'Se ajustará el stock de ' + items.length + (items.length === 1 ? ' ítem' : ' ítems') + ' a lo que contaste. Queda en la bitácora.', ok: 'Guardar conteo' }))) return;
    try { const r = await rpc('conteo_registrar', { p: { items } }); toast('Conteo guardado · ' + r.ajustados + ' ajustes (' + dinero(r.valor) + ')', 'ok'); cambios.clear(); contando = false; cargar(); } catch (x) { toast(x.message, 'error'); }
  }
  function fila(i, tipo) {
    const k = tipo + i.id, valor = h('input', { class: 'entrada conteo-in', inputmode: 'decimal', 'aria-label': 'Contado de ' + i.nombre, value: cambios.has(k) ? cambios.get(k).contado : fmt(i.stock), onInput: (e) => { const v = num(e.target.value); if (Number.isFinite(v) && v >= 0 && v !== Number(i.stock)) cambios.set(k, { tipo, id: i.id, contado: v }); else cambios.delete(k); } });
    const cuerpo = h('div', { class: 'cuerpo' }, h('b', null, i.nombre), h('span', { class: 'm' }, (i.minimo > 0 ? 'Mínimo ' + fmt(i.minimo) + ' ' + i.unidad : 'Sin mínimo') + (tipo === 'Insumo' && i.costo > 0 ? ' · ' + dinero(i.costo) + ' c/' + i.unidad : '')));
    if (contando) return h('div', { class: 'fila' }, cuerpo, h('div', { class: 'conteo-caja' }, valor, h('span', { class: 'xs' }, i.unidad)));
    const par = [cuerpo, i.estado !== 'OK' ? h('span', { class: 'sello ' + ESTADO[i.estado] }, i.estado) : null, h('b', { class: 'stock-n' }, fmt(i.stock) + ' ', h('small', null, i.unidad))];
    return tipo === 'Insumo' ? h('button', { class: 'fila fila-enlace', type: 'button', onClick: () => editar(i) }, ...par) : h('div', { class: 'fila' }, ...par);
  }
  function pintar() {
    const lista = vista === 'insumos' ? d.insumos.filter((i) => i.activo) : d.productos, tipo = vista === 'insumos' ? 'Insumo' : 'Producto';
    const bajos = [...d.insumos.filter((i) => i.activo), ...d.productos].filter((i) => i.estado !== 'OK').length, valor = d.insumos.reduce((s, i) => s + Number(i.valor || 0), 0);
    const porCat = {}; lista.forEach((i) => { (porCat[i.categoria] = porCat[i.categoria] || []).push(i); });
    btnC.textContent = contando ? 'Guardar conteo' : 'Contar'; btnN.hidden = contando || vista !== 'insumos';
    llenar(zona, h('div', { class: 'd-cuerpo' },
      h('div', { class: 'resumen-fila' }, h('div', { class: 'dato' + (bajos ? ' mal' : '') }, h('b', null, String(bajos)), h('span', null, bajos === 1 ? 'por reponer' : 'por reponer')), h('div', { class: 'dato' }, h('b', null, dinero(valor)), h('span', null, 'en insumos')), h('div', { class: 'dato' + (d.por_pagar.vencidas ? ' mal' : '') }, h('b', null, dinero(d.por_pagar.total)), h('span', null, 'por pagar'))),
      segmentos({ opciones: [{ valor: 'insumos', texto: 'Insumos de cocina' }, { valor: 'productos', texto: 'Vitrina y refri' }], valor: vista, etiqueta: 'Qué inventario ver', alCambiar: async (v) => { if (contando && cambios.size) throw new Error('Guarda o cancela el conteo primero.'); vista = v; contando = false; pintar(); } }),
      contando ? h('p', { class: 'm' }, 'Escribe lo que realmente hay. Solo se ajusta lo que cambies.') : null,
      Object.keys(porCat).length ? Object.entries(porCat).map(([c, l]) => h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, c), h('div', { class: 'lista' }, l.map((i) => fila(i, tipo)))))
        : vacio(vista === 'productos' ? 'Aún no hay productos con stock' : 'Sin insumos', vista === 'productos' ? 'Agrega la vitrina y el refri desde la carta y activa "controla stock".' : 'Crea tu primer insumo.')));
  }
  async function cargar() { try { [d, proveedores] = await Promise.all([rpc('inventario_listar'), rpc('proveedores_listar')]); pintar(); } catch (e) { llenar(zona, errorCaja(e, cargar)); } }
  btnN.addEventListener('click', () => editar(null));
  btnC.addEventListener('click', () => { if (!contando) { contando = true; cambios.clear(); pintar(); } else guardarConteo(); });
  llenar(zona, cargando(4)); await cargar();
  return raiz;
}
