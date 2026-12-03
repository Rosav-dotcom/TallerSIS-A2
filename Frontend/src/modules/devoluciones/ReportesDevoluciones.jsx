import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alerta, Boton, CampoTexto, Chip, EstadoCargando, EstadoVacio, Selector, Tabla, Tarjeta } from '../../components/ui'
import { descargarExcel, obtenerFiltrosReporte, obtenerReporte } from './api.js'
import { dinero, fechaHora, hoyBolivia, mensajeError, TONO_ESTADO } from './formato.js'
import './devoluciones.css'

const inicioDeMes = () => `${hoyBolivia().slice(0, 8)}01`
const filtrosIniciales = () => ({ desde: inicioDeMes(), hasta: hoyBolivia(), sucursal: '', estado: '', motivo_id: '', metodo: '' })

// TDSI-82/241/1127: reportes de devoluciones y notas de crédito del Encargado. Vista previa
// (GET /api/devoluciones/reportes) y exportación a Excel (GET .../reportes/excel; sin resultados
// no se descarga un archivo vacío).
export default function ReportesDevoluciones() {
  const [opciones, setOpciones] = useState(null)
  const [filtros, setFiltros] = useState(filtrosIniciales)
  const [reporte, setReporte] = useState(null)
  const [cargando, setCargando] = useState(false)
  const [exportando, setExportando] = useState(false)
  const [error, setError] = useState('')
  const cambiar = (campo) => (e) => setFiltros((f) => ({ ...f, [campo]: e.target.value }))

  useEffect(() => {
    obtenerFiltrosReporte().then(({ data }) => setOpciones(data)).catch((err) => setError(mensajeError(err)))
  }, [])

  async function consultar(e) {
    e?.preventDefault()
    setCargando(true)
    setError('')
    try {
      const { data } = await obtenerReporte(filtros)
      setReporte(data)
    } catch (err) {
      setReporte(null)
      setError(mensajeError(err))
    } finally {
      setCargando(false)
    }
  }

  async function exportar() {
    setExportando(true)
    setError('')
    try {
      const { blob, nombre } = await descargarExcel(filtros)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = nombre
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 5000)
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setExportando(false)
    }
  }

  const sinFechas = !filtros.desde || !filtros.hasta
  return (
    <div className="dev-pagina">
      <h1>Reportes de devoluciones</h1>
      <p className="dev-descripcion">Filtra las devoluciones y notas de crédito del periodo y expórtalas a Excel (hojas Devoluciones y Notas de crédito).</p>
      <Tarjeta titulo="Filtros de reporte">
        <form className="dev-filtros" onSubmit={consultar}>
          <CampoTexto etiqueta="Desde" type="date" value={filtros.desde} onChange={cambiar('desde')} required />
          <CampoTexto etiqueta="Hasta" type="date" value={filtros.hasta} onChange={cambiar('hasta')} required />
          <Selector etiqueta="Sucursal" value={filtros.sucursal} onChange={cambiar('sucursal')}>
            <option value="">Todas</option>
            {(opciones?.sucursales || []).map((s) => <option key={s} value={s}>{s}</option>)}
          </Selector>
          <Selector etiqueta="Estado" value={filtros.estado} onChange={cambiar('estado')}>
            <option value="">Todos</option>
            {(opciones?.estados || []).map((s) => <option key={s} value={s}>{s}</option>)}
          </Selector>
          <Selector etiqueta="Motivo" value={filtros.motivo_id} onChange={cambiar('motivo_id')}>
            <option value="">Todos</option>
            {(opciones?.motivos || []).map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
          </Selector>
          <Selector etiqueta="Método de reembolso" value={filtros.metodo} onChange={cambiar('metodo')}>
            <option value="">Todos</option>
            {(opciones?.metodos_reembolso || []).map((m) => <option key={m.codigo} value={m.codigo}>{m.nombre}</option>)}
          </Selector>
          <div className="dev-filtros-acciones">
            <Boton type="submit" disabled={sinFechas || cargando}>{cargando ? 'Consultando…' : 'Ver vista previa'}</Boton>
            <Boton variante="contorno" disabled={sinFechas || exportando || reporte?.sin_resultados} onClick={exportar}>{exportando ? 'Generando…' : 'Exportar Excel'}</Boton>
            <Boton variante="fantasma" onClick={() => { setFiltros(filtrosIniciales()); setReporte(null); setError('') }}>Limpiar</Boton>
          </div>
        </form>
      </Tarjeta>
      {error && <Alerta tono="error" titulo={error} />}
      {cargando && <EstadoCargando texto="Generando la vista previa…" />}
      {!cargando && reporte?.sin_resultados && <EstadoVacio titulo="Sin resultados" texto={reporte.mensaje} />}
      {!cargando && reporte && !reporte.sin_resultados && <>
        <Tarjeta titulo={`Devoluciones · ${reporte.totales.devoluciones.cantidad}`}>
          <Tabla etiqueta="Devoluciones del reporte">
            <thead><tr><th>Código</th><th>Fecha</th><th>Factura</th><th>Cliente</th><th>Tipo</th><th>Motivo</th><th>Método</th><th>Monto</th><th>Estado</th><th>Nota de crédito</th></tr></thead>
            <tbody>
              {reporte.devoluciones.map((d) => (
                <tr key={d.codigo}>
                  <td><Link to={`/devoluciones/${encodeURIComponent(d.codigo)}`}>{d.codigo}</Link></td>
                  <td>{fechaHora(d.fecha)}</td><td>{d.factura_numero}</td><td>{d.cliente_nit || '—'}</td>
                  <td>{d.tipo === 'TOTAL' ? 'Total' : 'Parcial'}</td><td>{d.motivo || '—'}</td><td>{d.metodo_reembolso || '—'}</td>
                  <td className="ui-num">{dinero(d.monto_total)}</td>
                  <td><Chip tono={TONO_ESTADO[d.estado]}>{d.estado}</Chip></td><td>{d.nota_credito || '—'}</td>
                </tr>
              ))}
            </tbody>
          </Tabla>
          <div className="dev-totales">
            <span>Monto total: {dinero(reporte.totales.devoluciones.monto)}</span>
            <span>Rechazadas: {reporte.totales.devoluciones.rechazadas}</span>
            <strong>Sin rechazadas: {dinero(reporte.totales.devoluciones.monto_sin_rechazadas)}</strong>
          </div>
        </Tarjeta>
        <Tarjeta titulo={`Notas de crédito · ${reporte.totales.notas_credito.cantidad}`}>
          {reporte.notas_credito.length === 0 ? <p>Sin notas de crédito en el periodo.</p> : (
            <Tabla etiqueta="Notas de crédito del reporte">
              <thead><tr><th>Número</th><th>Fecha</th><th>Devolución</th><th>Factura</th><th>Motivo</th><th>Método</th><th>Monto</th><th>Estado</th><th>Correo</th></tr></thead>
              <tbody>
                {reporte.notas_credito.map((n) => (
                  <tr key={n.numero}>
                    <td>{n.numero}</td><td>{fechaHora(n.fecha)}</td><td>{n.devolucion_codigo}</td><td>{n.factura_numero}</td>
                    <td>{n.motivo || '—'}</td><td>{n.metodo_reembolso || '—'}</td><td className="ui-num">{dinero(n.monto)}</td>
                    <td>{n.estado}</td><td>{n.enviada_por_correo ? 'Enviada' : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </Tabla>
          )}
          <div className="dev-totales">
            <span>Emitidas: {reporte.totales.notas_credito.emitidas}</span>
            <span>Anuladas: {reporte.totales.notas_credito.anuladas}</span>
            <strong>Monto emitidas: {dinero(reporte.totales.notas_credito.monto_emitidas)}</strong>
          </div>
        </Tarjeta>
      </>}
    </div>
  )
}
