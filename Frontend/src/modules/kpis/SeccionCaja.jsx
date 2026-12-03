import { Alerta, EstadoCargando, EstadoError, Tabla, Tarjeta } from '../../components/ui'
import TarjetaKpiVentas from './TarjetaKpiVentas.jsx'
import { obtenerKpisCaja } from './api.js'
import { useKpisPestana } from './useKpisPestana.js'
import { valorKpi } from './semaforo.js'

const ORDEN = ['exactitud_arqueo', 'tiempo_autorizacion', 'diferencias_caja']

const mensajeDeError = (err) => (err instanceof TypeError ? 'No se pudo conectar con Gestión de caja.' : err.message)

// TDSI-645: pestaña "Caja" del Tablero de KPIs (KPI-3 Exactitud de arqueo, KPI-4 Tiempo de
// autorización y KPI-7 Diferencias de caja). Valores, semáforos y detalle vienen del backend.
function SeccionCaja({ filtros }) {
  const { datos, cargando, error, recargar } = useKpisPestana(obtenerKpisCaja, filtros)

  if (cargando && !datos) return <EstadoCargando lineas={6} texto="Calculando los KPIs de caja…" />
  if (error && !datos) {
    return <EstadoError titulo="No pudimos cargar los KPIs de caja" texto={mensajeDeError(error)} onReintentar={recargar} />
  }
  const { exactitud_arqueo: arqueo, tiempo_autorizacion: autorizacion, diferencias_caja: diferencias } = datos.kpis

  return (
    <div className="kpi-seccion" aria-busy={cargando}>
      {error && <Alerta tono="error" titulo={`No se pudieron actualizar los KPIs: ${mensajeDeError(error)}`} />}
      <div className="kpi-tarjetas">
        {ORDEN.map((clave) => <TarjetaKpiVentas key={clave} kpi={datos.kpis[clave]} />)}
      </div>
      <Tarjeta titulo="% de turnos que cuadran por cajero">
        <Tabla etiqueta="Exactitud de arqueo por cajero">
          <thead><tr><th>Cajero</th><th>Cerrados</th><th>Cuadran</th><th>Faltantes</th><th>Sobrantes</th><th>Sin arqueo</th><th>%</th><th>Semáforo</th></tr></thead>
          <tbody>
            {(arqueo.por_cajero || []).length === 0 && <tr><td colSpan={8}>Sin turnos cerrados en el periodo.</td></tr>}
            {(arqueo.por_cajero || []).map((c) => (
              <tr key={c.cajero_id}>
                <td>{c.cajero_nombre || c.cajero_id}</td><td>{c.cerrados}</td><td>{c.cuadran}</td><td>{c.faltantes}</td>
                <td>{c.sobrantes}</td><td>{c.sin_arqueo}</td><td className="ui-num">{valorKpi(c.porcentaje, '%')}</td><td>{c.semaforo?.texto}</td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      </Tarjeta>
      <Tarjeta titulo="Tiempo de autorización por mes">
        <Tabla etiqueta="Tiempo de autorización por mes">
          <thead><tr><th>Mes</th><th>Resueltas</th><th>Aprobadas</th><th>Rechazadas</th><th>Promedio</th><th>Semáforo</th></tr></thead>
          <tbody>
            {(autorizacion.por_mes || []).length === 0 && <tr><td colSpan={6}>Sin solicitudes resueltas en el periodo.</td></tr>}
            {(autorizacion.por_mes || []).map((m) => (
              <tr key={m.mes}>
                <td>{m.mes}</td><td>{m.resueltas}</td><td>{m.aprobadas}</td><td>{m.rechazadas}</td>
                <td className="ui-num">{valorKpi(m.promedio_minutos, 'min')}</td><td>{m.semaforo?.texto}</td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      </Tarjeta>
      <Tarjeta titulo="Diferencias por caja">
        <Tabla etiqueta="Diferencias por caja">
          <thead><tr><th>Caja</th><th>Faltante</th><th>Sobrante</th><th>Registradas</th><th>Resueltas</th><th>Pendientes</th></tr></thead>
          <tbody>
            {(diferencias.por_caja || []).length === 0 && <tr><td colSpan={6}>Sin diferencias registradas en el periodo.</td></tr>}
            {(diferencias.por_caja || []).map((c) => (
              <tr key={c.caja_id}>
                <td>{c.caja_id}</td><td className="ui-num">{valorKpi(c.faltante, 'Bs')}</td><td className="ui-num">{valorKpi(c.sobrante, 'Bs')}</td>
                <td>{c.registradas}</td><td>{c.resueltas}</td><td>{c.pendientes}</td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      </Tarjeta>
    </div>
  )
}

export default SeccionCaja
