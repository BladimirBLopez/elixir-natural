import { getSql } from "../db";
import { cargarPedidoCliente } from "./pedido-cliente";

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
      '<div style="color:#6b6b6b;font-size:13px;margin-bottom:14px">' + unidades + " unidad(es) · pago pendiente de confirmar</div>" +
      '<table style="width:100%;border-collapse:collapse;font-size:14px">' +
      fila("Cliente", d.name) +
      fila("Celular", d.phone) +
      fila("Correo", d.email) +
      fila("Entrega", metodo) +
      fila("Dirección", d.address) +
      fila("Fecha", pedido.fecha) +
      fila("Notas", d.notes) +
      "</table>" +
      (link
        ? '<a href="' + link + '" style="display:block;margin-top:20px;background:#1f3d2b;color:#fff;text-align:center;padding:14px;border-radius:10px;text-decoration:none;font-weight:700">Ver y confirmar pago</a>'
        : "") +
      '<a href="' + wa + '" style="display:block;margin-top:10px;background:#d9a441;color:#1f3d2b;text-align:center;padding:14px;border-radius:10px;text-decoration:none;font-weight:700">Escribir al cliente</a>' +
      "</div></div></div>";

    const payload = {
      from: process.env.AVISO_FROM || "Elixir Natural <onboarding@resend.dev>",
      to: [para],
      subject: "Nuevo pedido " + pedido.code + " · " + total,
      html,
    };
    if (d.email) payload.reply_to = d.email;

    await enviar(payload, pedido.code + "-nuevo");
  } catch (e) {
    // si falla el correo, no se rompe la venta; queda registro en los logs
    console.error("correo-pedido: fallo el envio de " + pedido.code + ":", e);
  }
}

// Avisa al cliente como va su pedido, si dejo su correo.
// "solo" limita el aviso a ciertas tareas. No lleva nombre, notas ni direccion:
// son textos libres y cualquiera podria escribir ahi un mensaje para otra persona.
export async function avisarCliente(code, solo) {
  try {
    if (!process.env.RESEND_API_KEY || !process.env.AVISO_FROM) return;
    const p = await cargarPedidoCliente(code);
    if (!p || !p.correo || p.canal !== "web" || (solo && !solo.includes(p.tarea))) return;
    if (p.tarea === "cobrar") {
      // Nadie puede llenar de correos a otra persona haciendo pedidos con su direccion
      const [r] = await getSql()`select count(*)::int as n from orders o join customers c on c.id = o.customer_id where lower(c.email) = lower(${p.correo}) and o.created_at > now() - interval '1 day'`;
      if (r.n > 5) return;
    }

    const link = (process.env.NEXT_PUBLIC_SITE_URL || "https://elixirnatural.shop") + "/pedido/" + p.code;
    const cerrado = p.tarea === "cancelado";
    const filas = p.items.map((i) =>
      '<tr><td style="padding:8px 0;border-top:1px solid #e5dccb;color:#1f3d2b">' +
      "<strong>" + i.qty + " x " + esc(i.name) + "</strong><br>" +
      '<span style="color:#6b6b6b;font-size:13px">' + esc(i.label) + (cerrado ? "" : " · " + esc(i.cuando)) + "</span></td></tr>"
    ).join("");

    const html =
      '<div style="background:#f3ece0;padding:24px 12px;font-family:Arial,Helvetica,sans-serif">' +
      '<div style="max-width:480px;margin:0 auto;background:#fbf8f2;border-radius:14px;overflow:hidden">' +
      '<div style="background:#1f3d2b;padding:18px 22px;color:#fff">' +
      '<div style="font-size:13px;color:#d9a441">Elixir Natural · ' + esc(p.code) + "</div>" +
      '<div style="font-size:24px;font-weight:700;margin-top:4px">' + esc(p.titulo) + "</div></div>" +
      '<div style="padding:22px"><p style="margin:0 0 16px;color:#1f3d2b;font-size:15px;line-height:1.5">' + esc(p.detalle) + "</p>" +
      '<table style="width:100%;border-collapse:collapse;font-size:15px">' + filas + "</table>" +
      '<p style="margin:16px 0 0;font-size:20px;font-weight:700;color:#1f3d2b">Total: Bs ' + Number(p.total).toLocaleString("es-BO") + "</p>" +
      '<a href="' + link + '" style="display:block;margin-top:20px;background:#1f3d2b;color:#fff;text-align:center;padding:14px;border-radius:10px;text-decoration:none;font-weight:700">' +
      (p.tarea === "cobrar" ? "Ver mi pedido y pagar" : "Ver mi pedido") + "</a>" +
      '<p style="margin:12px 0 0;color:#6b6b6b;font-size:13px">Para abrirlo te pedirá los últimos 4 dígitos de tu celular.</p>' +
      "</div></div></div>";

    const payload = { from: process.env.AVISO_FROM, to: [p.correo], subject: p.titulo + " · " + p.code, html };
    if (process.env.AVISO_PEDIDOS_EMAIL) payload.reply_to = process.env.AVISO_PEDIDOS_EMAIL;
    await enviar(payload, p.code + "-cliente-" + p.tarea);
  } catch (e) {
    console.error("correo-pedido: fallo el aviso al cliente de " + code + ":", e);
  }
}
