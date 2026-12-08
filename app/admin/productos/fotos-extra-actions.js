"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSql } from "../../../lib/db";
import { exigirAdmin } from "../../../lib/guard";

const MAX = 5;
const esqId = z.object({ id: z.number().int().positive() });
const esqAgregar = z.object({ id: z.number().int().positive(), url: z.string().min(10).max(500) });
const esqQuitar = z.object({ id: z.number().int().positive(), fotoId: z.number().int().positive() });

async function refrescar(sql, id) {
  const f = await sql`select slug from products where id = ${id}::int limit 1`;
  revalidatePath("/admin/productos/" + id);
  revalidatePath("/");
  revalidatePath("/tienda");
  if (f[0] && f[0].slug) revalidatePath("/producto/" + f[0].slug);
}

export async function listarFotosExtraAccion(datos) {
  await exigirAdmin();
  const ok = esqId.safeParse(datos);
  if (!ok.success) return { error: "Datos no validos" };
  try {
    const sql = getSql();
    const filas = await sql`select id, url from product_images where product_id = ${ok.data.id}::int order by sort_order, id`;
    return { ok: true, fotos: filas.map((f) => ({ id: f.id, url: f.url })) };
  } catch (e) {
    return { error: "FOT-510: no se pudieron cargar las fotos extra. Avisa al administrador." };
  }
}

export async function agregarFotoExtraAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esqAgregar.safeParse(datos);
  if (!ok.success) return { error: "Datos de foto invalidos" };
  const d = ok.data;
  const base = "https://res.cloudinary.com/" + process.env.CLOUDINARY_CLOUD_NAME + "/image/upload/";
  if (!d.url.startsWith(base)) return { error: "La foto no viene de tu Cloudinary" };
  const url = d.url.includes("/upload/f_auto") ? d.url : d.url.replace("/upload/", "/upload/f_auto,q_auto,w_1000/");
  try {
    const sql = getSql();
    const r = await sql`insert into product_images (product_id, url, sort_order) select ${d.id}::int, ${url}::text, coalesce(max(sort_order), 0) + 1 from product_images where product_id = ${d.id}::int having count(*) < ${MAX}::int returning id, url`;
    if (!r[0]) return { error: "Máximo " + MAX + " fotos extra por producto" };
    await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'foto_extra_agregada', 'products', ${String(d.id)}, ${JSON.stringify({ fotoId: r[0].id })}::jsonb)`;
    await refrescar(sql, d.id);
    return { ok: true, foto: { id: r[0].id, url: r[0].url } };
  } catch (e) {
    return { error: "FOT-511: no se pudo guardar la foto. Avisa al administrador." };
  }
}

export async function quitarFotoExtraAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esqQuitar.safeParse(datos);
  if (!ok.success) return { error: "Datos no validos" };
  const d = ok.data;
  try {
    const sql = getSql();
    const r = await sql`delete from product_images where id = ${d.fotoId}::int and product_id = ${d.id}::int returning id`;
    if (!r[0]) return { error: "Foto no encontrada" };
    await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'foto_extra_quitada', 'products', ${String(d.id)}, ${JSON.stringify({ fotoId: d.fotoId })}::jsonb)`;
    await refrescar(sql, d.id);
    return { ok: true };
  } catch (e) {
    return { error: "FOT-514: no se pudo quitar la foto. Avisa al administrador." };
  }
}
