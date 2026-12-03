const { AppError } = require("../utils/AppError");
const { normalizarCodigo } = require("../utils/codigoDevolucion");
const reembolsosRepo = require("../data/reembolsosRepo");
const pagos = require("../clients/gestionPagosClient");
const facturacion = require("../clients/facturacionClient");
const { obtenerDevolucion, NO_ENCONTRADA } = require("./devolucionesService");

// TDSI-72/74/75/79: el reembolso elegido en el paso 4 de "Nueva devolución" y el correo del
// comprobante. Los hace gestion_pagos (acuerdo "un dato, un dueño", TDSI-1027); aqui solo queda
// la referencia (vale_codigo o reversion_id) en devoluciones.reembolsos y el id del envio en
// devoluciones.envio_comprobante_id.

const SIN_USUARIO = "Indique quién genera el reembolso (usuario): el usuario con que inició sesión.";
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function usuarioDe(body) {
  const usuario = typeof body?.usuario === "string" ? body.usuario.trim() : "";
  if (!usuario) throw new AppError(SIN_USUARIO, 400);
  if (usuario.length > 100) throw new AppError("El usuario admite hasta 100 caracteres.", 400);
  return usuario;
}

/** Motivo de la reversion para la pasarela (10 a 300 caracteres, contrato TDSI-1027). */
function motivoReversion(fila, detalle) {
  const partes = [`Devolución ${fila.codigo} (${fila.tipo === "TOTAL" ? "total" : "parcial"})`, detalle.motivo?.nombre];
  return [...partes.filter(Boolean).join(": ")].slice(0, 300).join("");
}

const estadoDeReversion = (rev) => (rev.estado === "CONFIRMADA" ? "PROCESADO" : rev.estado === "ERROR" ? "ERROR" : "PENDIENTE");

/**
 * POST /api/devoluciones/:codigo/reembolso -- cuerpo { usuario }.
 * Segun la opcion elegida al registrar (opcion_reembolso):
 * - VALE: gestion_pagos genera el vale por el monto de la devolucion (TDSI-75).
 * - REVERSION_TARJETA: gestion_pagos envia la reversion a la pasarela (TDSI-74). Si la
 *   pasarela falla queda en ERROR y volver a llamar a este endpoint la reintenta.
 * - EFECTIVO: no hay nada que pedir a gestion_pagos; queda registrado el pago en efectivo.
 * Una devolucion tiene un solo reembolso (409 si ya lo tiene). Una RECHAZADA no genera
 * reembolso (409; ademas lo bloquea el trigger de la BD).
 * Devuelve el detalle de la devolucion con su bloque "reembolso".
 */
async function ejecutarReembolso(codigo, body) {
  const usuario = usuarioDe(body);
  const normalizado = normalizarCodigo(codigo);
  if (!normalizado) throw new AppError(NO_ENCONTRADA, 404, { codigo });
  const detalle = await obtenerDevolucion(normalizado); // 404 si no existe

  const resultado = await reembolsosRepo.registrar(normalizado, async (fila, existente) => {
    if (fila.estado === "RECHAZADA") {
      throw new AppError("La devolución está RECHAZADA: no genera reembolso.", 409, { codigo: fila.codigo });
    }
    const opcion = fila.opcion_reembolso;
    if (!opcion) throw new AppError("La devolución no tiene una opción de reembolso elegida.", 422, { codigo: fila.codigo });
    const monto = Number(fila.monto_total);

    if (existente) {
      // Reintento de una reversion que la pasarela no confirmo
      if (existente.tipo === "REVERSION_TARJETA" && existente.estado === "ERROR") {
        const rev = await pagos.reintentarReversion(existente.referencia);
        return { actualizar: true, estado: estadoDeReversion(rev), monto: Number(rev.monto) || Number(existente.monto) };
      }
      throw new AppError(`La devolución ${fila.codigo} ya tiene su reembolso (${existente.tipo}).`, 409,
        { tipo: existente.tipo, referencia: existente.referencia, estado: existente.estado });
    }

    if (opcion === "VALE") {
      // si un intento anterior ya genero el vale en gestion_pagos (y no llego a guardarse aqui), se usa ese
      const [yaEmitido] = await pagos.valesDeDevolucion(fila.codigo);
      const vale = yaEmitido || await pagos.generarVale({ monto, emitido_por: usuario, devolucion_id: fila.codigo });
      return { tipo: "VALE", referencia: vale.codigo, monto: Number(vale.monto) || monto, estado: "PROCESADO" };
    }
    if (opcion === "REVERSION_TARJETA") {
      const rev = await pagos.crearReversion({
        id_transaccion: fila.venta_id || fila.factura_numero,
        motivo: motivoReversion(fila, detalle),
        solicitado_por: usuario,
        devolucion_id: fila.codigo,
      });
      return { tipo: "REVERSION_TARJETA", referencia: String(rev.id), monto: Number(rev.monto) || monto, estado: estadoDeReversion(rev) };
    }
    if (opcion === "EFECTIVO") return { tipo: "EFECTIVO", referencia: null, monto, estado: "PROCESADO" };
    throw new AppError(`Opción de reembolso desconocida: ${opcion}.`, 422);
  });
  if (!resultado) throw new AppError(NO_ENCONTRADA, 404, { codigo });
  return obtenerDevolucion(normalizado);
}

