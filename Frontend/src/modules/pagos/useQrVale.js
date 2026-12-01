import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { COLOR } from '../../styles/colores.js'

// TDSI-1082: QR del vale, generado en el navegador con el texto del código (contrato-vales.md:
// "el código es lo que va en el QR"). Módulos navy sobre fondo blanco, para que cualquier lector lo lea.
export function useQrVale(codigo) {
  const [qr, setQr] = useState({ codigo: null, src: null, error: null })

  useEffect(() => {
    let vigente = true
    QRCode.toDataURL(codigo, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 320,
      color: { dark: COLOR.navy, light: '#ffffff' },
    })
      .then((src) => vigente && setQr({ codigo, src, error: null }))
      .catch((error) => vigente && setQr({ codigo, src: null, error }))
    return () => {
      vigente = false
    }
  }, [codigo])

  return qr.codigo === codigo ? qr : { codigo, src: null, error: null }
}
