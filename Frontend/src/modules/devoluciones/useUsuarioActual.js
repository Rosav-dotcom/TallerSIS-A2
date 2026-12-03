import { useAdminAuth } from '../../context/AdminAuthContext.jsx'

// Usuario con que inició sesión el Encargado (queda en creado_por, historial, nota, reembolso).
export function useUsuarioActual() {
  const { administrador } = useAdminAuth()
  return administrador?.email || administrador?.nombre || ''
}
