import { getSql } from "../db";
import { dia } from "../pedido-flujo.mjs";

const un = (i) => i.qty + " " + i.product_name + (/paquete/i.test(i.variant_label) || i.variant_label === "Unidad" ? "" : " (" + i.variant_label + ")");

// Todo lo que falta preparar o pedir, junto por proveedor y fecha.
// Solo pedidos pagados, o confirmados para pagar al recoger o despues.
export async function cargarPorPreparar() {
  const sql = getSql();
  const filas = await sql`
    select i.id::text as id, i.code, i.product_name, i.variant_label, (i.qty - case when i.se_elabora then i.qty_produced else 0 end) as qty,
           i.proveedor, i.proveedor_id, i.semanal, i.directo, i.por_pedido, i.pedido_at is not null as pedido,
           coalesce(i.llega, (coalesce(i.ready_until, i.ready_from) at time zone 'America/La_Paz')::date)::text as fecha,
           exists (select 1 from payments p where p.order_id = o.id and p.status = 'verificado' and p.amount >= o.total) as pagado,
           b.whatsapp, c.name as cliente, c.phone, o.delivery_address, to_jsonb(o)->>'ubicacion' as ubicacion
    from items_pedido i
    join orders o on o.id = i.order_id
    join customers c on c.id = o.customer_id
    left join brands b on b.id = i.proveedor_id
    where i.falta and o.status in ('confirmado', 'preparando')
      and (o.pago_al_recoger or o.pago_despues or exists (select 1 from payments p where p.order_id = o.id and p.status = 'verificado' and p.amount >= o.total))
    order by fecha nulls last, i.product_name, i.id`;

  const grupos = new Map();
  for (const f of filas) {
    const afuera = f.semanal || f.por_pedido;
    // La Familia entrega pedido por pedido; lo demas se junta por fecha
    const k = [f.proveedor, f.fecha, f.por_pedido ? f.code : ""].join("|");
    if (!grupos.has(k)) grupos.set(k, { clave: k, proveedor: f.proveedor, afuera, directo: f.directo, fecha: f.fecha, whatsapp: f.whatsapp || "", lineas: [], ref: f });
    grupos.get(k).lineas.push(f);
  }
  return [...grupos.values()].map(({ ref, lineas, ...g }) => {
    const juntar = (lista) => {
      const m = new Map();
      for (const l of lista) {
        const x = m.get(l.product_name + l.variant_label) || { ...l, qty: 0 };
        x.qty += l.qty;
        m.set(l.product_name + l.variant_label, x);
      }
      return [...m.values()].map(un);
    };
    const nuevas = lineas.filter((l) => !l.pedido);
    const aPedir = nuevas.length ? nuevas : lineas;
    const texto = !g.afuera ? "" : "Hola, te paso el pedido de Elixir Natural" + (g.fecha ? " para el " + dia(g.fecha) : "") + ":\n\n" +
      juntar(aPedir).map((x) => "• " + x).join("\n") +
      (ref.por_pedido ? "\n\n" + (g.directo
        ? "Entregar a " + ref.cliente + ", " + (ref.delivery_address || "dirección por confirmar") + ", celular " + ref.phone + "." + (ref.pagado ? " Ya está pagado." : "") + (ref.ubicacion ? "\nMapa: https://www.google.com/maps?q=" + ref.ubicacion : "")
        : "Es para traerlo a Elixir Natural.") : "");
    return {
      ...g, texto, productos: juntar(lineas), ids: lineas.map((l) => l.id), codigos: [...new Set(lineas.map((l) => l.code))],
      faltaPedir: g.afuera ? nuevas.length : 0, idsPedir: aPedir.map((l) => l.id),
      atrasado: !!g.fecha && g.fecha < new Date(Date.now() - 4 * 3600000).toISOString().slice(0, 10),
    };
  });
}
