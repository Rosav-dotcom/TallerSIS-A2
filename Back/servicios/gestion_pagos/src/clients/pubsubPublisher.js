// Publicador Pub/Sub generico de gestion_pagos, compartido por las integraciones con
// el Marketplace (TDSI-51/684, topico "pagos-facturas-emitidas") y con Compras
// (TDSI-54/682, topico "pagos-productos-vendidos"): cada una pasa su propio topico a
// publicar(). Las credenciales (GOOGLE_CREDENTIALS_JSON) y el timeout (PUBSUB_TIMEOUT_MS)
// son los mismos para todo el servicio -- da igual de que config se lean, marketplace.js
// y compras.js definen las mismas variables. No espera a que lo procesen: Pub/Sub
// confirma que guardo el mensaje y devuelve su messageId. Mismo patron que el
// publicador de facturacion hacia Contabilidad (src/clients/pubsubPublisher.js).
const { PubSub } = require("@google-cloud/pubsub");
const cfg = require("../config/marketplace");

let cliente = null;
const topicos = new Map();

function crearCliente() {
  const cred = cfg.GOOGLE_CREDENTIALS;
  if (!cred) return new PubSub(); // usa GOOGLE_APPLICATION_CREDENTIALS
  return new PubSub({
    projectId: cred.project_id,
    credentials: { client_email: cred.client_email, private_key: cred.private_key },
  });
}

function obtenerTopico(nombreTopico) {
  if (!cliente) cliente = crearCliente();
  if (!topicos.has(nombreTopico)) {
    topicos.set(nombreTopico, cliente.topic(nombreTopico, { batching: { maxMessages: 1, maxMilliseconds: 0 } }));
  }
  return topicos.get(nombreTopico);
}

function conTiempoLimite(promesa, ms) {
  let timer;
  const limite = new Promise((_, rechazar) => {
    timer = setTimeout(() => rechazar(Object.assign(new Error(`Pub/Sub no respondio en ${ms} ms`), { tiempoAgotado: true })), ms);
  });
  return Promise.race([promesa, limite]).finally(() => clearTimeout(timer));
}

// Copia de cada mensaje al topico del grupo A2: todo lo que este servicio publica en Pub/Sub
// se manda tambien a ese topico, con los mismos datos y atributos, mas "topico_origen" y
// "servicio". Solo se copia lo que el topico principal ya confirmo, asi un reintento no
// duplica la copia. Si la copia falla se registra en el log y no se marca como fallido el
// envio principal. PUBSUB_TOPIC_A2 cambia el topico; vacio ("") desactiva la copia.
const TOPICO_A2_POR_DEFECTO = "projects/project-a96e5fe1-5ba6-4698-a85/topics/ucb-sis323-sub-a2";
const SERVICIO = "gestion_pagos";

function topicoA2() {
  const valor = process.env.PUBSUB_TOPIC_A2;
  return (valor === undefined ? TOPICO_A2_POR_DEFECTO : valor).trim();
}

async function copiarATopicoA2(mensaje, attributes, topicoOrigen) {
  const destino = topicoA2();
  if (!destino || destino === topicoOrigen) return { ok: false, omitido: true };
  try {
    const messageId = await conTiempoLimite(
      obtenerTopico(destino).publishMessage({
        json: mensaje,
        attributes: { ...attributes, topico_origen: String(topicoOrigen), servicio: SERVICIO },
      }),
      cfg.PUBSUB_TIMEOUT_MS
    );
    return { ok: true, messageId };
  } catch (e) {
    console.error(`[pubsub A2] No se pudo copiar el mensaje a ${destino}: ${e.message}`);
    return { ok: false, error: `Pub/Sub A2: ${e.message}`.slice(0, 400) };
  }
}

/** Publica `mensaje` como JSON en `nombreTopico`. Devuelve { ok: true, messageId } o { ok: false, error }. */
async function publicar(nombreTopico, mensaje, atributos = {}) {
  if (!nombreTopico) return { ok: false, error: "El topico de Pub/Sub no esta configurado" };

  const attributes = Object.fromEntries(
    Object.entries(atributos).filter(([, v]) => v !== null && v !== undefined).map(([k, v]) => [k, String(v)])
  );
  try {
    const messageId = await conTiempoLimite(obtenerTopico(nombreTopico).publishMessage({ json: mensaje, attributes }), cfg.PUBSUB_TIMEOUT_MS);
    const copiaA2 = await copiarATopicoA2(mensaje, attributes, nombreTopico);
    return copiaA2.omitido ? { ok: true, messageId } : { ok: true, messageId, copia_a2: copiaA2 };
  } catch (e) {
    return { ok: false, error: `Pub/Sub: ${e.message}`.slice(0, 400) };
  }
}

/** Solo para pruebas: reemplaza el cliente real por uno simulado (null vuelve al real). */
function usarClienteDePrueba(falso) {
  cliente = falso;
  topicos.clear();
}

module.exports = { topicoA2, publicar, usarClienteDePrueba };
