import { X } from 'lucide-react'
import { Boton, Chip, Tarjeta } from '../../components/ui'
import { TONO_VALE, vencimiento } from './catalogosVales.js'
import { dia, fechaHora, monto, texto } from './formato.js'

// TDSI-228: el vale consultado, con su saldo (PA "Al consultar el código se tiene que ver el saldo").
function DetalleVale({ vale, onCerrar }) {
  return (
    <Tarjeta
      titulo={vale.codigo}
      acciones={
        <div className="pag-acciones">
          <Chip tono={TONO_VALE[vale.estado]}>{vale.estado}</Chip>
          <Boton variante="fantasma" icono={X} onClick={onCerrar} aria-label="Cerrar el vale">
            Cerrar
          </Boton>
        </div>
      }
    >
      <div className="pag-saldo">
        <span>Saldo disponible</span>
        <strong>{monto(vale.saldo)}</strong>
        <span className="pag-nota">de {monto(vale.monto)} emitidos</span>
      </div>
      <dl className="pag-datos">
        <div className="pag-dato">
          <dt>Válido hasta</dt>
          <dd>
            {dia(vale.expira_en)}
            {vencimiento(vale.dias_restantes) && (
              <span className="pag-nota"> · {vencimiento(vale.dias_restantes)}</span>
            )}
          </dd>
        </div>
        <div className="pag-dato">
          <dt>Emitido</dt>
          <dd>{fechaHora(vale.emitido_en)}</dd>
        </div>
        <div className="pag-dato">
          <dt>Devolución</dt>
          <dd>{texto(vale.devolucion_id)}</dd>
        </div>
        <div className="pag-dato">
          <dt>Emitido por</dt>
          <dd>{texto(vale.emitido_por)}</dd>
        </div>
      </dl>
    </Tarjeta>
  )
}

export default DetalleVale
