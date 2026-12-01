import { Printer, X } from 'lucide-react'
import { Boton, Chip, Tarjeta } from '../../components/ui'
import { TONO_VALE, vencimiento } from './catalogosVales.js'
import ValeImprimible from './ValeImprimible.jsx'
import { dia, fechaHora, texto } from './formato.js'

// TDSI-228: el vale consultado, con su saldo (PA "Al consultar el código se tiene que ver el saldo").
// TDSI-1082: con el vale imprimible y su QR.
function DetalleVale({ vale, onCerrar }) {
  return (
    <Tarjeta
      titulo={vale.codigo}
      acciones={
        <div className="pag-acciones">
          <Chip tono={TONO_VALE[vale.estado]}>{vale.estado}</Chip>
          {/* TDSI-1082: imprime solo la tarjeta del vale */}
          <Boton variante="contorno" icono={Printer} onClick={() => window.print()}>
            Imprimir
          </Boton>
          <Boton variante="fantasma" icono={X} onClick={onCerrar} aria-label="Cerrar el vale">
            Cerrar
          </Boton>
        </div>
      }
    >
      {/* El saldo va dentro del vale (PA "Al consultar el código se tiene que ver el saldo") */}
      <ValeImprimible vale={vale} />
      <dl className="pag-datos">
        <div className="pag-dato">
          <dt>Vigencia</dt>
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
