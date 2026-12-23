export function metodoDe(entrega) {
  return String(entrega || "") === "Recojo" ? "recojo" : "entrega";
}

function productos(n) {
  return n + (n === 1 ? " producto" : " productos");
}

// Clasificacion operativa derivada.
// No modifica los estados persistidos del pedido.
export function tareaPedido({
  estado, pago, metodo, porElaborar = 0, alRecoger = false, comprobante = null
}) {
  if (estado === "cancelado") return "cancelado";
  if (estado === "entregado") return "entregado";

  if (pago !== "verificado") {
    if (comprobante === "pendiente") return "revisar_pago";
    if (!alRecoger) return "cobrar";
    if (estado === "pendiente") return "confirmar";
    return porElaborar > 0 ? "preparar" : "recoger";
  }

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

    case "revisar_pago":
      return {
        tono: "ambar",
        titulo: "Revisar comprobante",
        detalle: "Mira tu banco. Si el dinero llegó completo, toca «Sí llegó»."
      };

    case "confirmar":
      return {
        tono: "ambar",
        titulo: "Confirmar pedido",
        detalle: "Paga en efectivo al recoger. Confírmalo antes de prepararlo o pedirlo."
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
        detalle: "Cuando esté, toca «Ya está listo»."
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
        detalle: "Avisa al cliente y marca cuando lo recoja."
      };

    default:
      return {
        tono: "verde",
        titulo: "Listo para enviar",
        detalle: "Toca Marcar enviado cuando salga el pedido."
      };
  }
}

export function mensajeWhatsApp(datos) {
  const m = mensajeBase(datos);
  // El cliente sigue todo en la tienda: el mensaje lo lleva a su pedido
  if (m && !["entregado", "cancelado"].includes(datos.estado)) {
    m.texto += "\n\nMira tu pedido aquí: https://elixirnatural.shop/pedido/" + datos.code;
  }
  return m;
}

function mensajeBase({
  code, cliente, estado, pago, metodo,
  porElaborar = 0, total, alRecoger, comprobante
}) {
  const tarea = tareaPedido({
    estado, pago, metodo, porElaborar, alRecoger, comprobante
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

    case "revisar_pago":
      return {
        titulo: "WhatsApp: estamos revisando",
        texto: hola + "Recibimos el comprobante de tu pedido " + code + " y lo estamos revisando."
      };

    case "confirmar":
      return {
        titulo: "WhatsApp: confirmar recojo",
        texto: hola + pedido + " es para recoger y pagar en efectivo." + importe +
          " ¿Qué día te queda bien para recogerlo?"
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
        texto: hola + (pago === "verificado"
          ? "Confirmamos la recepción del pago de tu pedido " + code
          : "Tu pedido " + code + " está confirmado y pagas al recoger") +
          ". Está pendiente de elaboración. Te avisaremos cuando esté listo."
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

// Lo que lee el cliente en la pagina de su pedido
export function textoCliente(tarea) {
  const textos = {
    cobrar: ["Recibimos tu pedido", "Para prepararlo falta tu pago. Si no llega a tiempo, se anula solo."],
    no_coincide: ["El comprobante no coincide", "No encontramos ese pago en el banco. Sube el comprobante correcto o escríbenos."],
    revisar_pago: ["Estamos revisando tu pago", "Recibimos tu comprobante. Esta página se actualiza sola cuando lo confirmemos."],
    confirmar: ["Recibimos tu pedido", "Pagas en efectivo al recoger. Te escribiremos por WhatsApp para confirmarlo y pasarte la dirección."],
    revisar: ["Pago confirmado", "Estamos revisando los detalles de tu pedido."],
    preparar: ["Pedido confirmado", "Ya estamos con tu pedido. Aquí ves para cuándo es cada producto."],
    recoger: ["Tu pedido está listo", "Te escribiremos por WhatsApp para acordar la hora y pasarte la dirección."],
    enviar: ["Tu pedido está listo", "Te escribiremos por WhatsApp para acordar la hora de entrega."],
    en_camino: ["Tu pedido va en camino", "Ten a mano tu celular por si necesitamos ubicarte."],
    entregado: ["Pedido entregado", "Gracias por tu compra."],
    cancelado: ["Pedido anulado", "Si tienes alguna duda, escríbenos por WhatsApp."],
  };
  const [titulo, detalle] = textos[tarea] || textos.revisar;
  return { titulo, detalle };
}

// Fecha en palabras: "sábado, 26 de diciembre"
export function dia(valor) {
  // Una fecha sola (2026-12-26) se lee al mediodia para que no cambie de dia
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(valor) ? valor + "T12:00:00-04:00" : valor);
  return d.toLocaleDateString("es-BO", { timeZone: "America/La_Paz", weekday: "long", day: "numeric", month: "long" });
}

// Cuando estara cada producto, en palabras
export function cuandoEsta({ entregado, falta, llega, desde, hasta, porElaborar }) {
  if (entregado) return "Entregado";
  if (falta && llega) return "Desde el " + dia(llega) + " en la tarde";
  if (!falta) return porElaborar === false ? "Disponible" : "Listo";
  if (desde) {
    const a = dia(desde), b = hasta ? dia(hasta) : a;
    return a === b ? "Para el " + a : "Entre el " + a + " y el " + b;
  }
  return "Fecha al confirmar tu pedido";
}

// Separa el pedido segun quien lo entrega. Si hay una sola parte, se entrega todo junto
export function partesPedido(items, enPartes) {
  const partes = new Map();
  for (const i of items) {
    const k = i.directo ? "directo" + i.proveedor : enPartes ? (i.semanal ? "semanal" : "casa") : "casa";
    if (!partes.has(k)) partes.set(k, { clave: k, quien: i.directo ? i.proveedor : "Elixir Natural", directo: !!i.directo, items: [] });
    partes.get(k).items.push(i);
  }
  return [...partes.values()];
}
