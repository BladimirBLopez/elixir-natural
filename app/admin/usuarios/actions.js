"use server";

import { revalidatePath } from "next/cache";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { getSql } from "../../../lib/db";
import { exigirAdmin } from "../../../lib/guard";
import { hashClave } from "../../../lib/password";

const ALF = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";

function claveTemporal() {
  const b = randomBytes(12);
  let s = "";
  for (let i = 0; i < 12; i++) s += ALF[b[i] % ALF.length];
  return s;
}

const esquemaCrear = z.object({
  nombre: z.string().trim().min(2).max(80),
  correo: z.string().trim().min(3).max(200).email(),
  rol: z.enum(["admin", "staff"]),
});

const esquemaId = z.object({ id: z.number().int().positive() });
const esquemaActivo = z.object({ id: z.number().int().positive(), activo: z.boolean() });

export async function crearUsuarioAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esquemaCrear.safeParse(datos);
  if (!ok.success) return { error: "Revisa nombre, correo y rol" };
  const correo = ok.data.correo.toLowerCase();
  const clave = claveTemporal();
  try {
    const sql = getSql();
    const h = await hashClave(clave);
    const f = await sql`insert into users (email, name, password_hash, role, active, must_change_password) values (${correo}, ${ok.data.nombre}, ${h}, ${ok.data.rol}, true, true) on conflict (email) do nothing returning id`;
    if (!f[0]) return { error: "Ese correo ya existe" };
    await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'crear_usuario', 'users', ${String(f[0].id)}, ${JSON.stringify({ rol: ok.data.rol })}::jsonb)`;
  } catch (e) {
    return { error: "USR-500: no se pudo crear. Avisa al administrador." };
  }
  revalidatePath("/admin/usuarios");
  return { ok: true, correo: correo, clave: clave };
}

export async function cambiarActivoAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esquemaActivo.safeParse(datos);
  if (!ok.success) return { error: "Datos no validos" };
  const { id, activo } = ok.data;
  if (id === yo.id) return { error: "No puedes desactivarte a ti mismo" };
  try {
    const sql = getSql();
    const f = await sql`update users set active = ${activo} where id = ${id} and role in ('admin','staff') returning id`;
    if (!f[0]) return { error: "Usuario no encontrado" };
    await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, ${activo ? "activar_usuario" : "desactivar_usuario"}, 'users', ${String(id)}, null)`;
  } catch (e) {
    return { error: "USR-501: no se pudo cambiar. Avisa al administrador." };
  }
  revalidatePath("/admin/usuarios");
  return { ok: true };
}

export async function claveTemporalAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esquemaId.safeParse(datos);
  if (!ok.success) return { error: "Datos no validos" };
  const id = ok.data.id;
  if (id === yo.id) return { error: "Para tu propia clave usa Mi cuenta" };
  const clave = claveTemporal();
  try {
    const sql = getSql();
    const h = await hashClave(clave);
    const f = await sql`update users set password_hash = ${h}, must_change_password = true where id = ${id} and role in ('admin','staff') returning email`;
    if (!f[0]) return { error: "Usuario no encontrado" };
    await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'clave_temporal', 'users', ${String(id)}, null)`;
    revalidatePath("/admin/usuarios");
    return { ok: true, correo: f[0].email, clave: clave };
  } catch (e) {
    return { error: "USR-502: no se pudo dar la clave. Avisa al administrador." };
  }
}
