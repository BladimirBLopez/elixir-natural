"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSql } from "../../../lib/db";
import { iniciarSesion } from "../../../lib/auth";
import { claveCorrecta, hashClave } from "../../../lib/password";

const esquema = z.object({
  correo: z.string().trim().min(1).max(200).email(),
  clave: z.string().min(1).max(200),
});

const MAX_FALLOS = 5;
let relleno = null;

export async function iniciarSesionAccion(datos) {
  const ok = esquema.safeParse(datos);
  if (!ok.success) return { error: "Revisa el correo y la clave" };
  const correo = ok.data.correo.toLowerCase();
  const clave = ok.data.clave;
  let destino = "/admin";

  try {
    const h = await headers();
    const ip = (h.get("x-forwarded-for") || "").split(",")[0].trim() || null;
    const sql = getSql();

    const fallos = await sql`select count(*)::int as n from login_attempts where email = ${correo} and success = false and created_at > now() - interval '15 minutes'`;
    if (fallos[0].n >= MAX_FALLOS) {
      return { error: "Demasiados intentos. Espera 15 minutos e intenta de nuevo." };
    }

    const filas = await sql`select id, name, role, active, password_hash, must_change_password from users where lower(email) = ${correo} and role in ('admin','staff') limit 1`;
    const u = filas[0];

    let bien = false;
    if (u) {
      const coincide = await claveCorrecta(clave, u.password_hash);
      bien = coincide && u.active === true;
    } else {
      if (!relleno) relleno = await hashClave("relleno-no-valido");
      await claveCorrecta(clave, relleno);
    }

    await sql`insert into login_attempts (email, ip, success) values (${correo}, ${ip}, ${bien})`;
    if (!bien) return { error: "Correo o clave incorrectos" };

    await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${u.id}, 'login', 'users', ${String(u.id)}, ${JSON.stringify({ ip: ip })}::jsonb)`;

    await iniciarSesion({
      id: u.id,
      role: u.role,
      name: u.name,
      mcp: u.must_change_password === true,
    });
    if (u.must_change_password === true) destino = "/admin/cambiar-clave";
  } catch (e) {
    return { error: "LOGIN-500: no se pudo ingresar. Avisa al administrador." };
  }

  redirect(destino);
}
