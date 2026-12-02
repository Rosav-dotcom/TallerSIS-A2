import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useRegistrosPrueba, Card, Button, Pill, Field, Sheet, Empty } from './ComponentesDevoluciones.jsx';
import { money } from './datosPrueba.js';
import { descargarNotaCreditoPDF, previsualizarNotaCreditoPDF } from './notaCreditoPDF.js';
export default function DetalleDevolucion() {
  const { codigo } = useParams();
  const [rows, setRows] = useRegistrosPrueba();
  const item = rows.find(x => x.codigo === codigo);
  const [modal, setModal] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [confirmar, setConfirmar] = useState(false);
  const [verDocumento, setVerDocumento] = useState(false);
  const [mensaje, setMensaje] = useState('');
  if (!item)
    return <div className="s4-page">
      <Empty>Devolución no encontrada.</Empty>
      <Link to="/admin/pruebas-devoluciones">Volver</Link>
    </div>;
  const editable = !['PROCESADA', 'RECHAZADA', 'FINALIZADA'].includes(item.estado);
  function update(patch, evento) {
    setRows(data => data.map(r => r.codigo === codigo ? { ...r, ...patch, eventos: evento ? [...r.eventos, { titulo: evento, usuario: 'Usuario de prueba', hora: new Date().toLocaleString('es-BO') }] : r.eventos } : r));
  }
  function rechazar() {
    if (!motivo.trim())
      return; update({ estado: 'RECHAZADA', rechazo: motivo }, 'Solicitud rechazada'); setModal(false); setConfirmar(false);
  }
  function preview(tipo) { setVerDocumento(tipo); }
  return <div className="s4-page">
    <p>
      <Link to="/admin/pruebas-devoluciones">← Volver a Devoluciones</Link>
    </p>
    <header className="s4-heading">
      <h1>{item.codigo} <Pill>{item.estado}</Pill>
      </h1>{editable && <Button kind="danger" onClick={() => setModal(true)}>Rechazar devolución</Button>}</header>
    <div className="s4-columns">
      <div>
        <Card title="Detalle de la devolución">
          <div className="s4-grid-two">
            <p>
              <b>Factura</b>
              <span>{item.factura}</span>
            </p>
            <p>
              <b>Cliente</b>
              <span>{item.cliente}</span>
            </p>
            <p>
              <b>Importe</b>
              <span>{money(item.importe)}</span>
            </p>
            <p>
              <b>Tipo</b>
              <Pill>{item.tipo}</Pill>
            </p>
            <p>
              <b>Pago original</b>
              <span>{item.pago}</span>
            </p>
            <p>
              <b>Reembolso</b>
              <span>{item.reembolso}</span>
            </p>
            <p>
              <b>Motivo</b>
              <Pill>{item.motivo}</Pill>
            </p>
            <p>
              <b>Observaciones</b>
              <span>{item.observaciones || '—'}</span>
            </p>
          </div>{item.rechazo && <div className="s4-alert bad">
            <b>RECHAZADA</b>
            <p>Motivo del rechazo: {item.rechazo}</p>
          </div>}</Card>
        <Card title="Nota de crédito">
          <p>Estado: <Pill>{item.nota}</Pill>
          </p>
          <p>Contabilidad: <Pill>{item.contabilidad}</Pill>
          </p>{item.contabilidad === 'Aceptado' && <p>N.º de asiento: <b>{item.asiento}</b>
          </p>}<Button kind="outline" onClick={() => previsualizarNotaCreditoPDF(item)}>Ver PDF</Button>{' '}
          <Button kind="outline" onClick={() => descargarNotaCreditoPDF(item)}>Descargar PDF</Button>{['Rechazado', 'Error'].includes(item.contabilidad) && <Button onClick={() => { update({ contabilidad: 'Enviado' }, 'Reenvío a Contabilidad simulado'); setMensaje('Reenvío simulado a Contabilidad'); }}>Reenviar</Button>}</Card>
        <Card title="Aviso a Inventario">
          <p>Estado: <Pill>{item.inventario}</Pill>
          </p>{['Rechazado', 'Error'].includes(item.inventario) && <Button onClick={() => { update({ inventario: 'Enviado' }, 'Reenvío a Inventario simulado'); setMensaje('Reenvío simulado a Inventario'); }}>Reenviar</Button>}</Card>{mensaje && <div className="s4-alert">{mensaje}. Sin conexión real.</div>}</div>
      <aside className="s4-side">
        <Card title="Trazabilidad">
          <ol className="s4-timeline">{item.eventos.map((e, i) => <li key={i}>
            <strong>{e.titulo}</strong>
            <small>por {e.usuario} · {e.hora}</small>{e.comprobante && <button onClick={() => preview('Comprobante de reembolso')}>Ver comprobante de reembolso</button>}{e.vale && <button onClick={() => preview('Vale de compra')}>Ver vale</button>}</li>)}</ol>
        </Card>
      </aside>
    </div>
    {modal && <Sheet title="Rechazar devolución" onClose={() => { setModal(false); setConfirmar(false); }}>{!confirmar ? <>
      <p>Indica el motivo obligatorio. No se procesará ningún reembolso ni movimiento de inventario.</p>
      <Field label="Motivo de rechazo">
        <textarea value={motivo} onChange={e => setMotivo(e.target.value)} rows="4" />
      </Field>
      <div className="s4-actions">
        <Button kind="outline" onClick={() => setModal(false)}>Cancelar</Button>
        <Button kind="danger" disabled={!motivo.trim()} onClick={() => setConfirmar(true)}>Continuar</Button>
      </div>
    </> : <>
      <p>¿Confirmas rechazar <b>{item.codigo}</b> por el motivo indicado?</p>
      <p className="s4-alert bad">Esta acción quedará registrada solo en la sesión de demostración.</p>
      <div className="s4-actions">
        <Button kind="outline" onClick={() => setConfirmar(false)}>Atrás</Button>
        <Button kind="danger" onClick={rechazar}>Sí, rechazar</Button>
      </div>
    </>}</Sheet>}
    {verDocumento && <Sheet title={verDocumento} onClose={() => setVerDocumento(false)}>
      <p>Vista previa simulada: {item.codigo} · {money(item.importe)}.</p>
      <p>El documento fiscal real deberá obtenerse del backend autorizado. Esta vista no genera PDF tributario.</p>
      <Button kind="outline" onClick={() => window.print()}>Imprimir / guardar como PDF</Button> <Button onClick={() => setVerDocumento(false)}>Cerrar</Button>
    </Sheet>}
  </div>;
}
