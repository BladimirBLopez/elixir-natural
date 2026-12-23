import { getSql } from "../db";
import { borrarAnulados } from "./borrar-pedidos";

let ultima = 0;

// Mantiene los pedidos al dia. Se revisa sola al usar la tienda, cada 5 minutos como maximo,
// y una vez al dia desde Vercel aunque nadie entre (app/api/limpieza)
export async function anularVencidos() {
  if (Date.now() - ultima < 300000) return;
  ultima = Date.now();
  const sql = getSql();
  const pasos = [
    // Pedido por QR que quedo sin plazo: se le dan 24 horas desde ahora
    () => sql`update orders o set paga_hasta = now() + interval '24 hours'
      where o.status = 'pendiente' and o.channel = 'web' and o.paga_hasta is null and not o.pago_al_recoger and o.created_at < now() - interval '1 hour'
        and not exists (select 1 from comprobantes k where k.order_id = o.id and k.estado = 'pendiente')`,
    // Lo que no se pago a tiempo se anula y el stock vuelve
    () => sql`select anular_vencidos()`,
    // 24 horas despues de anulado se borra. Si hay un comprobante sin revisar, espera
    () => borrarAnulados(sql, sql`updated_at < now() - interval '24 hours'
      and not exists (select 1 from comprobantes k where k.order_id = orders.id and k.estado = 'pendiente')`),
    // Las fotos de comprobantes ya resueltos se borran a los 90 dias
    () => sql`update comprobantes set imagen = null where imagen is not null and estado <> 'pendiente' and created_at < now() - interval '90 days'`,
  ];
  for (const paso of pasos) {
    try { await paso(); } catch (e) { console.error("anularVencidos:", e?.message || e); }
  }
}
