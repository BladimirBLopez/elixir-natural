import SalesChart from "../../components/admin/SalesChart";
import { resumen, ventasSemana, alertasStock, vencimientos } from "../../data/admin-demo";

const bs = (n) => "Bs " + n.toLocaleString("es-BO");

function Demo() {
  return (
    <span className="ml-2 rounded bg-honey/20 px-2 py-0.5 text-[10px] font-bold text-coffee">DEMO</span>
  );
}

export default function AdminHome() {
  const cards = [
    { t: "Ventas del dia", v: bs(resumen.ventasHoy) },
    { t: "Ventas del mes", v: bs(resumen.ventasMes) },
    { t: "Pedidos pendientes", v: String(resumen.pedidosPendientes) },
    { t: "Ganancia del mes", v: bs(resumen.ganancia) },
  ];
  return (
    <div className="space-y-6">
      <p className="inline-block rounded bg-honey/20 px-3 py-1 text-xs font-semibold text-coffee">
        NO FUNCIONAL: datos de ejemplo (DEMO), nada se guarda
      </p>
      <h1 className="font-serif text-2xl text-forest">Dashboard</h1>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.t} className="rounded-xl bg-white p-4 shadow-sm">
            <p className="text-xs text-coffee">{c.t}<Demo /></p>
            <p className="mt-1 text-xl font-semibold text-forest">{c.v}</p>
          </div>
        ))}
      </div>

      <section className="rounded-xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold text-forest">Ventas de los ultimos 7 dias<Demo /></h2>
        <SalesChart data={ventasSemana} />
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold text-forest">Alertas de stock<Demo /></h2>
          <ul className="space-y-2 text-sm text-coffee">
            {alertasStock.map((a) => (
              <li key={a.producto} className="flex justify-between gap-2">
                <span>{a.producto}</span>
                <span className="font-semibold">{a.detalle}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-xl bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold text-forest">Proximos vencimientos<Demo /></h2>
          <ul className="space-y-2 text-sm text-coffee">
            {vencimientos.map((v) => (
              <li key={v.lote} className="flex justify-between gap-2">
                <span>{v.producto} ({v.lote})</span>
                <span className="font-semibold">{v.vence}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
