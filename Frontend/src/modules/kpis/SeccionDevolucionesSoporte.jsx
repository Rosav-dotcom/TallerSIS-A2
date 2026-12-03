import { Alerta, EstadoCargando, EstadoError, Tabla, Tarjeta } from '../../components/ui'
import TarjetaKpiVentas from './TarjetaKpiVentas.jsx'
import { obtenerKpisDevolucionesSoporte } from './api.js'
import { useKpisPestana } from './useKpisPestana.js'
import { valorKpi } from './semaforo.js'

const mensajeDeError = (err) => (err instanceof TypeError ? 'No se pudo conectar con Gestión de caja.' : err.message)

// Las tarjetas secundarias ("Monto devuelto", "Tickets críticos") vienen dentro del KPI principal.
// "Monto devuelto" no tiene semáforo: es una tarjeta de referencia (tablero-kpis.md).
const secundaria = (kpi, clave) =>
  kpi?.[clave] && { semaforo: { texto: 'Referencia' }, ...kpi[clave], kpi: kpi.kpi, formula: kpi.formula }

// TDSI-1130: pestaña "Devoluciones y soporte" (KPI-9 Tasa de devoluciones y KPI-10 Tiempo de
// resolución de soporte). Si Devoluciones o Soporte no responden, ese KPI llega en null y su
// mensaje en "errores": se muestra el otro igual.
function SeccionDevolucionesSoporte({ filtros }) {
  const { datos, cargando, error, recargar } = useKpisPestana(obtenerKpisDevolucionesSoporte, filtros)

  if (cargando && !datos) return <EstadoCargando lineas={6} texto="Calculando los KPIs de devoluciones y soporte…" />
  if (error && !datos) {
    return <EstadoError titulo="No pudimos cargar los KPIs de devoluciones y soporte" texto={mensajeDeError(error)} onReintentar={recargar} />
  }
  const { tasa_devoluciones: tasa, resolucion_soporte: soporte } = datos.kpis
  const tarjetas = [tasa, secundaria(tasa, 'monto_devuelto'), soporte, secundaria(soporte, 'tickets_criticos')].filter(Boolean)

  return (
    <div className="kpi-seccion" aria-busy={cargando}>
      {error && <Alerta tono="error" titulo={`No se pudieron actualizar los KPIs: ${mensajeDeError(error)}`} />}
      {Object.entries(datos.errores || {}).map(([clave, mensaje]) => <Alerta key={clave} tono="advertencia" titulo={mensaje} />)}
      <div className="kpi-tarjetas">
        {tarjetas.map((kpi) => <TarjetaKpiVentas key={`${kpi.kpi}-${kpi.nombre}`} kpi={kpi} />)}
      </div>
      {tasa && (
        <Tarjeta titulo="Devoluciones por motivo">
          <Tabla etiqueta="Devoluciones por motivo">
            <thead><tr><th>Motivo</th><th>Cantidad</th><th>Monto</th><th>%</th></tr></thead>
            <tbody>
              {(tasa.por_motivo || []).length === 0 && <tr><td colSpan={4}>Sin devoluciones procesadas en el periodo.</td></tr>}
              {(tasa.por_motivo || []).map((m) => (
                <tr key={m.motivo}><td>{m.motivo}</td><td>{m.cantidad}</td><td className="ui-num">{valorKpi(m.monto, 'Bs')}</td><td className="ui-num">{valorKpi(m.porcentaje, '%')}</td></tr>
              ))}
            </tbody>
          </Tabla>
        </Tarjeta>
      )}
      {soporte && (
        <Tarjeta titulo="Tiempo de resolución por prioridad">
          <Tabla etiqueta="Tiempo de resolución por prioridad">
            <thead><tr><th>Prioridad</th><th>Resueltos</th><th>Promedio</th><th>Semáforo</th></tr></thead>
            <tbody>
              {(soporte.por_prioridad || []).map((p) => (
                <tr key={p.prioridad}><td>{p.nombre}</td><td>{p.resueltos}</td><td className="ui-num">{valorKpi(p.promedio_horas, 'h')}</td><td>{p.semaforo?.texto}</td></tr>
              ))}
            </tbody>
          </Tabla>
        </Tarjeta>
      )}
    </div>
  )
}

export default SeccionDevolucionesSoporte
