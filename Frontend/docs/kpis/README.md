# Tablero de KPIs · pestaña Ventas (TDSI-640)

Entregables de diseño de la historia TDSI-640.

| Archivo | Subtarea | Qué es |
|---|---|---|
| `mockup-ventas-escritorio.png` | TDSI-654 | Mockup de la pestaña **Ventas** del Tablero de KPIs (`/admin/kpis`), capturado de la pantalla real (TDSI-653) a 1440 px y doble resolución. |
| `presentacion-kpis-ventas.pptx` | TDSI-655 | Presentación de los KPIs (11 diapositivas): el sistema y sus procesos, los 5 KPIs con su fórmula, semáforo y justificación, el mockup y cómo ayudan a decidir. Lleva notas del orador. |

## De dónde salen los números del mockup

Son los de la validación del backend (TDSI-649, `Back/servicios/gestion_pagos/docs/kpis-ventas.md`),
con las semillas del repositorio: ticket promedio Bs 87,31; 2 de 24 facturas anuladas (8,3 %);
efectivo 30,7 % · tarjeta 44,2 % · QR 25,1 %; meta Bs 170,40 / 250,00 (68,2 %) y 3 canceladas
de 25 ventas (12,0 %). El ticket promedio por día del gráfico es un ejemplo para mostrar la forma
de la línea.

## Cómo volver a capturarlo

1. Encender `tableroKpis: true` en `src/config/features.js` (sin subirlo).
2. `npm run dev` con el backend de `gestion_pagos` levantado y entrar con el perfil Administrador.
3. Abrir Inicio > "Tablero de KPIs" y capturar la pestaña Ventas.
