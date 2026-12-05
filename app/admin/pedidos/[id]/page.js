import Link from "next/link";
import { notFound } from "next/navigation";
import { usuarioActual } from "../../../../lib/guard";
import { obtenerPedido } from "../../../../lib/services/pedidos-admin";
import { fmt } from "../../../../lib/catalog";
import { EstadoBadge, PagoBadge, totalPedido } from "../../../../components/admin/pedido-ui";
import PedidoAcciones from "../../../../components/admin/PedidoAcciones";
import PedidoPago from "../../../../components/admin/PedidoPago";
import PedidoWhatsApp from "../../../../components/admin/PedidoWhatsApp";

export const metadata = { title: "Pedido | Admin" };

export default async function AdminPedido({ params }) {
  const { id } = await params;
  const u = await usuarioActual();
  const p = await obtenerPedido(id);
  if (!p) notFound();

  const btn = "rounded-lg bg-forest/40 px-3 py-2 text-sm text-cream";

  return (
    <div className="space-y-4">
      <Link href="/admin/pedidos" className="text-sm text-coffee">&larr; Pedidos</Link>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl text-forest">{p.id}</h1>
          <p className="text-sm text-coffee">{p.cliente} · {p.telefono} · {p.fecha}</p>
          <p className="text-sm text-coffee">{p.entrega}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <EstadoBadge estado={p.estado} />
          <PagoBadge pago={p.pago} />
        </div>
      </div>

      <section className="rounded-xl bg-white p-4 shadow-sm">
        <h2 className="mb-2 text-sm font-semibold text-forest">Productos</h2>
        <ul className="space-y-2 text-sm text-coffee">
          {p.items.map((i, n) => (
            <li key={n} className="flex justify-between gap-2">
              <span>{i.cantidad} x {i.producto} · {i.presentacion}</span>
              <span className="font-semibold">{fmt(i.cantidad * i.precio)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 flex justify-between border-t border-beige-dark pt-2 text-sm font-semibold text-forest">
          <span>Total</span><span>{fmt(totalPedido(p))}</span>
        </p>
      </section>

      <section className="rounded-xl bg-white p-4 text-sm text-coffee shadow-sm">
        <h2 className="mb-2 text-sm font-semibold text-forest">Pago y entrega</h2>
        <p>El pago se confirma solo despues de verificarlo a mano (transferencia o efectivo). FALTA confirmar los metodos de pago.</p>
        <p className="mt-2">FALTA confirmar la politica de entrega (supuesto: local, mismo dia, para el kefir).</p>
        {p.nota && <p className="mt-2 font-semibold">{p.nota}</p>}
      </section>

      <div className="flex flex-wrap gap-2">
        <PedidoPago code={p.id} pago={p.pago} estado={p.estado} esAdmin={u.role === "admin"} />
        <PedidoAcciones code={p.id} estado={p.estado} esAdmin={u.role === "admin"} />
        <PedidoWhatsApp code={p.id} cliente={p.cliente} telefono={p.telefono} estado={p.estado} pago={p.pago} />
      </div>
    </div>
  );
}
