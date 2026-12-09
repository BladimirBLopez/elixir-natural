"use server";
import { getSql } from "../../../lib/db";
import { exigirAdmin } from "../../../lib/guard";

export async function cargarMarcasAccion(productoId) {
  await exigirAdmin();
  const sql = getSql();
  const marcas = await sql`select id, name from brands order by name`;
  let actual = "";
  const pid = Number(productoId);
  if (Number.isInteger(pid) && pid > 0) {
    const f = await sql`select brand_id from products where id = ${pid}`;
    if (f[0] && f[0].brand_id) actual = String(f[0].brand_id);
  }
  return { marcas: marcas.map((m) => ({ id: String(m.id), name: m.name })), actual };
}
