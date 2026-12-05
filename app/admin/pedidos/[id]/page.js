import Link from "next/link";
import { notFound } from "next/navigation";
import { pedidos } from "../../../../data/admin-demo";
import { fmt } from "../../../../lib/catalog";
import { EstadoBadge, PagoBadge, totalPedido, Demo } from "../../../../components/admin/pedido-ui";

export const metadata = { title: "Pedido | Admin" };

export default async function AdminPedido({ params }) {
  const { id } = await params;
  const p = pedidos.find((x) => x.id === id);
  if (!p) notFound();

  const btn = "rounded-lg bg-forest/40 px-3 py-2 text-sm text-cream";

  return (
    <div className="space-y-4">
      <Link href="/admin/pedidos" className="text-sm text-coffee">&larr; Pedidos</Link>
      <p className="inline-block rounded bg-honey/20 px-3 py-1 text-xs font-semibold text-coffee">
        NO FUNCIONAL: pedido de ejemplo (DEMO), nada se guarda
      </p>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl text-forest">{p.id}<Demo /></h1>
          <p className="text-sm text-coffee">{p.cliente} · {p.fecha}</p>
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
        <p>El pago se confirma solo despues de verificarlo a mano (QR o transferencia). FALTA confirmar los metodos de pago.</p>
        <p className="mt-2">FALTA confirmar la politica de entrega (supuesto: local, mismo dia, para el kefir).</p>
        {p.nota && <p className="mt-2 font-semibold">{p.nota}</p>}
      </section>

      <div className="flex flex-wrap gap-2">
        <button disabled className={btn}>Verificar pago (NO FUNCIONAL)</button>
        <button disabled className={btn}>Cambiar estado (NO FUNCIONAL)</button>
        <button disabled className={btn}>Anular con motivo (NO FUNCIONAL)</button>
      </div>
    </div>
  );
}
