import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { consultarVale, listarVales } from './api.js'

// Formato del código (contrato-vales.md): VAL-XXXX-XXXX, sin I, L, O, 0 ni 1.
const FORMATO_CODIGO = /^VAL-[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}$/

// TDSI-228: lógica de "Vales de compra". El vale abierto va en la dirección (?codigo=VAL-…), así se
// puede abrir desde el detalle de la devolución. La tabla lista los vales, con filtro por estado.
export function useValesCompra() {
  const [params, setParams] = useSearchParams()
  const codigoAbierto = params.get('codigo')?.trim().toUpperCase() || null

  const [busqueda, setBusqueda] = useState(codigoAbierto ?? '')
  const [errorBusqueda, setErrorBusqueda] = useState(null)

  // Vale abierto
  const [vale, setVale] = useState({ codigo: null, datos: null, cargando: false, error: null })
  const [intentoVale, setIntentoVale] = useState(0)
  useEffect(() => {
    if (!codigoAbierto) return undefined
    let vigente = true
    setVale({ codigo: codigoAbierto, datos: null, cargando: true, error: null })
    consultarVale(codigoAbierto)
      .then(({ data }) => vigente && setVale({ codigo: codigoAbierto, datos: data, cargando: false, error: null }))
      .catch((err) => vigente && setVale({ codigo: codigoAbierto, datos: null, cargando: false, error: err }))
    return () => {
      vigente = false
    }
  }, [codigoAbierto, intentoVale])

  // Tabla de vales
  const [estado, setEstado] = useState('')
  const [lista, setLista] = useState({ datos: null, cargando: true, error: null })
  const [intentoLista, setIntentoLista] = useState(0)
  useEffect(() => {
    let vigente = true
    setLista((l) => ({ ...l, cargando: true, error: null }))
    listarVales({ estado })
      .then(({ data }) => vigente && setLista({ datos: data, cargando: false, error: null }))
      .catch((err) => vigente && setLista((l) => ({ ...l, cargando: false, error: err })))
    return () => {
      vigente = false
    }
  }, [estado, intentoLista])

  function buscar(event) {
    event.preventDefault()
    const codigo = busqueda.trim().toUpperCase()
    if (!codigo) return setErrorBusqueda('Ingresa el código del vale.')
    if (!FORMATO_CODIGO.test(codigo)) return setErrorBusqueda('El código tiene la forma VAL-XXXX-XXXX.')
    setErrorBusqueda(null)
    setBusqueda(codigo)
    if (codigo === codigoAbierto) setIntentoVale((n) => n + 1)
    else setParams({ codigo })
  }

  return {
    busqueda,
    cambiarBusqueda: (valor) => {
      setBusqueda(valor)
      setErrorBusqueda(null)
    },
    errorBusqueda,
    buscar,
    abrir: (codigo) => {
      setBusqueda(codigo)
      setErrorBusqueda(null)
      setParams({ codigo })
    },
    cerrar: () => setParams({}),
    codigoAbierto,
    vale:
      codigoAbierto && vale.codigo === codigoAbierto
        ? vale
        : { datos: null, cargando: Boolean(codigoAbierto), error: null },
    recargarVale: () => setIntentoVale((n) => n + 1),
    estado,
    setEstado,
    lista,
    recargarLista: () => setIntentoLista((n) => n + 1),
  }
}
