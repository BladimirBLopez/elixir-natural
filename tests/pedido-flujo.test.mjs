import test from "node:test";
import assert from "node:assert/strict";
import { metodoDe, pasoPedido, mensajeWhatsApp, tareaPedido, textoCliente, cuandoEsta, partesPedido, etapaDe, marcaDinero, ETAPAS } from "../lib/pedido-flujo.mjs";

test("metodoDe", () => {
  assert.equal(metodoDe("Recojo"), "recojo");
  assert.equal(metodoDe("Entrega: Calle 1"), "entrega");
});
test("falta cobrar manda primero", () => {
  const p = pasoPedido({ estado: "preparando", pago: "pendiente", metodo: "recojo", porElaborar: 2 });
  assert.equal(p.titulo, "Esperando pago");
});
test("falta elaborar", () => {
  const p = pasoPedido({ estado: "preparando", pago: "verificado", metodo: "entrega", porElaborar: 1 });
  assert.equal(p.titulo, "Preparar");
  assert.ok(p.detalle.includes("1 producto"));
});
test("listo recojo vs entrega", () => {
  assert.equal(pasoPedido({ estado: "preparando", pago: "verificado", metodo: "recojo" }).titulo, "Entregar");
  assert.equal(pasoPedido({ estado: "preparando", pago: "verificado", metodo: "entrega" }).titulo, "Entregar");
});
test("entregado y cancelado", () => {
  assert.equal(pasoPedido({ estado: "entregado", pago: "verificado" }).tono, "verde");
  assert.equal(pasoPedido({ estado: "cancelado", pago: "pendiente" }).tono, "rojo");
});
test("whatsapp", () => {
  const b = { code: "PED-0001", cliente: "Ana Perez", pago: "verificado" };
  assert.ok(mensajeWhatsApp({ ...b, estado: "preparando", metodo: "recojo" }).texto.includes("recoger"));
  assert.ok(mensajeWhatsApp({ ...b, estado: "preparando", metodo: "entrega" }).texto.includes("costo del envío"));
  assert.ok(mensajeWhatsApp({ ...b, estado: "entregado", metodo: "entrega" }).texto.includes("Gracias"));
  assert.ok(mensajeWhatsApp({
    ...b, estado: "cancelado", metodo: "entrega"
  }).texto.includes("anulado"));
});
test("enviado", () => {
  assert.equal(pasoPedido({ estado: "enviado", pago: "verificado", metodo: "entrega" }).titulo, "En camino");
  const m = mensajeWhatsApp({ code: "PED-0001", cliente: "Ana", estado: "enviado", pago: "verificado", metodo: "entrega" });
  assert.ok(m.texto.includes("camino"));
});

test("clasificacion operativa", () => {
  const base = {
    estado: "preparando",
    pago: "verificado",
    metodo: "entrega"
  };

  assert.equal(tareaPedido(base), "enviar");

  assert.equal(tareaPedido({
    ...base, metodo: "recojo"
  }), "recoger");

  assert.equal(tareaPedido({
    ...base, porElaborar: 2
  }), "preparar");

  assert.equal(tareaPedido({
    ...base, pago: "pendiente"
  }), "cobrar");

  assert.equal(tareaPedido({
    ...base, pago: "reembolsado"
  }), "cobrar");

  assert.equal(tareaPedido({
    ...base, estado: "enviado"
  }), "en_camino");

  assert.equal(tareaPedido({
    ...base, estado: "enviado", pago: "reembolsado"
  }), "cobrar");

  assert.equal(tareaPedido({
    ...base, estado: "entregado"
  }), "entregado");

  assert.equal(tareaPedido({
    ...base, estado: "cancelado"
  }), "cancelado");

  assert.equal(tareaPedido({
    ...base, estado: "pendiente"
  }), "revisar");
});


