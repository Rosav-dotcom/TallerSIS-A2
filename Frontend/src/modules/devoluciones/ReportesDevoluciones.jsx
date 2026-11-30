import { useMemo, useState } from 'react';
import { useRegistrosPrueba, Card, Button, Empty, Pill } from './ComponentesDevoluciones.jsx';
import { money, MOTIVOS } from './datosPrueba.js';
import { crearExcel } from './excelReportes.js';
export default function ReportesDevoluciones() {
  const [rows] = useRegistrosPrueba();
  const [sucursal, setSucursal] = useState('Todas');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [estado, setEstado] = useState('');
  const [metodo, setMetodo] = useState('');
  const [motivo, setMotivo] = useState('');
  const [mostrar, setMostrar] = useState(true);
  const list = useMemo(() => rows.filter(r => (sucursal === 'Todas' || sucursal === 'La Paz · Central') && (!from || r.fecha >= from) && (!to || r.fecha <= to) && (!estado || r.estado === estado) && (!metodo || r.reembolso === metodo) && (!motivo || r.motivo === motivo)), [rows, sucursal, from, to, estado, metodo, motivo]);
  function descargar() {
    if (!list.length)
      return; const blob = crearExcel(list); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'reporte_devoluciones.xlsx'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  return <div className="s4-page">
    <h1>Reportes de devoluciones</h1>
    <p>Filtros y exportación de demostración. El archivo Excel contiene las hojas Devoluciones y Notas de crédito.</p>
    <Card title="Filtros de reporte">
      <div className="s4-filters">
        <label>Sucursal<select value={sucursal} onChange={e => setSucursal(e.target.value)}>
          <option>Todas</option>
          <option>La Paz · Central</option>
          <option>La Paz · Sur (sin datos)</option>
        </select>
        </label>
        <label>Desde<input type="date" value={from} onChange={e => setFrom(e.target.value)} />
        </label>
        <label>Hasta<input type="date" value={to} onChange={e => setTo(e.target.value)} />
        </label>
        <label>Estado<select value={estado} onChange={e => setEstado(e.target.value)}>
          <option value="">Todos</option>{['PENDIENTE', 'PROCESADA', 'RECHAZADA'].map(s => <option key={s}>{s}</option>)}</select>
        </label>
        <label>Método de reembolso<select value={metodo} onChange={e => setMetodo(e.target.value)}>
          <option value="">Todos</option>{['Efectivo', 'Vale', 'Reversión electrónica'].map(s => <option key={s}>{s}</option>)}</select>
        </label>
        <label>Motivo<select value={motivo} onChange={e => setMotivo(e.target.value)}>
          <option value="">Todos</option>{MOTIVOS.map(s => <option key={s}>{s}</option>)}</select>
        </label>
      </div>
      <div className="s4-actions">
        <Button kind="outline" onClick={() => { setSucursal('Todas'); setFrom(''); setTo(''); setEstado(''); setMetodo(''); setMotivo(''); }}>Limpiar filtros</Button>
        <Button onClick={() => setMostrar(v => !v)}>{mostrar ? 'Ocultar' : 'Mostrar'} vista previa</Button>
        <Button disabled={!list.length} onClick={descargar}>Exportar Excel (demo)</Button>
      </div>
    </Card>{!list.length && <div className="s4-alert">Sin resultados. Ajusta los filtros para exportar.</div>}{mostrar && <Card title={'Vista previa · ' + list.length + ' registros'}>{list.length ? <div className="s4-table-wrap">
      <table>
        <thead>
          <tr>
            <th>Código</th>
            <th>Factura</th>
            <th>Cliente</th>
            <th>Fecha</th>
            <th>Importe</th>
            <th>Estado</th>
            <th>Método</th>
            <th>Motivo</th>
          </tr>
        </thead>
        <tbody>{list.map(r => <tr key={r.codigo}>
          <td>{r.codigo}</td>
          <td>{r.factura}</td>
          <td>{r.cliente}</td>
          <td>{r.fecha}</td>
          <td>{money(r.importe)}</td>
          <td>
            <Pill>{r.estado}</Pill>
          </td>
          <td>{r.reembolso}</td>
          <td>{r.motivo}</td>
        </tr>)}</tbody>
      </table>
    </div> : <Empty />}</Card>}</div>;
}
