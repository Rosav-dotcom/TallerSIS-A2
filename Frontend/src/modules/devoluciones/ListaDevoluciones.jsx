import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useRegistrosPrueba, Card, Button, Empty, Pill } from './ComponentesDevoluciones.jsx';
import { money, fecha } from './datosPrueba.js';
export default function ListaDevoluciones() {
  const [rows] = useRegistrosPrueba();
  const [q, setQ] = useState('');
  const [estado, setEstado] = useState('');
  const [inicio, setInicio] = useState('');
  const [fin, setFin] = useState('');
  const list = rows.filter(r => r.codigo.toLowerCase().includes(q.toLowerCase()) && (!estado || r.estado === estado) && (!inicio || r.fecha >= inicio) && (!fin || r.fecha <= fin));
  return <div className="s4-page">
    <header className="s4-heading">
      <div>
        <h1>Devoluciones</h1>
        <p>Solicitudes y seguimiento de devoluciones</p>
      </div>
      <Link className="s4-btn primary" to="/admin/pruebas-nueva-devolucion">Nueva devolución</Link>
    </header>
    <Card title="Filtros">
      <div className="s4-filters">
        <label>Buscar por código DEV-…<input placeholder="Buscar por código DEV-…" value={q} onChange={e => setQ(e.target.value)} />
        </label>
        <label>Estado<select value={estado} onChange={e => setEstado(e.target.value)}>
          <option value="">Todos</option>{['PENDIENTE', 'PROCESADA', 'RECHAZADA'].map(v => <option key={v}>{v}</option>)}</select>
        </label>
        <label>Desde<input type="date" value={inicio} onChange={e => setInicio(e.target.value)} />
        </label>
        <label>Hasta<input type="date" value={fin} onChange={e => setFin(e.target.value)} />
        </label>
      </div>
    </Card>
    <Card title={'Resultados (' + list.length + ')'}>{!list.length ? <Empty /> : <div className="s4-table-wrap">
      <table>
        <thead>
          <tr>
            <th>Código</th>
            <th>Factura</th>
            <th>Cliente</th>
            <th>Fecha</th>
            <th>Importe</th>
            <th>Tipo</th>
            <th>Estado</th>
            <th>Inventario</th>
            <th>Correo</th>
            <th>Acción</th>
          </tr>
        </thead>
        <tbody>{list.map(r => <tr key={r.codigo}>
          <td className="s4-code">
            <strong>{r.codigo}</strong>
            <button title={'Copiar ' + r.codigo} onClick={() => navigator.clipboard?.writeText(r.codigo)}>⧉</button>
          </td>
          <td>{r.factura}</td>
          <td>{r.cliente}</td>
          <td>{fecha(r.fecha)}</td>
          <td>{money(r.importe)}</td>
          <td>
            <Pill>{r.tipo}</Pill>
          </td>
          <td>
            <Pill>{r.estado}</Pill>
          </td>
          <td>
            <Pill>{r.inventario}</Pill>
          </td>
          <td>{r.correo}</td>
          <td>
            <Link to={'/admin/pruebas-devoluciones/' + r.codigo}>Ver detalle</Link>
          </td>
        </tr>)}</tbody>
      </table>
    </div>}</Card>
  </div>;
}
