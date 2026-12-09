/* Página pública del cliente (QR de mesa o alpina): ver la carta y llamar al mesero; en alpinas, además, pedir dentro del horario. Sin sesión.
   El pedido no entra directo: el mesero lo confirma. Aquí solo se puede pedir para ese lugar. */
import { h, llenar, hoja, dinero, conBoton, cargando, glifoVF } from '../ui.js';
import { rpcPublico } from '../api.js';

export default async function qr(ctx, token) {
  const raiz = h('div', { class: 'qr-pagina' });
  let lugar = null, activa = null; const carrito = []; // [{producto, cantidad, opciones, nota}]
  const total = () => carrito.reduce((s, l) => s + l.cantidad * l.precio, 0), cuantos = () => carrito.reduce((s, l) => s + l.cantidad, 0);
  const barra = h('button', { class: 'qr-barra', type: 'button', hidden: true, onClick: () => revisar() });
  const lista = h('div', { class: 'qr-lista' }), chips = h('div', { class: 'qr-cats', role: 'tablist', 'aria-label': 'Categorías' });
  const nombreProd = (m) => m.producto + (m.variante ? ' · ' + m.variante : '');

  function agregar(m, extra) {
    const clave = m.id + '|' + JSON.stringify(extra.opciones || []) + '|' + (extra.nota || ''), ya = carrito.find((l) => l.clave === clave);
    if (ya) ya.cantidad += 1; else carrito.push({ clave, producto: m.id, nombre: nombreProd(m), precio: m.precio, cantidad: 1, opciones: extra.opciones || [], nota: extra.nota || '' });
    pintarBarra();
  }
  function elegir(m) {
    if (!m.opciones && !(m.notas && m.notas.length)) { agregar(m, {}); return; }
    const sel = new Set(), notas = new Set(); const err = h('p', { class: 'err', role: 'alert' }), zonaO = h('div', { class: 'chips' }), zonaN = h('div', { class: 'chips' });
    const pintar = () => { if (m.opciones) zonaO.replaceChildren(...m.opciones.opciones.map((o) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(sel.has(o)), onClick: () => { if (sel.has(o)) sel.delete(o); else if (sel.size < m.opciones.max) sel.add(o); else err.textContent = 'Puedes elegir hasta ' + m.opciones.max + '.'; pintar(); } }, o)));
      zonaN.replaceChildren(...(m.notas || []).map((o) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(notas.has(o)), onClick: () => { notas.has(o) ? notas.delete(o) : notas.add(o); pintar(); } }, o))); };
    pintar();
    hoja({ titulo: nombreProd(m), cuerpo: [m.descripcion ? h('p', { class: 'm' }, m.descripcion) : null, m.opciones ? h('div', { class: 'campo' }, h('span', { class: 'etq' }, m.opciones.titulo + ' (hasta ' + m.opciones.max + ')'), zonaO) : null, (m.notas || []).length ? h('div', { class: 'campo' }, h('span', { class: 'etq' }, 'Algo especial'), zonaN) : null, err],
      pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: () => { agregar(m, { opciones: [...sel, ...notas].filter((x) => sel.has(x)), nota: [...notas].join(', ') }); c(); } }, 'Agregar · ' + dinero(m.precio))] });
  }
  function pintarBarra() { const n = cuantos(); barra.hidden = n === 0; barra.replaceChildren(h('span', null, 'Ver pedido · ' + n + (n === 1 ? ' producto' : ' productos')), h('b', null, dinero(total()))); }
  function revisar() {
    const nombre = h('input', { class: 'entrada', id: 'qr-n', autocomplete: 'given-name', maxlength: '40' }), nota = h('input', { class: 'entrada', id: 'qr-nota', autocomplete: 'off', maxlength: '80' }), err = h('p', { class: 'err', role: 'alert' }), cuerpo = h('div');
    const pintar = () => llenar(cuerpo, h('div', { class: 'lista' }, carrito.map((l) => h('div', { class: 'fila' }, h('div', { class: 'cuerpo' }, h('b', null, l.nombre), (l.opciones.length || l.nota) ? h('span', { class: 'm' }, [...l.opciones, l.nota].filter(Boolean).join(' · ')) : null, h('span', { class: 'm' }, dinero(l.precio) + ' c/u')),
      h('div', { class: 'ct-den mb-den' }, h('button', { type: 'button', class: 'ct-mas', 'aria-label': 'Quitar uno de ' + l.nombre, onClick: () => { l.cantidad -= 1; if (l.cantidad <= 0) carrito.splice(carrito.indexOf(l), 1); pintarBarra(); if (!carrito.length) { cerrar(); } else pintar(); } }, '−'), h('b', { class: 'ct-n' }, String(l.cantidad)), h('button', { type: 'button', class: 'ct-mas', 'aria-label': 'Sumar uno de ' + l.nombre, onClick: () => { if (l.cantidad < 10) l.cantidad += 1; pintarBarra(); pintar(); } }, '+'))))),
      h('p', { class: 'mb-resumen' }, h('b', null, 'Total ' + dinero(total())), h('span', { class: 'm' }, ' · el mesero confirma el pedido y lo cobra en tu cuenta.')));
    let cerrar = () => {};
    pintar();
    const hj = hoja({ titulo: 'Tu pedido', cuerpo: [cuerpo, h('div', { class: 'campo' }, h('label', { for: 'qr-n' }, 'Tu nombre (opcional)'), nombre), h('div', { class: 'campo' }, h('label', { for: 'qr-nota' }, 'Nota para el pedido (opcional)'), nota, err)],
      pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => {
        try { await rpcPublico('qr_pedir', { p: { token, nombre: nombre.value, nota: nota.value, items: carrito.map((l) => ({ producto: l.producto, cantidad: l.cantidad, opciones: l.opciones, nota: l.nota })) } }); carrito.length = 0; pintarBarra(); c(); enviado(); } catch (x) { err.textContent = x.message; }
      }) }, 'Enviar pedido'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Seguir viendo la carta')] }); cerrar = hj.cerrar;
  }
  function enviado() {
    hoja({ titulo: '¡Pedido enviado!', cuerpo: [h('p', null, 'Ya le avisamos al equipo. Lo confirman y te lo llevan a ' + lugar.nombre + '.')], pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: () => c() }, 'Listo')] });
  }
  async function llamar(motivo) {
    try { await rpcPublico('qr_llamar', { p: { token, motivo } }); hoja({ titulo: motivo === 'Cuenta' ? 'Pedimos tu cuenta' : 'Ya avisamos al mesero', cuerpo: [h('p', null, 'Enseguida te atienden en ' + lugar.nombre + '.')], pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: () => c() }, 'Listo')] }); }
    catch (x) { hoja({ titulo: 'Un momento', cuerpo: [h('p', null, x.message)], pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: () => c() }, 'Entendido')] }); }
  }
  function pintarMenu() {
    const cats = [...new Set(lugar.menu.map((m) => m.categoria))]; if (!activa || !cats.includes(activa)) activa = cats[0];
    chips.replaceChildren(...cats.map((c) => h('button', { type: 'button', role: 'tab', class: 'qr-cat', 'aria-selected': String(c === activa), onClick: () => { activa = c; pintarMenu(); } }, c)));
    llenar(lista, lugar.menu.filter((m) => m.categoria === activa).map((m) => h('div', { class: 'qr-prod' }, h('div', { class: 'cuerpo' }, h('b', null, nombreProd(m)), m.descripcion ? h('span', { class: 'm' }, m.descripcion) : null, h('span', { class: 'qr-precio' }, dinero(m.precio))),
      lugar.puede_pedir ? h('button', { class: 'btn chico', type: 'button', 'aria-label': 'Agregar ' + nombreProd(m), onClick: () => elegir(m) }, 'Agregar') : null)));
  }
  llenar(raiz, h('div', { class: 'qr-carga' }, cargando(3)));
  try {
    lugar = await rpcPublico('qr_contexto', { p_token: token });
    llenar(raiz, h('header', { class: 'qr-cab' }, h('span', { class: 'qr-marca' }, glifoVF(), h('span', null, 'Villa Franca del Castillo')), h('h1', null, lugar.nombre), h('p', { class: 'm' }, lugar.tipo === 'Mesa' ? 'Mira nuestra carta. Cuando estés listo, llama al mesero y él toma tu pedido.' : lugar.puede_pedir ? 'Pide desde tu alpina. El equipo lo confirma y te lo lleva.' : 'Pedidos desde la alpina de ' + lugar.pedidos_abre + ' a ' + lugar.pedidos_cierra + '. Ahora estamos fuera de ese horario; vuelve a pedir desde las ' + lugar.pedidos_abre + '. Mientras, puedes mirar la carta o llamar al equipo.')),
      h('div', { class: 'qr-llamar' }, h('button', { class: 'btn sec chico', type: 'button', onClick: () => llamar('Mesero') }, 'Llamar al mesero'), h('button', { class: 'btn sec chico', type: 'button', onClick: () => llamar('Cuenta') }, 'Pedir la cuenta')),
      chips, lista, barra);
    pintarMenu();
  } catch (x) { llenar(raiz, h('div', { class: 'qr-error' }, h('h1', null, x.codigo === 'QR_INACTIVO' ? 'Aún no disponible' : 'Este código no funciona'), h('p', null, x.message), h('p', { class: 'm' }, 'Pide ayuda a nuestro equipo y con gusto te atendemos.'))); }
  return raiz;
}
