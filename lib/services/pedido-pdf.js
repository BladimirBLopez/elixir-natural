import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { fmt } from "../catalog";

const VERDE = rgb(0.05, 0.41, 0.38), TEXTO = rgb(0.06, 0.09, 0.16), GRIS = rgb(0.32, 0.38, 0.47), LINEA = rgb(0.8, 0.84, 0.88);
const ANCHO = 420, ALTO = 595, M = 32; // A5

// El PDF solo acepta letras latinas: se quitan emojis y otros simbolos
const limpio = (t) => String(t ?? "").replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, "-").replace(/[^\x20-\x7e\xa1-\xff]/g, " ").replace(/ +/g, " ").trim();

function renglones(texto, fuente, tam, max) {
  const out = [];
  let r = "";
  for (let palabra of limpio(texto).split(" ")) {
    while (fuente.widthOfTextAtSize(palabra, tam) > max) {
      let n = palabra.length;
      while (n > 1 && fuente.widthOfTextAtSize(palabra.slice(0, n), tam) > max) n--;
      if (r) { out.push(r); r = ""; }
      out.push(palabra.slice(0, n));
      palabra = palabra.slice(n);
    }
    const junto = r ? r + " " + palabra : palabra;
    if (fuente.widthOfTextAtSize(junto, tam) > max) { out.push(r); r = palabra; } else r = junto;
  }
  if (r) out.push(r);
  return out;
}

async function ponerLogo(pdf, url) {
  try {
    if (!/^https:\/\/res\.cloudinary\.com\//.test(url || "")) return null;
    const r = await fetch(url.replace("/upload/", "/upload/f_png,w_400/"), { signal: AbortSignal.timeout(4000) });
    return r.ok ? await pdf.embedPng(await r.arrayBuffer()) : null;
  } catch (e) { return null; }
}

// Un solo documento para ver, imprimir y compartir
export async function crearPdfPedido(p, { logo, whatsapp }) {
  const pdf = await PDFDocument.create();
  pdf.setTitle("Pedido " + p.id);
  const normal = await pdf.embedFont(StandardFonts.Helvetica), negrita = await pdf.embedFont(StandardFonts.HelveticaBold);
  let hoja = pdf.addPage([ANCHO, ALTO]), y = ALTO - M;
  const espacio = (alto) => { if (y - alto < M + 24) { hoja = pdf.addPage([ANCHO, ALTO]); y = ALTO - M; } };
  const escribir = (t, x, tam = 10, f = normal, color = TEXTO) => hoja.drawText(limpio(t), { x, y, size: tam, font: f, color });
  const derecha = (t, tam = 10, f = normal, color = TEXTO) => escribir(t, ANCHO - M - f.widthOfTextAtSize(limpio(t), tam), tam, f, color);
  const linea = () => hoja.drawLine({ start: { x: M, y }, end: { x: ANCHO - M, y }, thickness: 0.7, color: LINEA });
  const parrafo = (t, x, max, tam = 10, f = normal, color = TEXTO) => { for (const r of renglones(t, f, tam, max)) { espacio(tam + 4); escribir(r, x, tam, f, color); y -= tam + 4; } };

  const img = await ponerLogo(pdf, logo);
  if (img) {
    const k = Math.min(130 / img.width, 44 / img.height);
    hoja.drawImage(img, { x: M, y: y - img.height * k + 8, width: img.width * k, height: img.height * k });
  } else { y -= 12; escribir("Elixir Natural", M, 18, negrita, VERDE); y += 12; }
  y -= 8; derecha(p.id, 16, negrita, VERDE);
  y -= 15; derecha(new Date(p.creado).toLocaleDateString("es-BO", { timeZone: "America/La_Paz", day: "numeric", month: "long", year: "numeric" }), 9, normal, GRIS);
  y -= 26; linea(); y -= 20;

  escribir("Cliente", M, 9, normal, GRIS); y -= 15;
  parrafo(p.cliente, M, ANCHO - 2 * M, 12, negrita);
  if (/\d{7}/.test(p.telefono || "")) parrafo("Celular: " + p.telefono, M, ANCHO - 2 * M);
  parrafo(p.entrega, M, ANCHO - 2 * M);
  y -= 6; linea(); y -= 18;

  for (const i of p.items) {
    const nombre = renglones(i.producto, negrita, 10, 235);
    espacio(nombre.length * 14 + 18);
    escribir(i.cantidad + " x", M, 10, negrita, VERDE);
    derecha(fmt(i.cantidad * i.precio), 10, negrita);
    for (const r of nombre) { escribir(r, M + 34, 10, negrita); y -= 13; }
    parrafo([i.presentacion, fmt(i.precio) + " c/u"].filter(Boolean).join(" - "), M + 34, 235, 9, normal, GRIS);
    y -= 7;
  }

  espacio(60);
  linea(); y -= 24;
  escribir("Total", M, 12, negrita); derecha(fmt(p.total), 18, negrita, VERDE);
  y -= 20;
  const estado = p.estado === "cancelado" ? "Pedido anulado" : p.pago === "verificado" ? "Pagado" : p.pago === "reembolsado" ? "Dinero devuelto" : "Pendiente de pago";
  derecha(estado, 10, negrita, p.pago === "verificado" && p.estado !== "cancelado" ? VERDE : GRIS);
  if (p.nota) { y -= 18; parrafo("Nota: " + p.nota, M, ANCHO - 2 * M, 9, normal, GRIS); }

  const hojas = pdf.getPages();
  hojas.forEach((h, n) => h.drawText(limpio("elixirnatural.shop  -  WhatsApp " + whatsapp + "  -  No es factura" + (hojas.length > 1 ? "  -  Hoja " + (n + 1) + " de " + hojas.length : "")), { x: M, y: M - 8, size: 8, font: normal, color: GRIS }));
  return pdf.save();
}
