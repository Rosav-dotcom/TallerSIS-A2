import { Search } from 'lucide-react'
import { Boton, CampoTexto, EstadoCargando, EstadoError, EstadoVacio } from '../../components/ui'
import DetalleVale from './DetalleVale.jsx'
import TablaVales from './TablaVales.jsx'
import { mensajeDeError } from './formato.js'
import { useValesCompra } from './useValesCompra.js'
import './pagos.css'

// TDSI-228: página "Vales de compra" (/devoluciones/vales). Busca un vale por su código, muestra su
// saldo y lista los vales emitidos. Los vales los genera Devoluciones (Equipo 1) con gestion_pagos.
function ValesCompra() {
  const v = useValesCompra()
  const { vale } = v

  return (
    <section className="pag-pagina">
      <header className="pag-encabezado">
        <h1>Vales de compra</h1>
        <p>Consulta el saldo y la vigencia de un vale por su código.</p>
      </header>

      <form className="pag-buscador" role="search" onSubmit={v.buscar} noValidate>
        <CampoTexto
          etiqueta="Código del vale"
          icono={Search}
          placeholder="VAL-XXXX-XXXX"
          autoComplete="off"
          value={v.busqueda}
          error={v.errorBusqueda}
          onChange={(e) => v.cambiarBusqueda(e.target.value)}
        />
        <Boton type="submit" disabled={vale.cargando}>
          {vale.cargando ? 'Buscando…' : 'Buscar'}
        </Boton>
      </form>

      {v.codigoAbierto && (
        <>
          {vale.cargando && <EstadoCargando lineas={4} texto="Buscando el vale…" />}
          {!vale.cargando && vale.error?.status === 404 && (
            <EstadoVacio
              titulo="Vale no encontrado"
              texto={`No existe un vale con el código ${v.codigoAbierto}. Revisa que esté bien escrito.`}
            />
          )}
          {!vale.cargando && vale.error && vale.error.status !== 404 && (
            <EstadoError texto={mensajeDeError(vale.error)} onReintentar={v.recargarVale} />
          )}
          {!vale.cargando && vale.datos && <DetalleVale vale={vale.datos} onCerrar={v.cerrar} />}
        </>
      )}

      <TablaVales
        lista={v.lista}
        estado={v.estado}
        onCambiarEstado={v.setEstado}
        onVer={v.abrir}
        onReintentar={v.recargarLista}
        abierto={v.codigoAbierto}
      />
    </section>
  )
}

export default ValesCompra
