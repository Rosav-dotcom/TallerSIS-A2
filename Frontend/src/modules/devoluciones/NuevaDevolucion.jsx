import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ScanBarcode, Search } from 'lucide-react'
import {
  Alerta, AreaTexto, Boton, BotonOpcion, CampoPin, CampoTexto, Casilla, EstadoCargando, EstadoError, EstadoVacio, Icono,
  Modal, Pasos, Selector, Tabla, Tarjeta,
} from '../../components/ui'
import useNuevaDevolucion from './useNuevaDevolucion.js'
import { listarMotivos, listarSupervisores, obtenerLimiteAutorizacion, registrarDevolucion } from './api.js'
import { mensajeError } from './formato.js'
import { useUsuarioActual } from './useUsuarioActual.js'
import './devoluciones.css'

const MAX_OBSERVACIONES = 300
const PASOS = ['Comprobante', 'Ítems', 'Motivo', 'Reembolso']
const centavos = (v) => Math.round(Number(v || 0) * 100)

const dinero = (valor) => `Bs ${Number(valor || 0).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const fecha = (valor) => valor ? new Date(valor).toLocaleString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'

function DetalleComprobante({ comprobante }) {
  return (
    <Tarjeta titulo={`Comprobante ${comprobante.numero}`}>
      <div className="dev-datos">
        <p><strong>Cliente</strong><span>{comprobante.cliente_nombre || 'Sin nombre'}</span></p>
        <p><strong>NIT / CI</strong><span>{comprobante.cliente_nit || '—'}</span></p>
        <p><strong>Fecha de emisión</strong><span>{fecha(comprobante.fecha)}</span></p>
        <p><strong>Canal</strong><span>{comprobante.canal || '—'}</span></p>
        <p><strong>Estado</strong><span>{comprobante.estado || '—'}</span></p>
        <p><strong>Pago original</strong><span>{comprobante.metodo_pago || 'No registrado'}</span></p>
      </div>
      <h3 className="dev-subtitulo">Ítems de la compra</h3>
      <Tabla etiqueta="Productos del comprobante">
        <thead><tr><th>Producto</th><th>Cantidad</th><th>Precio unitario</th><th>Subtotal</th></tr></thead>
        <tbody>
          {(comprobante.items || []).map((item, i) => <tr key={`${item.descripcion}-${i}`}>
            <td>{item.descripcion}</td><td>{item.cantidad}</td>
            <td className="ui-num">{dinero(item.precio_unitario)}</td>
            <td className="ui-num">{dinero(item.subtotal)}</td>
          </tr>)}
        </tbody>
      </Tabla>
      <div className="dev-totales">
        <span>Subtotal: {dinero(comprobante.subtotal)}</span>
        <span>Descuento: {dinero(comprobante.descuento)}</span>
        <span>Impuesto: {dinero(comprobante.impuesto)}</span>
        <strong>Total: {dinero(comprobante.total)}</strong>
      </div>
      {comprobante.metodos_pago?.length > 1 && <div className="dev-metodos">
        {comprobante.metodos_pago.map((p, i) => <span key={i}>{p.metodo}: {dinero(p.monto)}</span>)}
      </div>}
    </Tarjeta>
  )
}

// Paso 2: qué ítems y cuántas unidades se devuelven, y en qué condición vuelven (TDSI-70/77).
function PasoItems({ items, seleccion, setSeleccion }) {
  const cambiar = (id, cambios) => setSeleccion((s) => ({ ...s, [id]: { ...s[id], ...cambios } }))
  return (
    <Tarjeta titulo="Paso 2 · Ítems a devolver">
      <p>Marca los productos que el cliente devuelve, la cantidad y su condición.</p>
      <Tabla etiqueta="Ítems a devolver">
        <thead><tr><th>Devolver</th><th>Producto</th><th>Comprado</th><th>Cantidad</th><th>Condición</th><th>Subtotal</th></tr></thead>
        <tbody>
          {items.map((it) => {
            const sel = seleccion[it.item_id] || {}
            const cantidad = Number(sel.cantidad || 0)
            const excede = cantidad > it.cantidad
            return (
              <tr key={it.item_id}>
                <td><Casilla checked={!!sel.marcado} onChange={(e) => cambiar(it.item_id, { marcado: e.target.checked, cantidad: sel.cantidad || String(it.cantidad) })}><span className="ui-solo-lector">Devolver {it.descripcion}</span></Casilla></td>
                <td>{it.descripcion}</td>
                <td>{it.cantidad}</td>
                <td>
                  <input className="dev-cantidad" type="number" min="0.01" step="0.01" max={it.cantidad} disabled={!sel.marcado}
                    aria-label={`Cantidad de ${it.descripcion}`} aria-invalid={excede}
                    value={sel.cantidad ?? ''} onChange={(e) => cambiar(it.item_id, { cantidad: e.target.value })} />
                  {excede && <small className="dev-error">Máximo {it.cantidad}</small>}
                </td>
                <td>
                  <select className="dev-condicion" disabled={!sel.marcado} aria-label={`Condición de ${it.descripcion}`}
                    value={sel.condicion || 'REINGRESO'} onChange={(e) => cambiar(it.item_id, { condicion: e.target.value })}>
                    <option value="REINGRESO">Reingreso (buen estado)</option>
                    <option value="MERMA">Merma (dañado / vencido)</option>
                  </select>
                </td>
                <td className="ui-num">{sel.marcado ? dinero(cantidad * it.precio_unitario) : '—'}</td>
              </tr>
            )
          })}
        </tbody>
      </Tabla>
    </Tarjeta>
  )
}

// Modal de autorización del Supervisor (TDSI-80): monto mayor al límite.
function ModalAutorizacion({ abierto, detalle, onCerrar, onAutorizar, enviando, error }) {
  const [supervisores, setSupervisores] = useState([])
  const [supervisor, setSupervisor] = useState('')
  const [pin, setPin] = useState('')
  useEffect(() => {
    if (!abierto) return
    setPin('')
    listarSupervisores()
      .then(({ data }) => setSupervisores((data || []).filter((s) => s.activo !== false && !s.bloqueado)))
      .catch(() => setSupervisores([]))
  }, [abierto])
  return (
    <Modal abierto={abierto} titulo="Requiere autorización del Supervisor" onCerrar={onCerrar}
      acciones={<>
        <Boton variante="fantasma" onClick={onCerrar}>Cancelar</Boton>
        <Boton disabled={!supervisor || pin.length < 4 || enviando} onClick={() => onAutorizar({ supervisor_id: supervisor, pin })}>{enviando ? 'Validando…' : 'Autorizar y registrar'}</Boton>
      </>}>
      <p>El monto {detalle?.monto_total !== undefined && <strong>{dinero(detalle.monto_total)}</strong>} supera el límite de {dinero(detalle?.limite)}. Un supervisor debe ingresar su PIN.</p>
      {error && <Alerta tono="error" titulo={error} />}
      <Selector etiqueta="Supervisor" value={supervisor} onChange={(e) => setSupervisor(e.target.value)}>
        <option value="">Selecciona…</option>
        {supervisores.map((s) => <option key={s.usuario} value={s.usuario}>{s.nombre} ({s.usuario})</option>)}
      </Selector>
      {supervisores.length === 0 && <CampoTexto etiqueta="Usuario del supervisor" value={supervisor} onChange={(e) => setSupervisor(e.target.value.trim())} maxLength={60} />}
      <CampoPin value={pin} onChange={setPin} longitud={4} />
    </Modal>
  )
}

export default function NuevaDevolucion() {
  const { consulta, setConsulta, comprobante, compras, cargando, error, buscar, elegirCompra, reintentar } = useNuevaDevolucion()
  const usuario = useUsuarioActual()
  const [paso, setPaso] = useState(0)
  const [seleccion, setSeleccion] = useState({})
  const [motivos, setMotivos] = useState([])
  const [motivoId, setMotivoId] = useState('')
  const [observaciones, setObservaciones] = useState('')
  const [opcion, setOpcion] = useState('')
  const [limite, setLimite] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [errorRegistro, setErrorRegistro] = useState('')
  const [autorizacion, setAutorizacion] = useState(null) // { monto_total, limite, error }
  const [registrada, setRegistrada] = useState(null)
  const [intentoMotivo, setIntentoMotivo] = useState(false)

  useEffect(() => {
    listarMotivos().then(({ data }) => setMotivos(data || [])).catch(() => setMotivos([]))
    obtenerLimiteAutorizacion().then(({ data }) => setLimite(Number(data?.limite))).catch(() => setLimite(null))
  }, [])

  // Al cambiar de comprobante se empieza de nuevo
  useEffect(() => {
    setPaso(0)
    setSeleccion({})
    setOpcion('')
    setErrorRegistro('')
  }, [comprobante?.numero])

  const items = useMemo(() => (comprobante?.items || []).filter((it) => it.item_id), [comprobante])
  const elegidos = items.filter((it) => seleccion[it.item_id]?.marcado)
  const itemsValidos = elegidos.length > 0 && elegidos.every((it) => {
    const c = Number(seleccion[it.item_id].cantidad)
    return c > 0 && c <= it.cantidad
  })
  const montoC = elegidos.reduce((t, it) => t + Math.round(Number(seleccion[it.item_id].cantidad) * centavos(it.precio_unitario)), 0)
  const monto = montoC / 100
  const fueraDePlazo = comprobante?.plazo && !comprobante.plazo.dentro_de_plazo
  const opciones = comprobante?.opciones_reembolso || []
  const pideAutorizacion = limite !== null && Number.isFinite(limite) && monto > limite

  const puedeContinuar = [
    !!comprobante && !fueraDePlazo,
    itemsValidos,
    observaciones.length <= MAX_OBSERVACIONES,
    !!opcion && !!usuario,
  ][paso]

  async function registrar(datosAutorizacion) {
    setEnviando(true)
    setErrorRegistro('')
    try {
      const { data } = await registrarDevolucion({
        factura_numero: comprobante.numero,
        items: elegidos.map((it) => ({ item_id: it.item_id, cantidad: Number(seleccion[it.item_id].cantidad), condicion: seleccion[it.item_id].condicion || 'REINGRESO' })),
        motivo_id: Number(motivoId),
        observaciones: observaciones.trim() || undefined,
        opcion_reembolso: opcion,
        creado_por: usuario,
        ...(datosAutorizacion && { autorizacion: datosAutorizacion }),
      })
      setAutorizacion(null)
      setRegistrada(data)
    } catch (err) {
      if (err.status === 403 && err.detalle) {
        setAutorizacion({ monto_total: err.detalle.monto_total ?? monto, limite: err.detalle.limite ?? limite })
      } else if (err.status === 401 && datosAutorizacion) {
        setAutorizacion((a) => ({ ...a, error: err.message || 'PIN inválido' }))
      } else {
        setAutorizacion(null)
        setErrorRegistro(mensajeError(err))
      }
    } finally {
      setEnviando(false)
    }
  }

  function siguiente() {
    // TDSI-1010/1104: sin motivo no se avanza y se muestra "Seleccione un motivo"
    if (paso === 2 && !motivoId) return setIntentoMotivo(true)
    if (paso < 3) return setPaso(paso + 1)
    if (pideAutorizacion) return setAutorizacion({ monto_total: monto, limite })
    registrar()
  }

  function nuevaDevolucion() {
    setRegistrada(null)
    setSeleccion({})
    setMotivoId('')
    setObservaciones('')
    setOpcion('')
    setPaso(0)
    setConsulta('')
  }

  if (registrada) {
    return (
      <div className="dev-pagina">
        <h1>Devolución registrada</h1>
        <Pasos pasos={PASOS} actual={4} />
        <Tarjeta titulo={`Código ${registrada.codigo}`}>
          <Alerta tono="exito" titulo={`La devolución ${registrada.codigo} quedó ${registrada.estado}.`}>
            Monto a devolver: {dinero(registrada.monto_total)} · Reembolso: {registrada.opcion_reembolso?.nombre || '—'}
          </Alerta>
          <p>Continúa en el detalle para emitir la nota de crédito, generar el reembolso, enviar el comprobante al cliente y procesar la devolución.</p>
          <div className="dev-acciones">
            <Boton variante="contorno" onClick={nuevaDevolucion}>Nueva devolución</Boton>
            <Link className="ui-boton ui-boton--primario" to={`/devoluciones/${encodeURIComponent(registrada.codigo)}`}>Ir al detalle</Link>
          </div>
        </Tarjeta>
      </div>
    )
  }

  return (
    <div className="dev-pagina">
      <h1>Nueva devolución</h1>
      <p className="dev-descripcion">Busca el comprobante original y completa los pasos para registrar la devolución.</p>
      <Pasos pasos={PASOS} actual={paso} />
      <div className="dev-columnas">
        <div className="dev-principal">
          {paso === 0 && <>
            <Tarjeta titulo="Paso 1 · Comprobante">
              <form onSubmit={buscar} className="dev-busqueda">
                <label htmlFor="dev-consulta">Código de barras, N.º de factura o NIT/CI</label>
                <div className="dev-busqueda-fila">
                  <span className="dev-control">
                    <Icono icono={Search} />
                    <input id="dev-consulta" value={consulta} maxLength={100} onChange={(e) => setConsulta(e.target.value)}
                      placeholder="Factura o NIT" autoComplete="off" aria-describedby="dev-lector" />
                    <span title="Utiliza un lector de código de barras compatible con teclado"><Icono icono={ScanBarcode} /></span>
                  </span>
                  <Boton type="submit" disabled={cargando}>Buscar</Boton>
                </div>
                <small id="dev-lector">Puedes escanear el código de barras con un lector tipo teclado y presionar Enter.</small>
              </form>
            </Tarjeta>
            {cargando && <EstadoCargando texto="Buscando comprobantes…" />}
            {!cargando && error && (error === 'Comprobante no encontrado o anulado' ?
              <Alerta tono="error" titulo={error} /> :
              <EstadoError titulo="No se pudo completar la búsqueda" texto={error} onReintentar={reintentar} />)}
            {!cargando && compras.length > 0 && <Tarjeta titulo="Compras del cliente">
              <p>Selecciona la factura que deseas consultar.</p>
              <Tabla etiqueta="Compras del cliente"><thead><tr><th>Factura</th><th>Cliente</th><th>Fecha</th><th>Importe</th><th>Acción</th></tr></thead>
                <tbody>{compras.map((c) => <tr key={c.numero}>
                  <td>{c.numero}</td><td>{c.cliente_nombre}</td><td>{fecha(c.fecha)}</td><td className="ui-num">{dinero(c.total)}</td>
                  <td><Boton variante="contorno" onClick={() => elegirCompra(c.numero)}>Ver detalle</Boton></td>
                </tr>)}</tbody>
              </Tabla>
            </Tarjeta>}
            {!cargando && comprobante && <>
              {comprobante.plazo && (
                <Alerta tono={fueraDePlazo ? 'error' : 'exito'} titulo={fueraDePlazo ? 'Fuera de plazo: no se puede continuar con la devolución' : 'Dentro de plazo'}>
                  {comprobante.plazo.dias_transcurridos} de {comprobante.plazo.plazo_dias} días hábiles transcurridos · Fecha límite: {comprobante.plazo.fecha_limite?.split('-').reverse().join('/')}
                </Alerta>
              )}
              <DetalleComprobante comprobante={comprobante} />
            </>}
            {!cargando && !error && !comprobante && compras.length === 0 && <EstadoVacio titulo="Busca un comprobante" texto="Introduce el número de factura, NIT/CI o código de barras para ver la compra original." />}
          </>}

          {paso === 1 && <PasoItems items={items} seleccion={seleccion} setSeleccion={setSeleccion} />}

          {paso === 2 && (
            <Tarjeta titulo="Paso 3 · Motivo">
              <Selector etiqueta="Motivo de la devolución" value={motivoId} error={intentoMotivo && !motivoId ? 'Seleccione un motivo' : undefined} onChange={(e) => setMotivoId(e.target.value)}>
                <option value="">Selecciona un motivo…</option>
                {motivos.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
              </Selector>
              <AreaTexto etiqueta="Observaciones (opcional)" value={observaciones} maxLength={MAX_OBSERVACIONES} onChange={(e) => setObservaciones(e.target.value)} />
            </Tarjeta>
          )}

          {paso === 3 && (
            <Tarjeta titulo="Paso 4 · Reembolso">
              {/* TDSI-1108: método de pago original encima del selector */}
              <p className="dev-pago-original"><strong>Pago original:</strong> {comprobante?.metodo_pago || 'No registrado'}</p>
              <p>Elige cómo se devuelve el dinero al cliente. Las opciones dependen de cómo pagó la compra. Pasa el mouse por una opción deshabilitada para ver por qué.</p>
              <div className="dev-opciones">
                {opciones.map((o) => (
                  // TDSI-1015/1078: un botón deshabilitado no recibe el mouse; el tooltip va en su contenedor
                  <span key={o.codigo} className="dev-opcion" title={o.habilitada ? undefined : o.explicacion || 'Opción no disponible para esta compra'}>
                    <BotonOpcion activa={opcion === o.codigo} disabled={!o.habilitada} onClick={() => setOpcion(o.codigo)}>
                      {o.nombre}
                    </BotonOpcion>
                  </span>
                ))}
              </div>
              {opciones.filter((o) => !o.habilitada && o.explicacion).map((o) => <p key={o.codigo} className="dev-nota">{o.nombre}: {o.explicacion}</p>)}
              {pideAutorizacion && <Alerta tono="advertencia" titulo={`El monto supera el límite de ${dinero(limite)}: se pedirá el PIN de un supervisor.`} />}
              {!usuario && <Alerta tono="error" titulo="No se reconoce el usuario de la sesión. Vuelve a iniciar sesión." />}
            </Tarjeta>
          )}

          {errorRegistro && <Alerta tono="error" titulo={errorRegistro} />}
          <div className="dev-acciones">
            {paso > 0 && <Boton variante="contorno" onClick={() => setPaso(paso - 1)} disabled={enviando}>Atrás</Boton>}
            <Boton onClick={siguiente} disabled={!puedeContinuar || enviando}>{paso < 3 ? 'Continuar' : enviando ? 'Registrando…' : 'Registrar devolución'}</Boton>
          </div>
        </div>
        <aside className="dev-resumen">
          <Tarjeta titulo="Resumen">
            {comprobante ? <>
              <p><strong>Factura</strong><span>{comprobante.numero}</span></p>
              <p><strong>Cliente</strong><span>{comprobante.cliente_nombre || '—'}</span></p>
              <p><strong>Método de pago</strong><span>{comprobante.metodo_pago || '—'}</span></p>
              <p><strong>Ítems a devolver</strong><span>{elegidos.length} de {items.length}</span></p>
              {motivoId && <p><strong>Motivo</strong><span>{motivos.find((m) => String(m.id) === String(motivoId))?.nombre}</span></p>}
              {observaciones.trim() && <p><strong>Observaciones</strong><span>{observaciones.trim()}</span></p>}
              {opcion && <p><strong>Reembolso</strong><span>{opciones.find((o) => o.codigo === opcion)?.nombre}</span></p>}
              <p className="dev-resumen-total"><strong>Total compra</strong><strong>{dinero(comprobante.total)}</strong></p>
              <p className="dev-resumen-total"><strong>A devolver</strong><strong>{dinero(monto)}</strong></p>
            </> : <p>Selecciona un comprobante para ver los datos de la operación.</p>}
          </Tarjeta>
        </aside>
      </div>
      <ModalAutorizacion abierto={!!autorizacion} detalle={autorizacion} error={autorizacion?.error} enviando={enviando}
        onCerrar={() => setAutorizacion(null)} onAutorizar={registrar} />
    </div>
  )
}
