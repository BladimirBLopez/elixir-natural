import { getAjustes } from "../settings";
import { cargarPedidoCliente } from "./pedido-cliente";

const WEB = process.env.NEXT_PUBLIC_SITE_URL || "https://elixirnatural.shop";
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );
const bs = (n) => "Bs " + Number(n).toLocaleString("es-BO");

// El logo de Configuracion en PNG chico: asi lo muestran todos los correos
async function logo() {
  const url = String((await getAjustes()).logo_url || "");
  const i = url.indexOf("/upload/");
  if (i === -1) return url;
  const resto = url.slice(i + 8).replace(/^(?!v\d+\/)[^/]*[_,][^/]*\//, "");
  return url.slice(0, i + 8) + "c_limit,w_240,h_240,f_png/" + resto;
}

const boton = (href, texto, fondo, color) =>
  '<a href="' + esc(href) + '" style="display:block;margin-top:12px;background:' + fondo + ";color:" + color +
  ';text-align:center;padding:15px;border-radius:999px;text-decoration:none;font-size:16px;font-weight:700">' + esc(texto) + "</a>";

// Un solo diseño para todos los avisos. Si el logo no carga, se lee el nombre
async function plantilla({ titulo, resumen, cuerpo }) {
  const img = await logo();
  return '<!doctype html><html lang="es"><body style="margin:0;background:#f3ece0">' +
    '<div style="display:none;max-height:0;overflow:hidden">' + esc(resumen) + "</div>" +
    '<div style="padding:28px 12px;font-family:Arial,Helvetica,sans-serif;color:#1f3d2b">' +
    '<div style="max-width:480px;margin:0 auto">' +
    '<div style="text-align:center;padding-bottom:18px">' +
    (img
      ? '<img src="' + esc(img) + '" alt="Elixir Natural" height="96" style="height:96px;max-width:240px;border:0;font-family:Georgia,serif;font-size:24px;font-weight:700;color:#1f3d2b">'
      : '<span style="font-family:Georgia,serif;font-size:24px;font-weight:700">Elixir Natural</span>') +
    "</div>" +
    '<div style="background:#ffffff;border:1px solid #e5dccb;border-radius:18px;padding:26px 22px">' +
    '<h1 style="margin:0;font-family:Georgia,serif;font-size:25px;line-height:1.25;color:#1f3d2b">' + esc(titulo) + "</h1>" +
    cuerpo + "</div>" +
    '<p style="margin:18px 0 0;text-align:center;font-size:13px;color:#6b5f52">Aviso de tu tienda elixirnatural.shop</p>' +
    "</div></div></body></html>";
}

// Unica salida hacia Resend, siempre a la tienda. La llave evita mandar dos veces el mismo aviso
async function enviar({ subject, html, llave }) {
  const resp = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + process.env.RESEND_API_KEY,
      "Content-Type": "application/json",
      "Idempotency-Key": llave,
    },
    body: JSON.stringify({
      from: process.env.AVISO_FROM || "Elixir Natural <onboarding@resend.dev>",
      to: [process.env.AVISO_PEDIDOS_EMAIL],
      subject,
      html,
    }),
    signal: AbortSignal.timeout(5000),
  });
  if (!resp.ok) {
    const detalle = await resp.text().catch(() => "");
    console.error("correo-pedido: Resend respondio " + resp.status + " para " + llave + ": " + detalle);
  }
}

function configurado(llave) {
  if (process.env.RESEND_API_KEY && process.env.AVISO_PEDIDOS_EMAIL) return true;
  console.warn("correo-pedido: faltan RESEND_API_KEY o AVISO_PEDIDOS_EMAIL; no se envio " + llave);
  return false;
}

const dato = (k, v) =>
  v ? '<p style="margin:0 0 10px;font-size:15px;line-height:1.45"><span style="color:#6b5f52">' + k + "</span><br><strong>" + esc(v) + "</strong></p>" : "";

// Si falla un correo, la venta sigue: solo queda anotado en los registros
export async function avisarPedidoNuevo(pedido, d) {
  const llave = pedido.code + "-nuevo";
  try {
    if (!configurado(llave)) return;
    const p = await cargarPedidoCliente(pedido.code);
    const nombre = d.name.split(" ")[0];
    const productos = p.partes.flatMap((x) => x.items).map((i) =>
      '<tr><td style="padding:10px 0;border-top:1px solid #e5dccb;font-size:15px;line-height:1.4"><strong>' + i.qty + " x " + esc(i.name) + "</strong><br>" +
      '<span style="color:#6b5f52;font-size:14px">' + esc(i.label) + "</span></td>" +
      '<td style="padding:10px 0;border-top:1px solid #e5dccb;font-size:15px;text-align:right;white-space:nowrap;vertical-align:top">' + bs(i.price * i.qty) + "</td></tr>"
    ).join("");
    const fecha = p.estimada ? p.estimada.split("-").reverse().join("/") : "";
    const wa = "https://wa.me/591" + d.phone + "?text=" +
      encodeURIComponent("Hola " + d.name + ", te escribo de Elixir Natural por tu pedido " + pedido.code + ".");

    await enviar({
      llave,
      subject: nombre + " hizo un pedido · " + bs(pedido.total) + " · " + pedido.code,
      html: await plantilla({
        titulo: nombre + " hizo un pedido",
        resumen: pedido.code + ", " + (d.alRecoger ? "paga en efectivo al recoger" : "esperando su pago"),
        cuerpo:
          '<p style="margin:8px 0 18px;font-size:15px;color:#6b5f52">' + esc(pedido.code) + " · " +
          (d.alRecoger ? "Paga en efectivo al recoger. Confírmalo en el panel." : "Te avisaremos cuando suba su comprobante.") + "</p>" +
          '<table role="presentation" style="width:100%;border-collapse:collapse">' + productos +
          '<tr><td style="padding:12px 0;border-top:2px solid #1f3d2b;font-size:17px;font-weight:700">Total</td>' +
          '<td style="padding:12px 0;border-top:2px solid #1f3d2b;font-size:22px;font-weight:700;text-align:right;white-space:nowrap">' + bs(pedido.total) + "</td></tr></table>" +
          '<div style="margin-top:14px">' +
          dato("Cliente", d.name + ", " + d.phone) +
          dato(d.method === "entrega" ? "Entrega a domicilio" : "Lo recoge", d.method === "entrega" ? d.address : fecha ? "Estimado " + fecha : "Por coordinar") +
          (d.method === "entrega" ? dato("Fecha estimada", fecha) : "") +
          dato("Nota", d.notes) + "</div>" +
          boton(WEB + "/admin/pedidos/" + pedido.code, "Ver pedido", "#1f3d2b", "#ffffff") +
          boton(wa, "Escribir a " + nombre, "#e9c77f", "#1f3d2b"),
      }),
    });
  } catch (e) {
    console.error("correo-pedido: fallo " + llave + ":", e);
  }
}

// Aviso corto, con un boton al panel
export async function avisarTienda({ titulo, lineas, ruta, llave, accion = "Abrir en el panel" }) {
  try {
    if (!configurado(llave)) return;
    await enviar({
      llave,
      subject: titulo,
      html: await plantilla({
        titulo,
        resumen: lineas[0] || "",
        cuerpo: '<p style="margin:12px 0 20px;font-size:16px;line-height:1.6">' + lineas.map(esc).join("<br>") + "</p>" + boton(WEB + ruta, accion, "#1f3d2b", "#ffffff"),
      }),
    });
  } catch (e) {
    console.error("correo-pedido: fallo " + llave + ":", e);
  }
}
