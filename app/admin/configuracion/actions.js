"use server";
import { createHash } from "crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSql } from "../../../lib/db";
import { exigirAdmin, usuarioActual } from "../../../lib/guard";
import { hashClave, claveCorrecta } from "../../../lib/password";

const CARPETA = "elixir-natural/marca";

export async function firmarMarcaAccion() {
  await exigirAdmin();
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !secret) return { error: "CFG-500: falta configurar Cloudinary en Vercel" };
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHash("sha1").update("folder=" + CARPETA + "&timestamp=" + timestamp + secret).digest("hex");
  return { cloudName, apiKey, timestamp, signature, folder: CARPETA };
}

const enlace = z.string().trim().max(200).refine((v) => v === "" || v.toLowerCase().startsWith("https://"), "Los enlaces deben empezar con https://");
const esquema = z.object({
  instagram: enlace,
  facebook: enlace,
  tiktok: enlace,
  qr_titular: z.string().trim().max(80),
  horario: z.string().trim().max(300),
  ciudad: z.string().trim().max(80),
  zona_entrega: z.string().trim().max(200),
  hero_titulo: z.string().trim().max(80),
  hero_texto: z.string().trim().max(200),
  hero_boton: z.string().trim().max(30),
});

async function poner(sql, clave, valor) {
  if (!valor) {
    await sql`delete from settings where key = ${clave}`;
  } else {
    await sql`insert into settings (key, value) values (${clave}, ${valor}) on conflict (key) do update set value = excluded.value, updated_at = now()`;
  }
}

export async function guardarAjustesAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esquema.safeParse(datos);
  if (!ok.success) return { error: ok.error.issues[0] ? ok.error.issues[0].message : "Datos invalidos" };
  try {
    const sql = getSql();
    for (const [k, v] of Object.entries(ok.data)) await poner(sql, k, v);
    await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'ajustes_tienda', 'settings', 'tienda', ${JSON.stringify({ campos: Object.keys(ok.data) })}::jsonb)`;
  } catch (e) {
    return { error: "CFG-501: no se pudo guardar. Avisa al administrador." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

const CLAVES_IMG = ["logo_url", "portada_url", "qr_pago_url"];
const esqImg = z.object({ clave: z.string(), url: z.string().max(500) });

export async function guardarImagenAjusteAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esqImg.safeParse(datos);
  if (!ok.success || !CLAVES_IMG.includes(ok.data.clave)) return { error: "Datos de imagen invalidos" };
  const d = ok.data;
  let url = "";
  if (d.url) {
    const base = "https://res.cloudinary.com/" + process.env.CLOUDINARY_CLOUD_NAME + "/image/upload/";
    if (!d.url.startsWith(base)) return { error: "La imagen no viene de tu Cloudinary" };
    const ancho = d.clave === "portada_url" ? "w_1600" : "w_600";
    url = d.clave === "qr_pago_url" ? (d.url.includes("/upload/w_900") ? d.url : d.url.replace("/upload/", "/upload/w_900/")) : d.url.includes("/upload/f_auto") ? d.url : d.url.replace("/upload/", "/upload/f_auto,q_auto," + ancho + "/");
  }
  try {
    const sql = getSql();
    await poner(sql, d.clave, url);
    await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'imagen_tienda', 'settings', ${d.clave}, ${JSON.stringify({ quitada: !url })}::jsonb)`;
  } catch (e) {
    return { error: "CFG-502: no se pudo guardar la imagen. Avisa al administrador." };
  }
  revalidatePath("/", "layout");
  return { ok: true, url };
}

const esqCalendario = z.object({
  id: z.number().int().positive(),
  weekday: z.number().int().min(1).max(7),
  cutoffDays: z.number().int().min(0).max(6).nullable(),
  cutoffTime: z.string().regex(/^([01][0-9]|2[0-3]):[0-5][0-9]$/).nullable(),
  active: z.boolean()
});

