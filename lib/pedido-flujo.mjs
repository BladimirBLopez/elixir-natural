export function metodoDe(entrega) {
  return String(entrega || "") === "Recojo" ? "recojo" : "entrega";
}

function productos(n) {
  return n + (n === 1 ? " producto" : " productos");
}

// Clasificacion operativa derivada.
// No modifica los estados persistidos del pedido.
export function tareaPedido({
  estado, pago, metodo, porElaborar = 0
}) {
  if (estado === "cancelado") return "cancelado";
  if (estado === "entregado") return "entregado";

  if (pago !== "verificado") return "cobrar";

  if (estado === "enviado") return "en_camino";

  if (estado === "pendiente" || estado === "confirmado") {
    return "revisar";
  }

  if (porElaborar > 0) return "preparar";

  return metodo === "recojo"
    ? "recoger"
    : "enviar";
}

export function pasoPedido(datos) {
  const { porElaborar = 0 } = datos;
  const tarea = tareaPedido(datos);

  switch (tarea) {
    case "cancelado":
      return {
        tono: "rojo",
        titulo: "Pedido anulado",
        detalle: "No hay nada más que hacer."
      };

    case "entregado":
      return {
        tono: "verde",
        titulo: "Pedido entregado",
        detalle: "Listo. Puedes mandar el mensaje de gracias."
      };

    case "cobrar":
      return {
        tono: "ambar",
        titulo: "Falta cobrar",
        detalle: "Confirma el pago cuando recibas el dinero completo."
          + (porElaborar > 0
            ? " Además falta elaborar " + productos(porElaborar) + "."
            : "")
      };

    case "revisar":
      return {
        tono: "ambar",
        titulo: "Revisar pedido",
        detalle: "El pago está registrado. Revisa la confirmación del pedido."
      };

    case "preparar":
      return {
        tono: "ambar",
        titulo: "Falta elaborar " + productos(porElaborar),
        detalle: "Registra la elaboración en Control de producción."
      };

    case "en_camino":
      return {
        tono: "verde",
        titulo: "En camino",
        detalle: "Cuando el cliente lo reciba, toca Marcar entregado."
      };

    case "recoger":
      return {
        tono: "verde",
        titulo: "Listo para recoger",
        detalle: "Avisa al cliente y confirma cuando lo recoja."
      };

    default:
      return {
        tono: "verde",
        titulo: "Listo para enviar",
        detalle: "Toca Marcar enviado cuando salga el pedido."
      };
  }
}

export function mensajeWhatsApp({
  code, cliente, estado, pago, metodo,
  porElaborar = 0, total
}) {
  const tarea = tareaPedido({
    estado, pago, metodo, porElaborar
  });

  const nombre = String(cliente || "")
    .trim().split(" ")[0] || "";

  const hola = "Hola" +
    (nombre ? " " + nombre : "") +
    ", te escribimos de Elixir Natural. ";

  const pedido = "Tu pedido " + code;

  const importe = total != null &&
    Number.isFinite(Number(total))
      ? " El importe total es de Bs " +
        Number(total).toLocaleString("es-BO", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        }) + "."
      : "";

  switch (tarea) {
    case "cancelado":
      return {
        titulo: "WhatsApp: avisar anulación",
        texto: hola + pedido +
          " fue anulado. Si tienes alguna consulta, estamos para ayudarte."
      };

    case "entregado":
      return {
        titulo: "WhatsApp: gracias",
        texto: hola + "Gracias por tu compra. " +
          pedido + " ya fue entregado. ¡Esperamos verte pronto!"
      };

    case "cobrar":
      return {
        titulo: "WhatsApp: coordinar pago",
        texto: hola + pedido +
          " está pendiente de pago." + importe +
          " Escríbenos para coordinar el pago completo."
      };

    case "revisar":
      return {
        titulo: "WhatsApp: pago recibido",
        texto: hola +
          "Confirmamos la recepción del pago de tu pedido " +
          code + ". Estamos revisando los detalles y te mantendremos informado."
      };

    case "preparar":
      return {
        titulo: "WhatsApp: pago confirmado",
        texto: hola +
          "Confirmamos la recepción del pago de tu pedido " +
          code + ". Está pendiente de elaboración. Te avisaremos cuando esté listo."
      };

    case "recoger":
      return {
        titulo: "WhatsApp: avisar recojo",
        texto: hola + pedido +
          " ya está listo para recoger. Escríbenos para coordinar el horario."
      };

    case "enviar":
      return {
        titulo: "WhatsApp: coordinar entrega",
        texto: hola + pedido +
          " ya está listo. Coordinemos la entrega en la dirección que nos proporcionaste."
      };

    case "en_camino":
      return {
        titulo: "WhatsApp: pedido en camino",
        texto: hola + pedido +
          " ya va en camino. ¡Gracias por tu compra!"
      };

    default:
      return null;
  }
}

// Lo que lee el cliente en la pagina de su pedido y en los correos
export function textoCliente(tarea) {
  const textos = {
    cobrar: ["Recibimos tu pedido", "Para prepararlo falta tu pago."],
    revisar: ["Pago confirmado", "Estamos revisando los detalles de tu pedido."],
    preparar: ["Pago confirmado", "Ya estamos con tu pedido. Aquí ves para cuándo es cada producto."],
    recoger: ["Coordinemos tu recojo", "Tu pago está confirmado. Te escribiremos por WhatsApp para acordar día y hora."],
    enviar: ["Coordinemos tu entrega", "Tu pago está confirmado. Te escribiremos por WhatsApp para acordar día y hora."],
    en_camino: ["Tu pedido va en camino", "Ten a mano tu celular por si necesitamos ubicarte."],
    entregado: ["Pedido entregado", "Gracias por tu compra."],
    cancelado: ["Pedido anulado", "Si tienes alguna duda, escríbenos por WhatsApp."],
  };
  const [titulo, detalle] = textos[tarea] || textos.revisar;
  return { titulo, detalle };
}

function dia(valor) {
  // Una fecha sola (2026-12-26) se lee al mediodia para que no cambie de dia
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(valor) ? valor + "T12:00:00-04:00" : valor);
  return d.toLocaleDateString("es-BO", { timeZone: "America/La_Paz", weekday: "long", day: "numeric", month: "long" });
}

// Cuando estara cada producto, en palabras
export function cuandoEsta({ modo, conStock, elaborado, produccion, desde, hasta }) {
  if (elaborado) return "Listo";
  if (conStock) return "Se coordina contigo";
  if (modo === "scheduled" && produccion) return "Se elabora el " + dia(produccion);
  if (desde) {
    const a = dia(desde), b = hasta ? dia(hasta) : a;
    return a === b ? "Para el " + a : "Entre el " + a + " y el " + b;
  }
  return "Fecha al confirmar tu pago";
}
