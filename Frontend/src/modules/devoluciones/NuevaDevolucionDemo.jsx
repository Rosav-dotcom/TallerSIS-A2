import { useState } from 'react';
import { facturas, totalFactura, plazoPrueba, money, MOTIVOS, CODIGO, leerRegistros, guardarRegistros } from './datosPrueba.js';
import { Card, Button, Field, Pill, Sheet } from './ComponentesDevoluciones.jsx';
import { descargarNotaCreditoPDF, previsualizarNotaCreditoPDF } from './notaCreditoPDF.js';
// Versión de demostración del asistente "Nueva devolución" (TDSI-69 a TDSI-82): datos ficticios de datosPrueba.js,
// sin backend. Se abre solo en desarrollo desde /admin/pruebas-nueva-devolucion. La versión real (TDSI-68,
// backend de devoluciones) es NuevaDevolucion.jsx.
export default function NuevaDevolucionDemo() {
  const [busca, setBusca] = useState('');
  const [matches, setMatches] = useState([]);
  const [fact, setFact] = useState(null);
  const [error, setError] = useState('');
  const [step, setStep] = useState(0);
  const [cant, setCant] = useState({});
  const [cond, setCond] = useState({});
  const [motivo, setMotivo] = useState('');
  const [obs, setObs] = useState('');
  const [motivoError, setMotivoError] = useState(false);
  const [reembolso, setReembolso] = useState('');
  const [espera, setEspera] = useState(false);
  const [errorServicio, setErrorServicio] = useState(false);
  const [autorizacion, setAutorizacion] = useState(false);
  const [usuario, setUsuario] = useState('');
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState(false);
  const [confirmado, setConfirmado] = useState('');
  const [nota, setNota] = useState(false);
  const limite = plazoPrueba(fact?.fecha);
  const selected = fact?.items.filter(i => Number(cant[i.id] || 0) > 0) || [];
  const amount = selected.reduce((t, i) => t + Number(cant[i.id]) * i.precio, 0);
  const all = !!fact && fact.items.every(i => Number(cant[i.id] || 0) === i.cantidad - i.devueltos);
  const payment = fact?.pago.toLowerCase() || '';
  const cash = payment.includes('efectivo');
  const permitidos = cash ? ['Efectivo', 'Vale'] : ['Reversión electrónica', 'Vale'];
  function buscar(e) {
    e?.preventDefault();
    setError('');
    setFact(null);
    setMatches([]);
    setStep(0);
    const q = busca.trim().toLowerCase();
    const found = facturas.filter(f => f.numero.toLowerCase().includes(q) || f.nit.toLowerCase().includes(q));
    if (!q || !found.length) {
      setError('Comprobante no encontrado o anulado');
      return;
    } const valid = found.filter(f => f.estado !== 'Anulado'); if (!valid.length) {
      setError('Comprobante no encontrado o anulado');
      return;
    } if (valid.length === 1)
      select(valid[0]);
    else
      setMatches(valid);
  }
  function select(f) {
    if (f.estado === 'Anulado') {
      setError('Comprobante no encontrado o anulado');
      return;
    } setFact(f); setMatches([]); setCant({}); setCond({}); setReembolso(''); setStep(0); setError('');
  }
  function next() {
    if (step === 0) {
      if (!fact || !limite?.dentro || errorServicio || espera)
        return;
      setStep(1);
    }
    else if (step === 1) {
      if (!selected.length)
        return;
      setStep(2);
    }
    else if (step === 2) {
      if (!motivo) {
        setMotivoError(true);
        return;
      }
      setStep(3);
    }
    else if (step === 3) {
      if (!reembolso)
        return;
      if (amount > 200) {
        setAutorizacion(true);
        return;
      }
      finalizar();
    }
  }
  function finalizar() {
    const existentes = leerRegistros();
    const max = Math.max(129, ...existentes.map(r => Number(r.codigo?.replace('DEV-', '')) || 0));
    const nextCode = CODIGO(max + 1);
    guardarRegistros([...existentes, { codigo: nextCode, factura: fact.numero, cliente: fact.cliente, fecha: new Date().toISOString().slice(0, 10), importe: amount, tipo: all ? 'Total' : 'Parcial', estado: 'PENDIENTE', inventario: 'Pendiente', correo: 'Pendiente', motivo, observaciones: obs, pago: fact.pago, reembolso, nota: 'Pendiente', contabilidad: 'Enviado', asiento: '', supervisor: '', eventos: [{ titulo: 'Solicitud creada (demo)', usuario: 'Administrador de prueba', hora: new Date().toLocaleString('es-BO') }] }]);
    setConfirmado(nextCode);
    setAutorizacion(false);
  }
  function errorPlazoDemo() { setErrorServicio(v => !v); }
  return <div className="s4-page">
    <h1>Nueva devolución</h1>
    <p>Buscar comprobante original y preparar una devolución.</p>{confirmado ? <Card title="Devolución simulada registrada">
      <p className="s4-success">✓ Confirmación local · {confirmado}</p>
      <p>Importe: <strong>{money(amount)}</strong>
      </p>
      <p>Motivo: {motivo}</p>
      <p>Reembolso seleccionado: {reembolso}</p>
      <Button onClick={() => setNota(true)}>Emitir nota de crédito</Button>
      <Button kind="outline" onClick={() => { setConfirmado(''); setFact(null); setBusca(''); setStep(0); setNota(false); }}>Nueva devolución</Button>
      {nota && <div className="s4-alert">
        <strong>Nota de crédito preparada · documento de prueba</strong>
        <p>No es un documento fiscal emitido por el backend.</p>
        <div className="s4-actions">
          <Button kind="outline" onClick={() => previsualizarNotaCreditoPDF({ codigo: confirmado, factura: fact.numero, cliente: fact.cliente, importe: amount, motivo, tipo: all ? 'Total' : 'Parcial', pago: fact.pago, reembolso, observaciones: obs })}>Ver PDF</Button>
          <Button onClick={() => descargarNotaCreditoPDF({ codigo: confirmado, factura: fact.numero, cliente: fact.cliente, importe: amount, motivo, tipo: all ? 'Total' : 'Parcial', pago: fact.pago, reembolso, observaciones: obs })}>Descargar PDF</Button>
        </div>
      </div>}</Card> : <>
      <div className="s4-steps">{['Comprobante', 'Ítems', 'Motivo', 'Reembolso'].map((s, i) => <div key={s} className={i === step ? 'active' : ''}>
        <b>{i + 1}</b> {s}</div>)}</div>
      <div className="s4-columns">
        <div>
          {step === 0 && <>
            <Card title="Paso 1 · Comprobante">
              <form onSubmit={buscar} className="s4-search">
                <Field label="Código de barras, N.º de factura o NIT/CI">
                  <input placeholder="Factura o NIT" value={busca} onChange={e => setBusca(e.target.value)} />
                </Field>
                <Button type="submit">Buscar</Button>
              </form>
              <small>Escáner compatible con teclado: escanea y presiona Enter. Ejemplos: VTA-001049, 1029384012.</small>
            </Card>{error && <div className="s4-alert bad">{error}</div>}{matches.length > 0 && <Card title="Compras del cliente">
              <div className="s4-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Factura</th>
                      <th>Razón social</th>
                      <th>Fecha</th>
                      <th>Total</th>
                      <th>
                      </th>
                    </tr>
                  </thead>
                  <tbody>{matches.map(f => <tr key={f.numero}>
                    <td>{f.numero}</td>
                    <td>{f.cliente}</td>
                    <td>{f.fecha}</td>
                    <td>{money(totalFactura(f))}</td>
                    <td>
                      <Button kind="outline" onClick={() => select(f)}>Ver detalle</Button>
                    </td>
                  </tr>)}</tbody>
                </table>
              </div>
            </Card>}
            {fact && <Card title={'Comprobante ' + fact.numero}>
              <div className="s4-grid-two">
                <p>
                  <b>Razón social</b>
                  <span>{fact.cliente}</span>
                </p>
                <p>
                  <b>NIT/CI</b>
                  <span>{fact.nit}</span>
                </p>
                <p>
                  <b>Emitido</b>
                  <span>{fact.fecha}</span>
                  <small>Emitido hace {limite?.elapsed} días hábiles · Límite: {limite?.limite}</small>
                </p>
                <p>
                  <b>Pagado con</b>
                  <span>{fact.pago}</span>
                </p>
              </div>
              <div className="s4-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Ítem</th>
                      <th>Cantidad</th>
                      <th>Precio</th>
                      <th>Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>{fact.items.map(i => <tr key={i.id}>
                    <td>{i.descripcion}</td>
                    <td>{i.cantidad}</td>
                    <td>{money(i.precio)}</td>
                    <td>{money(i.cantidad * i.precio)}</td>
                  </tr>)}</tbody>
                </table>
              </div>
              <div className="s4-total">Total factura: {money(totalFactura(fact))}</div>
            </Card>}
            {fact && <div className={'s4-alert ' + (limite?.dentro ? 'good' : 'bad')}>
              <strong>{limite?.dentro ? 'Todo en orden' : 'Revisión pendiente'}</strong>
              <p>{limite?.dentro ? 'Compra dentro de plazo (simulación).' : 'Fuera de plazo: no puedes continuar.'}</p>
              <small>Política ficticia de 5 días hábiles, sin feriados. Validación real pendiente del backend.</small>
            </div>}
            {fact && <Card title="Validación de plazo · TDSI-1101">
              <label className="s4-row">
                <input type="checkbox" checked={espera} onChange={e => setEspera(e.target.checked)} /> Simular carga de validación</label>
              <label className="s4-row">
                <input type="checkbox" checked={errorServicio} onChange={errorPlazoDemo} /> Simular error/timeout</label>{espera && <div className="s4-skeleton">Comprobando plazo…</div>}{errorServicio && <div className="s4-alert bad">Error de conexión al validar el plazo. <Button kind="outline" onClick={() => setErrorServicio(false)}>Reintentar</Button>
                </div>}</Card>}
          </>}
          {step === 1 && <Card title="Paso 2 · Ítems a devolver">
            <div className="s4-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Elegir</th>
                    <th>Producto</th>
                    <th>Disponible</th>
                    <th>Cantidad</th>
                    <th>Condición</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>{fact.items.map(i => {
                  const max = i.cantidad - i.devueltos; return <tr key={i.id}>
                    <td>
                      <input aria-label={'Devolver ' + i.descripcion} type="checkbox" checked={Number(cant[i.id] || 0) > 0} disabled={!max} onChange={e => setCant({ ...cant, [i.id]: e.target.checked ? max : 0 })} />
                    </td>
                    <td>{i.descripcion}</td>
                    <td>{max} de {i.cantidad}</td>
                    <td>
                      <input className="s4-qty" type="number" min="0" max={max} value={cant[i.id] || 0} onChange={e => setCant({ ...cant, [i.id]: Math.max(0, Math.min(max, Number(e.target.value) || 0)) })} />
                    </td>
                    <td>
                      <select value={cond[i.id] || 'Reingreso'} onChange={e => setCond({ ...cond, [i.id]: e.target.value })} disabled={!cant[i.id]}>
                        <option>Reingreso</option>
                        <option>Merma</option>
                      </select>
                    </td>
                    <td>{money((cant[i.id] || 0) * i.precio)}</td>
                  </tr>;
                })}</tbody>
              </table>
            </div>
            <p>Seleccionados: {selected.length} · <Pill>{all ? 'Total' : 'Parcial'}</Pill>
            </p>
            <p>Máximo permitido: comprado menos ya devuelto.</p>
          </Card>}
          {step === 2 && <Card title="Paso 3 · Motivo">
            <div className="s4-options">{MOTIVOS.map(m => <button key={m} className={motivo === m ? 'chosen' : ''} onClick={() => { setMotivo(m); setMotivoError(false); }}>{m}</button>)}</div>{motivoError && <p className="s4-error">Seleccione un motivo</p>}<Field label="Observaciones (opcional)">
              <textarea maxLength={300} rows={4} value={obs} onChange={e => setObs(e.target.value)} />
            </Field>
            <small className="s4-count">{obs.length}/300</small>
          </Card>}
          {step === 3 && <Card title="Paso 4 · Reembolso">
            <p>
              <strong>Pagado con: {fact.pago}</strong>
            </p>
            <div className="s4-options">{['Efectivo', 'Reversión electrónica', 'Vale'].map(r => { const enabled = permitidos.includes(r); return <button key={r} className={reembolso === r ? 'chosen' : ''} disabled={!enabled} title={!enabled ? 'No permitido para el método original ' + fact.pago : ''} onClick={() => setReembolso(r)}>{r}{!enabled && <small>No permitido para este pago</small>}</button>; })}</div>{amount > 200 && <div className="s4-alert">Requiere autorización del Supervisor por superar Bs 200,00 (umbral de prueba).</div>}</Card>}
          <div className="s4-actions">{step > 0 && <Button kind="outline" onClick={() => setStep(step - 1)}>Atrás</Button>}<Button onClick={next} disabled={step === 0 ? (!fact || !limite?.dentro || espera || errorServicio) : step === 1 ? !selected.length : step === 3 ? !reembolso : false}>{step === 3 ? 'Registrar devolución (demo)' : 'Continuar'}</Button>
          </div>
        </div>
        <aside className="s4-side">
          <Card title="Resumen">{fact ? <>
            <p>Factura <strong>{fact.numero}</strong>
            </p>
            <p>Cliente <strong>{fact.cliente}</strong>
            </p>
            <p>Pago original <strong>{fact.pago}</strong>
            </p>
            <p>Ítems seleccionados <strong>{selected.length}</strong>
            </p>
            <p>Tipo <Pill>{all ? 'Total' : 'Parcial'}</Pill>
            </p>{motivo && <p>Motivo <Pill>{motivo}</Pill>
            </p>}{obs && <p>Observaciones <span>{obs}</span>
            </p>}{reembolso && <p>Reembolso <b>{reembolso}</b>
            </p>}<div className="s4-total">Monto a devolver {money(amount)}</div>
          </> : <p>Selecciona un comprobante para ver el resumen.</p>}</Card>
        </aside>
      </div>
    </>}
    {autorizacion && <Sheet title="Autorización del Supervisor" onClose={() => setAutorizacion(false)}>
      <p>Requiere autorización del Supervisor · {money(amount)}</p>
      <Field label="Usuario del supervisor">
        <input value={usuario} onChange={e => setUsuario(e.target.value)} />
      </Field>
      <Field label="PIN de autorización">
        <input type="password" inputMode="numeric" maxLength={4} value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, ''))} />
      </Field>{pinError && <p className="s4-error">PIN inválido (simulación; no se aceptan autorizaciones reales)</p>}<div className="s4-actions">
        <Button kind="outline" onClick={() => setAutorizacion(false)}>Cancelar</Button>
        <Button onClick={() => {
          if (usuario.trim() === 'demo.supervisor' && pin === '1234') {
            setPinError(false);
            finalizar();
          }
          else
            setPinError(true);
        }}>Autorizar (demo)</Button>
      </div>
      <small>Credenciales ficticias de prueba: demo.supervisor / 1234. No se consulta ningún servicio ni se autentica a un supervisor real.</small>
    </Sheet>}
  </div>;
}
