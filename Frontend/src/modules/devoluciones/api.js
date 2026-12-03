import { apiFetch } from '../../api/client.js'

const BASE = import.meta.env.VITE_DEVOLUCIONES_API_BASE_URL || 'http://localhost:4008'

// GET ?q=... devuelve {ok:true,data:{criterio,comprobante}} o {criterio,compras}.
export async function buscarComprobantes(consulta) {
  return apiFetch(`/api/devoluciones/comprobantes?q=${encodeURIComponent(consulta.trim())}`, {}, BASE)
}

// GET /:numero devuelve {ok:true,data:comprobante}.
export async function obtenerComprobante(numero) {
  return apiFetch(`/api/devoluciones/comprobantes/${encodeURIComponent(numero)}`, {}, BASE)
}

// ---------- Registro y seguimiento (TDSI-69 a TDSI-82) ----------
const FACTURACION = import.meta.env.VITE_FACTURACION_API_BASE_URL ?? ''
const json = (cuerpo) => ({ method: 'POST', body: JSON.stringify(cuerpo) })
const consulta = (filtros = {}) => {
  const params = new URLSearchParams()
  for (const [clave, valor] of Object.entries(filtros)) if (valor !== undefined && valor !== null && valor !== '') params.set(clave, valor)
  const texto = params.toString()
  return texto ? `?${texto}` : ''
}
const codigoUrl = (codigo) => encodeURIComponent(codigo)

// [{ id, nombre }]
export const listarMotivos = () => apiFetch('/api/devoluciones/motivos', {}, BASE)
// { limite }: monto a partir del cual la devolución pide PIN del Supervisor
export const obtenerLimiteAutorizacion = () => apiFetch('/api/devoluciones/configuracion/limite-autorizacion', {}, BASE)

// Cuerpo: { factura_numero, items[{item_id, cantidad, condicion}], motivo_id, observaciones,
// opcion_reembolso, creado_por, autorizacion?{supervisor_id, pin} }. 403 si pide autorización.
export const registrarDevolucion = (cuerpo) => apiFetch('/api/devoluciones', json(cuerpo), BASE)

// filtros: { codigo, estado, desde, hasta } -> [{ codigo, factura_numero, cliente_nit, fecha, tipo, estado, monto_total, motivo, motivo_rechazo, inventario }]
export const listarDevoluciones = (filtros) => apiFetch(`/api/devoluciones${consulta(filtros)}`, {}, BASE)
export const obtenerDevolucion = (codigo) => apiFetch(`/api/devoluciones/${codigoUrl(codigo)}`, {}, BASE)
export const obtenerHistorial = (codigo) => apiFetch(`/api/devoluciones/${codigoUrl(codigo)}/historial`, {}, BASE)

export const rechazarDevolucion = (codigo, motivo, usuario) =>
  apiFetch(`/api/devoluciones/${codigoUrl(codigo)}/rechazo`, json({ motivo, usuario }), BASE)
export const emitirNotaCredito = (codigo, usuario) =>
  apiFetch(`/api/devoluciones/${codigoUrl(codigo)}/nota-credito`, json({ usuario }), BASE)
export const procesarDevolucion = (codigo, usuario) =>
  apiFetch(`/api/devoluciones/${codigoUrl(codigo)}/procesar`, json({ usuario }), BASE)
export const reenviarInventario = (codigo) =>
  apiFetch(`/api/devoluciones/${codigoUrl(codigo)}/inventario/reenviar`, json({}), BASE)
// TDSI-72/74/75: vale, reversión o efectivo según la opción elegida (lo ejecuta gestion_pagos)
export const generarReembolso = (codigo, usuario) =>
  apiFetch(`/api/devoluciones/${codigoUrl(codigo)}/reembolso`, json({ usuario }), BASE)
// TDSI-79: correo con el comprobante del reembolso y la nota de crédito
export const enviarComprobante = (codigo, email, usuario) =>
  apiFetch(`/api/devoluciones/${codigoUrl(codigo)}/comprobante`, json({ email, usuario }), BASE)

// Nota de crédito en Facturación (estado contable y PDF)
export const obtenerNotaCredito = (numero) => apiFetch(`/api/notas-credito/${encodeURIComponent(numero)}`, {}, FACTURACION)
// TDSI-1021: reenvía a Contabilidad un envío en Error (contabilidad.reenviar_url del detalle de la nota)
export const reenviarContabilidad = (reenviarUrl) => apiFetch(reenviarUrl, { method: 'POST' }, FACTURACION)
export const urlPdfNotaCredito = (numero) => `${FACTURACION}/api/notas-credito/${encodeURIComponent(numero)}/pdf`

// ---------- Reportes (TDSI-81/82) ----------
export const obtenerFiltrosReporte = () => apiFetch('/api/devoluciones/reportes/filtros', {}, BASE)
// filtros: { desde, hasta (obligatorios), sucursal, estado, motivo_id, metodo }
export const obtenerReporte = (filtros) => apiFetch(`/api/devoluciones/reportes${consulta(filtros)}`, {}, BASE)

/** Descarga el Excel del reporte. Lanza Error (con status) si no hay resultados (404). */
export async function descargarExcel(filtros) {
  const respuesta = await fetch(`${BASE}/api/devoluciones/reportes/excel${consulta(filtros)}`)
  if (!respuesta.ok) {
    const cuerpo = await respuesta.json().catch(() => null)
    const error = new Error(cuerpo?.mensaje ?? `Error ${respuesta.status}`)
    error.status = respuesta.status
    throw error
  }
  const nombre = /filename="?([^";]+)"?/.exec(respuesta.headers.get('Content-Disposition') || '')?.[1] || 'reporte_devoluciones.xlsx'
  return { blob: await respuesta.blob(), nombre }
}

// ---------- Panel de caja (TDSI-80, gestion_caja) ----------
const GESTION_CAJA = import.meta.env.VITE_GESTION_CAJA_API_BASE_URL ?? ''
export const obtenerDevolucionesPorCaja = (fecha) =>
  apiFetch(`/api/caja/devoluciones${consulta({ fecha })}`, {}, GESTION_CAJA)

// Supervisores activos para la autorización con PIN (Facturación, TDSI-55/80)
export const listarSupervisores = () => apiFetch('/api/supervisores', {}, FACTURACION)
