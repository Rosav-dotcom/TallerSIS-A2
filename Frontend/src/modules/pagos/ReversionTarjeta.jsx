import { RotateCw } from 'lucide-react'
import { Alerta, Aviso, Boton, Chip, EstadoError, Tarjeta } from '../../components/ui'
import { fechaHora, mensajeDeError, monto, texto } from './formato.js'

// Estado de la pasarela → texto y tono del chip (comprobante-de-reembolso.md).
const ESTADO = {
  ENVIADA: { texto: 'Enviado', tono: 'info' },
  CONFIRMADA: { texto: 'Confirmado', tono: 'exito' },
  ERROR: { texto: 'Error', tono: 'error' },
}

// Termina la frase con punto, así el texto que sigue no queda pegado al mensaje del backend.
const conPunto = (frase) => (/[.!?]$/.test(frase.trim()) ? frase.trim() : `${frase.trim()}.`)

// TDSI-1080: tarjeta "Reversión con tarjeta" con su estado y el botón "Reintentar" si la pasarela falló
// (PA "Si la pasarela falla se tiene que ver el estado y el reintento").
function ReversionTarjeta({ r }) {
  if (r.error) {
    return (
      <Tarjeta titulo="Reversión con tarjeta">
        <EstadoError
          titulo="No pudimos cargar la reversión"
          texto={mensajeDeError(r.error)}
          onReintentar={r.recargar}
        />
      </Tarjeta>
    )
  }
  const { reversion } = r
  const estado = ESTADO[reversion.estado] ?? { texto: reversion.estado, tono: 'neutro' }

  return (
    <Tarjeta titulo="Reversión con tarjeta" acciones={<Chip tono={estado.tono}>{estado.texto}</Chip>}>
      <div className="pag-vista">
        {reversion.estado === 'ERROR' && (
          <Alerta tono="error" titulo="La pasarela de pagos no confirmó la reversión">
            {conPunto(reversion.ultimo_error || 'Se puede volver a intentar')} El comprobante se envía al cliente cuando
            se confirme.
          </Alerta>
        )}
        <dl className="pag-datos">
          <div className="pag-dato">
            <dt>Venta</dt>
            <dd>{reversion.id_transaccion}</dd>
          </div>
          <div className="pag-dato">
            <dt>Monto revertido</dt>
            <dd>{monto(reversion.monto)}</dd>
          </div>
          <div className="pag-dato">
            <dt>{reversion.estado === 'CONFIRMADA' ? 'Confirmada' : 'Último intento'}</dt>
            <dd>{fechaHora(reversion.estado === 'CONFIRMADA' ? reversion.confirmado_en : reversion.actualizado_en)}</dd>
          </div>
          <div className="pag-dato">
            <dt>Referencia de la pasarela</dt>
            <dd>{texto(reversion.referencia_pasarela)}</dd>
          </div>
          <div className="pag-dato">
            <dt>Intentos</dt>
            <dd>{reversion.intentos}</dd>
          </div>
        </dl>
        {r.resultado && (
          <Aviso
            tono={r.resultado.tono}
            titulo={r.resultado.tono === 'exito' ? 'Reversión confirmada' : 'No se pudo confirmar'}
            onCerrar={r.cerrarResultado}
          >
            {r.resultado.texto}
          </Aviso>
        )}
        {reversion.estado === 'ERROR' && (
          <div className="pag-acciones">
            <Boton variante="secundario" icono={RotateCw} disabled={r.reintentando} onClick={r.reintentar}>
              {r.reintentando ? 'Reintentando…' : 'Reintentar'}
            </Boton>
          </div>
        )}
      </div>
    </Tarjeta>
  )
}

export default ReversionTarjeta
