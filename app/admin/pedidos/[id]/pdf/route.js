import { usuarioActual } from "../../../../../lib/guard";
import { obtenerPedido } from "../../../../../lib/services/pedidos-admin";
import { crearPdfPedido } from "../../../../../lib/services/pedido-pdf";
import { getAjustes } from "../../../../../lib/settings";

export async function GET(req, { params }) {
  await usuarioActual();
  const { id } = await params;
  const p = /^PED-[0-9]{4,}$/.test(id) ? await obtenerPedido(id) : null;
  if (!p) return new Response("Pedido no encontrado", { status: 404 });
  const { logo_url: logo } = await getAjustes();
  const whatsapp = (process.env.NEXT_PUBLIC_WHATSAPP || "59171312890").replace(/^591/, "");
  return new Response(await crearPdfPedido(p, { logo, whatsapp }), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${p.id}.pdf"`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}
