import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import {
  Alerta, AreaTexto, Aviso, Boton, CampoTexto, Chip, EstadoCargando, EstadoError, LineaTiempo, Modal, Tabla, Tarjeta,
} from '../../components/ui'
import {
  emitirNotaCredito, enviarComprobante, generarReembolso, obtenerDevolucion, obtenerHistorial, obtenerNotaCredito,
  procesarDevolucion, rechazarDevolucion, reenviarContabilidad, reenviarInventario, urlPdfNotaCredito,
} from './api.js'
import { dinero, fechaHora, mensajeError, NOMBRE_REEMBOLSO, TONO_ESTADO } from './formato.js'
import { useUsuarioActual } from './useUsuarioActual.js'
import { COMPROBANTE_ACTIVO } from '../pagos'
import './devoluciones.css'

const MAX_MOTIVO_RECHAZO = 300
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function Dato({ titulo, children }) {
  return <p><strong>{titulo}</strong><span>{children ?? '—'}</span></p>
}

const textoReembolso = (r) => {
  if (!r) return null
  if (r.tipo === 'VALE') return `Vale ${r.referencia}`
  if (r.tipo === 'REVERSION_TARJETA') return `Reversión #${r.referencia}`
  return 'Efectivo entregado'
}

// TDSI-71/73/76/77/78/79/81: detalle de una devolución (/devoluciones/:codigo). Desde aquí el
// Encargado emite la nota de crédito (Facturación), genera el reembolso y envía el comprobante
// (Gestión de pagos), procesa la devolución (aviso a Inventario) o la rechaza.
export default function DetalleDevolucion() {
  const { codigo } = useParams()
  const usuario = useUsuarioActual()
  const [devolucion, setDevolucion] = useState(null)
  const [historial, setHistorial] = useState([])
  const [nota, setNota] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState('')
  const [aviso, setAviso] = useState(null)
  const [modal, setModal] = useState(null) // 'rechazo' | 'comprobante'
  const [motivoRechazo, setMotivoRechazo] = useState('')
  const [correo, setCorreo] = useState('')

  const cargar = useCallback(async () => {
    setError(null)
    try {
      const [{ data }, hist] = await Promise.all([obtenerDevolucion(codigo), obtenerHistorial(codigo).catch(() => null)])
      setDevolucion(data)
      setHistorial(hist?.data?.historial || [])
      if (data.nota_credito?.numero) {
        obtenerNotaCredito(data.nota_credito.numero).then((r) => setNota(r.data)).catch(() => setNota(null))
      } else {
        setNota(null)
      }
    } catch (err) {
      setError(err)
    } finally {
      setCargando(false)
    }
  }, [codigo])

  useEffect(() => { cargar() }, [cargar])

  async function ejecutar(nombre, accion) {
    setOcupado(nombre)
    setAviso(null)
    try {
      const r = await accion()
      setAviso({ tono: 'exito', titulo: r?.mensaje || 'Listo.' })
      setModal(null)
      await cargar()
    } catch (err) {
      setAviso({ tono: 'error', titulo: mensajeError(err) })
    } finally {
      setOcupado('')
    }
  }

  if (cargando) return <div className="dev-pagina"><EstadoCargando texto="Cargando la devolución…" /></div>
  if (error) {
    return (
      <div className="dev-pagina">
        <Link to="/devoluciones/lista" className="dev-enlace"><ArrowLeft size={16} /> Volver a Devoluciones</Link>
        <EstadoError titulo={error.status === 404 ? 'Devolución no encontrada' : 'No se pudo cargar la devolución'} texto={mensajeError(error)} onReintentar={error.status === 404 ? undefined : cargar} />
      </div>
    )
  }

  const d = devolucion
  const rechazada = d.estado === 'RECHAZADA'
  const procesada = d.estado === 'PROCESADA'
  const reembolsoConError = d.reembolso?.tipo === 'REVERSION_TARJETA' && d.reembolso.estado === 'ERROR'
  const puedeReembolsar = !rechazada && (!d.reembolso || reembolsoConError)
  const puedeNota = !rechazada && !d.nota_credito
  const puedeComprobante = !rechazada && (d.nota_credito || (d.reembolso && d.reembolso.estado === 'PROCESADO'))
  const puedeRechazar = d.estado === 'PENDIENTE' && !d.reembolso && !d.nota_credito
  const puedeProcesar = d.estado === 'PENDIENTE' || d.estado === 'APROBADA'
  const motivoValido = motivoRechazo.trim().length > 0 && motivoRechazo.length <= MAX_MOTIVO_RECHAZO

  const eventos = historial.map((h, i) => ({
    id: `${h.fecha}-${i}`,
    titulo: h.estado_anterior ? `${h.estado_anterior} → ${h.estado_nuevo}` : `Registrada (${h.estado_nuevo})`,
    detalle: [fechaHora(h.fecha), h.usuario, h.comentario].filter(Boolean).join(' · '),
    hecho: true,
  }))

  return (
    <div className="dev-pagina">
      <Link to="/devoluciones/lista" className="dev-enlace"><ArrowLeft size={16} /> Volver a Devoluciones</Link>
      <div className="dev-titulo-fila">
        <h1>Devolución {d.codigo}</h1>
        <Chip tono={TONO_ESTADO[d.estado]}>{d.estado}</Chip>
      </div>
      {aviso && <Aviso tono={aviso.tono} titulo={aviso.titulo} onCerrar={() => setAviso(null)} />}

      <div className="dev-columnas">
        <div className="dev-principal">
          <Tarjeta titulo="Datos de la devolución">
            <div className="dev-datos">
              <Dato titulo="Factura">{d.factura_numero}</Dato>
              <Dato titulo="NIT / CI">{d.cliente_nit}</Dato>
              <Dato titulo="Fecha de registro">{fechaHora(d.fecha)}</Dato>
              <Dato titulo="Fecha de la venta">{fechaHora(d.fecha_venta)}</Dato>
              <Dato titulo="Tipo">{d.tipo === 'TOTAL' ? 'Total' : 'Parcial'}</Dato>
              <Dato titulo="Motivo">{d.motivo?.nombre}</Dato>
              <Dato titulo="Pago original">{d.metodo_pago_original}</Dato>
              <Dato titulo="Opción de reembolso">{d.opcion_reembolso?.nombre}</Dato>
              <Dato titulo="Registrado por">{d.creado_por}</Dato>
              <Dato titulo="Dentro de plazo">{d.dentro_de_plazo ? 'Sí' : 'No'}</Dato>
              {d.autorizacion && <Dato titulo="Autorizado por">{`${d.autorizacion.nombre || d.autorizacion.supervisor_id} · ${fechaHora(d.autorizacion.fecha)}`}</Dato>}
            </div>
            {d.observaciones && <p className="dev-nota"><strong>Observaciones:</strong> {d.observaciones}</p>}
            {d.rechazo && (
              <Alerta tono="error" titulo="Motivo del rechazo">
                {d.rechazo.motivo} {d.rechazo.usuario && `· ${d.rechazo.usuario}`} {d.rechazo.fecha && `· ${fechaHora(d.rechazo.fecha)}`}
              </Alerta>
            )}
          </Tarjeta>

          <Tarjeta titulo="Ítems devueltos">
            <Tabla etiqueta="Ítems devueltos">
              <thead><tr><th>Producto</th><th>Cantidad</th><th>Precio unitario</th><th>Subtotal</th><th>Condición</th></tr></thead>
              <tbody>
                {d.items.map((it) => (
                  <tr key={it.item_id}>
                    <td>{it.descripcion}</td><td>{it.cantidad}</td>
                    <td className="ui-num">{dinero(it.precio_unitario)}</td><td className="ui-num">{dinero(it.subtotal)}</td>
                    <td>{it.condicion === 'MERMA' ? 'Merma' : 'Reingreso'}</td>
                  </tr>
                ))}
              </tbody>
            </Tabla>
            <div className="dev-totales"><strong>Monto a devolver: {dinero(d.monto_total)}</strong></div>
          </Tarjeta>

          <Tarjeta titulo="Historial">
            {eventos.length ? <LineaTiempo eventos={eventos} /> : <p>Sin cambios de estado registrados.</p>}
            {/* TDSI-1087: enlaces al comprobante de reembolso y al vale */}
            <div className="dev-enlaces">
              {d.envio_comprobante_id && COMPROBANTE_ACTIVO && <Link className="dev-enlace" to={`/devoluciones/${encodeURIComponent(d.codigo)}/comprobante`}>Comprobante de reembolso</Link>}
              {d.reembolso?.tipo === 'VALE' && d.reembolso.referencia && <Link className="dev-enlace" to={`/devoluciones/vales?codigo=${encodeURIComponent(d.reembolso.referencia)}`}>Vale {d.reembolso.referencia}</Link>}
            </div>
          </Tarjeta>
        </div>

        <aside className="dev-resumen">
          <Tarjeta titulo="Acciones">
            <div className="dev-acciones-columna">
              {puedeNota && <Boton ancho disabled={!!ocupado} onClick={() => ejecutar('nota', () => emitirNotaCredito(d.codigo, usuario))}>{ocupado === 'nota' ? 'Emitiendo…' : 'Emitir nota de crédito'}</Boton>}
              {puedeReembolsar && (
                <Boton ancho disabled={!!ocupado} onClick={() => ejecutar('reembolso', () => generarReembolso(d.codigo, usuario))}>
                  {ocupado === 'reembolso' ? 'Procesando…' : reembolsoConError ? 'Reintentar reversión' : `Generar reembolso (${NOMBRE_REEMBOLSO[d.opcion_reembolso?.codigo] || '—'})`}
                </Boton>
              )}
              {puedeComprobante && <Boton ancho variante="secundario" disabled={!!ocupado} onClick={() => setModal('comprobante')}>Enviar comprobante al cliente</Boton>}
              {puedeProcesar && <Boton ancho variante="secundario" disabled={!!ocupado} onClick={() => ejecutar('procesar', () => procesarDevolucion(d.codigo, usuario))}>{ocupado === 'procesar' ? 'Procesando…' : 'Procesar y avisar a Inventario'}</Boton>}
              {puedeRechazar && <Boton ancho variante="peligro" disabled={!!ocupado} onClick={() => setModal('rechazo')}>Rechazar devolución</Boton>}
              {(rechazada || (procesada && !puedeReembolsar && !puedeNota && !puedeComprobante)) && <p className="dev-nota">No hay acciones pendientes.</p>}
            </div>
          </Tarjeta>

          <Tarjeta titulo="Nota de crédito">
            {d.nota_credito ? (
              <div className="dev-datos dev-datos-una">
                <Dato titulo="Número">{d.nota_credito.numero}</Dato>
                <Dato titulo="Monto">{dinero(d.nota_credito.monto)}</Dato>
                <Dato titulo="Estado">{d.nota_credito.estado}</Dato>
                <Dato titulo="Emitida">{fechaHora(d.nota_credito.emitida_en)}</Dato>
                {nota?.factura_original && <Dato titulo="Factura original">{nota.factura_original.numero}</Dato>}
                {nota?.contabilidad && <Dato titulo="Contabilidad">{`${nota.contabilidad.texto || nota.contabilidad.estado}${nota.contabilidad.numero_asiento ? ` · asiento N.º ${nota.contabilidad.numero_asiento}` : ''}`}</Dato>}
                {nota?.contabilidad?.puede_reenviar && nota.contabilidad.reenviar_url && (
                  <Boton variante="contorno" disabled={!!ocupado} onClick={() => ejecutar('contabilidad', async () => {
                    await reenviarContabilidad(nota.contabilidad.reenviar_url)
                    return { mensaje: 'Nota de crédito reenviada a Contabilidad.' }
                  })}>Reenviar a Contabilidad</Boton>
                )}
                <a className="dev-enlace" href={urlPdfNotaCredito(d.nota_credito.numero)} target="_blank" rel="noreferrer">Ver PDF</a>
              </div>
            ) : <p>Sin nota de crédito.</p>}
          </Tarjeta>

          <Tarjeta titulo="Reembolso">
            {d.reembolso ? (
              <div className="dev-datos dev-datos-una">
                <Dato titulo="Tipo">{NOMBRE_REEMBOLSO[d.reembolso.tipo]}</Dato>
                <Dato titulo="Referencia">{textoReembolso(d.reembolso)}</Dato>
                <Dato titulo="Monto">{dinero(d.reembolso.monto)}</Dato>
                <Dato titulo="Estado"><Chip tono={d.reembolso.estado === 'PROCESADO' ? 'exito' : d.reembolso.estado === 'ERROR' ? 'error' : 'advertencia'}>{d.reembolso.estado}</Chip></Dato>
                {d.reembolso.procesado_en && <Dato titulo="Procesado">{fechaHora(d.reembolso.procesado_en)}</Dato>}
              </div>
            ) : <p>Todavía no se generó el reembolso.</p>}
            {d.envio_comprobante_id && COMPROBANTE_ACTIVO && <Link className="dev-enlace" to={`/devoluciones/${encodeURIComponent(d.codigo)}/comprobante`}>Ver comprobante enviado</Link>}
          </Tarjeta>

          <Tarjeta titulo="Aviso a Inventario">
            {d.inventario ? (
              <div className="dev-datos dev-datos-una">
                <Dato titulo="Estado">{d.inventario.texto}</Dato>
                <Dato titulo="Intentos">{d.inventario.intentos}</Dato>
                {d.inventario.ultimo_error && <Dato titulo="Último error">{d.inventario.ultimo_error}</Dato>}
                {d.inventario.motivo_rechazo && <Dato titulo="Motivo de Inventario">{d.inventario.motivo_rechazo}</Dato>}
                {d.inventario.puede_reenviar && <Boton variante="contorno" disabled={!!ocupado} onClick={() => ejecutar('inventario', () => reenviarInventario(d.codigo))}>Reenviar</Boton>}
              </div>
            ) : <p>Se avisa a Inventario al procesar la devolución.</p>}
          </Tarjeta>
        </aside>
      </div>

      <Modal abierto={modal === 'rechazo'} titulo={`Rechazar ${d.codigo}`} onCerrar={() => setModal(null)}
        acciones={<>
          <Boton variante="fantasma" onClick={() => setModal(null)}>Cancelar</Boton>
          <Boton variante="peligro" disabled={!motivoValido || !!ocupado} onClick={() => ejecutar('rechazo', () => rechazarDevolucion(d.codigo, motivoRechazo.trim(), usuario))}>Rechazar</Boton>
        </>}>
        <p>¿Seguro que deseas rechazar la devolución? No generará reembolso ni aviso a Inventario.</p>
        <AreaTexto etiqueta="Motivo del rechazo" value={motivoRechazo} maxLength={MAX_MOTIVO_RECHAZO} onChange={(e) => setMotivoRechazo(e.target.value)} />
      </Modal>

      <Modal abierto={modal === 'comprobante'} titulo="Enviar comprobante al cliente" onCerrar={() => setModal(null)}
        acciones={<>
          <Boton variante="fantasma" onClick={() => setModal(null)}>Cancelar</Boton>
          <Boton disabled={!CORREO.test(correo.trim()) || !!ocupado} onClick={() => ejecutar('comprobante', async () => {
            await enviarComprobante(d.codigo, correo.trim(), usuario)
            return { mensaje: `Comprobante enviado a ${correo.trim()}.` }
          })}>Enviar</Boton>
        </>}>
        <CampoTexto etiqueta="Correo del cliente" type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} maxLength={120} />
      </Modal>
    </div>
  )
}