/** Cuerpo "reembolso" del contrato de comprobantes segun lo que se guardo. */
function reembolsoParaComprobante(reembolso) {
  if (!reembolso) return null;
  if (reembolso.tipo === "VALE") return { vale_codigo: reembolso.referencia };
  if (reembolso.tipo === "REVERSION_TARJETA") return { reversion_id: Number(reembolso.referencia) };
  return { metodo: "Efectivo", monto: Number(reembolso.monto) };
}

/**
 * POST /api/devoluciones/:codigo/comprobante -- cuerpo { email, usuario } (TDSI-79).
 * Pide a gestion_pagos el correo con el comprobante del reembolso y la nota de credito (si
 * la hay). Hace falta al menos uno de los dos. Guarda el id del envio; el estado del correo
 * (Enviado / Error) y su reenvio se ven en la pagina "Comprobante de reembolso".
 */
async function enviarComprobante(codigo, body) {
  usuarioDe(body);
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  if (!CORREO.test(email)) throw new AppError("Indique un correo válido del cliente.", 400, { email: body?.email ?? null });

  const detalle = await obtenerDevolucion(codigo); // 404 si no existe
  if (detalle.estado === "RECHAZADA") {
    throw new AppError("La devolución está RECHAZADA: no tiene comprobante de reembolso.", 409, { codigo: detalle.codigo });
  }
  const reembolso = reembolsoParaComprobante(detalle.reembolso);
  const notaCredito = detalle.nota_credito?.numero ?? null;
  if (!reembolso && !notaCredito) {
    throw new AppError("Genere primero el reembolso o la nota de crédito: no hay nada que enviar.", 409, { codigo: detalle.codigo });
  }
  if (detalle.reembolso?.tipo === "REVERSION_TARJETA" && detalle.reembolso.estado !== "PROCESADO") {
    throw new AppError("La reversión todavía no está confirmada por la pasarela: reintente el reembolso antes de enviar el comprobante.", 409);
  }

  // nombre del cliente para el saludo del correo (si Facturacion no responde, va sin nombre)
  let cliente = null;
  try {
    cliente = (await facturacion.obtenerFactura(detalle.factura_numero))?.cliente_nombre ?? null;
  } catch {
    cliente = null;
  }

  const envio = await pagos.enviarComprobante({
    email,
    devolucion_id: detalle.codigo,
    ...(cliente && { cliente }),
    ...(notaCredito && { nota_credito: notaCredito }),
    ...(reembolso && { reembolso }),
  });
  await reembolsosRepo.guardarEnvioComprobante(detalle.codigo, envio.id);
  return envio;
}

module.exports = { ejecutarReembolso, enviarComprobante, reembolsoParaComprobante, SIN_USUARIO };
