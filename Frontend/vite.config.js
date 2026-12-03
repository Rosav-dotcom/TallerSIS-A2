import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api/pagos': {
        target: 'http://localhost:4005',
        changeOrigin: true,
      },
      '/api/tablero': {
        target: 'http://localhost:4005',
        changeOrigin: true,
      },
      // TDSI-29/38: calcular vuelto y cobros QR (gestion_pagos)
      '/api/cobros': {
        target: 'http://localhost:4005',
        changeOrigin: true,
      },
      '/api/facturas': {
        target: 'http://localhost:4002',
        changeOrigin: true,
      },
      '/api/clientes': {
        target: 'http://localhost:4002',
        changeOrigin: true,
      },
      '/anulaciones': {
        target: 'http://localhost:4002',
        changeOrigin: true,
      },
      '/auth': {
        target: 'http://localhost:4005',
        changeOrigin: true,
      },
      '/api/auth': {
        target: 'http://localhost:4004',
        changeOrigin: true,
      },
      '/api/caja': {
        target: 'http://localhost:4004',
        changeOrigin: true,
      },
      '/transacciones': {
        target: 'http://localhost:4005',
        changeOrigin: true,
      },
      '/api/proveedores': {
        target: 'http://localhost:4006',
        changeOrigin: true,
      },
      '/api/egresos': {
        target: 'http://localhost:4006',
        changeOrigin: true,
      },
      '/ordenes-pago': {
        target: 'http://localhost:4006',
        changeOrigin: true,
      },
      // TDSI-68 a TDSI-82: microservicio Devoluciones y reembolsos (Sprint 4)
      '/api/devoluciones': {
        target: 'http://localhost:4008',
        changeOrigin: true,
      },
      // Facturación: notas de crédito (PDF y estado contable) y supervisores (PIN de autorización)
      '/api/notas-credito': {
        target: 'http://localhost:4002',
        changeOrigin: true,
      },
      '/api/supervisores': {
        target: 'http://localhost:4002',
        changeOrigin: true,
      },
      // TDSI-639/645: Tablero de KPIs, pestañas Caja y Devoluciones y soporte (gestion_caja)
      '/api/kpis/caja': {
        target: 'http://localhost:4004',
        changeOrigin: true,
      },
      '/api/kpis/devoluciones-soporte': {
        target: 'http://localhost:4004',
        changeOrigin: true,
      },
      // TDSI-640: Tablero de KPIs, pestaña Ventas (gestion_pagos)
      '/api/kpis': {
        target: 'http://localhost:4005',
        changeOrigin: true,
      },
      // TDSI-203: microservicio Soporte (Sprint 4)
      '/api/soporte': {
        target: 'http://localhost:4007',
        changeOrigin: true,
      },
    },
  },
})
