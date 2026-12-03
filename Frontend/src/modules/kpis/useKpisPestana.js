import { useEffect, useState } from 'react'
import { useAdminAuth } from '../../context/AdminAuthContext.jsx'

// TDSI-645: igual que useKpisVentas, para las pestañas de gestion_caja (que piden el token del
// Administrador). obtener(filtros, token) devuelve la respuesta { ok, data }.
export function useKpisPestana(obtener, filtros) {
  const { administrador } = useAdminAuth()
  const token = administrador?.access_token
  const [datos, setDatos] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [intento, setIntento] = useState(0)
  const { desde, hasta, caja_id, cajero_id } = filtros

  useEffect(() => {
    let vigente = true
    setCargando(true)
    setError(null)
    obtener({ desde, hasta, caja_id, cajero_id }, token)
      .then(({ data }) => vigente && setDatos(data))
      .catch((err) => vigente && setError(err))
      .finally(() => vigente && setCargando(false))
    return () => {
      vigente = false
    }
  }, [obtener, token, desde, hasta, caja_id, cajero_id, intento])

  return { datos, cargando, error, recargar: () => setIntento((n) => n + 1) }
}
