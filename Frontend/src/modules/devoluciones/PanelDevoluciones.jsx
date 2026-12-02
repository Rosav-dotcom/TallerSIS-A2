import { useRegistrosPrueba, Card } from './ComponentesDevoluciones.jsx';
import { money } from './datosPrueba.js';
export default function PanelDevoluciones() {
  const [rows] = useRegistrosPrueba(); const groups = [{ caja: 'Caja 1', rows: rows.filter((_, i) => i % 2 === 0) }, { caja: 'Caja 2', rows: rows.filter((_, i) => i % 2 === 1) }]; return <div className="s4-page">
    <Card title="Devoluciones por caja">
      <div className="s4-table-wrap">
        <table>
          <thead>
            <tr>
              <th>Caja</th>
              <th>Devoluciones</th>
              <th>Monto reintegrado</th>
              <th>Método</th>
              <th>Autorizado por</th>
            </tr>
          </thead>
          <tbody>{groups.map(g => <tr key={g.caja}>
            <td>{g.caja}</td>
            <td>{g.rows.length}</td>
            <td>{money(g.rows.filter(r => r.estado === 'PROCESADA').reduce((s, r) => s + r.importe, 0))}</td>
            <td>{[...new Set(g.rows.map(r => r.reembolso))].join(', ')}</td>
            <td>{g.rows.map(r => r.supervisor).filter(Boolean).join(', ') || '—'}</td>
          </tr>)}<tr>
              <th>Total</th>
              <th>{rows.length}</th>
              <th>{money(rows.filter(r => r.estado === 'PROCESADA').reduce((s, r) => s + r.importe, 0))}</th>
              <th colSpan="2">Datos ficticios</th>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
  </div>;
}
