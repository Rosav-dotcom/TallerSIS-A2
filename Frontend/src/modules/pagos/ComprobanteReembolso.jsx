import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { EstadoCargando, EstadoError, EstadoVacio } from '../../components/ui'
import CorreoCliente from './CorreoCliente.jsx'
import DatosComprobante from './DatosComprobante.jsx'
import ReenviarCorreoModal from './ReenviarCorreoModal.jsx'
import ReversionTarjeta from './ReversionTarjeta.jsx'
import { mensajeDeError } from './formato.js'
import { useComprobanteReembolso } from './useComprobanteReembolso.js'
import { useReversion } from './useReversion.js'
import './pagos.css'

// TDSI-236: página "Comprobante de reembolso" (/devoluciones/:codigo/comprobante). La abre el
// Encargado de Devoluciones desde el detalle de la devolución (Equipo 1 solo enlaza aquí).
function ComprobanteReembolso() {
  const { codigo } = useParams()
  const c = useComprobanteReembolso(codigo)
  const [corrigiendo, setCorrigiendo] = useState(false)
  // TDSI-1080: solo las devoluciones con reembolso a la tarjeta tienen reversión
  const r = useReversion(codigo)
  const hayReversion = !r.cargando && (r.reversion || r.error)

  return (
    <section className="pag-pagina">
      <header className="pag-encabezado">
        <h1>Comprobante de reembolso</h1>
        <p>Devolución {codigo}</p>
      </header>

      {c.cargando && !c.envio && <EstadoCargando lineas={6} texto="Cargando el comprobante…" />}
      {!c.cargando && c.error && <EstadoError texto={mensajeDeError(c.error)} onReintentar={c.recargar} />}
      {!c.cargando && !c.error && !c.envio && !hayReversion && (
        <EstadoVacio
          titulo="Todavía no hay comprobante"
          texto={`La devolución ${codigo} aún no envió su comprobante al cliente. Se envía al terminar la devolución.`}
        />
      )}
      {!c.error && (c.envio || hayReversion) && (
        <div className="pag-columnas">
          {c.envio ? (
            <DatosComprobante comprobante={c.envio.comprobante} />
          ) : (
            <EstadoVacio
              titulo="Todavía no hay comprobante"
              texto="El comprobante se envía al cliente cuando la pasarela confirma la reversión."
            />
          )}
          <div className="pag-lateral">
            {c.envio && (
              <CorreoCliente
                envio={c.envio}
                reenviando={c.reenviando}
                resultado={c.resultado}
                // TDSI-1123: el error del reenvío se muestra dentro del modal
                errorReenvio={corrigiendo ? null : c.errorReenvio}
                onReenviar={() => setCorrigiendo(true)}
                onCerrarResultado={c.cerrarResultado}
              />
            )}
            {hayReversion && <ReversionTarjeta r={r} />}
          </div>
        </div>
      )}

      {corrigiendo && c.envio && (
        <ReenviarCorreoModal
          emailActual={c.envio.email}
          onCerrar={() => setCorrigiendo(false)}
          onReenviar={async (email) => {
            await c.reenviar(email)
            setCorrigiendo(false)
          }}
        />
      )}
    </section>
  )
}

export default ComprobanteReembolso
