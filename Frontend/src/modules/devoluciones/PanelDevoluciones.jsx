import { useEffect, useState } from 'react'
import { Boton, CampoTexto, EstadoCargando, EstadoError, EstadoVacio, Tabla, Tarjeta } from '../../components/ui'
import { obtenerDevolucionesPorCaja } from './api.js'
import { dinero, hoyBolivia, mensajeError } from './formato.js'

// TDSI-80/1069: pestaña "Devoluciones" del Tablero de ingresos. Devoluciones del día agrupadas
// por caja (sin las RECHAZADAS): cantidad, monto reintegrado, total por método de reembolso y
// quién autorizó cada una. Datos de gestion_caja (GET /api/caja/devoluciones?fecha=).
export default function PanelDevoluciones() {
  const [fecha, setFecha] = useState(hoyBolivia)
  const [datos, setDatos] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    let vigente = true
    setCargando(true)
    setError(null)
    obtenerDevolucionesPorCaja(fecha)
      .then(({ data }) => vigente && setDatos(data))
      .catch((err) => vigente && setError(err))
      .finally(() => vigente && setCargando(false))
    return () => { vigente = false }
  }, [fecha, intento])

  const autorizadores = (caja) =>
    [...new Set(caja.devoluciones.map((d) => d.autorizado_por?.nombre || d.autorizado_por?.supervisor_id).filter(Boolean))].join(', ') || '—'

  return (
    <Tarjeta titulo="Devoluciones por caja">
      <div className="dev-filtros">
        <CampoTexto etiqueta="Fecha" type="date" value={fecha} max={hoyBolivia()} onChange={(e) => e.target.value && setFecha(e.target.value)} />
        <Boton variante="contorno" onClick={() => setIntento((n) => n + 1)} disabled={cargando}>Actualizar</Boton>
      </div>
      {cargando && !datos && <EstadoCargando texto="Cargando devoluciones del día…" />}
      {error && <EstadoError titulo="No se pudieron cargar las devoluciones" texto={mensajeError(error, 'Gestión de caja')} onReintentar={() => setIntento((n) => n + 1)} />}
      {!error && datos && datos.cajas.length === 0 && <EstadoVacio titulo="Sin devoluciones" texto={`No hay devoluciones registradas el ${datos.fecha}.`} />}
      {!error && datos && datos.cajas.length > 0 && (
        <Tabla etiqueta="Devoluciones del día por caja">
          <thead><tr><th>Caja</th><th>Devoluciones</th><th>Monto reintegrado</th><th>Por método</th><th>Autorizado por</th></tr></thead>
          <tbody>
            {datos.cajas.map((c) => (
              <tr key={c.caja_id ?? 'sin-caja'}>
                <td>{c.caja_nombre}</td>
                <td>{c.cantidad}</td>
                <td className="ui-num">{dinero(c.monto_total)}</td>
                <td>{c.por_metodo.map((m) => `${m.metodo}: ${dinero(m.monto)}`).join(' · ')}</td>
                <td>{autorizadores(c)}</td>
              </tr>
            ))}
            <tr>
              <th>Total</th>
              <th>{datos.total_devoluciones}</th>
              <th className="ui-num">{dinero(datos.monto_total)}</th>
              <th colSpan={2} />
            </tr>
          </tbody>
        </Tabla>
      )}
    </Tarjeta>
  )
}
