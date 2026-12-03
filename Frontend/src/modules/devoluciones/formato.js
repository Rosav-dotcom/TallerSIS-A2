// Formatos comunes de las pantallas de Devoluciones.
export const dinero = (valor) =>
  `Bs ${Number(valor || 0).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export const fechaHora = (valor) =>
  valor
    ? new Date(valor).toLocaleString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'America/La_Paz' })
    : '—'

export const soloFecha = (valor) =>
  valor ? new Date(valor).toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/La_Paz' }) : '—'

/** Hoy en Bolivia como AAAA-MM-DD (para los campos de fecha). */
export const hoyBolivia = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz' }).format(new Date())

export const TONO_ESTADO = { PENDIENTE: 'advertencia', APROBADA: 'info', PROCESADA: 'exito', RECHAZADA: 'error' }

export const NOMBRE_REEMBOLSO = { EFECTIVO: 'Efectivo', REVERSION_TARJETA: 'Reversión electrónica', VALE: 'Vale de compra' }

/** Mensaje legible de un error de apiFetch (o de red). */
export const mensajeError = (err, servicio = 'Devoluciones') =>
  err instanceof TypeError ? `No se pudo conectar con el servicio de ${servicio}.` : err?.message || 'Ocurrió un error inesperado.'
