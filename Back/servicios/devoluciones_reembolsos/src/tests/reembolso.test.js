// TDSI-72/74/75/79 (lado Devoluciones): POST /api/devoluciones/:codigo/reembolso y
// POST /api/devoluciones/:codigo/comprobante. gestion_pagos (token, vales, reversiones y
// comprobantes) y Facturacion se reemplazan por servidores falsos; las devoluciones van a la BD
// real y se borran al final (el correlativo DEV- vuelve a su valor).
const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");

const SUF = String(Date.now()).slice(-8);
const FACTURA = `T7X-${SUF}`;
const VENTA = `VTA-T7X-${SUF}`;
const TOKEN = "token-de-prueba";

const pedidos = { token: 0, vales: [], reversiones: [], reintentos: [], comprobantes: [] };
const vales = [];
let pasarela = "ok"; // "ok" | "falla"
let reversionId = 40;
const reversiones = new Map();

const pagosFalso = express();
pagosFalso.use(express.json());
pagosFalso.post("/auth/token", (req, res) => {
  pedidos.token++;
  if (req.body.client_id !== "devoluciones" || req.body.client_secret !== "secreto") return res.status(401).json({ ok: false });
  res.json({ ok: true, data: { access_token: TOKEN, token_type: "Bearer", expires_in: 900 } });
});
const conToken = (req, res, next) =>
  req.headers.authorization === `Bearer ${TOKEN}` ? next() : res.status(401).json({ ok: false, mensaje: "Token de acceso requerido" });
pagosFalso.get("/api/pagos/vales", (req, res) => {
  res.json({ ok: true, data: vales.filter((v) => !req.query.devolucion_id || v.devolucion_id === req.query.devolucion_id) });
});
pagosFalso.post("/api/pagos/vales", conToken, (req, res) => {
  pedidos.vales.push(req.body);
  const vale = { codigo: `VAL-T${String(vales.length + 1).padStart(3, "0")}-ABCD`, monto: req.body.monto, saldo: req.body.monto, estado: "Activo", devolucion_id: req.body.devolucion_id };
  vales.push(vale);
  res.status(201).json({ ok: true, data: vale });
});
pagosFalso.post("/api/pagos/reversiones", conToken, (req, res) => {
  pedidos.reversiones.push(req.body);
  const rev = { id: ++reversionId, id_transaccion: req.body.id_transaccion, monto: 27, estado: pasarela === "ok" ? "CONFIRMADA" : "ERROR" };
  reversiones.set(rev.id, rev);
  res.status(201).json({ ok: true, data: rev });
});
pagosFalso.post("/api/pagos/reversiones/:id/reintentar", (req, res) => {
  pedidos.reintentos.push(req.params.id);
  const rev = reversiones.get(Number(req.params.id));
  rev.estado = pasarela === "ok" ? "CONFIRMADA" : "ERROR";
  res.json({ ok: true, data: rev });
});
pagosFalso.post("/api/pagos/comprobantes/reembolso", conToken, (req, res) => {
  pedidos.comprobantes.push(req.body);
  res.status(201).json({ ok: true, data: { id: 70 + pedidos.comprobantes.length, estado: "Enviado", email: req.body.email } });
});

const facturacionFalsa = express();
facturacionFalsa.get("/api/facturas/:numero", (req, res) => res.json({ ok: true, data: { numero: req.params.numero, cliente_nombre: "Ana Pérez" } }));

let servidores = [], servidor, base, query, pool, repo, correlativoInicial, motivoId;
const creados = [];

async function crear(opcion, extra = {}) {
  const d = await repo.crear({
    factura_numero: FACTURA, venta_id: VENTA, fecha_venta: new Date(), dentro_de_plazo: true, tipo: "PARCIAL", motivo_id: motivoId,
    metodo_pago_original: "Tarjeta", monto_total: 27, opcion_reembolso: opcion, creado_por: "ana@test.com", ...extra,
  }, [{ factura_item_id: 1, descripcion: "Aceite 900ml", cantidad: 1, precio_unitario: 27, subtotal: 27 }]);
  creados.push(Number(d.codigo.slice(4)));
  return d;
}
const post = async (ruta, cuerpo) => {
  const r = await fetch(`${base}${ruta}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
  return { status: r.status, cuerpo: await r.json() };
};
const escuchar = (app) => new Promise((ok) => { const s = app.listen(0, () => ok(s)); });

test.before(async () => {
  const [p, f] = [await escuchar(pagosFalso), await escuchar(facturacionFalsa)];
  servidores = [p, f];
  process.env.GESTION_PAGOS_URL = `http://localhost:${p.address().port}`;
  process.env.GESTION_PAGOS_CLIENT_ID = "devoluciones";
  process.env.GESTION_PAGOS_CLIENT_SECRET = "secreto";
  process.env.FACTURACION_URL = `http://localhost:${f.address().port}`;
  ({ query, pool } = require("../config/db"));
  repo = require("../data/devolucionesRepo");
  correlativoInicial = Number((await query("SELECT ultimo FROM devoluciones.correlativos WHERE nombre = 'devolucion'")).rows[0].ultimo);
  motivoId = Number((await query("SELECT id FROM devoluciones.motivos WHERE nombre = 'Producto vencido'")).rows[0].id);
  servidor = await escuchar(require("../app"));
  base = `http://localhost:${servidor.address().port}/api/devoluciones`;
});

