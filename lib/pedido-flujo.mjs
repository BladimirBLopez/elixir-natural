export function metodoDe(entrega) {
  return String(entrega || "") === "Recojo" ? "recojo" : "entrega";
}

function productos(n) {
  return n + (n === 1 ? " producto" : " productos");
}

export function pasoPedido({ estado, pago, metodo, porElaborar = 0 }) {
  if (estado === "cancelado") {
    return { tono: "rojo", titulo: "Pedido anulado", detalle: "No hay nada más que hacer." };
  }
  if (estado === "entregado") {
    return { tono: "verde", titulo: "Pedido entregado", detalle: "Listo. Puedes mandar el mensaje de gracias." };
  }
  const extra = porElaborar > 0 ? " Además falta elaborar " + productos(porElaborar) + "." : "";
  if (pago !== "verificado") {
    return { tono: "ambar", titulo: "Falta cobrar", detalle: "Toca Cobrar cuando recibas el dinero." + extra };
  }
  if (porElaborar > 0) {
    return { tono: "ambar", titulo: "Falta elaborar " + productos(porElaborar), detalle: "Registra la elaboración abajo, en Control de producción." };
  }
  if (metodo === "recojo") {
    return { tono: "verde", titulo: "Listo para recoger", detalle: "Avisa al cliente y toca Marcar entregado cuando lo recoja." };
  }
  return { tono: "verde", titulo: "Listo para entregar", detalle: "Llévalo a la dirección y toca Marcar entregado." };
}

export function mensajeWhatsApp({ code, cliente, estado, pago, metodo }) {
  if (estado === "cancelado") return null;
  const nombre = String(cliente || "").trim().split(" ")[0] || "";
  const hola = "Hola" + (nombre ? " " + nombre : "") + ", te escribimos de Elixir Natural. ";
  if (estado === "entregado") {
    return { titulo: "WhatsApp: gracias", texto: hola + "Gracias por tu compra, tu pedido " + code + " ya fue entregado. ¡Esperamos verte pronto!" };
  }
  if (estado === "pendiente") {
    return { titulo: "WhatsApp: pedido recibido", texto: hola + "Recibimos tu pedido " + code + ". En breve lo confirmamos." };
  }
  if (pago !== "verificado") {
    return { titulo: "WhatsApp: cobro pendiente", texto: hola + "Tu pedido " + code + " está pendiente de pago. Te avisamos cómo pagar para poder entregártelo." };
  }
  if (metodo === "recojo") {
    return { titulo: "WhatsApp: listo para recoger", texto: hola + "Tu pedido " + code + " ya está listo para recoger. Escríbenos por aquí para coordinar. ¡Gracias por tu compra!" };
  }
  return { titulo: "WhatsApp: listo para entregar", texto: hola + "Tu pedido " + code + " está listo y te lo llevamos a la dirección que nos diste. ¡Gracias por tu compra!" };
}
