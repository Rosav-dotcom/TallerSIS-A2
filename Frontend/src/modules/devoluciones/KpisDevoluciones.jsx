import { useState } from 'react';
import { Card, Pill, Button, Sheet } from './ComponentesDevoluciones.jsx';
import { MOTIVOS } from './datosPrueba.js';
function ChartBars({ values }) {
  const max = Math.max(1, ...values.map(v => v.value));
  return <div className="s4-chart-bars">{values.map((v, i) => <div key={v.label}>
    <span>{v.label}</span>
    <div className="s4-bartrack">
      <i style={{ width: (v.value / max * 100) + '%', background: i % 3 === 2 ? '#96590A' : i % 2 === 0 ? '#14213D' : '#5C6236' }} />
    </div>
    <b>{v.value}</b>
  </div>)}</div>;
}
function ChartLine({ values }) {
  const max = Math.max(...values, 1), min = Math.min(...values, 0), den = Math.max(1, max - min);
  return <div className="s4-line-wrap">
    <svg role="img" aria-label="Gráfico mensual de tiempos de autorización" viewBox="0 0 400 100" preserveAspectRatio="none">
      <polyline points={values.map((n, i) => `${i * 400 / (values.length - 1)},${90 - (n - min) / den * 80}`).join(' ')} fill="none" stroke="#14213D" strokeWidth="3" />
    </svg>
    <p>Ene · Feb · Mar · Abr · May · Jun</p>
  </div>;
}
const kpisCaja = [['KPI-3 Exactitud de arqueo', '94 %', 'Atención', 'Turnos que cuadran / turnos cerrados × 100'], ['KPI-4 Autorización', '8,2 min', 'En meta', 'Suma de tiempos de autorización / total de solicitudes'], ['KPI-7 Diferencias', 'Bs 125,50', 'Atención', 'Total faltantes + total sobrantes de caja']];
const kpisDev = [['KPI-9 Tasa de devoluciones', '5,8 %', 'Atención', 'Devoluciones / ventas vigentes × 100'], ['KPI-9 Monto devuelto', 'Bs 287,00', 'Referencia', 'Suma de importes devueltos'], ['KPI-10 Resolución', '3,2 h', 'En meta', 'Suma de horas de resolución / incidentes resueltos'], ['KPI-10 Tickets críticos', '2,5 h', 'En meta', 'Tiempo promedio de resolución de tickets críticos; meta ≤ 4 h']];
export default function KpisDevoluciones() {
  const [tab, setTab] = useState('Caja');
  const [periodo, setPeriodo] = useState('2026-11');
  const [caja, setCaja] = useState('');
  const [cajero, setCajero] = useState('');
  const [formula, setFormula] = useState(null);
  const data = tab === 'Caja' ? kpisCaja : tab === 'Devoluciones y soporte' ? kpisDev : [];
  const factor = (caja ? 0.8 : 1) * (cajero ? 0.9 : 1) * (periodo === '2026-11' ? 1 : 0.75);
  return <div className="s4-page">
    <h1>Tablero de KPIs</h1>
    <div className="s4-filters">
      <label>Periodo<input type="month" value={periodo} onChange={e => setPeriodo(e.target.value)} />
      </label>
      <label>Caja<select value={caja} onChange={e => setCaja(e.target.value)}>
        <option value="">Todas las cajas</option>
        <option>Caja 1</option>
        <option>Caja 2</option>
      </select>
      </label>
      <label>Cajero<select value={cajero} onChange={e => setCajero(e.target.value)}>
        <option value="">Todos los cajeros</option>
        <option>María Fernanda</option>
        <option>J. Flores</option>
      </select>
      </label>
    </div>
    <div className="s4-tabs">{['Ventas', 'Caja', 'Devoluciones y soporte'].map(t => <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{t}</button>)}</div>{tab === 'Ventas' ? <Card title="Ventas">Esta pestaña corresponde al Equipo 2. Se conserva sin recrear sus KPIs.</Card> : <>
      <div className="s4-kpis">{data.map(([title, value, status, f]) => <Card key={title} title={title}>
        <strong className="s4-kpi-value">{value}</strong>
        <p>
          <Pill>{status}</Pill>
        </p>
        <Button kind="outline" onClick={() => setFormula([title, f])}>ⓘ Fórmula</Button>
      </Card>)}</div>{tab === 'Caja' ? <div className="s4-grid-two">
        <Card title="Cuadratura por cajero · %">
          <ChartBars values={[{ label: 'María Fernanda', value: Math.round(95 * factor) }, { label: 'J. Flores', value: Math.round(86 * factor) }, { label: 'M. Vargas', value: Math.round(98 * factor) }]} />
        </Card>
        <Card title="Tiempo de autorización por mes · min">
          <ChartLine values={[12, 8, 10, 7, 6, 8.2].map(v => v * factor)} />
        </Card>
        <Card title="Diferencias por caja · Bs">
          <ChartBars values={[{ label: 'Caja 1 · Faltante', value: Math.round(55 * factor) }, { label: 'Caja 1 · Sobrante', value: Math.round(70 * factor) }, { label: 'Caja 2 · Faltante', value: Math.round(20 * factor) }]} />
        </Card>
      </div> : <div className="s4-grid-two">
        <Card title="Devoluciones por motivo">
          <ChartBars values={MOTIVOS.map((label, i) => ({ label, value: Math.max(0, Math.round([8, 6, 4, 2][i] * factor)) }))} />
        </Card>
        <Card title="Resolución por prioridad · horas">
          <ChartBars values={[{ label: 'Baja', value: Math.round(1 * factor) }, { label: 'Media', value: Math.round(2 * factor) }, { label: 'Alta', value: Math.round(3 * factor) }, { label: 'Crítica', value: Math.round(5 * factor) }]} />
        </Card>
      </div>}</>}{formula && <Sheet title={formula[0]} onClose={() => setFormula(null)}>
        <p>
          <strong>Fórmula:</strong> {formula[1]}</p>
        <p>Datos ficticios para mostrar el comportamiento del tablero.</p>
        <Button onClick={() => setFormula(null)}>Cerrar</Button>
      </Sheet>}</div>;
}
