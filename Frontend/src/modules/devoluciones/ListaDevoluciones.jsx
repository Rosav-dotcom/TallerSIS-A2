import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Boton, CampoTexto, Chip, EstadoCargando, EstadoError, EstadoVacio, Selector, Tabla, Tarjeta } from '../../components/ui'
import { listarDevoluciones } from './api.js'
import { dinero, fechaHora, mensajeError, TONO_ESTADO } from './formato.js'
import './devoluciones.css'

const SIN_FILTROS = { codigo: '', estado: '', desde: '', hasta: '' }

// TDSI-71/77: "Devoluciones" del Encargado. Lista con filtros por código, estado y fechas
// (GET /api/devoluciones). Cada fila abre el detalle.
export default function ListaDevoluciones() {
  const [borrador, setBorrador] = useState(SIN_FILTROS)
  const [filtros, setFiltros] = useState(SIN_FILTROS)
  const [filas, setFilas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [intento, setIntento] = useState(0)
  const cambiar = (campo) => (e) => setBorrador((f) => ({ ...f, [campo]: e.target.value }))

  useEffect(() => {
    let vigente = true
    setCargando(true)
    setError(null)
    listarDevoluciones(filtros)
      .then(({ data }) => vigente && setFilas(Array.isArray(data) ? data : []))
      .catch((err) => vigente && setError(err))
      .finally(() => vigente && setCargando(false))
    return () => { vigente = false }
  }, [filtros, intento])

  function buscar(e) {
    e.preventDefault()
    setFiltros({ ...borrador, codigo: borrador.codigo.trim() })
  }

  return (
    <div className="dev-pagina">
      <h1>Devoluciones</h1>
      <p className="dev-descripcion">Consulta las devoluciones registradas y su estado.</p>
      <Tarjeta titulo="Filtros">
        <form className="dev-filtros" onSubmit={buscar}>
          <CampoTexto etiqueta="Código" placeholder="DEV-000123" value={borrador.codigo} onChange={cambiar('codigo')} maxLength={20} />
          <Selector etiqueta="Estado" value={borrador.estado} onChange={cambiar('estado')}>
            <option value="">Todos</option>
            {['PENDIENTE', 'PROCESADA', 'RECHAZADA'].map((s) => <option key={s} value={s}>{s}</option>)}
          </Selector>
          <CampoTexto etiqueta="Desde" type="date" value={borrador.desde} onChange={cambiar('desde')} />
          <CampoTexto etiqueta="Hasta" type="date" value={borrador.hasta} onChange={cambiar('hasta')} />
          <div className="dev-filtros-acciones">
            <Boton type="submit">Buscar</Boton>
            <Boton variante="fantasma" onClick={() => { setBorrador(SIN_FILTROS); setFiltros(SIN_FILTROS) }}>Limpiar</Boton>
          </div>
        </form>
      </Tarjeta>
      {cargando && <EstadoCargando texto="Cargando devoluciones…" />}
      {!cargando && error && <EstadoError titulo="No se pudieron cargar las devoluciones" texto={mensajeError(error)} onReintentar={() => setIntento((n) => n + 1)} />}
      {!cargando && !error && filas.length === 0 && <EstadoVacio titulo="Sin resultados" texto="No hay devoluciones con los filtros elegidos." />}
      {!cargando && !error && filas.length > 0 && (
        <Tarjeta titulo={`${filas.length} devoluciones`}>
          <Tabla etiqueta="Devoluciones registradas">
            <thead><tr><th>Código</th><th>Factura</th><th>Cliente</th><th>Fecha</th><th>Tipo</th><th>Motivo</th><th>Monto</th><th>Estado</th><th /></tr></thead>
            <tbody>
              {filas.map((d) => (
                <tr key={d.codigo}>
                  <td><Link to={`/devoluciones/${encodeURIComponent(d.codigo)}`}>{d.codigo}</Link></td>
                  <td>{d.factura_numero}</td>
                  <td>{d.cliente_nit || '—'}</td>
                  <td>{fechaHora(d.fecha)}</td>
                  <td>{d.tipo === 'TOTAL' ? 'Total' : 'Parcial'}</td>
                  <td>{d.motivo || '—'}</td>
                  <td className="ui-num">{dinero(d.monto_total)}</td>
                  <td><Chip tono={TONO_ESTADO[d.estado]}>{d.estado}</Chip></td>
                  <td><Link className="dev-enlace" to={`/devoluciones/${encodeURIComponent(d.codigo)}`}>Ver detalle</Link></td>
                </tr>
              ))}
            </tbody>
          </Tabla>
        </Tarjeta>
      )}
    </div>
  )
}
