import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import AdminNavbar from './components/AdminNavbar.jsx'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import Cajeros from './pages/Cajeros.jsx'
import Pagos from './pages/Pagos.jsx'
import Clientes from './pages/Clientes.jsx'
import Facturas from './pages/Facturas.jsx'
import TableroIngresos from './pages/TableroIngresos.jsx'
import CierreCaja from './pages/CierreCaja.jsx'
import VerificarFactura from './pages/VerificarFactura.jsx'
import { useAuth } from './context/AuthContext.jsx'
import { useAdminAuth } from './context/AdminAuthContext.jsx'
import RutaPorRol from './components/RutaPorRol.jsx'
import { FEATURES } from './config/features.js'
import { rutasEquipo2 } from './rutas/rutasEquipo2.jsx'
import MenuRol from './modules/devoluciones/MenuRol.jsx'
import NuevaDevolucion from './modules/devoluciones/NuevaDevolucion.jsx'
// Vistas de prueba del Equipo 1 (datos ficticios, solo en desarrollo)
import NuevaDevolucionDemo from './modules/devoluciones/NuevaDevolucionDemo.jsx'
import ListaDevoluciones from './modules/devoluciones/ListaDevoluciones.jsx'
import DetalleDevolucion from './modules/devoluciones/DetalleDevolucion.jsx'
import PanelDevoluciones from './modules/devoluciones/PanelDevoluciones.jsx'
import ReportesDevoluciones from './modules/devoluciones/ReportesDevoluciones.jsx'
import KpisDevoluciones from './modules/devoluciones/KpisDevoluciones.jsx'
import CierreDiario from './pages/CierreDiario.jsx'
import HistorialOperaciones from './pages/HistorialOperaciones.jsx'
import MetasVenta from './pages/MetasVenta.jsx'
import HorasPico from './pages/HorasPico.jsx'
import ComparativoMensual from './pages/ComparativoMensual.jsx'
import Supervisores from './pages/Supervisores.jsx'
import ProductosVendidos from './pages/ProductosVendidos.jsx'
import DiferenciasCaja from './pages/DiferenciasCaja.jsx'
import VentasOnline from './pages/VentasOnline.jsx'
import LibroVentas from './pages/LibroVentas.jsx'
import Usuarios from './pages/Usuarios.jsx'
import './App.css'

function RutaProtegida({ children }) {
  const { cajero } = useAuth()
  return cajero ? children : <Navigate to="/login" replace />
}

function RutaProtegidaAdmin({ children }) {
  const { administrador } = useAdminAuth()
  // TDSI-68: los perfiles nuevos comparten la sesión de administración, pero NO son Administrador.
  return administrador && (!administrador.rol || administrador.rol === 'ADMINISTRADOR')
    ? children
    : <Navigate to="/login" replace />
}

