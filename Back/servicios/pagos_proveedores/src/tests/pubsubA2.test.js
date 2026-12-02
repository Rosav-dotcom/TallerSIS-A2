// Copia al topico A2: todo lo que pagos_proveedores publica en Pub/Sub se manda tambien al topico del
// grupo A2 (projects/project-a96e5fe1-5ba6-4698-a85/topics/ucb-sis323-sub-a2), con los mismos
// datos y atributos, mas "topico_origen" y "servicio". Pub/Sub se simula; no usa la BD.
const test = require("node:test");
const assert = require("node:assert/strict");

const PRINCIPAL = "projects/proyecto-prueba/topics/principal-prueba";
const A2 = "projects/project-a96e5fe1-5ba6-4698-a85/topics/ucb-sis323-sub-a2";
process.env.PUBSUB_TOPIC = PRINCIPAL;
process.env.COMPRAS_API_URL = process.env.COMPRAS_API_URL || "http://localhost:4999";
process.env.CONTABILIDAD_URL = process.env.CONTABILIDAD_URL || "http://localhost:4998";
delete process.env.PUBSUB_TOPIC_A2;

const cfg = require("../config/integraciones");
const { publicarReporte, usarClienteDePrueba, topicoA2 } = require("../clients/pubsubPublisher");
cfg.PUBSUB_TOPIC = PRINCIPAL;

const MENSAJE = { id: "PRUEBA-1", monto: 10.5 };

/** Cliente simulado: guarda cada mensaje con su topico; "falla" dice que topicos fallan. */
function clienteFalso({ falla = [] } = {}) {
  const publicados = [];
  return {
    publicados,
    topic(nombre) {
      return {
        async publishMessage(msg) {
          if (falla.includes(nombre)) throw Object.assign(new Error(`caido ${nombre}`), { code: 14 });
          publicados.push({ topico: nombre, ...msg });
          return `id-${publicados.length}`;
        },
      };
    },
  };
}

test.afterEach(() => {
  delete process.env.PUBSUB_TOPIC_A2;
  usarClienteDePrueba(null);
});

test("sin PUBSUB_TOPIC_A2 se usa el topico A2 del curso", () => {
  assert.equal(topicoA2(), A2);
});

test("cada mensaje publicado en el topico principal se copia al topico A2", async () => {
  const falso = clienteFalso();
  usarClienteDePrueba(falso);
  const r = await publicarReporte(MENSAJE, { tipo: "PRUEBA", vacio: null });
  assert.equal(r.ok, true);
  assert.equal(r.copia_a2.ok, true);
  assert.deepEqual(falso.publicados.map((p) => p.topico), [PRINCIPAL, A2]);
  const [principal, copia] = falso.publicados;
  assert.deepEqual(copia.json, principal.json);
  assert.equal(copia.attributes.tipo, "PRUEBA");
  assert.equal("vacio" in copia.attributes, false);
  assert.equal(copia.attributes.topico_origen, PRINCIPAL);
  assert.equal(copia.attributes.servicio, "pagos_proveedores");
});

test("si la copia a A2 falla, el envio principal sigue contando como enviado", async () => {
  usarClienteDePrueba(clienteFalso({ falla: [A2] }));
  const r = await publicarReporte(MENSAJE, { tipo: "PRUEBA", vacio: null });
  assert.equal(r.ok, true);
  assert.equal(r.copia_a2.ok, false);
  assert.match(r.copia_a2.error, /A2/);
});

test("si el topico principal falla, no se copia a A2 (el reintento no duplica la copia)", async () => {
  const falso = clienteFalso({ falla: [PRINCIPAL] });
  usarClienteDePrueba(falso);
  const r = await publicarReporte(MENSAJE, { tipo: "PRUEBA", vacio: null });
  assert.equal(r.ok, false);
  assert.equal(falso.publicados.length, 0);
});

test("PUBSUB_TOPIC_A2 vacio desactiva la copia; con otro valor se usa ese topico", async () => {
  process.env.PUBSUB_TOPIC_A2 = "";
  let falso = clienteFalso();
  usarClienteDePrueba(falso);
  await publicarReporte(MENSAJE, { tipo: "PRUEBA", vacio: null });
  assert.deepEqual(falso.publicados.map((p) => p.topico), [PRINCIPAL]);

  process.env.PUBSUB_TOPIC_A2 = "projects/otro/topics/a2-pruebas";
  falso = clienteFalso();
  usarClienteDePrueba(falso);
  await publicarReporte(MENSAJE, { tipo: "PRUEBA", vacio: null });
  assert.deepEqual(falso.publicados.map((p) => p.topico), [PRINCIPAL, "projects/otro/topics/a2-pruebas"]);
});