test.after(async () => {
  await new Promise((ok) => servidor.close(ok));
  for (const s of servidores) await new Promise((ok) => s.close(ok));
  await query("DELETE FROM devoluciones.devoluciones WHERE factura_numero = $1", [FACTURA]);
  if (creados.length) {
    await query("UPDATE devoluciones.correlativos SET ultimo = $1 WHERE nombre = 'devolucion' AND ultimo = $2", [correlativoInicial, Math.max(...creados)]);
  }
  await pool.end();
});

test("TDSI-75: con opcion Vale, gestion_pagos genera el vale por el monto y la devolucion guarda su codigo", async () => {
  const d = await crear("VALE");
  const r = await post(`/${d.codigo}/reembolso`, { usuario: "ana@test.com" });
  assert.equal(r.status, 201);
  const vale = pedidos.vales.at(-1);
  assert.deepEqual(vale, { monto: 27, emitido_por: "ana@test.com", devolucion_id: d.codigo });
  assert.equal(r.cuerpo.data.reembolso.tipo, "VALE");
  assert.equal(r.cuerpo.data.reembolso.estado, "PROCESADO");
  assert.match(r.cuerpo.data.reembolso.referencia, /^VAL-/);
  assert.match(r.cuerpo.mensaje, /Vale VAL-.* generado/);

  // un segundo clic no genera otro vale
  const otra = await post(`/${d.codigo}/reembolso`, { usuario: "ana@test.com" });
  assert.equal(otra.status, 409);
  assert.equal(pedidos.vales.filter((v) => v.devolucion_id === d.codigo).length, 1);
});

test("TDSI-75: si gestion_pagos ya tenia un vale de la devolucion, se reutiliza en lugar de crear otro", async () => {
  const d = await crear("VALE");
  vales.push({ codigo: "VAL-PREV-0001", monto: 27, saldo: 27, estado: "Activo", devolucion_id: d.codigo });
  const antes = pedidos.vales.length;
  const r = await post(`/${d.codigo}/reembolso`, { usuario: "ana@test.com" });
  assert.equal(r.status, 201);
  assert.equal(r.cuerpo.data.reembolso.referencia, "VAL-PREV-0001");
  assert.equal(pedidos.vales.length, antes);
});

test("TDSI-74: con Reversion electronica se envia la venta a la pasarela; si falla queda en ERROR y se reintenta", async () => {
  pasarela = "falla";
  const d = await crear("REVERSION_TARJETA");
  const r = await post(`/${d.codigo}/reembolso`, { usuario: "ana@test.com" });
  assert.equal(r.status, 201);
  const pedido = pedidos.reversiones.at(-1);
  assert.equal(pedido.id_transaccion, VENTA);
  assert.equal(pedido.devolucion_id, d.codigo);
  assert.ok(pedido.motivo.length >= 10 && pedido.motivo.length <= 300);
  assert.equal(r.cuerpo.data.reembolso.estado, "ERROR");
  assert.match(r.cuerpo.mensaje, /reintentar/);

  // sin reversion confirmada no se envia el comprobante
  const comp = await post(`/${d.codigo}/comprobante`, { email: "ana@correo.com", usuario: "ana@test.com" });
  assert.equal(comp.status, 409);

  pasarela = "ok";
  const otra = await post(`/${d.codigo}/reembolso`, { usuario: "ana@test.com" });
  assert.equal(otra.status, 201);
  assert.equal(pedidos.reintentos.at(-1), r.cuerpo.data.reembolso.referencia);
  assert.equal(otra.cuerpo.data.reembolso.estado, "PROCESADO");
  assert.equal(otra.cuerpo.data.reembolso.referencia, r.cuerpo.data.reembolso.referencia);
});

test("TDSI-79: el comprobante se envia con la referencia del reembolso y queda el id del envio", async () => {
  const d = await crear("EFECTIVO");
  await post(`/${d.codigo}/reembolso`, { usuario: "ana@test.com" });
  const r = await post(`/${d.codigo}/comprobante`, { email: "ana@correo.com", usuario: "ana@test.com" });
  assert.equal(r.status, 201);
  assert.deepEqual(pedidos.comprobantes.at(-1), {
    email: "ana@correo.com", devolucion_id: d.codigo, cliente: "Ana Pérez", reembolso: { metodo: "Efectivo", monto: 27 },
  });
  const detalle = (await (await fetch(`${base}/${d.codigo}`)).json()).data;
  assert.equal(detalle.envio_comprobante_id, String(r.cuerpo.data.id));
});

test("validaciones: usuario y correo obligatorios, sin reembolso ni nota no hay comprobante, RECHAZADA no reembolsa", async () => {
  const d = await crear("EFECTIVO");
  assert.equal((await post(`/${d.codigo}/reembolso`, {})).status, 400);
  assert.equal((await post(`/${d.codigo}/comprobante`, { email: "no-es-correo", usuario: "ana@test.com" })).status, 400);
  assert.equal((await post(`/${d.codigo}/comprobante`, { email: "ana@correo.com", usuario: "ana@test.com" })).status, 409);
  assert.equal((await post(`/DEV-999999/reembolso`, { usuario: "ana@test.com" })).status, 404);

  const rechazada = await crear("VALE", { estado: "RECHAZADA", motivo_rechazo: "No procede" });
  const r = await post(`/${rechazada.codigo}/reembolso`, { usuario: "ana@test.com" });
  assert.equal(r.status, 409);
});
