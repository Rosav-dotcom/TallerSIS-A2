// Estados del vale (contrato-vales.md) y el tono de su Chip.
export const ESTADOS_VALE = ['Activo', 'Usado', 'Expirado']
export const TONO_VALE = { Activo: 'exito', Usado: 'neutro', Expirado: 'neutro' }

// "Vence en 12 días", "Vence hoy", "Venció hace 3 días"
export function vencimiento(diasRestantes) {
  if (diasRestantes === null || diasRestantes === undefined) return null
  if (diasRestantes === 0) return 'Vence hoy'
  if (diasRestantes > 0) return `Vence en ${diasRestantes} ${diasRestantes === 1 ? 'día' : 'días'}`
  const dias = Math.abs(diasRestantes)
  return `Venció hace ${dias} ${dias === 1 ? 'día' : 'días'}`
}