export async function guardarCalendarioAccion(datos) {
  const yo = await exigirAdmin();
  const validacion = esqCalendario.safeParse(datos);
  if (!validacion.success) return { error: "Configuracion de calendario invalida." };
  const d = validacion.data;
  if ((d.cutoffDays === null) !== (d.cutoffTime === null)) return { error: "Completa el dia y la hora de cierre." };
  if (d.active && (d.cutoffDays === null || d.cutoffTime === null)) return { error: "Configura el cierre antes de activar." };
  try {
    const sql = getSql();
    const filas = await sql`
      WITH cambiado AS (
        UPDATE public.production_schedules SET
          production_weekday = ${d.weekday},
          cutoff_days_before = ${d.cutoffDays},
          cutoff_time = ${d.cutoffTime}::time,
          active = ${d.active}
        WHERE id = ${d.id}
        RETURNING *
      ),
      registro AS (
        INSERT INTO public.audit_log (user_id, action, entity, entity_id, detail)
        SELECT ${yo.id}, 'configurar_calendario', 'production_schedules', id::text,
          jsonb_build_object('dia', production_weekday, 'anticipacion', cutoff_days_before, 'hora_cierre', cutoff_time, 'activo', active)
        FROM cambiado
        RETURNING entity_id
      )
      SELECT entity_id FROM registro
    `;
    if (!filas[0]) return { error: "Calendario no encontrado." };
  } catch (e) {
    return { error: "CFG-510: no se pudo guardar el calendario." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

// Cierra o abre un sabado. Los pedidos nuevos pasan solos a la semana siguiente
export async function alternarSemanaAccion(datos) {
  const yo = await exigirAdmin();
  const ok = z.object({ fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), cerrar: z.boolean() }).safeParse(datos);
  if (!ok.success) return { error: "Fecha invalida." };
  const { fecha, cerrar } = ok.data;
  try {
    const sql = getSql();
    if (cerrar) await sql`insert into semanas_sin_pan (fecha) values (${fecha}::date) on conflict do nothing`;
    else await sql`delete from semanas_sin_pan where fecha = ${fecha}::date`;
    await sql`insert into audit_log (user_id, action, entity, entity_id) values (${yo.id}, ${cerrar ? "cerrar_semana" : "abrir_semana"}, 'semanas_sin_pan', ${fecha})`;
  } catch (e) {
    return { error: "No se pudo guardar." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

/* ── Mi cuenta ── */

const esqDatos = z.object({
  nombre: z.string().trim().min(2).max(80),
  email: z.string().trim().min(3).max(200).email(),
});

export async function cambiarMisDatosAccion(datos) {
  const yo = await usuarioActual();
  const ok = esqDatos.safeParse(datos);
  if (!ok.success) return { error: "Revisa nombre y correo" };
  try {
    const sql = getSql();
    const correo = ok.data.email.toLowerCase();
    const dup = await sql`SELECT id FROM users WHERE email = ${correo} AND id != ${yo.id} LIMIT 1`;
    if (dup[0]) return { error: "Ese correo ya lo usa otra cuenta" };
    await sql`UPDATE users SET name = ${ok.data.nombre}, email = ${correo} WHERE id = ${yo.id}`;
    await sql`INSERT INTO audit_log (user_id, action, entity, entity_id, detail) VALUES (${yo.id}, 'editar_mi_cuenta', 'users', ${String(yo.id)}, ${JSON.stringify({ nombre: ok.data.nombre })}::jsonb)`;
  } catch (e) {
    return { error: "No se pudo guardar" };
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function cambiarMiClaveAccion(datos) {
  const yo = await usuarioActual();
  if (!datos.claveActual || !datos.claveNueva) return { error: "Faltan datos" };
  if (datos.claveNueva.length < 10) return { error: "Minimo 10 caracteres" };
  if (datos.claveNueva.length > 72) return { error: "Maximo 72 caracteres" };
  try {
    const sql = getSql();
    const filas = await sql`SELECT password_hash FROM users WHERE id = ${yo.id}`;
    if (!filas[0]) return { error: "Usuario no encontrado" };
    const valida = await claveCorrecta(datos.claveActual, filas[0].password_hash);
    if (!valida) return { error: "La clave actual no es correcta" };
    const h = await hashClave(datos.claveNueva);
    await sql`UPDATE users SET password_hash = ${h}, must_change_password = false WHERE id = ${yo.id}`;
    await sql`INSERT INTO audit_log (user_id, action, entity, entity_id, detail) VALUES (${yo.id}, 'cambiar_mi_clave', 'users', ${String(yo.id)}, null)`;
  } catch (e) {
    return { error: "No se pudo cambiar la clave" };
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}
