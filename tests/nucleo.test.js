const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const T = require("../web/nucleo.js");

const web = path.join(__dirname, "..", "web");
const datos = JSON.parse(fs.readFileSync(path.join(web, "data.json"), "utf8"));
const esperado = JSON.parse(fs.readFileSync(path.join(web, "esperado.json"), "utf8"));

test("los filtros del catálogo dan los mismos productos que Python", () => {
  esperado.filtros.forEach((c) => {
    assert.deepStrictEqual(T.filtrar(datos.catalogo, c.filtro), c.ids, JSON.stringify(c.filtro));
  });
});

test("los carritos suman igual que Python", () => {
  esperado.carritos.forEach((c) => {
    assert.deepStrictEqual(T.resumen(c.lineas, datos.catalogo, c.departamento), c.resumen);
  });
});

test("el carrito del diseño: 229,70 + envío 10 = 239,70 y faltan 20,30", () => {
  const r = T.resumen(esperado.carritos[1].lineas, datos.catalogo, "Lima");
  assert.deepStrictEqual(r, { subtotal: 22970, envio: 1000, total: 23970, faltan: 2030 });
  assert.strictEqual(T.formatear(r.total), "S/ 239,70");
  assert.strictEqual(T.formatear(r.faltan), "S/ 20,30");
});

test("envío: 10 en Lima, 18 en provincias, gratis desde 250", () => {
  assert.strictEqual(T.costoEnvio("Lima", 10000), 1000);
  assert.strictEqual(T.costoEnvio("Cusco", 10000), 1800);
  assert.strictEqual(T.costoEnvio("Cusco", 25000), 0);
  assert.strictEqual(T.costoEnvio("Cusco", 24999), 1800);
});

test("las validaciones dan los mismos mensajes que Python", () => {
  esperado.validaciones.forEach((c) => {
    assert.strictEqual(T.validar(c.campo, c.valor), c.mensaje, c.campo + " " + c.valor);
  });
});

test("el pago simulado rechaza las tarjetas de prueba", () => {
  esperado.pagos.forEach((c) => assert.deepStrictEqual(T.pagar(c.numero), c.r));
  assert.strictEqual(T.pagar("4000 0000 0000 0002").ok, false);
  assert.strictEqual(T.pagar("4111 1111 1111 1111").ok, true);
});

test("el formato de dinero coincide", () => {
  esperado.formatos.forEach((c) => assert.strictEqual(T.formatear(c.centimos), c.texto));
});

test("agregar respeta el stock", () => {
  const jean = datos.catalogo[0];
  esperado.agregar.forEach((c) => {
    let previo = [];
    if (c.caso === "tope en la talla 28") previo = T.agregar([], jean, "28", "negro", 2).lineas;
    assert.deepStrictEqual(T.agregar(previo, jean, c.caso === "talla 32 agotada" ? "32" : "28", "negro", c.caso === "2 unidades de la talla 28" ? 2 : c.caso === "talla 32 agotada" ? 1 : 2), c.r);
  });
});

test("el catálogo: 24 productos en 5 categorías y el jean tiene 22 unidades", () => {
  assert.strictEqual(datos.catalogo.length, 24);
  assert.deepStrictEqual(esperado.totales.por_categoria, { Jeans: 6, Polos: 5, Vestidos: 5, Casacas: 4, Accesorios: 4 });
  assert.strictEqual(T.stockTotal(datos.catalogo[0]), 22);
  assert.strictEqual(T.stockTotal(datos.catalogo.find((p) => p.nombre === "Casaca de cuero vegano")), 0);
});

test("el stock editado en la administración pisa al del catálogo", () => {
  const jean = datos.catalogo[0];
  assert.strictEqual(T.disponible(jean, "28", { "P-01|28": 0 }), 0);
  assert.strictEqual(T.disponible(jean, "28", {}), 3);
});
