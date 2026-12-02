// TDSI-656: publica el reporte para Contabilidad en el topico de Pub/Sub del Grupo A.
// No espera a que Contabilidad lo procese: Pub/Sub confirma que guardo el mensaje y
// devuelve su messageId. Contabilidad (simulada) lo lee desde su suscripcion.
const { PubSub } = require("@google-cloud/pubsub");
const cfg = require("../config/integraciones");

// Codigos gRPC que no se arreglan reintentando: argumento invalido, topico inexistente,
// sin permiso, sin autenticacion.
const NO_REINTENTABLES = new Set([3, 5, 7, 16]);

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

function obtenerTopico(nombre = cfg.PUBSUB_TOPIC) {
  if (!cliente) cliente = crearCliente();
  if (!topicos.has(nombre)) {
    // Un mensaje por publicacion, sin esperar a juntar un lote.
    topicos.set(nombre, cliente.topic(nombre, { batching: { maxMessages: 1, maxMilliseconds: 0 } }));
  }
  return topicos.get(nombre);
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
const SERVICIO = "pagos_proveedores";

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

/**
 * Publica `reporte` como JSON. Los atributos van como texto (Pub/Sub solo acepta strings).
 * Devuelve el mismo formato que contabilidadProxy.enviarReporte:
 *   { ok: true, messageId }  |  { ok: false, reintentable, error }
 */
async function publicarReporte(reporte, atributos = {}) {
  if (!cfg.PUBSUB_TOPIC) return { ok: false, reintentable: false, error: "PUBSUB_TOPIC no esta configurado" };

  const attributes = Object.fromEntries(
    Object.entries(atributos).filter(([, v]) => v !== null && v !== undefined).map(([k, v]) => [k, String(v)])
  );
  try {
    const messageId = await conTiempoLimite(obtenerTopico().publishMessage({ json: reporte, attributes }), cfg.PUBSUB_TIMEOUT_MS);
    const copiaA2 = await copiarATopicoA2(reporte, attributes, cfg.PUBSUB_TOPIC);
    return copiaA2.omitido ? { ok: true, messageId } : { ok: true, messageId, copia_a2: copiaA2 };
  } catch (e) {
    const reintentable = e.tiempoAgotado || !NO_REINTENTABLES.has(e.code);
    return { ok: false, reintentable, error: `Pub/Sub: ${e.message}`.slice(0, 400) };
  }
}

/**
 * Revisa, sin publicar, que la cuenta de servicio pueda publicar en el topico.
 * Devuelve { ok, error? }. Si el topico no existe Google responde NOT_FOUND.
 */
async function verificarPermiso() {
  try {
    const [permisos] = await conTiempoLimite(obtenerTopico().iam.testPermissions(["pubsub.topics.publish"]), cfg.PUBSUB_TIMEOUT_MS);
    if (permisos["pubsub.topics.publish"]) return { ok: true };
    return { ok: false, error: "La cuenta de servicio no tiene permiso para publicar en el topico (rol Pub/Sub Publisher)" };
  } catch (e) {
    return { ok: false, error: `Pub/Sub: ${e.message}` };
  }
}

/** Solo para pruebas: reemplaza el cliente real por uno simulado (null vuelve al real). */
function usarClienteDePrueba(falso) {
  cliente = falso;
  topicos.clear();
}

module.exports = { topicoA2, publicarReporte, verificarPermiso, usarClienteDePrueba };
