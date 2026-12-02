import { Boton, Chip, EstadoCargando, EstadoError, EstadoVacio, Selector, Tabla, Tarjeta } from '../../components/ui'
import { ESTADOS_VALE, TONO_VALE } from './catalogosVales.js'
import { dia, mensajeDeError, monto } from './formato.js'

// TDSI-228: tabla de vales (Figma p.3): código · monto · saldo · válido hasta · estado · "Ver".
function TablaVales({ lista, estado, onCambiarEstado, onVer, onReintentar, abierto }) {
  const { datos, cargando, error } = lista
  return (
    <Tarjeta
      titulo="Vales emitidos"
      acciones={
        <Selector etiqueta="Estado" value={estado} onChange={(e) => onCambiarEstado(e.target.value)}>
          <option value="">Todos</option>
          {ESTADOS_VALE.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </Selector>
      }
    >
      {cargando && !datos && <EstadoCargando lineas={4} texto="Cargando vales…" />}
      {!cargando && error && <EstadoError texto={mensajeDeError(error)} onReintentar={onReintentar} />}
      {!error && datos?.length === 0 && (
        <EstadoVacio
          titulo={estado ? `No hay vales en estado ${estado}` : 'Todavía no hay vales'}
          texto="Los vales se generan al elegir Vale como reembolso de una devolución."
        />
      )}
      {!error && datos?.length > 0 && (
        <Tabla etiqueta="Vales de compra" aria-busy={cargando}>
          <thead>
            <tr>
              <th>Código</th>
              <th className="ui-num">Monto</th>
              <th className="ui-num">Saldo</th>
              <th>Válido hasta</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {datos.map((v) => (
              <tr key={v.codigo} className={v.codigo === abierto ? 'pag-fila--abierta' : undefined}>
                <td className="pag-codigo">{v.codigo}</td>
                <td className="ui-num">{monto(v.monto)}</td>
                <td className="ui-num">{monto(v.saldo)}</td>
                <td>{dia(v.expira_en)}</td>
                <td>
                  <Chip tono={TONO_VALE[v.estado]}>{v.estado}</Chip>
                </td>
                <td>
                  <Boton variante="fantasma" onClick={() => onVer(v.codigo)}>
                    Ver
                  </Boton>
                </td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      )}
    </Tarjeta>
  )
}

export default TablaVales
