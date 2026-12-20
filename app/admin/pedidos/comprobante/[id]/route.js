import { usuarioActual } from "../../../../../lib/guard";
import { getSql } from "../../../../../lib/db";

// La foto del comprobante solo se ve dentro del panel
export async function GET(req, { params }) {
  await usuarioActual();
  const { id } = await params;
  if (!/^[0-9]{1,9}$/.test(id)) return new Response(null, { status: 404 });
  const [k] = await getSql()`select encode(imagen, 'base64') as b from comprobantes where id = ${Number(id)} and imagen is not null`;
  if (!k) return new Response(null, { status: 404 });
  return new Response(Buffer.from(k.b, "base64"), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff" },
  });
}
