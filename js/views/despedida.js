/* Despedida — Al hacer check-out se ofrece, con un toque, el mensaje de gracias por WhatsApp con el resumen de la estadía y el enlace de reseñas.
   WhatsApp no deja enviar solo desde una app web: aquí queda todo listo y la persona solo pulsa "Enviar". */
import { h, hoja, dinero, toast } from '../ui.js';
import { rpc } from '../api.js';
import { tel593, fechaCorta, armar } from './clientes.js';

export async function despedida(r) {
  const c = r && r.cliente; if (!c || !tel593(c.telefono)) return;
  let cfg = {}, plantillas = []; try { [cfg, plantillas] = await Promise.all([rpc('config_mensajes'), rpc('plantilla_lista')]); } catch (e) { return; }
  const pl = plantillas.find((x) => x.activa && x.nombre === 'Gracias por tu visita') || plantillas.find((x) => x.activa && x.momento === 'Después');
  const enlace = (cfg.Enlace_Resenas_Google || '').trim(), base0 = pl ? armar(pl.texto, { nombre: String(c.nombre || '').split(' ')[0], enlace_resenas: cfg.Enlace_Resenas_Google || '' }).texto : 'Gracias por visitarnos, ' + String(c.nombre || '').split(' ')[0] + '.', base = base0.replace('{enlace_resenas}', '').replace(/\s+$/, '');
  const n = Number(c.noches || 0), resumen = '\n\nResumen de tu estadía: ' + (n ? n + (n === 1 ? ' noche' : ' noches') + ' · ' : '') + fechaCorta(c.llegada) + ' al ' + fechaCorta(c.salida) + (Number(c.total) > 0 ? ' · Consumo en cuenta: ' + dinero(Number(c.total)) : '') + '.';
  const area = h('textarea', { class: 'entrada', id: 'dp-t', rows: '8' }); area.value = base + (enlace ? ' ' + enlace : '') + resumen;
  hoja({ titulo: 'Despedir a ' + String(c.nombre || '').split(' ')[0], cuerpo: [h('p', { class: 'm' }, 'Mensaje de gracias con el resumen. Revísalo y envía.'), enlace ? null : h('p', { class: 'aviso-fila' }, 'Falta el enlace de reseñas: agrégalo en Más → Ajustes del negocio y saldrá en este mensaje.'), h('div', { class: 'campo' }, h('label', { for: 'dp-t' }, 'Mensaje'), area)],
    pie: (cer) => [h('button', { class: 'btn bloque', type: 'button', onClick: () => { window.open('https://wa.me/' + tel593(c.telefono) + '?text=' + encodeURIComponent(area.value), '_blank', 'noopener'); rpc('mensaje_registrar', { p: { cliente: c.nombre, plantilla: 'Despedida', texto: area.value } }).catch(() => {}); cer(); } }, 'Abrir WhatsApp'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => cer() }, 'Ahora no')] });
}
