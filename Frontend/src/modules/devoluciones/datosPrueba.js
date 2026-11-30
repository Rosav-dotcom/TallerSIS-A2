// TDSI Sprint 4 — Datos exclusivamente ficticios. No consultan ni modifican servicios reales.
export const money = n => `Bs ${Number(n || 0).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const fecha = value => value ? new Date(value + 'T12:00:00').toLocaleDateString('es-BO') : '—';
export const CODIGO = n => `DEV-${String(n).padStart(6, '0')}`;
export const MOTIVOS = ['Producto vencido', 'Empaque dañado', 'Error de cobro', 'Cambio de producto'];
export const facturas = [
  { numero: 'VTA-001049', nit: '1029384012', cliente: 'Comercial Andina SRL', fecha: '2026-11-26', pago: 'Efectivo', estado: 'Vigente', items: [{ id: 1, descripcion: 'Arroz grano largo · 5 kg', cantidad: 3, precio: 48.5, devueltos: 0 }, { id: 2, descripcion: 'Aceite vegetal · 5 L', cantidad: 2, precio: 89, devueltos: 1 }, { id: 3, descripcion: 'Leche entera · 1 L', cantidad: 4, precio: 7.5, devueltos: 0 }] },
  { numero: 'VTA-001065', nit: '1029384012', cliente: 'Comercial Andina SRL', fecha: '2026-11-11', pago: 'Tarjeta •••• 1234', estado: 'Vigente', items: [{ id: 4, descripcion: 'Detergente · 3 kg', cantidad: 2, precio: 68, devueltos: 0 }, { id: 5, descripcion: 'Azúcar · 5 kg', cantidad: 3, precio: 32, devueltos: 0 }] },
  { numero: 'VTA-001099', nit: '7845123', cliente: 'Ana María Flores', fecha: '2026-11-27', pago: 'QR', estado: 'Vigente', items: [{ id: 6, descripcion: 'Café molido · 500 g', cantidad: 2, precio: 55, devueltos: 0 }, { id: 7, descripcion: 'Galletas', cantidad: 5, precio: 12, devueltos: 0 }] },
  { numero: 'VTA-001113', nit: '6547891', cliente: 'Mercado del Sur', fecha: '2026-10-02', pago: 'Efectivo', estado: 'Vigente', items: [{ id: 8, descripcion: 'Fideos · 1 kg', cantidad: 4, precio: 20, devueltos: 0 }] },
  { numero: 'VTA-001297', nit: '12344321', cliente: 'Consumidor final', fecha: '2026-11-20', pago: 'Tarjeta •••• 4582', estado: 'Anulado', items: [{ id: 9, descripcion: 'Yogur', cantidad: 2, precio: 15, devueltos: 0 }] },
];
export const totalFactura = f => f?.items.reduce((sum, i) => sum + i.cantidad * i.precio, 0) || 0;
export const registrosIniciales = [
  { codigo: CODIGO(123), factura: 'VTA-001049', cliente: 'Comercial Andina SRL', fecha: '2026-11-27', importe: 97, tipo: 'Parcial', estado: 'PENDIENTE', inventario: 'Error', correo: 'Pendiente', motivo: 'Empaque dañado', observaciones: 'Caja exterior rota', pago: 'Efectivo', reembolso: 'Vale', nota: 'Pendiente', contabilidad: 'Error', asiento: '', supervisor: '', eventos: [{ titulo: 'Solicitud creada', usuario: 'Encargado Demo', hora: '27/11 10:40' }, { titulo: 'Revisión pendiente', usuario: 'Encargado Demo', hora: '27/11 10:42' }] },
  { codigo: CODIGO(124), factura: 'VTA-001099', cliente: 'Ana María Flores', fecha: '2026-11-28', importe: 110, tipo: 'Total', estado: 'PROCESADA', inventario: 'Confirmado', correo: 'Enviado', motivo: 'Error de cobro', observaciones: 'Importe duplicado', pago: 'QR', reembolso: 'Reversión electrónica', nota: 'Emitida', contabilidad: 'Aceptado', asiento: 'ASI-2026-0142', supervisor: 'M. Fernanda', eventos: [{ titulo: 'Solicitud creada', usuario: 'Encargado Demo', hora: '28/11 09:30' }, { titulo: 'Autorización aprobada', usuario: 'M. Fernanda', hora: '28/11 09:36', comprobante: true }, { titulo: 'Reembolso registrado', usuario: 'Encargado Demo', hora: '28/11 09:40', vale: true }] },
  { codigo: CODIGO(125), factura: 'VTA-001113', cliente: 'Mercado del Sur', fecha: '2026-11-20', importe: 80, tipo: 'Total', estado: 'RECHAZADA', inventario: 'Pendiente', correo: 'Pendiente', motivo: 'Cambio de producto', observaciones: '', rechazo: 'Fuera de condiciones de recepción', pago: 'Efectivo', reembolso: 'Efectivo', nota: 'Pendiente', contabilidad: 'Enviado', supervisor: '', eventos: [{ titulo: 'Solicitud creada', usuario: 'Encargado Demo', hora: '20/11 11:10' }, { titulo: 'Solicitud rechazada', usuario: 'Encargado Demo', hora: '20/11 11:15' }] },
];
const storageKey = 'repay-sprint4-pruebas';
export function leerRegistros() {
  try {
    const r = JSON.parse(sessionStorage.getItem(storageKey));
    return Array.isArray(r) ? r : registrosIniciales;
  }
  catch {
    return registrosIniciales;
  }
}
export function guardarRegistros(items) { sessionStorage.setItem(storageKey, JSON.stringify(items)); window.dispatchEvent(new Event('repay-pruebas-update')); }
export function reiniciarPruebas() { sessionStorage.removeItem(storageKey); window.dispatchEvent(new Event('repay-pruebas-update')); }
// Regla ilustrativa de cinco días hábiles. No contempla feriados ni sustituye TDSI-69 backend.
export function plazoPrueba(value) {
  if (!value)
    return null;
  const start = new Date(value + 'T12:00:00');
  const end = new Date();
  let d = new Date(start), elapsed = 0, limit = new Date(start), count = 0;
  while (d < end) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6 && d <= end)
      elapsed++;
  }
  while (count < 5) {
    limit.setDate(limit.getDate() + 1);
    if (limit.getDay() !== 0 && limit.getDay() !== 6)
      count++;
  }
  return { elapsed, limite: limit.toLocaleDateString('es-BO'), dentro: elapsed <= 5 };
}
