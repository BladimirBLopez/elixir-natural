const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );

const fila = (k, v) =>
  v
    ? '<tr><td style="padding:6px 0;color:#6b6b6b;width:110px;vertical-align:top">' +
      k +
      '</td><td style="padding:6px 0;color:#1f3d2b;font-weight:600">' +
      esc(v) +
      "</td></tr>"
    : "";

// Unica salida hacia Resend. La llave evita mandar dos veces el mismo aviso
async function enviar(payload, llave) {
  const resp = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + process.env.RESEND_API_KEY,
      "Content-Type": "application/json",
      "Idempotency-Key": llave,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(5000),
  });
  if (!resp.ok) {
    const detalle = await resp.text().catch(() => "");
    console.error("correo-pedido: Resend respondio " + resp.status + " para " + llave + ": " + detalle);
  }
}

export async function avisarPedidoNuevo(pedido, d) {
  try {
    const key = process.env.RESEND_API_KEY;
    const para = process.env.AVISO_PEDIDOS_EMAIL;
    if (!key || !para) {
      console.warn("correo-pedido: faltan RESEND_API_KEY o AVISO_PEDIDOS_EMAIL; no se envio aviso de " + pedido.code);
      return;
    }

    const base = (
      process.env.SITE_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL
        : "")
    ).replace(/\/$/, "");
    const link = base ? base + "/admin/pedidos/" + pedido.id : "";
    const wa =
      "https://wa.me/591" + d.phone + "?text=" +
      encodeURIComponent(
        "Hola " + d.name + ", te escribo de Elixir Natural por tu pedido " + pedido.code + "."
      );
    const total = "Bs " + Number(pedido.total).toLocaleString("es-BO");
    const unidades = d.items.reduce((a, i) => a + i.qty, 0);
    const metodo = d.method === "entrega" ? "Entrega a domicilio" : "Recojo";

    const html =
      '<div style="background:#f3ece0;padding:24px 12px;font-family:Arial,Helvetica,sans-serif">' +
      '<div style="max-width:480px;margin:0 auto;background:#fbf8f2;border-radius:14px;overflow:hidden">' +
      '<div style="background:#1f3d2b;padding:18px 22px;color:#fff">' +
      '<div style="font-size:13px;color:#d9a441;letter-spacing:1px">NUEVO PEDIDO</div>' +
      '<div style="font-size:24px;font-weight:700;margin-top:4px">' + esc(pedido.code) + "</div></div>" +
      '<div style="padding:22px">' +
      '<div style="font-size:30px;font-weight:700;color:#1f3d2b">' + esc(total) + "</div>" +
      '<div style="color:#6b6b6b;font-size:13px;margin-bottom:14px">' + unidades + " unidad(es) · " + (d.alRecoger ? "paga en efectivo al recoger" : "pago pendiente de confirmar") + "</div>" +
      '<table style="width:100%;border-collapse:collapse;font-size:14px">' +
      fila("Cliente", d.name) +
      fila("Celular", d.phone) +
      fila("Entrega", metodo) +
      fila("Dirección", d.address) +
      fila("Fecha", pedido.fecha) +
      fila("Notas", d.notes) +
      "</table>" +
      (link
        ? '<a href="' + link + '" style="display:block;margin-top:20px;background:#1f3d2b;color:#fff;text-align:center;padding:14px;border-radius:10px;text-decoration:none;font-weight:700">Ver pedido</a>'
        : "") +
      '<a href="' + wa + '" style="display:block;margin-top:10px;background:#d9a441;color:#1f3d2b;text-align:center;padding:14px;border-radius:10px;text-decoration:none;font-weight:700">Escribir al cliente</a>' +
      "</div></div></div>";

    const payload = {
      from: process.env.AVISO_FROM || "Elixir Natural <onboarding@resend.dev>",
      to: [para],
      subject: "Nuevo pedido " + pedido.code + " · " + total,
      html,
    };

    await enviar(payload, pedido.code + "-nuevo");
  } catch (e) {
    // si falla el correo, no se rompe la venta; queda registro en los logs
    console.error("correo-pedido: fallo el envio de " + pedido.code + ":", e);
  }
}

// Aviso corto para la tienda, con un boton al panel
export async function avisarTienda({ titulo, lineas, ruta, llave }) {
  try {
    const para = process.env.AVISO_PEDIDOS_EMAIL;
    if (!process.env.RESEND_API_KEY || !process.env.AVISO_FROM || !para) return;
    const link = (process.env.NEXT_PUBLIC_SITE_URL || "https://elixirnatural.shop") + ruta;
    const html =
      '<div style="background:#f3ece0;padding:24px 12px;font-family:Arial,Helvetica,sans-serif">' +
      '<div style="max-width:480px;margin:0 auto;background:#fbf8f2;border-radius:14px;overflow:hidden">' +
      '<div style="background:#1f3d2b;padding:18px 22px;color:#fff;font-size:22px;font-weight:700">' + esc(titulo) + "</div>" +
      '<div style="padding:22px;color:#1f3d2b;font-size:15px;line-height:1.6">' + lineas.map(esc).join("<br>") +
      '<a href="' + link + '" style="display:block;margin-top:20px;background:#1f3d2b;color:#fff;text-align:center;padding:14px;border-radius:10px;text-decoration:none;font-weight:700">Abrir en el panel</a>' +
      "</div></div></div>";
    await enviar({ from: process.env.AVISO_FROM, to: [para], subject: titulo, html }, llave);
  } catch (e) {
    console.error("correo-pedido: fallo el aviso a la tienda " + llave + ":", e);
  }
}
