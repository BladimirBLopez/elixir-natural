import { compras } from "../../../data/admin-demo";
import { fmt } from "../../../lib/catalog";
import { Demo } from "../../../components/admin/pedido-ui";

export const metadata = { title: "Compras | Admin" };

const totalCompra = (c) => c.items.reduce((s, i) => s + i.cantidad * i.costo, 0);

export default function AdminCompras() {
  const total = compras.reduce((s, c) => s + totalCompra(c), 0);
  const porPagar = compras
    .filter((c) => c.pago === "por pagar")
    .reduce((s, c) => s + totalCompra(c), 0);

  const mapa = {};
  for (const c of compras) {
    mapa[c.proveedor] = mapa[c.proveedor] || { n: 0, total: 0 };
    mapa[c.proveedor].n += 1;
    mapa[c.proveedor].total += totalCompra(c);
  }
  const proveedores = Object.keys(mapa).sort();

  const estadoCls = (e) =>
    "rounded px-2 py-0.5 text-xs " + (e === "recibida" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800");
  const pagoCls = (p) =>
    "rounded px-2 py-0.5 text-xs " + (p === "pagada" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800");

  return (
    <div className="space-y-6">
      <p className="inline-block rounded bg-honey/20 px-3 py-1 text-xs font-semibold text-coffee">
        NO FUNCIONAL: compras y proveedores de ejemplo (DEMO), nada se guarda
      </p>
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl text-forest">Compras</h1>
        <button disabled className="rounded-lg bg-forest/40 px-3 py-2 text-sm text-cream">
          + Nueva compra (NO FUNCIONAL)
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <p className="text-xs text-coffee">Total comprado<Demo /></p>
          <p className="mt-1 text-xl font-semibold text-forest">{fmt(total)}</p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <p className="text-xs text-coffee">Por pagar<Demo /></p>
          <p className="mt-1 text-xl font-semibold text-forest">{fmt(porPagar)}</p>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-forest">Compras<Demo /></h2>
        {compras.map((c) => (
          <div key={c.id} className="rounded-xl bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-forest">{c.id}</p>
                <p className="text-xs text-coffee">{c.proveedor} · {c.fecha}</p>
              </div>
              <p className="font-semibold text-forest">{fmt(totalCompra(c))}</p>
            </div>
            <ul className="mt-2 space-y-1 text-sm text-coffee">
              {c.items.map((i, n) => (
                <li key={n} className="flex justify-between gap-2">
                  <span>{i.cantidad} x {i.insumo}</span>
                  <span>{fmt(i.cantidad * i.costo)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className={estadoCls(c.estado)}>{c.estado === "recibida" ? "Recibida" : "Pendiente de recibir"}</span>
              <span className={pagoCls(c.pago)}>{c.pago === "pagada" ? "Pagada" : "Por pagar"}</span>
            </div>
          </div>
        ))}
      </section>

      <section className="rounded-xl bg-white p-4 shadow-sm">
        <h2 className="mb-1 text-sm font-semibold text-forest">Proveedores<Demo /></h2>
        <p className="mb-3 text-xs text-coffee">FALTA: nombres, telefonos y datos reales de tus proveedores.</p>
        <ul className="space-y-2 text-sm text-coffee">
          {proveedores.map((n) => (
            <li key={n} className="flex justify-between gap-2">
              <span>{n} ({mapa[n].n} {mapa[n].n === 1 ? "compra" : "compras"})</span>
              <span className="font-semibold">{fmt(mapa[n].total)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
