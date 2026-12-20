"use server";
import { headers } from "next/headers";
import { getSql } from "../../../lib/db";
import { getAjustes } from "../../../lib/settings";
import { cargarPedidoCliente } from "../../../lib/services/pedido-cliente";

export async function buscarPedido(code, ultimos4) {
  const codigo = String(code || "").trim().toUpperCase();
  const digitos = String(ultimos4 || "");
  if (!/^PED-[0-9]{4,}$/.test(codigo) || !/^[0-9]{4}$/.test(digitos)) {
    return { ok: false, mensaje: "Ingresa los últimos 4 dígitos de tu celular." };
  }
  const sql = getSql();
  // Maximo 5 fallos por pedido cada 15 minutos (usa la misma tabla del login)
  const llave = "pedido:" + codigo;
  const fallos = await sql`select count(*)::int as n from login_attempts where email = ${llave} and success = false and created_at > now() - interval '15 minutes'`;
  if (fallos[0].n >= 5) {
    return { ok: false, mensaje: "Demasiados intentos. Espera 15 minutos e intenta de nuevo." };
  }
  const rows = await sql`
    select 1
    from orders o
    join customers c on c.id = o.customer_id
    where o.code = ${codigo}
      and right(c.phone, 4) = ${digitos}
    limit 1
  `;
  if (rows.length === 0) {
    const ip = ((await headers()).get("x-forwarded-for") || "").split(",")[0].trim() || null;
    await sql`insert into login_attempts (email, ip, success) values (${llave}, ${ip}, false)`;
    return { ok: false, mensaje: "No encontramos ese pedido. Verifica el código y los últimos 4 dígitos." };
  }
  const { correo, canal, ...pedido } = await cargarPedidoCliente(codigo);
  const qr = pedido.tarea === "cobrar" ? (await getAjustes()).qr_pago_url : "";
  return { ok: true, pedido: { ...pedido, qr } };
}
