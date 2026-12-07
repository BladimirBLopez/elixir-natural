import test from "node:test";
import assert from "node:assert/strict";
import { metodoDe, pasoPedido, mensajeWhatsApp } from "../lib/pedido-flujo.mjs";

test("metodoDe", () => {
  assert.equal(metodoDe("Recojo"), "recojo");
  assert.equal(metodoDe("Entrega: Calle 1"), "entrega");
});
test("falta cobrar manda primero", () => {
  const p = pasoPedido({ estado: "preparando", pago: "pendiente", metodo: "recojo", porElaborar: 2 });
  assert.equal(p.titulo, "Falta cobrar");
  assert.ok(p.detalle.includes("2 productos"));
});
test("falta elaborar", () => {
  const p = pasoPedido({ estado: "preparando", pago: "verificado", metodo: "entrega", porElaborar: 1 });
  assert.equal(p.titulo, "Falta elaborar 1 producto");
});
test("listo recojo vs entrega", () => {
  assert.equal(pasoPedido({ estado: "preparando", pago: "verificado", metodo: "recojo" }).titulo, "Listo para recoger");
  assert.equal(pasoPedido({ estado: "preparando", pago: "verificado", metodo: "entrega" }).titulo, "Listo para enviar");
});
test("entregado y cancelado", () => {
  assert.equal(pasoPedido({ estado: "entregado", pago: "verificado" }).tono, "verde");
  assert.equal(pasoPedido({ estado: "cancelado", pago: "pendiente" }).tono, "rojo");
});
test("whatsapp", () => {
  const b = { code: "PED-0001", cliente: "Ana Perez", pago: "verificado" };
  assert.ok(mensajeWhatsApp({ ...b, estado: "preparando", metodo: "recojo" }).texto.includes("recoger"));
  assert.ok(mensajeWhatsApp({ ...b, estado: "preparando", metodo: "entrega" }).texto.includes("dirección"));
  assert.ok(mensajeWhatsApp({ ...b, estado: "entregado", metodo: "entrega" }).texto.includes("Gracias"));
  assert.equal(mensajeWhatsApp({ ...b, estado: "cancelado", metodo: "entrega" }), null);
});
test("enviado", () => {
  assert.equal(pasoPedido({ estado: "enviado", pago: "verificado", metodo: "entrega" }).titulo, "En camino");
  const m = mensajeWhatsApp({ code: "PED-0001", cliente: "Ana", estado: "enviado", pago: "verificado", metodo: "entrega" });
  assert.ok(m.texto.includes("camino"));
});
