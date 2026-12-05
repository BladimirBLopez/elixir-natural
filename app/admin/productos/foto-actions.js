"use server";
import { createHash } from "crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSql } from "../../../lib/db";
import { exigirAdmin } from "../../../lib/guard";

const CARPETA = "elixir-natural/productos";

export async function firmarSubidaAccion() {
  await exigirAdmin();
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !secret) return { error: "FOT-500: falta configurar Cloudinary en Vercel" };
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHash("sha1").update("folder=" + CARPETA + "&timestamp=" + timestamp + secret).digest("hex");
  return { cloudName, apiKey, timestamp, signature, folder: CARPETA };
}

const esquema = z.object({
  id: z.number().int().positive(),
  url: z.string().max(500),
});

export async function guardarFotoAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esquema.safeParse(datos);
  if (!ok.success) return { error: "Datos de foto invalidos" };
  const d = ok.data;
  let url = null;
  if (d.url) {
    const base = "https://res.cloudinary.com/" + process.env.CLOUDINARY_CLOUD_NAME + "/image/upload/";
    if (!d.url.startsWith(base)) return { error: "La foto no viene de tu Cloudinary" };
    url = d.url.includes("/upload/f_auto") ? d.url : d.url.replace("/upload/", "/upload/f_auto,q_auto,w_1000/");
  }
  let slug = "";
  try {
    const sql = getSql();
    const f = await sql`update products set image_url = ${url} where id = ${d.id} returning slug`;
    if (!f[0]) return { error: "Producto no encontrado" };
    slug = f[0].slug;
    await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'foto_producto', 'products', ${String(d.id)}, ${JSON.stringify({ quitada: !url })}::jsonb)`;
  } catch (e) {
    return { error: "FOT-501: no se pudo guardar la foto. Avisa al administrador." };
  }
  revalidatePath("/admin/productos");
  revalidatePath("/admin/productos/" + d.id);
  revalidatePath("/");
  revalidatePath("/tienda");
  revalidatePath("/producto/" + slug);
  return { ok: true, url };
}
