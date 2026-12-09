/* Pedido — List / Index del menú. Paso 1: ¿dónde? (mesa o alpina). Paso 2: elegir y enviar.
   El mesero nunca crea cuentas a mano: la cuenta de cada lugar se abre sola y se reutiliza. */
import { h, llenar, icono, dinero, vacio, cargando, errorCaja, hoja, toast, conBoton, exito, vibrar } from '../ui.js';
import { rpc } from '../api.js';

let cacheMenu = null, cacheMenuAt = 0;
async function menu(forzar) { if (!forzar && cacheMenu && Date.now() - cacheMenuAt < 60000) return cacheMenu; cacheMenu = await rpc('menu_obtener'); cacheMenuAt = Date.now(); return cacheMenu; }

export default async function pedido(ctx, [ubic]) { return ubic ? pantallaPedido(ctx, ubic) : pantallaLugares(ctx); }

async function pantallaLugares(ctx) {
  const zona = h('div'), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Salón')), zona);
  /* Un toque: libre → tomar pedido; con cuenta → hoja con lo que se hace ahí (pedir, ver cuenta, cobrar). */
  function abrir(x, c, lista, resv) {
    if (!c) { location.hash = '#/pedido/' + encodeURIComponent(x.nombre); return; }
    hoja({ titulo: x.nombre, cuerpo: [h('p', { class: 'm' }, (lista ? 'Hay un pedido listo para llevar. ' : '') + 'Cuenta abierta: ' + dinero(c.Total) + (resv ? ' · Reservada ' + String(resv.hora).slice(0, 5) : '')),
      h('div', { class: 'pila-acc' },
        h('a', { class: 'btn bloque', href: '#/pedido/' + encodeURIComponent(x.nombre), onClick: () => document.querySelector('dialog.hoja')?.close() }, 'Agregar pedido'),
        h('a', { class: 'btn bloque sec', href: '#/cuenta/' + c.ID_Cuenta, onClick: () => document.querySelector('dialog.hoja')?.close() }, ctx.puede('verificar_pagos') || ctx.puede('vender') ? 'Ver cuenta y cobrar' : 'Ver cuenta'))],
    pie: (cer) => [h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => cer() }, 'Cerrar')] });
  }
  async function cargar() {
    try {
      const [lugares, abiertas, cmd, resv] = await Promise.all([rpc('ubicaciones'), rpc('cuenta_listar', { p: { estado: 'Abierta' } }), rpc('comandas_listar', { p: {} }).catch(() => []), rpc('mesas_reservadas_ahora').catch(() => ({}))]);
      const porNombre = {}; abiertas.forEach((c) => { porNombre[c.Nombre_Cuenta.toLowerCase()] = c; });
      const listaEn = new Set(cmd.filter((k) => k.Estado === 'Listo').map((k) => k.ID_Cuenta));
      let nL = 0, nC = 0; lugares.forEach((x) => { const c = porNombre[x.nombre.toLowerCase()]; if (c) { nC += 1; if (listaEn.has(c.ID_Cuenta)) nL += 1; } });
      const dato = (n, t, k) => h('div', { class: 'sal-dato ' + (k || '') }, h('b', null, String(n)), h('span', null, t));
      const grupo = (tipo, titulo) => {
        const l = lugares.filter((x) => x.tipo === tipo); if (!l.length) return null;
        return h('section', { class: 'seccion' }, h('h2', null, titulo), h('div', { class: 'ubicaciones' }, l.map((x) => {
          const c = porNombre[x.nombre.toLowerCase()], lista = c && listaEn.has(c.ID_Cuenta), rv = resv[x.nombre];
          return h('button', { type: 'button', class: 'ubic' + (lista ? ' lista' : c ? ' ocupada' : rv ? ' reservada' : ''), onClick: () => abrir(x, c, lista, rv) }, h('b', null, x.nombre),
            lista ? h('span', { class: 'etiqueta ok' }, 'Pedido listo · ' + dinero(c.Total)) : c ? h('span', { class: 'etiqueta farol' }, 'Cuenta · ' + dinero(c.Total)) : rv ? h('span', { class: 'etiqueta farol' }, 'Reservada ' + String(rv.hora).slice(0, 5)) : h('span', { class: 'xs' }, x.zona || 'Libre'));
        })));
      };
      llenar(zona, h('div', { class: 'sal-resumen' }, dato(lugares.length - nC, 'libres'), dato(nC, 'con cuenta', nC ? 'o' : ''), dato(nL, 'pedido listo', nL ? 'l' : '')),
        h('div', { class: 'leyenda' }, h('span', null, h('i'), 'Libre'), h('span', { class: 'o' }, h('i'), 'Con cuenta'), h('span', { class: 'l' }, h('i'), 'Pedido listo')), grupo('Mesa', 'Mesas'), grupo('Alpina', 'Alpinas'));
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }
  llenar(zona, cargando(3)); await cargar(); ctx.cada(15000, () => cargar());
  return raiz;
}

