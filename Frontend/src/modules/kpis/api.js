import { apiFetch } from '../../api/client.js'

// Tablero de KPIs (Sprint 4). Pestaña "Ventas" (TDSI-640): microservicio gestion_pagos (4005).
const GESTION_PAGOS_API_BASE_URL = import.meta.env.VITE_GESTION_PAGOS_API_BASE_URL ?? ''

// TDSI-650: KPI-1, 2, 5, 6 y 8 con su fórmula, semáforo y detalle ya calculados.
// filtros: { desde, hasta (AAAA-MM-DD), caja_id, cajero_id } (vacíos = mes en curso y todas las cajas).
// Responde data: { filtros, mes_anterior, kpis: { ticket_promedio, tasa_anulacion, mix_metodos,
// cumplimiento_meta, tasa_canceladas }, avisos }. Detalle: Back/servicios/gestion_pagos/docs/kpis-ventas.md
export function obtenerKpisVentas(filtros = {}) {
  const params = new URLSearchParams()
  for (const [clave, valor] of Object.entries(filtros)) if (valor) params.set(clave, valor)
  const consulta = params.toString()
  return apiFetch(`/api/kpis/ventas${consulta ? `?${consulta}` : ''}`, {}, GESTION_PAGOS_API_BASE_URL)
}

// TDSI-645/1130: pestañas "Caja" (KPI-3, 4 y 7) y "Devoluciones y soporte" (KPI-9 y 10), en
// gestion_caja (4004). Piden el token del Administrador (requireAdministrador); Soporte recibe
// el mismo token reenviado por gestion_caja.
const GESTION_CAJA_API_BASE_URL = import.meta.env.VITE_GESTION_CAJA_API_BASE_URL ?? ''

function consultaDe(filtros) {
  const params = new URLSearchParams()
  for (const [clave, valor] of Object.entries(filtros)) if (valor) params.set(clave, valor)
  const consulta = params.toString()
  return consulta ? `?${consulta}` : ''
}

const conToken = (token) => (token ? { headers: { Authorization: `Bearer ${token}` } } : {})

// data: { filtros, kpis: { exactitud_arqueo, tiempo_autorizacion, diferencias_caja } }
export function obtenerKpisCaja(filtros = {}, token) {
  return apiFetch(`/api/kpis/caja${consultaDe(filtros)}`, conToken(token), GESTION_CAJA_API_BASE_URL)
}

// data: { filtros, kpis: { tasa_devoluciones, resolucion_soporte }, errores }
export function obtenerKpisDevolucionesSoporte(filtros = {}, token) {
  return apiFetch(`/api/kpis/devoluciones-soporte${consultaDe(filtros)}`, conToken(token), GESTION_CAJA_API_BASE_URL)
}
