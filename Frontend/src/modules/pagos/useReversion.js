import { useEffect, useState } from 'react'
import { listarReversiones, reintentarReversion } from './api.js'
import { mensajeDeError } from './formato.js'

// TDSI-1080: reversión con tarjeta de la devolución y su reintento. Se busca por devolución, no por el
// comprobante, porque si la pasarela falló el comprobante todavía no se envió (se envía al confirmarse).
export function useReversion(devolucionId) {
  const [reversion, setReversion] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    let vigente = true
    setCargando(true)
    setError(null)
    listarReversiones(devolucionId)
      .then(({ data }) => vigente && setReversion(data[0] ?? null))
      .catch((err) => vigente && setError(err))
      .finally(() => vigente && setCargando(false))
    return () => {
      vigente = false
    }
  }, [devolucionId, intento])

  const [reintentando, setReintentando] = useState(false)
  const [resultado, setResultado] = useState(null) // { tono, texto }

  async function reintentar() {
    setReintentando(true)
    setResultado(null)
    try {
      const { data, mensaje } = await reintentarReversion(reversion.id)
      setReversion(data)
      setResultado({ tono: data.estado === 'CONFIRMADA' ? 'exito' : 'error', texto: mensaje })
    } catch (err) {
      setResultado({ tono: 'error', texto: mensajeDeError(err) })
    } finally {
      setReintentando(false)
    }
  }

  return {
    reversion,
    cargando,
    error,
    recargar: () => setIntento((n) => n + 1),
    reintentando,
    resultado,
    reintentar,
    cerrarResultado: () => setResultado(null),
  }
}
