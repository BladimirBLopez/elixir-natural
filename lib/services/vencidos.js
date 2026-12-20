import { getSql } from "../db";

let ultima = 0;

// Anula lo que no se pago a tiempo. Se revisa sola al usar la tienda, cada 5 minutos como maximo
export async function anularVencidos() {
  if (Date.now() - ultima < 300000) return;
  ultima = Date.now();
  try {
    const sql = getSql();
    await sql`select anular_vencidos()`;
    // Las fotos de comprobantes ya resueltos se borran a los 90 dias
    await sql`update comprobantes set imagen = null where imagen is not null and estado <> 'pendiente' and created_at < now() - interval '90 days'`;
  } catch (e) {
    console.error("anularVencidos:", e?.message || e);
  }
}
