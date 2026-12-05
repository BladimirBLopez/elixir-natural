import { redirect } from "next/navigation";
import { getSql } from "./db";
import { obtenerSesion } from "./auth";

export async function usuarioActual() {
  const ses = await obtenerSesion();
  if (!ses) redirect("/admin/login");
  const sql = getSql();
  const f = await sql`select id, email, name, role, active, must_change_password from users where id = ${ses.id} limit 1`;
  const u = f[0];
  if (!u || u.active !== true || (u.role !== "admin" && u.role !== "staff")) redirect("/admin/login");
  if (u.must_change_password === true) redirect("/admin/cambiar-clave");
  return u;
}

export async function exigirAdmin() {
  const u = await usuarioActual();
  if (u.role !== "admin") redirect("/admin");
  return u;
}