function App() {
  const { pathname } = useLocation()
  const esPantallaLogin = pathname === '/login'
  const esSeccionAdmin = pathname.startsWith('/admin')
  // TDSI-68/993: Encargado de Devoluciones y Usuario de Soporte usan su propio menú lateral
  const esSeccionEspecial = pathname.startsWith('/devoluciones') || pathname.startsWith('/soporte')
  // TDSI-38: pagina publica (sin login) a la que lleva el QR de la factura.
  const esPaginaPublica = pathname.startsWith('/facturas/verificar/')

  return (
    <>
      {!esPantallaLogin && !esPaginaPublica && (esSeccionEspecial ? <MenuRol /> : esSeccionAdmin ? <AdminNavbar /> : <Navbar />)}
      <main className={esPantallaLogin || esPaginaPublica ? undefined : esSeccionAdmin || esSeccionEspecial ? 'container container-ancho con-barra-lateral' : 'container'}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/facturas/verificar/:token" element={<VerificarFactura />} />

          {/* Equipo 1: Devoluciones (TDSI-68) */}
          {FEATURES.devoluciones && <Route path="/devoluciones" element={<Navigate to="/devoluciones/nueva" replace />} />}
          {FEATURES.devoluciones && <Route path="/devoluciones/nueva" element={<RutaPorRol roles={['ENCARGADO_DEVOLUCIONES']}><NuevaDevolucion /></RutaPorRol>} />}

          {/* TDSI-68: acceso de prueba SOLO con Vite en desarrollo y sesión Administrador.
              No se publica en producción y no modifica la protección de /devoluciones/nueva. */}
          {import.meta.env.DEV && (
            <Route
              path="/admin/demo-nueva-devolucion"
              element={
                <RutaPorRol roles={['ADMINISTRADOR']}>
                  <section aria-label="Prueba de Nueva devolución">
                    <div className="dev-aviso-demo" role="note">
                      <strong>Vista de prueba · TDSI-68</strong>
                      <span>Acceso temporal para Administrador en desarrollo. La búsqueda utiliza el backend real del puerto 4008; no crea devoluciones.</span>
                    </div>
                    <NuevaDevolucion />
                  </section>
                </RutaPorRol>
              }
            />
          )}

          {/* Accesos de prueba del Equipo 1: solo con Vite en desarrollo y sesión de Administrador */}
          {import.meta.env.DEV && (
            <>
              <Route path="/admin/pruebas-nueva-devolucion" element={<RutaProtegidaAdmin><NuevaDevolucionDemo /></RutaProtegidaAdmin>} />
              <Route path="/admin/pruebas-devoluciones" element={<RutaProtegidaAdmin><ListaDevoluciones /></RutaProtegidaAdmin>} />
              <Route path="/admin/pruebas-devoluciones/:codigo" element={<RutaProtegidaAdmin><DetalleDevolucion /></RutaProtegidaAdmin>} />
              <Route path="/admin/pruebas-devoluciones-caja" element={<RutaProtegidaAdmin><PanelDevoluciones /></RutaProtegidaAdmin>} />
              <Route path="/admin/pruebas-reportes-devoluciones" element={<RutaProtegidaAdmin><ReportesDevoluciones /></RutaProtegidaAdmin>} />
              <Route path="/admin/pruebas-kpis" element={<RutaProtegidaAdmin><KpisDevoluciones /></RutaProtegidaAdmin>} />
            </>
          )}

          {/* Rutas del cajero */}
          <Route path="/" element={<RutaProtegida><Home /></RutaProtegida>} />
          <Route path="/pagos" element={<RutaProtegida><Pagos /></RutaProtegida>} />
          <Route path="/facturas" element={<RutaProtegida><Facturas /></RutaProtegida>} />
          <Route path="/cierre-caja" element={<RutaProtegida><CierreCaja /></RutaProtegida>} />

          {/* Panel de Administración */}
          <Route path="/admin/cajeros" element={<RutaProtegidaAdmin><Cajeros /></RutaProtegidaAdmin>} />
          <Route path="/admin/clientes" element={<RutaProtegidaAdmin><Clientes /></RutaProtegidaAdmin>} />
          <Route path="/admin/tablero" element={<RutaProtegidaAdmin><TableroIngresos /></RutaProtegidaAdmin>} />
          <Route path="/admin/cierre-diario" element={<RutaProtegidaAdmin><CierreDiario /></RutaProtegidaAdmin>} />
          <Route path="/admin/historial-operaciones" element={<RutaProtegidaAdmin><HistorialOperaciones /></RutaProtegidaAdmin>} />
          <Route path="/admin/metas-venta" element={<RutaProtegidaAdmin><MetasVenta /></RutaProtegidaAdmin>} />
          <Route path="/admin/horas-pico" element={<RutaProtegidaAdmin><HorasPico /></RutaProtegidaAdmin>} />
          <Route path="/admin/comparativo-mensual" element={<RutaProtegidaAdmin><ComparativoMensual /></RutaProtegidaAdmin>} />
          <Route path="/admin/supervisores" element={<RutaProtegidaAdmin><Supervisores /></RutaProtegidaAdmin>} />
          <Route path="/admin/productos-vendidos" element={<RutaProtegidaAdmin><ProductosVendidos /></RutaProtegidaAdmin>} />
          <Route path="/admin/diferencias" element={<RutaProtegidaAdmin><DiferenciasCaja /></RutaProtegidaAdmin>} />
          <Route path="/admin/ventas-online" element={<RutaProtegidaAdmin><VentasOnline /></RutaProtegidaAdmin>} />
          <Route path="/admin/libro-ventas" element={<RutaProtegidaAdmin><LibroVentas /></RutaProtegidaAdmin>} />
          <Route path="/admin/usuarios" element={<RutaProtegidaAdmin><Usuarios /></RutaProtegidaAdmin>} />

          {/* Equipo 2: Soporte, vales, comprobante de reembolso y Tablero de KPIs */}
          {rutasEquipo2()}
        </Routes>
      </main>
    </>
  )
}

export default App
