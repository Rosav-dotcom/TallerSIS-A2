const { AppError } = require("../utils/AppError");

// TDSI-74/75/79 (acuerdo "un dato, un dueño", contrato TDSI-1027): la reversion con tarjeta, el
// vale y el correo del comprobante los hace gestion_pagos. Devoluciones solo guarda la
// referencia que devuelve (reversion_id, vale_codigo, envio_id).
// Contratos: Back/servicios/gestion_pagos/docs/contrato-{reversion,vales,comprobantes}.md
//
// Crear una reversion, un vale o un envio exige el token de Sistema Cliente "devoluciones":
//   cd Back/servicios/gestion_pagos && npm run crear-cliente -- devoluciones "Devoluciones"
// y poner el client_id/client_secret en GESTION_PAGOS_CLIENT_ID / GESTION_PAGOS_CLIENT_SECRET.

const base = () => (process.env.GESTION_PAGOS_URL || "http://localhost:4005").replace(/\/+$/, "");
const SIN_SERVICIO = "No se pudo comunicar con Gestión de pagos. Intente de nuevo.";

let token = null; // { valor, vence } en ms

async function llamar(ruta, { method = "GET", body, headers = {} } = {}) {
  let respuesta;
  try {
    respuesta = await fetch(`${base()}${ruta}`, {
      method,
      headers: { ...(body !== undefined && { "Content-Type": "application/json" }), ...headers },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
  } catch (e) {
    throw new AppError(SIN_SERVICIO, 502);
  }
  const datos = await respuesta.json().catch(() => null);
  return { status: respuesta.status, ok: respuesta.ok, datos };
}

/** POST /auth/token con el Sistema Cliente de Devoluciones. Se reutiliza hasta 30 s antes de vencer. */
async function obtenerToken({ renovar = false } = {}) {
  if (!renovar && token && token.vence - 30_000 > Date.now()) return token.valor;
  const client_id = process.env.GESTION_PAGOS_CLIENT_ID || "devoluciones";
  const client_secret = process.env.GESTION_PAGOS_CLIENT_SECRET || "";
  if (!client_secret) {
    throw new AppError(
      "Falta GESTION_PAGOS_CLIENT_SECRET: registre el Sistema Cliente 'devoluciones' en Gestión de pagos.",
      503
    );
  }
  const r = await llamar("/auth/token", { method: "POST", body: { client_id, client_secret } });
  if (!r.ok || !r.datos?.data?.access_token) {
    throw new AppError("Gestión de pagos rechazó las credenciales del servicio de Devoluciones.", 502, { status: r.status });
  }
  const segundos = Number(r.datos.data.expires_in) || 900;
  token = { valor: r.datos.data.access_token, vence: Date.now() + segundos * 1000 };
  return token.valor;
}

/** POST con token; si el token vencio (401) se pide uno nuevo y se repite una vez. */
async function postConToken(ruta, body) {
  let r = await llamar(ruta, { method: "POST", body, headers: { Authorization: `Bearer ${await obtenerToken()}` } });
  if (r.status === 401) {
    r = await llamar(ruta, { method: "POST", body, headers: { Authorization: `Bearer ${await obtenerToken({ renovar: true })}` } });
  }
  return r;
}

/** Errores 4xx de gestion_pagos se muestran tal cual al Encargado; los demas, como 502. */
function error(r, porDefecto) {
  if (r.status >= 400 && r.status < 500 && r.status !== 401) {
    return new AppError(r.datos?.mensaje || porDefecto, r.status, r.datos?.detalle ?? null);
  }
  return new AppError(porDefecto, 502, { status: r.status });
}

/** TDSI-75: { monto, emitido_por, devolucion_id } -> el vale ({ codigo, monto, saldo, estado, expira_en, ... }). */
async function generarVale({ monto, emitido_por, devolucion_id }) {
  const r = await postConToken("/api/pagos/vales", { monto, emitido_por, devolucion_id });
  if (!r.ok) throw error(r, "Gestión de pagos no pudo generar el vale.");
  return r.datos.data;
}

/** TDSI-75: vales ya emitidos para una devolucion (GET /api/pagos/vales?devolucion_id=). */
async function valesDeDevolucion(devolucionId) {
  const r = await llamar(`/api/pagos/vales?${new URLSearchParams({ devolucion_id: devolucionId })}`);
  if (!r.ok) throw error(r, "No se pudo consultar los vales en Gestión de pagos.");
  return r.datos.data || [];
}

/**
 * TDSI-74: { id_transaccion, motivo, solicitado_por, devolucion_id } -> la reversion
 * ({ id, estado: CONFIRMADA | ERROR, monto, ... }). Si la venta ya tenia una reversion (409 con
 * detalle.reversion_id) se devuelve esa, como pide el contrato, en lugar de crear otra.
 */
async function crearReversion({ id_transaccion, motivo, solicitado_por, devolucion_id }) {
  const r = await postConToken("/api/pagos/reversiones", { id_transaccion, motivo, solicitado_por, devolucion_id });
  if (r.ok) return r.datos.data;
  if (r.status === 409 && r.datos?.detalle?.reversion_id) return obtenerReversion(r.datos.detalle.reversion_id);
  throw error(r, "Gestión de pagos no pudo enviar la reversión a la pasarela.");
}

/** GET /api/pagos/reversiones/:id */
async function obtenerReversion(id) {
  const r = await llamar(`/api/pagos/reversiones/${encodeURIComponent(id)}`);
  if (!r.ok) throw error(r, "No se pudo consultar la reversión en Gestión de pagos.");
  return r.datos.data;
}

/** POST /api/pagos/reversiones/:id/reintentar (sin token, lo usa tambien la pagina del comprobante). */
async function reintentarReversion(id) {
  const r = await llamar(`/api/pagos/reversiones/${encodeURIComponent(id)}/reintentar`, { method: "POST" });
  if (!r.ok) throw error(r, "No se pudo reintentar la reversión en Gestión de pagos.");
  return r.datos.data;
}

/** TDSI-79: { email, devolucion_id, cliente?, nota_credito?, reembolso? } -> el envio ({ id, estado, ... }). */
async function enviarComprobante(cuerpo) {
  const r = await postConToken("/api/pagos/comprobantes/reembolso", cuerpo);
  if (!r.ok) throw error(r, "Gestión de pagos no pudo enviar el comprobante.");
  return r.datos.data;
}

/** Solo para pruebas: olvida el token guardado. */
function olvidarToken() {
  token = null;
}

module.exports = {
  generarVale, valesDeDevolucion, crearReversion, obtenerReversion, reintentarReversion, enviarComprobante, olvidarToken,
};
