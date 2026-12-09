/* Más · Ajustes del negocio — Valores que antes se tocaban en la hoja: horarios, precios, anticipo, IVA, textos para clientes.
   Agrupados por tema; cada fila se edita en una hoja y se guarda al instante. */
import { h, llenar, hoja, toast, conBoton, cargando, errorCaja } from '../ui.js';
import { rpc } from '../api.js';

const GRUPOS = [
  ['Negocio y mensajes', ['Nombre_Negocio', 'Ubicacion_Texto', 'Enlace_Resenas_Google']],
  ['Estadía', ['Check_In_Hora', 'Check_Out_Hora', 'Anticipo_Pct', 'Anticipo_Reembolsable', 'Anticipo_Reprogramable', 'Descuento_Entre_Semana_Pct', 'Noches_Con_Descuento', 'Descuento_Aplica_A', 'Edad_Bebe_Max', 'Edad_Nino_Max']],
  ['Paquete', ['Kit_Vino_Por_Estadia', 'Kit_Agua_Por_Estadia', 'Tabla_Piqueo_Noches', 'Horas_Desayuno', 'Horas_Cena']],
  ['Piscina y mesas', ['Piscina_Precio_Adulto', 'Piscina_Precio_Nino', 'Piscina_Huesped_Gratis', 'Mesa_Duracion_Min']],
  ['Cobros e impuestos', ['Precios_Incluyen_IVA', 'IVA_Pct', 'Metodos_De_Pago', 'Verificacion_Doble_Pagos']],
  ['Check-in', ['Checkin_Exige_Telefono', 'Checkin_Documentos', 'Documento_Edad_Minima', 'Checkin_Exige_Consentimiento']],
  ['Cocina y pedidos por QR', ['Cocina_Min_Atencion', 'Cocina_Min_Urgente', 'Pedidos_Hora_Abre', 'Pedidos_Hora_Cierra']]
];
const SINO = new Set(['Anticipo_Reembolsable', 'Anticipo_Reprogramable', 'Piscina_Huesped_Gratis', 'Precios_Incluyen_IVA', 'Verificacion_Doble_Pagos', 'Checkin_Exige_Telefono', 'Checkin_Exige_Consentimiento']);
const NOMBRE = (c) => c.replace(/_/g, ' ').replace(/\bPct\b/, '(%)').replace(/\bMin\b/, '(min)').replace(/^./, (x) => x.toUpperCase());

export default async function ajustes(ctx) {
  const zona = h('div'), raiz = h('main', { class: 'pagina' }, h('header', { class: 'cab' }, h('h1', null, 'Ajustes del negocio')), h('p', { class: 'm' }, 'Los cambios se aplican al instante en toda la app.'), zona);
  let datos = {};
  function editar(a) {
    const sino = SINO.has(a.clave), campo = sino ? h('select', { class: 'entrada', id: 'aj-v' }, ['Sí', 'No'].map((o) => h('option', { value: o, selected: a.valor === o }, o))) : h('input', { class: 'entrada', id: 'aj-v', value: a.valor || '', autocomplete: 'off' }), err = h('p', { class: 'err', role: 'alert' });
    hoja({ titulo: NOMBRE(a.clave), cuerpo: [a.descripcion ? h('p', { class: 'm' }, a.descripcion) : null, h('div', { class: 'campo' }, h('label', { for: 'aj-v' }, 'Valor'), campo), err],
      pie: (c) => [h('button', { class: 'btn bloque', type: 'button', onClick: (e) => conBoton(e.currentTarget, async () => { try { await rpc('ajuste_guardar', { p: { clave: a.clave, valor: campo.value } }); c(); toast('Guardado', 'ok'); await cargar(); } catch (x) { err.textContent = x.message; } }) }, 'Guardar'), h('button', { class: 'btn bloque fantasma', type: 'button', onClick: () => c() }, 'Cancelar')] });
  }
  async function cargar() {
    try {
      const l = await rpc('ajustes_listar'); datos = Object.fromEntries(l.map((x) => [x.clave, x]));
      const usados = new Set(GRUPOS.flatMap((g) => g[1])), otros = l.filter((x) => !usados.has(x.clave)).map((x) => x.clave);
      llenar(zona, [...GRUPOS, ...(otros.length ? [['Otros', otros]] : [])].map(([t, cs]) => h('section', { class: 'grupo-d' }, h('h2', { class: 'titulo-seccion' }, t), h('div', { class: 'lista' }, cs.filter((c) => datos[c]).map((c) => { const a = datos[c];
        return h('button', { class: 'fila fila-enlace', type: 'button', onClick: () => editar(a) }, h('div', { class: 'cuerpo' }, h('b', null, NOMBRE(c)), h('span', { class: 'm' }, a.valor ? String(a.valor).slice(0, 70) : 'Sin definir')), a.valor ? null : h('span', { class: 'etq' }, 'Falta')); })))));
    } catch (e) { llenar(zona, errorCaja(e, cargar)); }
  }
  llenar(zona, cargando(4)); await cargar();
  return raiz;
}