async function pantallaPedido(ctx, ubic) {
  const LS = 'vf2_borrador_' + ubic;
  let items; try { items = await menu(); } catch (e) { return h('main', { class: 'pagina' }, errorCaja(e, () => location.reload())); }
  let carrito = []; try { carrito = JSON.parse(localStorage.getItem(LS) || '[]').filter((l) => items.some((m) => m.id === l.producto)); } catch (e) { /* vacío */ }
  let texto = '', cat = 'Todo', urgente = false, nota = '';
  const guardar = () => { try { carrito.length ? localStorage.setItem(LS, JSON.stringify(carrito)) : localStorage.removeItem(LS); } catch (e) { /* ignorar */ } };
  const nombre = (m) => m.producto + (m.variante ? ' (' + m.variante + ')' : '');
  const totalCarrito = () => carrito.reduce((s, l) => s + l.precio * l.cantidad, 0);
  const cuantos = () => carrito.reduce((s, l) => s + l.cantidad, 0);

  let frec = {}; try { frec = JSON.parse(localStorage.getItem('vf2_frecuentes') || '{}'); } catch (e) { /* vacío */ }
  const topFrec = Object.keys(frec).sort((a, b) => frec[b] - frec[a]).filter((id) => items.some((m) => m.id === id && !m.agotado)).slice(0, 8);
  const cats = [...(topFrec.length ? ['Frecuentes'] : []), 'Todo', ...Array.from(new Set(items.map((m) => m.categoria)))];
  if (topFrec.length) cat = 'Frecuentes';
  const lista = h('div'), chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Categorías' }), barra = h('div', { class: 'barra-accion' });
  const buscador = h('input', { class: 'entrada', type: 'search', placeholder: 'Buscar plato o bebida', 'aria-label': 'Buscar plato o bebida', autocomplete: 'off', onInput: (e) => { texto = e.target.value; pintarLista(); } });

  function lineaDe(m) { return carrito.find((l) => l.producto === m.id && !l.opciones.length && !l.nota); }
  function agregarSimple(m, d) {
    let l = lineaDe(m);
    if (!l) { if (d < 0) return; l = { producto: m.id, nombre: nombre(m), precio: m.precio, cantidad: 0, opciones: [], nota: '' }; carrito.push(l); }
    l.cantidad = Math.min(50, l.cantidad + d); if (l.cantidad <= 0) carrito = carrito.filter((x) => x !== l);
    guardar(); pintarLista(); pintarBarra(); if (d > 0) { vibrar(8); const r = lista.querySelector('[data-id="' + m.id + '"]'); if (r) r.classList.add('flash'); }
  }
  function conOpciones(m) {
    const g = m.grupo, sel = new Set(); let notaLinea = '';
    const err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo: nombre(m),
      cuerpo: [
        m.descripcion ? h('p', { class: 'm' }, m.descripcion) : null,
        g ? h('div', { class: 'campo' }, h('span', { class: 'etq' }, g.titulo + (g.max > 1 ? ' (hasta ' + g.max + ')' : '')),
          h('div', { class: 'opciones' }, g.opciones.map((o) => h('label', { class: 'opcion' }, h('input', { type: g.max === 1 ? 'radio' : 'checkbox', name: 'grupo', onChange: (e) => {
            if (g.max === 1) { sel.clear(); sel.add(o); } else if (e.target.checked) { if (sel.size >= g.max) { e.target.checked = false; err.textContent = 'Máximo ' + g.max + ' opciones.'; return; } sel.add(o); } else sel.delete(o); err.textContent = ''; } }), o))), err) : null,
        m.notas.length ? h('div', { class: 'campo' }, h('span', { class: 'etq' }, 'Preferencias'), h('div', { class: 'opciones' }, m.notas.map((o) => h('label', { class: 'opcion' }, h('input', { type: 'checkbox', onChange: (e) => { e.target.checked ? sel.add(o) : sel.delete(o); } }), o)))) : null,
        h('div', { class: 'campo' }, h('label', { for: 'nl' }, 'Nota para cocina (opcional)'), h('input', { class: 'entrada', id: 'nl', maxlength: '80', onInput: (e) => { notaLinea = e.target.value.trim(); } }))
      ],
      pie: (c) => h('button', { class: 'btn bloque', type: 'button', onClick: () => {
        carrito.push({ producto: m.id, nombre: nombre(m), precio: m.precio, cantidad: 1, opciones: Array.from(sel), nota: notaLinea }); guardar(); c(); pintarLista(); pintarBarra(); toast(nombre(m) + ' agregado', 'ok'); } }, 'Agregar al pedido · ' + dinero(m.precio)) });
  }

  function fila(m) {
    const necesita = !!m.grupo || m.notas.length > 0;
    const l = !necesita ? lineaDe(m) : null;
    const control = m.agotado ? h('span', { class: 'etiqueta error' }, 'Agotado')
      : necesita ? h('button', { class: 'btn chico sec', type: 'button', 'aria-label': 'Elegir ' + nombre(m), onClick: () => conOpciones(m) }, 'Elegir')
      : l ? h('div', { class: 'paso' }, h('button', { type: 'button', 'aria-label': 'Quitar uno', onClick: () => agregarSimple(m, -1) }, '−'), h('output', null, l.cantidad), h('button', { type: 'button', 'aria-label': 'Agregar uno', onClick: () => agregarSimple(m, 1) }, '+'))
      : h('button', { class: 'btn chico', type: 'button', 'aria-label': 'Agregar ' + nombre(m), onClick: () => agregarSimple(m, 1) }, 'Agregar');
    const cantidadOpc = carrito.filter((x) => x.producto === m.id && (x.opciones.length || x.nota)).reduce((s, x) => s + x.cantidad, 0);
    return h('div', { class: 'producto' + (m.agotado ? ' agotado' : ''), 'data-id': m.id }, h('span', { class: 'mono', 'aria-hidden': 'true' }, icono(/c[oó]ctel|trago|licor|vino|cerveza/i.test(m.categoria) ? 'copa' : /refri|gaseosa|agua|jugo|bebida|vitrina/i.test(m.categoria) ? 'botella' : /plato|comida|fuerte|entrada|postre|desayuno|cena|menú|menu/i.test(m.categoria) ? 'plato' : 'servicio')), h('div', { class: 'cuerpo' }, h('div', { class: 't' }, nombre(m)), h('div', { class: 's' }, m.descripcion ? m.descripcion + ' · ' : '', cantidadOpc ? h('b', null, cantidadOpc + ' en el pedido · ') : null, dinero(m.precio))), control);
  }
  function pintarLista() {
    const q = texto.trim().toLowerCase();
    const vis = items.filter((m) => (cat === 'Todo' || (cat === 'Frecuentes' ? topFrec.includes(m.id) : m.categoria === cat)) && (!q || (nombre(m) + ' ' + m.categoria).toLowerCase().includes(q)));
    if (!vis.length) { lista.replaceChildren(vacio('No encontramos eso', q ? 'Prueba con otra palabra o mira todas las categorías.' : 'Esta categoría no tiene productos.')); return; }
    const por = {}; vis.forEach((m) => { (por[m.categoria] = por[m.categoria] || []).push(m); });
    lista.replaceChildren(h('div', { class: 'lista' }, Object.keys(por).map((c) => [cat === 'Todo' ? h('div', { class: 'cat-titulo' }, c) : null, por[c].map(fila)])));
  }
  function pintarChips() { chips.replaceChildren(...cats.map((c) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(c === cat), onClick: () => { cat = c; pintarChips(); pintarLista(); } }, c))); }
  function pintarBarra() {
    llenar(barra, carrito.length ? h('div', { class: 'dentro' }, h('button', { class: 'btn sec', type: 'button', onClick: revisar }, cuantos() + (cuantos() === 1 ? ' ítem' : ' ítems') + ' · ' + dinero(totalCarrito())), h('button', { class: 'btn', type: 'button', onClick: (e) => enviar(e.currentTarget) }, 'Enviar pedido')) : null);
    barra.hidden = !carrito.length; barra.classList.remove('pop'); void barra.offsetWidth; barra.classList.add('pop'); pintarTicket();
  }
  const ticket = h('aside', { class: 'ticket', 'aria-label': 'Pedido actual' });
  function pintarTicket() {
    llenar(ticket, h('h2', null, 'Pedido de ' + ubic),
      carrito.length ? h('div', null, h('div', { class: 'ticket-lineas' }, carrito.map((l) => h('div', { class: 'ticket-linea' }, h('div', { class: 'cuerpo' }, h('div', { class: 't' }, l.nombre), l.opciones.length || l.nota ? h('div', { class: 's' }, [...l.opciones, l.nota].filter(Boolean).join(' · ')) : null),
          h('div', { class: 'paso' }, h('button', { type: 'button', 'aria-label': 'Quitar uno de ' + l.nombre, onClick: () => { l.cantidad -= 1; if (l.cantidad <= 0) carrito = carrito.filter((x) => x !== l); guardar(); pintarLista(); pintarBarra(); } }, '−'), h('output', null, l.cantidad), h('button', { type: 'button', 'aria-label': 'Agregar uno de ' + l.nombre, onClick: () => { l.cantidad = Math.min(50, l.cantidad + 1); guardar(); pintarLista(); pintarBarra(); } }, '+')),
          h('b', { class: 'precio' }, dinero(l.precio * l.cantidad))))),
        h('div', { class: 'total-grande' }, h('span', null, 'Total'), h('b', null, dinero(totalCarrito()))),
        h('label', { class: 'fila', style: 'padding-left:0' }, h('span', { class: 'cuerpo' }, h('span', { class: 't' }, 'Urgente'), h('span', { class: 's' }, 'Cocina lo verá marcado')), h('button', { class: 'interruptor', type: 'button', role: 'switch', 'aria-checked': String(urgente), 'aria-label': 'Pedido urgente', onClick: (e) => { urgente = !urgente; e.currentTarget.setAttribute('aria-checked', String(urgente)); } })),
        h('div', { class: 'campo' }, h('label', { for: 'nt' }, 'Nota para la comanda'), h('input', { class: 'entrada', id: 'nt', maxlength: '80', value: nota, onInput: (e) => { nota = e.target.value.trim(); } })),
        h('button', { class: 'btn bloque', style: 'margin-top:12px', type: 'button', onClick: (e) => enviar(e.currentTarget) }, 'Enviar pedido'))
        : h('p', { class: 'm' }, 'Agrega productos y aparecerán aquí.'));
  }
  function revisar() {
    hoja({ titulo: 'Pedido de ' + ubic, cuerpo: (cerrar) => {
      const cont = h('div'); const pintar = () => {
        cont.replaceChildren(h('div', { class: 'lista' }, carrito.map((l) => h('div', { class: 'fila' }, h('div', { class: 'cuerpo' }, h('div', { class: 't' }, l.cantidad + '× ' + l.nombre), l.opciones.length || l.nota ? h('div', { class: 's' }, [...l.opciones, l.nota].filter(Boolean).join(' · ')) : null),
          h('span', { class: 'precio' }, dinero(l.precio * l.cantidad)), h('button', { class: 'btn peligro chico', type: 'button', 'aria-label': 'Quitar ' + l.nombre, onClick: () => { carrito = carrito.filter((x) => x !== l); guardar(); if (!carrito.length) { cerrar(); } else pintar(); pintarLista(); pintarBarra(); } }, 'Quitar')))),
          h('div', { class: 'total-grande' }, h('span', null, 'Total del pedido'), h('b', null, dinero(totalCarrito()))),
          h('label', { class: 'fila', style: 'padding-left:0' }, h('span', { class: 'cuerpo' }, h('span', { class: 't' }, 'Urgente'), h('span', { class: 's' }, 'Cocina lo verá marcado')), h('button', { class: 'interruptor', type: 'button', role: 'switch', 'aria-checked': String(urgente), 'aria-label': 'Pedido urgente', onClick: (e) => { urgente = !urgente; e.currentTarget.setAttribute('aria-checked', String(urgente)); } })),
          h('div', { class: 'campo' }, h('label', { for: 'nc' }, 'Nota para toda la comanda (opcional)'), h('input', { class: 'entrada', id: 'nc', maxlength: '80', value: nota, onInput: (e) => { nota = e.target.value.trim(); } })));
      }; pintar(); return cont;
    }, pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => enviar(e.currentTarget, c) }, 'Enviar pedido'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Seguir agregando')] });
  }
  async function enviar(btn, cerrar) {
    if (!carrito.length) return;
    await conBoton(btn, async () => {
      try {
        const cta = await rpc('cuenta_de_ubicacion', { p_nombre: ubic });
        const r = await rpc('item_agregar', { p: { cuenta: cta.ID_Cuenta, ubicacion: ubic, prioridad: urgente ? 'Urgente' : 'Normal', notaComanda: nota, items: carrito.map((l) => ({ producto: l.producto, cantidad: l.cantidad, opciones: l.opciones, nota: l.nota })) } });
        carrito.forEach((l) => { frec[l.producto] = (frec[l.producto] || 0) + l.cantidad; }); try { localStorage.setItem('vf2_frecuentes', JSON.stringify(frec)); } catch (e) { /* ignorar */ } carrito = []; guardar(); if (cerrar) cerrar(); exito('Enviado a ' + (r.comandas.length > 1 ? 'cocina y barra' : 'preparación')); ctx.refrescarResumen(); ctx.ir('/cuenta/' + cta.ID_Cuenta);
      } catch (e) {
        if (e.codigo === 'AGOTADO' || e.codigo === 'SIN_STOCK') { try { items = await menu(true); } catch (x) { /* ignorar */ } pintarLista(); }
        toast(e.message, 'error');
      }
    });
  }

  const raiz = h('main', { class: 'pagina ancha pos con-barra' },
    h('div', { class: 'pos-menu' }, h('header', { class: 'cab' }, h('a', { class: 'icono-btn volver', href: '#/pedido', 'aria-label': 'Cambiar de lugar' }, icono('atras')), h('h1', null, ubic)),
    h('div', { class: 'busca' }, icono('buscar'), buscador), h('div', { style: 'margin:10px 0 12px' }, chips), lista), ticket, barra);
  pintarChips(); pintarLista(); pintarBarra();
  return raiz;
}
