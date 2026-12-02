import { dia, monto } from './formato.js'
import { useQrVale } from './useQrVale.js'

// TDSI-1082: vale imprimible (Figma p.4): tarjeta navy con detalle dorado (--gold solo sobre navy),
// QR, código, monto, saldo y "Válido hasta". Es lo único que sale al imprimir (@media print).
function ValeImprimible({ vale }) {
  const qr = useQrVale(vale.codigo)
  return (
    <article className="pag-vale" aria-label={`Vale de compra ${vale.codigo}`}>
      <header className="pag-vale-cabecera">
        <span className="pag-vale-marca">
          R<span className="pag-vale-marca-punto">e</span>Pay
        </span>
        <span className="pag-vale-tipo">Vale de compra</span>
      </header>
      <div className="pag-vale-cuerpo">
        <div className="pag-vale-qr">
          {qr.src ? (
            <img src={qr.src} alt={`Código QR del vale ${vale.codigo}`} width="160" height="160" />
          ) : (
            <span className="pag-vale-qr-texto">{qr.error ? 'No se pudo generar el QR' : 'Generando QR…'}</span>
          )}
        </div>
        <dl className="pag-vale-datos">
          <div>
            <dt>Código</dt>
            <dd className="pag-vale-codigo">{vale.codigo}</dd>
          </div>
          <div>
            <dt>Saldo disponible</dt>
            <dd className="pag-vale-saldo">{monto(vale.saldo)}</dd>
          </div>
          <div>
            <dt>Monto del vale</dt>
            <dd>{monto(vale.monto)}</dd>
          </div>
          <div>
            <dt>Válido hasta</dt>
            <dd>{dia(vale.expira_en)}</dd>
          </div>
        </dl>
      </div>
      <footer className="pag-vale-pie">Presente este vale en caja. Se descuenta del saldo en cada compra.</footer>
    </article>
  )
}

export default ValeImprimible