test("whatsapp operativo", () => {
  const base = {
    code: "PED-0001",
    cliente: "Ana Perez",
    estado: "preparando",
    pago: "verificado",
    metodo: "entrega",
    total: 85
  };

  const cobro = mensajeWhatsApp({
    ...base,
    estado: "pendiente",
    pago: "pendiente"
  });

  assert.ok(cobro.texto.includes("Bs"));
  assert.ok(cobro.texto.includes("85"));
  assert.ok(cobro.texto.includes("pago completo"));

  const produccion = mensajeWhatsApp({
    ...base,
    porElaborar: 2
  });

  assert.ok(produccion.texto.includes("pendiente de elaboración"));
  assert.ok(!produccion.texto.includes("ya está listo"));

  const recojo = mensajeWhatsApp({
    ...base,
    metodo: "recojo"
  });

  assert.ok(recojo.texto.includes("listo para recoger"));

  const reembolso = mensajeWhatsApp({
    ...base,
    estado: "enviado",
    pago: "reembolsado"
  });

  assert.ok(reembolso.texto.includes("pendiente de pago"));
  assert.ok(!reembolso.texto.includes("va en camino"));

  const revisar = mensajeWhatsApp({
    ...base,
    estado: "confirmado"
  });

  assert.ok(revisar.texto.includes("revisando"));
  assert.ok(!revisar.texto.includes("ya está listo"));
});
test("texto para el cliente en cada tarea", () => {
  for (const t of ["cobrar", "no_coincide", "revisar_pago", "confirmar", "revisar", "preparar", "recoger", "enviar", "en_camino", "entregado", "cancelado"]) {
    const x = textoCliente(t);
    assert.ok(x.titulo && x.detalle);
  }
  assert.equal(textoCliente("cancelado").titulo, "Pedido anulado");
});
test("cuando esta cada producto", () => {
  assert.match(cuandoEsta({ falta: true, llega: "2026-12-26" }), /sábado.*26/);
  assert.match(cuandoEsta({ falta: true, desde: "2026-12-22T15:00:00Z", hasta: "2026-12-23T15:00:00Z" }), /22.*23/);
  assert.equal(cuandoEsta({ falta: true }), "Fecha al confirmar tu pedido");
  assert.equal(cuandoEsta({ falta: false, porElaborar: false }), "Disponible");
  assert.equal(cuandoEsta({ falta: false, porElaborar: true }), "Listo");
});
test("pago al recoger y comprobantes", () => {
  const b = { estado: "pendiente", pago: "pendiente", metodo: "recojo" };
  assert.equal(tareaPedido({ ...b, alRecoger: true }), "confirmar");
  assert.equal(tareaPedido({ ...b, alRecoger: true, estado: "confirmado", porElaborar: 1 }), "preparar");
  assert.equal(tareaPedido({ ...b, alRecoger: true, estado: "confirmado" }), "recoger");
  assert.equal(tareaPedido({ ...b, comprobante: "pendiente" }), "revisar_pago");
  assert.equal(tareaPedido({ ...b, comprobante: "rechazado" }), "cobrar");
});
test("partes del pedido", () => {
  const items = [{ proveedor: "De la casa" }, { proveedor: "Calei", semanal: true }, { proveedor: "La Familia", directo: true }];
  assert.equal(partesPedido(items, false).length, 2);
  assert.equal(partesPedido(items, true).length, 3);
});
test("cliente autorizado que paga despues", () => {
  const b = { estado: "confirmado", pago: "pendiente", metodo: "entrega", pagoDespues: true };
  assert.equal(tareaPedido({ ...b, porElaborar: 1 }), "preparar");
  assert.equal(tareaPedido(b), "enviar");
  assert.equal(tareaPedido({ ...b, estado: "enviado" }), "en_camino");
  assert.equal(tareaPedido({ ...b, comprobante: "pendiente" }), "revisar_pago");
  assert.equal(tareaPedido({ ...b, comprobante: "rechazado" }), "enviar");
  const e = { ...b, estado: "entregado" };
  assert.equal(tareaPedido(e), "debe");
  assert.equal(tareaPedido({ ...e, comprobante: "pendiente" }), "revisar_pago");
  assert.equal(tareaPedido({ ...e, pago: "verificado" }), "entregado");
  assert.equal(tareaPedido({ ...e, pago: "reembolsado" }), "entregado");
  assert.equal(tareaPedido({ ...e, pagoDespues: false }), "entregado");
  const m = mensajeWhatsApp({ ...e, code: "PED-0001", cliente: "Ana", total: 80 });
  assert.ok(m.texto.includes("pendiente de pago") && m.texto.includes("/pedido/PED-0001"));
});
test("etapas y marca de dinero", () => {
  const claves = ETAPAS.map((x) => x.k);
  for (const t of ["cobrar", "revisar_pago", "confirmar", "revisar", "preparar", "recoger", "enviar", "en_camino", "debe", "entregado", "cancelado"]) assert.ok(claves.includes(etapaDe(t)));
  assert.equal(marcaDinero({ pago: "verificado", tarea: "preparar", total: 80 }).t, "Pagado");
  assert.equal(marcaDinero({ pago: "pendiente", tarea: "preparar", total: 80 }).t, "Debe Bs 80");
  assert.equal(marcaDinero({ pago: "pendiente", tarea: "cobrar", total: 80 }), null);
});
