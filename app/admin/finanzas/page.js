import { finanzas, caja } from "../../../data/admin-demo";
import { fmt } from "../../../lib/catalog";
import { Demo } from "../../../components/admin/pedido-ui";

export const metadata = { title: "Finanzas | Admin" };

export default function AdminFinanzas() {
  const gastos = finanzas.gastos.reduce((s, g) => s + g.monto, 0);
  const ganancia = finanzas.ingresos - finanzas.costoVentas - gastos;

  const cards = [
    { t: "Ingresos", v: fmt(finanzas.ingresos), c: "text-forest" },
    { t: "Costo real de lo vendido", v: "- " + fmt(finanzas.costoVentas), c: "text-coffee" },
    { t: "Gastos", v: "- " + fmt(gastos), c: "text-coffee" },
    { t: "Ganancia", v: fmt(ganancia), c: ganancia >= 0 ? "text-green-700" : "text-red-700" },
  ];

  return (
    <div className="space-y-6">
      <p className="inline-block rounded bg-honey/20 px-3 py-1 text-xs font-semibold text-coffee">
        NO FUNCIONAL: cifras de ejemplo (DEMO), nada se guarda
      </p>
      <div>
        <h1 className="font-serif text-2xl text-forest">Finanzas</h1>
        <p className="text-xs text-coffee">{finanzas.periodo} (DEMO)</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {cards.map((c) => (
          <div key={c.t} className="rounded-xl bg-white p-4 shadow-sm">
            <p className="text-xs text-coffee">{c.t}<Demo /></p>
            <p className={"mt-1 text-xl font-semibold " + c.c}>{c.v}</p>
          </div>
        ))}
      </div>
      <p className="text-xs text-coffee">
        Ganancia = ingresos - costo real de lo vendido - gastos. Los ingresos cuentan solo pagos verificados.
      </p>

      <section className="rounded-xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold text-forest">Gastos del mes<Demo /></h2>
        <ul className="space-y-2 text-sm text-coffee">
          {finanzas.gastos.map((g) => (
            <li key={g.concepto} className="flex justify-between gap-2">
              <span>{g.concepto}</span>
              <span className="font-semibold">{fmt(g.monto)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 flex justify-between border-t border-beige-dark pt-2 text-sm font-semibold text-forest">
          <span>Total gastos</span><span>{fmt(gastos)}</span>
        </p>
        <p className="mt-2 text-xs text-coffee">FALTA: categorias y montos reales de tus gastos.</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-forest">Movimientos de caja<Demo /></h2>
        <p className="text-xs text-coffee">Nada se borra: un movimiento mal hecho se anula con motivo y queda registrado.</p>
        {caja.map((m) => (
          <div key={m.id} className="rounded-xl bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className={"text-sm font-semibold text-forest" + (m.anulado ? " line-through opacity-60" : "")}>{m.concepto}</p>
                <p className="text-xs text-coffee">{m.id} · {m.fecha}</p>
              </div>
              <p className={"font-semibold " + (m.anulado ? "line-through opacity-60 " : "") + (m.tipo === "ingreso" ? "text-green-700" : "text-coffee")}>
                {(m.tipo === "ingreso" ? "+ " : "- ") + fmt(m.monto)}
              </p>
            </div>
            {m.anulado && (
              <p className="mt-2 text-xs text-red-800">
                <span className="rounded bg-red-100 px-2 py-0.5">Anulado</span> {m.motivo}
              </p>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
