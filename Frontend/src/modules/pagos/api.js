import { apiFetch } from '../../api/client.js'

// Módulo Pagos del Sprint 4 (Equipo 2): apunta al microservicio Back/servicios/gestion_pagos (4005).
const GESTION_PAGOS_API_BASE_URL = import.meta.env.VITE_GESTION_PAGOS_API_BASE_URL ?? ''

// ---------- Comprobante de reembolso (TDSI-79) ----------
// Contrato: Back/servicios/gestion_pagos/docs/contrato-comprobantes.md

// TDSI-1121: envíos del comprobante de una devolución, del más nuevo al más antiguo.
// Cada envío: { id, tipo, devolucion_id, email, nota_credito, estado (Pendiente | Enviado | Error),
// simulado, intentos, ultimo_error, puede_reenviar, creado_en, enviado_en, comprobante }.
export function listarEnviosComprobante(devolucionId) {
  const params = new URLSearchParams({ devolucion_id: devolucionId })
  return apiFetch(`/api/pagos/comprobantes/envios?${params.toString()}`, {}, GESTION_PAGOS_API_BASE_URL)
}

// TDSI-1121: reenvía el comprobante. Con email, lo manda a ese correo corregido (TDSI-1123).
// Responde { mensaje, data: envío } con intentos + 1; 409 si ya se está enviando (dos clics).
export function reenviarComprobante(idEnvio, email) {
  return apiFetch(
    `/api/pagos/comprobantes/envios/${encodeURIComponent(idEnvio)}/reenviar`,
    { method: 'POST', body: JSON.stringify(email ? { email } : {}) },
    GESTION_PAGOS_API_BASE_URL,
  )
}

// ---------- Vales de compra (TDSI-75) ----------
// Contrato: Back/servicios/gestion_pagos/docs/contrato-vales.md
// Vale: { codigo (VAL-XXXX-XXXX), monto, saldo, estado (Activo | Usado | Expirado), emitido_en,
// expira_en (AAAA-MM-DD, último día válido), dias_restantes, devolucion_id, emitido_por }.

// TDSI-1081: un vale por su código (acepta minúsculas). 404 si no existe; 400 si el formato no sirve.
// Un vale vencido llega ya como Expirado (TDSI-1109).
export function consultarVale(codigo) {
  return apiFetch(`/api/pagos/vales/${encodeURIComponent(codigo)}`, {}, GESTION_PAGOS_API_BASE_URL)
}

// Vales del más nuevo al más antiguo (máx. 100). filtros: { estado, codigo, devolucion_id }.
export function listarVales(filtros = {}) {
  const params = new URLSearchParams()
  for (const [clave, valor] of Object.entries(filtros)) if (valor) params.set(clave, valor)
  const consulta = params.toString()
  return apiFetch(`/api/pagos/vales${consulta ? `?${consulta}` : ''}`, {}, GESTION_PAGOS_API_BASE_URL)
}

// ---------- Reversión con tarjeta (TDSI-74) ----------
// Contrato: Back/servicios/gestion_pagos/docs/contrato-reversion.md
// Reversión: { id, id_transaccion, metodo, monto, motivo, devolucion_id, estado (ENVIADA | CONFIRMADA |
// ERROR), intentos, ultimo_error, referencia_pasarela, creado_en, actualizado_en, confirmado_en }.

// Reversiones de una devolución (normalmente una).
export function listarReversiones(devolucionId) {
  const params = new URLSearchParams({ devolucion_id: devolucionId })
  return apiFetch(`/api/pagos/reversiones?${params.toString()}`, {}, GESTION_PAGOS_API_BASE_URL)
}

// TDSI-1079: vuelve a mandar a la pasarela una reversión en ERROR. Responde { mensaje, data }.
export function reintentarReversion(id) {
  return apiFetch(
    `/api/pagos/reversiones/${encodeURIComponent(id)}/reintentar`,
    { method: 'POST' },
    GESTION_PAGOS_API_BASE_URL,
  )
}
