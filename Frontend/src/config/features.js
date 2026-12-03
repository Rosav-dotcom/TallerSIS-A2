// Interruptores de las secciones del Sprint 4. Cada una se enciende (true) cuando su
// historia está terminada y probada; mientras tanto, su menú y sus rutas no se muestran.
// Así nunca aparece un botón que llame a un endpoint que todavía no existe.
export const FEATURES = {
  devoluciones: true, // TDSI-68 a TDSI-82 (Equipo 1)
  soporte: true, // TDSI-63 a TDSI-67 (Equipo 2)
  soporteIncidentes: true, // "Registrar incidente" de TDSI-63: POST /api/soporte/tickets (TDSI-668)
  soporteDetalle: true, // Detalle del incidente (TDSI-64); se ve cuando "soporte" está encendido
  tableroKpis: true, // TDSI-639, TDSI-640 y TDSI-645 (pestañas Ventas, Caja y Devoluciones y soporte)
}
