/* Operación · Emergencias — Teléfonos para llamar con un toque, qué hacer paso a paso en cada situación y el registro de incidentes. Visible para todo el equipo. */
import { h, llenar, hoja, toast, conBoton, vacio, cargando, errorCaja, segmentos, hace } from '../ui.js';
import { rpc } from '../api.js';

const TIPOS = ['Accidente', 'Incendio', 'Alergia o intoxicación', 'Corte de luz', 'Corte de agua', 'Clima', 'Robo o intruso', 'Otro'], GRAV = { Grave: 'mal', Moderado: 'aviso', Leve: '' };
export default async function emergencias(ctx) {
  const zona = h('div'), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Emergencias')), zona);
  let d = null;
  const tel = (t) => String(t).replace(/[^0-9+]/g, '');

  function editarContacto(c) {
    const t = h('input', { class: 'entrada', id: 'ct-t', inputmode: 'tel', value: c.telefono || '', maxlength: '20' }), nt = h('input', { class: 'entrada', id: 'ct-n', value: c.notas && c.notas !== 'POR DEFINIR' ? c.notas : '', maxlength: '120' }), v = h('input', { type: 'checkbox', id: 'ct-v', checked: c.verificado }), err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo: c.nombre, cuerpo: [h('div', { class: 'campo' }, h('label', { for: 'ct-t' }, 'Teléfono'), t), h('div', { class: 'campo' }, h('label', { for: 'ct-n' }, 'Notas'), nt), h('label', { class: 'check', for: 'ct-v' }, v, ' Ya llamé y confirmé que el número funciona'), err],
      pie: (x) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('contacto_guardar', { p: { id: c.id, telefono: t.value, notas: nt.value, verificado: v.checked } }); x(); toast('Guardado', 'ok'); cargar(); } catch (z) { err.textContent = z.message; } }) }, 'Guardar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => x() }, 'Cancelar')] });
  }
  function editarPaso(p) {
    const i = h('textarea', { class: 'entrada', id: 'pp-i', rows: '3', maxlength: '200' }, p.instruccion), err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo: p.tipo + ' · paso ' + p.paso, cuerpo: [h('div', { class: 'campo' }, h('label', { for: 'pp-i' }, 'Instrucción'), i, err)], pie: (x) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('protocolo_guardar', { p: { id: p.id, instruccion: i.value } }); x(); cargar(); } catch (z) { err.textContent = z.message; } }) }, 'Guardar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => x() }, 'Cancelar')] });
  }
  async function aprobar(tipo, ok) { try { await rpc('protocolo_guardar', { p: { aprobar_tipo: tipo, aprobado: ok } }); toast(ok ? 'Protocolo aprobado' : 'Vuelve a borrador', 'ok'); cargar(); } catch (x) { toast(x.message, 'error'); } }
  function incidente() {
    let tipo = TIPOS[0], grav = 'Leve'; const err = h('p', { class: 'err', role: 'alert' }), des = h('textarea', { class: 'entrada', id: 'ic-d', rows: '3', maxlength: '500' }), ub = h('input', { class: 'entrada', id: 'ic-u', maxlength: '60' }), pe = h('input', { class: 'entrada', id: 'ic-p', maxlength: '200' }), ac = h('input', { class: 'entrada', id: 'ic-a', maxlength: '300' }), av = h('input', { class: 'entrada', id: 'ic-v', maxlength: '200' });
    hoja({ titulo: 'Registrar incidente', cuerpo: [h('div', { class: 'campo' }, h('label', { for: 'ic-t' }, 'Qué tipo es'), h('select', { class: 'entrada', id: 'ic-t', onChange: (e) => { tipo = e.target.value; } }, TIPOS.map((t) => h('option', { value: t }, t)))),
      h('div', { class: 'campo' }, h('span', { class: 'etq' }, 'Gravedad'), segmentos({ opciones: ['Leve', 'Moderado', 'Grave'].map((x) => ({ valor: x, texto: x })), valor: grav, etiqueta: 'Gravedad', alCambiar: async (v) => { grav = v; } })), h('div', { class: 'campo' }, h('label', { for: 'ic-d' }, 'Qué pasó'), des),
      h('div', { class: 'campo' }, h('label', { for: 'ic-u' }, 'Dónde'), ub), h('div', { class: 'campo' }, h('label', { for: 'ic-p' }, 'Personas involucradas'), pe), h('div', { class: 'campo' }, h('label', { for: 'ic-a' }, 'Qué se hizo'), ac), h('div', { class: 'campo' }, h('label', { for: 'ic-v' }, 'A quién se avisó'), av, err)],
    pie: (x) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('incidente_registrar', { p: { tipo, gravedad: grav, descripcion: des.value, ubicacion: ub.value, personas: pe.value, accion: ac.value, avisados: av.value } }); x(); toast('Incidente registrado', 'ok'); cargar(); } catch (z) { err.textContent = z.message; } }) }, 'Registrar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => x() }, 'Cancelar')] });
  }
  function detalleInc(i) {
    const seg = h('input', { class: 'entrada', id: 'is-s', value: i.seguimiento || '', maxlength: '300' }), err = h('p', { class: 'err', role: 'alert' });
    const guardar = (estado) => (e) => conBoton(e.currentTarget, async () => { try { await rpc('incidente_actualizar', { p: { id: i.id, estado, seguimiento: seg.value } }); document.querySelector('dialog[open] .icono-btn')?.click(); cargar(); } catch (z) { err.textContent = z.message; } });
    hoja({ titulo: i.tipo + ' · ' + i.gravedad, cuerpo: [h('p', null, i.descripcion), h('p', { class: 'm' }, [i.ubicacion, i.personas ? 'Personas: ' + i.personas : null, i.accion ? 'Se hizo: ' + i.accion : null, i.avisados ? 'Avisados: ' + i.avisados : null, (i.por || '') + ' ' + hace(i.creado)].filter(Boolean).join(' · ')), h('div', { class: 'campo' }, h('label', { for: 'is-s' }, 'Seguimiento'), seg, err)],
      pie: (c) => [i.estado === 'Abierto' ? h('button', { class: 'btn bloque', type: 'button', onClick: guardar('Cerrado') }, 'Cerrar incidente') : h('button', { class: 'btn bloque sec', type: 'button', onClick: guardar('Abierto') }, 'Reabrir'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: guardar(i.estado) }, 'Guardar seguimiento')] });
  }
  function pintar() {
    const tipos = [...new Set(d.protocolos.map((p) => p.tipo))], borr = d.protocolos.some((p) => p.estado === 'Borrador');
    const filaC = (c) => h('div', { class: 'fila fijo' }, h('div', { class: 'cuerpo' }, h('b', null, c.nombre), h('span', { class: 'm' }, c.telefono ? c.telefono + (c.verificado ? '' : ' · sin verificar') : 'Falta el número'), c.notas && c.notas !== 'POR DEFINIR' && c.notas !== 'Confirmar' ? h('span', { class: 'xs' }, c.notas) : null),
      h('div', { class: 'fijo-acc' }, c.telefono ? h('a', { class: 'btn chico' + (c.nombre === 'ECU 911' ? '' : ' sec'), href: 'tel:' + tel(c.telefono) }, 'Llamar') : null, d.puede_editar ? h('button', { class: 'btn chico fantasma', type: 'button', onClick: () => editarContacto(c) }, c.telefono ? 'Editar' : 'Agregar número') : null));
    llenar(zona, h('div', { class: 'd-cuerpo' },
      h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Llamar'), h('div', { class: 'lista' }, d.contactos.map(filaC))),
      h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, 'Qué hacer'), borr ? h('p', { class: 'm' }, 'Estos pasos son un borrador: ' + (d.puede_editar ? 'revísalos, ajústalos y apruébalos.' : 'el administrador aún debe aprobarlos.')) : null,
        tipos.map((t) => { const pasos = d.protocolos.filter((p) => p.tipo === t), ap = pasos.every((p) => p.estado === 'Aprobado'); return h('details', { class: 'acordeon' }, h('summary', null, h('b', null, t), h('span', { class: 'sello ' + (ap ? 'ok' : 'aviso') }, ap ? 'Aprobado' : 'Borrador')),
          h('ol', { class: 'pasos' }, pasos.map((p) => h('li', null, d.puede_editar ? h('button', { class: 'paso-edit', type: 'button', onClick: () => editarPaso(p) }, p.instruccion) : p.instruccion))), d.puede_editar ? h('button', { class: 'btn chico ' + (ap ? 'fantasma' : ''), type: 'button', onClick: () => aprobar(t, !ap) }, ap ? 'Volver a borrador' : 'Aprobar protocolo') : null); })),
      d.puede_incidentes ? h('section', { class: 'grupo-d' }, h('div', { class: 'divisor' }, h('h2', null, 'Incidentes'), h('button', { class: 'btn chico', type: 'button', onClick: incidente }, 'Registrar')),
        d.incidentes.length ? h('div', { class: 'lista' }, d.incidentes.map((i) => h('button', { class: 'fila fila-enlace' + (i.estado === 'Cerrado' ? ' anulado' : ''), type: 'button', onClick: () => detalleInc(i) }, h('div', { class: 'cuerpo' }, h('b', null, i.tipo + (i.ubicacion ? ' · ' + i.ubicacion : '')), h('span', { class: 'm' }, i.descripcion), h('span', { class: 'xs' }, hace(i.creado))), h('span', { class: 'sello ' + GRAV[i.gravedad] }, i.estado === 'Cerrado' ? 'Cerrado' : i.gravedad)))) : h('p', { class: 'm' }, 'Sin incidentes registrados.')) : null));
  }
  async function cargar() { try { d = await rpc('emergencias_info'); pintar(); } catch (e) { llenar(zona, errorCaja(e, cargar)); } }
  llenar(zona, cargando(3)); await cargar();
  return raiz;
}
