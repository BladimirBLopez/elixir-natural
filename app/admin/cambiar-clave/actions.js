"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getSql } from "../../../lib/db";
import { obtenerSesion, iniciarSesion, cerrarSesion } from "../../../lib/auth";
import { claveCorrecta, hashClave, validarClaveNueva } from "../../../lib/password";

const esquema = z.object({
  actual: z.string().min(1).max(200),
  nueva: z.string().min(1).max(200),
  repetir: z.string().min(1).max(200),
});

export async function cambiarClaveAccion(datos) {
  const ses = await obtenerSesion();
  if (!ses) redirect("/admin/login");

  const ok = esquema.safeParse(datos);
  if (!ok.success) return { error: "Completa los tres campos" };
  const { actual, nueva, repetir } = ok.data;

  if (nueva !== repetir) return { error: "Las dos claves nuevas no son iguales" };
  const msg = validarClaveNueva(nueva);
  if (msg) return { error: msg };
  if (nueva === actual) return { error: "La clave nueva debe ser distinta a la actual" };

  try {
    const sql = getSql();
    const filas = await sql`select id, name, role, active, password_hash from users where id = ${ses.id} limit 1`;
    const u = filas[0];
    if (!u || u.active !== true) return { error: "Tu usuario no esta activo" };

    const bien = await claveCorrecta(actual, u.password_hash);
    if (!bien) return { error: "La clave actual no es correcta" };

    const h = await hashClave(nueva);
    await sql`update users set password_hash = ${h}, must_change_password = false where id = ${u.id}`;
    await sql`insert into audit_log (user_id, action, entity, entity_id) values (${u.id}, 'cambiar_clave', 'users', ${String(u.id)})`;

    await iniciarSesion({ id: u.id, role: u.role, name: u.name, mcp: false });
  } catch (e) {
    return { error: "CLAVE-500: no se pudo cambiar la clave. Avisa al administrador." };
  }

  redirect("/admin");
}

export async function salirAccion() {
  await cerrarSesion();
  redirect("/admin/login");
}
