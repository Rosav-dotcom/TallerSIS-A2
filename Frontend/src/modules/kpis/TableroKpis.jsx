import { useState } from 'react'
import { Boton, CampoTexto, Pestanas } from '../../components/ui'
import SeccionVentas from './SeccionVentas.jsx'
import SeccionCaja from './SeccionCaja.jsx'
import SeccionDevolucionesSoporte from './SeccionDevolucionesSoporte.jsx'
import './kpis.css'

const MES = new Intl.DateTimeFormat('es-BO', { month: 'long', year: 'numeric', timeZone: 'America/La_Paz' })

// Pestañas del tablero (tablero-kpis.md): "Ventas" (gestion_pagos), "Caja" y "Devoluciones y
// soporte" (TDSI-645/1130, gestion_caja).
const PESTANAS = [
  { valor: 'ventas', texto: 'Ventas', Seccion: SeccionVentas },
  { valor: 'caja', texto: 'Caja', Seccion: SeccionCaja },
  { valor: 'devoluciones', texto: 'Devoluciones y soporte', Seccion: SeccionDevolucionesSoporte },
]

// Filtros comunes de las 3 pestañas. Vacíos = el mes en curso y todas las cajas y cajeros (lo
// resuelve el backend). TDSI-1131: barra de Periodo, Caja y Cajero; cada pestaña se vuelve a
// pedir cuando se aplican.
const SIN_FILTROS = { desde: '', hasta: '', caja_id: '', cajero_id: '' }

// TDSI-640: "Tablero de KPIs" del Administrador (/admin/kpis). Cada pestaña pide sus datos solo cuando se abre.
function TableroKpis() {
  const [activa, setActiva] = useState(PESTANAS[0].valor)
  const [filtros, setFiltros] = useState(SIN_FILTROS)
  const [borrador, setBorrador] = useState(SIN_FILTROS)
  const cambiar = (campo) => (e) => setBorrador((f) => ({ ...f, [campo]: e.target.value }))
  const periodoIncompleto = Boolean(borrador.desde) !== Boolean(borrador.hasta)
  const periodoInvalido = borrador.desde && borrador.hasta && borrador.desde > borrador.hasta

  function aplicar(e) {
    e.preventDefault()
    if (!periodoIncompleto && !periodoInvalido) setFiltros({ ...borrador })
  }
  const { Seccion } = PESTANAS.find((p) => p.valor === activa)

  return (
    <section className="kpi-pagina">
      <header className="kpi-encabezado">
        <h1>Tablero de KPIs</h1>
        <p>
          {filtros.desde && filtros.hasta
            ? `Del ${filtros.desde} al ${filtros.hasta}`
            : `Mes en curso (${MES.format(new Date())})`}{' '}
          · {filtros.caja_id ? `Caja ${filtros.caja_id}` : 'Todas las cajas'}
        </p>
      </header>
      <form className="kpi-filtros" onSubmit={aplicar} aria-label="Filtros del tablero">
        <CampoTexto etiqueta="Desde" type="date" value={borrador.desde} onChange={cambiar('desde')}
          error={periodoInvalido ? 'Debe ser anterior a "Hasta"' : undefined} />
        <CampoTexto etiqueta="Hasta" type="date" value={borrador.hasta} onChange={cambiar('hasta')}
          error={periodoIncompleto ? 'Indique las dos fechas' : undefined} />
        <CampoTexto etiqueta="Caja" value={borrador.caja_id} onChange={cambiar('caja_id')} placeholder="Todas" maxLength={50} />
        <CampoTexto etiqueta="Cajero" value={borrador.cajero_id} onChange={cambiar('cajero_id')} placeholder="Todos" maxLength={50} />
        <div className="kpi-filtros-acciones">
          <Boton type="submit" disabled={periodoIncompleto || Boolean(periodoInvalido)}>Aplicar</Boton>
          <Boton variante="fantasma" onClick={() => { setBorrador(SIN_FILTROS); setFiltros(SIN_FILTROS) }}>Limpiar</Boton>
        </div>
      </form>
      <Pestanas etiqueta="Tablero de KPIs" opciones={PESTANAS} activa={activa} onCambiar={setActiva} />
      <Seccion filtros={filtros} />
    </section>
  )
}

export default TableroKpis
