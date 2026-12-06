import { getSql } from "../db";

const bs = (n) => "Bs " + Number(n).toLocaleString("es-BO");
const plural = (n, uno, varios) => n + " " + (n === 1 ? uno : varios);

export async function cargarAvisos() {
  const sql = getSql();
  const [cobro, entrega, costo, lotes, stock] = await Promise.all([
    sql`select count(*)::int as n, coalesce(sum(o.total), 0) as t, count(*) filter (where o.created_at < now() - interval '1 day')::int as viejos from orders o where o.status <> 'cancelado' and not exists (select 1 from payments p where p.order_id = o.id and p.status = 'verificado')`,
    sql`select count(*)::int as n from orders o where o.status = 'preparando' and exists (select 1 from payments p where p.order_id = o.id and p.status = 'verificado')`,
    sql`select count(*)::int as n from variants v where v.active and v.cost = 0`,
    sql`select count(*) filter (where expires_on < (now() at time zone 'America/La_Paz')::date)::int as vencidos, count(*) filter (where expires_on >= (now() at time zone 'America/La_Paz')::date and expires_on <= (now() at time zone 'America/La_Paz')::date + 7)::int as pronto from batches where status = 'active' and qty_available > 0 and expires_on is not null`,
    sql`select p.por_pedido, v.min_stock, coalesce(sum(b.qty_available) filter (where b.status = 'active' and (b.expires_on is null or b.expires_on >= (now() at time zone 'America/La_Paz')::date)), 0)::int as stock from variants v join products p on p.id = v.product_id left join batches b on b.variant_id = v.id where v.active group by v.id, p.por_pedido, v.min_stock`,
  ]);
  const sinStock = stock.filter((s) => s.stock === 0 && !s.por_pedido).length;
  const bajos = stock.filter((s) => s.min_stock > 0 && s.stock > 0 && s.stock <= s.min_stock).length;
  const avisos = [];
  const c = cobro[0];
  if (c.n > 0) avisos.push({ t: plural(c.n, "pedido sin cobrar", "pedidos sin cobrar") + " (" + bs(c.t) + ")", href: "/admin/pedidos", rojo: true });
  if (entrega[0].n > 0) avisos.push({ t: plural(entrega[0].n, "pedido cobrado por entregar", "pedidos cobrados por entregar"), href: "/admin/pedidos?estado=preparando", rojo: false });
  if (c.viejos > 0) avisos.push({ t: plural(c.viejos, "pedido sin cobrar hace más de 1 día (retiene stock)", "pedidos sin cobrar hace más de 1 día (retienen stock)"), href: "/admin/pedidos", rojo: true });
  if (costo[0].n > 0) avisos.push({ t: plural(costo[0].n, "presentación sin costo (la ganancia sale inflada)", "presentaciones sin costo (la ganancia sale inflada)"), href: "/admin/productos", rojo: false });
  if (lotes[0].vencidos > 0) avisos.push({ t: plural(lotes[0].vencidos, "lote vencido con stock", "lotes vencidos con stock"), href: "/admin/inventario", rojo: true });
  if (lotes[0].pronto > 0) avisos.push({ t: plural(lotes[0].pronto, "lote vence en 7 días", "lotes vencen en 7 días"), href: "/admin/inventario", rojo: false });
  if (sinStock > 0) avisos.push({ t: plural(sinStock, "presentación sin stock", "presentaciones sin stock"), href: "/admin/inventario", rojo: true });
  if (bajos > 0) avisos.push({ t: plural(bajos, "presentación bajo el mínimo", "presentaciones bajo el mínimo"), href: "/admin/inventario", rojo: false });
  return avisos;
}
