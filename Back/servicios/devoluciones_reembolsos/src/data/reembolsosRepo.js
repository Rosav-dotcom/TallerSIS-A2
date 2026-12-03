const { pool, query } = require("../config/db");

// TDSI-72/74/75/217: el reembolso de cada devolucion. Solo guarda la referencia que devuelve
// gestion_pagos (vale_codigo o reversion_id); el monto y el estado vivos se consultan alla.

const COLUMNAS = "id, devolucion_id, tipo, referencia, monto, estado, procesado_en";

/** El reembolso de la devolucion (el ultimo), o null. */
async function buscarPorDevolucion(devolucionId) {
  const { rows } = await query(
    `SELECT ${COLUMNAS} FROM devoluciones.reembolsos WHERE devolucion_id = $1 ORDER BY id DESC LIMIT 1`,
    [devolucionId]
  );
  return rows[0] || null;
}

/**
 * Bloquea la devolucion (FOR UPDATE) y llama a `ejecutar(fila, reembolsoExistente)`, que hace la
 * llamada a gestion_pagos y devuelve { tipo, referencia, monto, estado } para guardar (o null si
 * no hay nada que guardar). Asi dos clics a la vez no generan dos vales ni dos reversiones.
 * Devuelve { devolucion, reembolso } o null si la devolucion no existe.
 */
async function registrar(codigo, ejecutar) {
  const cliente = await pool.connect();
  try {
    await cliente.query("BEGIN");
    const { rows } = await cliente.query("SELECT * FROM devoluciones.devoluciones WHERE codigo = $1 FOR UPDATE", [codigo]);
    const fila = rows[0];
    if (!fila) {
      await cliente.query("ROLLBACK");
      return null;
    }
    const existente = (await cliente.query(
      `SELECT ${COLUMNAS} FROM devoluciones.reembolsos WHERE devolucion_id = $1 ORDER BY id DESC LIMIT 1`,
      [fila.id]
    )).rows[0] || null;

    const nuevo = await ejecutar(fila, existente);
    let reembolso = existente;
    if (nuevo && existente && nuevo.actualizar) {
      reembolso = (await cliente.query(
        `UPDATE devoluciones.reembolsos SET estado = $2::varchar, monto = $3,
                procesado_en = CASE WHEN $2::varchar = 'PROCESADO' THEN now() ELSE procesado_en END
          WHERE id = $1 RETURNING ${COLUMNAS}`,
        [existente.id, nuevo.estado, nuevo.monto]
      )).rows[0];
    } else if (nuevo) {
      reembolso = (await cliente.query(
        `INSERT INTO devoluciones.reembolsos (devolucion_id, tipo, referencia, monto, estado, procesado_en)
         VALUES ($1, $2, $3, $4, $5::varchar, CASE WHEN $5::varchar = 'PROCESADO' THEN now() END)
         RETURNING ${COLUMNAS}`,
        [fila.id, nuevo.tipo, nuevo.referencia, nuevo.monto, nuevo.estado]
      )).rows[0];
    }
    await cliente.query("COMMIT");
    return { devolucion: fila, reembolso };
  } catch (e) {
    await cliente.query("ROLLBACK");
    throw e;
  } finally {
    cliente.release();
  }
}

/** TDSI-79: guarda el id del envio del comprobante que devolvio gestion_pagos. */
async function guardarEnvioComprobante(codigo, envioId) {
  await query("UPDATE devoluciones.devoluciones SET envio_comprobante_id = $2 WHERE codigo = $1", [codigo, String(envioId)]);
}

module.exports = { buscarPorDevolucion, registrar, guardarEnvioComprobante };
