/* Más · Códigos QR — Un código por mesa y alpina para imprimir. El cliente lo escanea y pide desde su celular. */
import { h, llenar, toast, confirmar, cargando, errorCaja } from '../ui.js';
import { rpc } from '../api.js';
import qrcode from '../vendor/qrcode.mjs';

const urlDe = (t) => location.origin + location.pathname.replace(/index\.html$/, '') + '#/q/' + t;
function svg(url) { const q = qrcode(0, 'M'); q.addData(url); q.make(); const t = document.createElement('template'); t.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); return t.content.firstChild; }

export default async function codigos(ctx) {
  const zona = h('div'), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Códigos QR'), h('button', { class: 'btn chico', type: 'button', onClick: () => window.print() }, 'Imprimir todos')),
    h('p', { class: 'm' }, 'Pega cada código en su mesa o alpina. En la mesa, el cliente ve la carta y llama al mesero, que toma el pedido. En la alpina, el cliente pide desde su celular (de 7:30 a 20:30) y el equipo confirma. Si un código se difunde por error, cámbialo y el anterior deja de funcionar.'), zona);
  async function cargar() {
    try {
      const d = await rpc('qr_lugares'), cf = await rpc('config_mensajes').catch(() => ({})), enlace = (cf.Enlace_Resenas_Google || '').trim();
      const resenas = h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Reseñas'),
        enlace ? h('div', { class: 'qr-rejilla' }, h('figure', { class: 'qr-ficha' }, h('div', { class: 'qr-img' }, svg(enlace)), h('figcaption', null, h('b', null, 'Reseña en Google'), h('span', { class: 'm' }, 'Para la tarjeta de la alpina, la cuenta de la mesa o el pasadía. Abre directo la página de opiniones.'))))
          : h('p', { class: 'aviso-fila' }, 'Falta el enlace de reseñas de Google. Agrégalo en Más → Ajustes del negocio y aquí aparecerá el código.'));
      llenar(zona, ['Mesa', 'Alpina'].map((tipo) => h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, tipo === 'Mesa' ? 'Mesas' : 'Alpinas'),
        h('div', { class: 'qr-rejilla' }, d.filter((x) => x.tipo === tipo).map((x) => h('figure', { class: 'qr-ficha' }, h('div', { class: 'qr-img' }, svg(urlDe(x.token))), h('figcaption', null, h('b', null, x.nombre), h('span', { class: 'm' }, x.tipo === 'Mesa' ? 'Escanea para ver la carta' : 'Escanea para pedir'),
          h('button', { class: 'btn chico fantasma no-imprimir', type: 'button', onClick: async () => { if (!(await confirmar({ titulo: 'Cambiar el código de ' + x.nombre, texto: 'El código impreso actual dejará de funcionar. Tendrás que imprimir y pegar el nuevo.', ok: 'Cambiar código', peligro: true }))) return; try { await rpc('qr_regenerar', { p_tipo: x.tipo, p_id: x.id }); toast('Código nuevo listo', 'ok'); cargar(); } catch (e) { toast(e.message, 'error'); } } }, 'Cambiar código'))))))), resenas);
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }
  llenar(zona, cargando(2)); await cargar();
  return raiz;
}
