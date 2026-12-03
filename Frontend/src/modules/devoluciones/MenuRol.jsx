import { NavLink, useNavigate } from 'react-router-dom'
import { FilePlus2, FileText, Gift, BarChart3, Search, Headset, History, LogOut } from 'lucide-react'
import { useAdminAuth } from '../../context/AdminAuthContext.jsx'
import { useRolActual } from '../../hooks/useRolActual.js'
import { Boton, Icono } from '../../components/ui'
import { FEATURES } from '../../config/features.js'
import './devoluciones.css'

const OPCIONES = {
  ENCARGADO_DEVOLUCIONES: [
    { nombre: 'Nueva devolución', ruta: '/devoluciones/nueva', icono: FilePlus2, disponible: true },
    { nombre: 'Devoluciones', ruta: '/devoluciones/lista', icono: FileText, disponible: true }, // TDSI-71/76/77/78
    { nombre: 'Vales de compra', ruta: '/devoluciones/vales', icono: Gift, disponible: true }, // TDSI-75 (Equipo 2)
    { nombre: 'Reportes', ruta: '/devoluciones/reportes', icono: BarChart3, disponible: true }, // TDSI-82
  ],
  USUARIO_SOPORTE: [
    // Pantallas de Soporte del Equipo 2 (TDSI-63 a TDSI-67): se ven con el interruptor "soporte"
    { nombre: 'Buscar factura o pago', ruta: '/soporte', icono: Search, disponible: FEATURES.soporte, exacta: true },
    { nombre: 'Incidentes', ruta: '/soporte/incidentes', icono: Headset, disponible: FEATURES.soporte },
    { nombre: 'Historial por usuario', ruta: '/soporte/historial', icono: History, disponible: FEATURES.soporte },
    { nombre: 'Reportes', ruta: '/soporte/reportes', icono: BarChart3, disponible: FEATURES.soporte },
  ],
}

export default function MenuRol() {
  const rol = useRolActual()
  const { administrador, cerrarSesion } = useAdminAuth()
  const navigate = useNavigate()
  const esEncargado = rol === 'ENCARGADO_DEVOLUCIONES'
  const items = OPCIONES[rol] || []
  return (
    <>
      <aside className="nav-lateral">
        <div className="nav-lateral-marca">
          <span className="nav-logo">R<span className="nav-logo-punto">e</span>Pay</span>
          <span className="nav-lateral-rol">{esEncargado ? 'Encargado de Devoluciones' : 'Usuario de Soporte'}</span>
        </div>
        <nav className="nav-lateral-menu" aria-label="Menú del perfil">
          {items.map(({ nombre, ruta, icono, disponible, exacta }) => disponible ? (
            <NavLink to={ruta} end={exacta} className="nav-subitem" key={nombre}><Icono icono={icono} /> {nombre}</NavLink>
          ) : (
            <span key={nombre} className="nav-subitem dev-menu-pendiente" title="Disponible en una próxima historia" aria-disabled="true">
              <Icono icono={icono} /> {nombre}
            </span>
          ))}
        </nav>
        <div className="nav-lateral-pie">Sucursal La Paz · Central<br />RePay · Gestión financiera</div>
      </aside>
      <header className="nav-superior">
        <div className="nav-superior-titulo"><strong>{esEncargado ? 'Devoluciones y vales' : 'Soporte de operaciones'}</strong><span>RePay · Gestión financiera</span></div>
        <div className="nav-superior-derecha">
          <span className="nav-usuario-texto"><span className="nav-usuario-nombre">{administrador?.nombre}</span><span className="nav-usuario-rol">{administrador?.rol_nombre || rol}</span></span>
          <Boton variante="fantasma" icono={LogOut} onClick={() => { cerrarSesion(); navigate('/login') }}>Cerrar sesión</Boton>
        </div>
      </header>
    </>
  )
}
