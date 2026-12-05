import { lotes, minimos } from "../../../data/admin-demo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Inventario | Admin" };

function dias(vence) {
  if (!vence) return null;
  return Math.ceil((new Date(vence + "T23:59:59") - new Date()) / 86400000);
}

function estado(vence) {
  const d = dias(vence);
  if (d === null) return { t: "Sin vencimiento", c: "bg-beige text-coffee" };
  if (d < 0) return { t: "Vencido", c: "bg-red-100 text-red-800" };
  if (d <= 7) return { t: "Vence en " + d + " d", c: "bg-amber-100 text-amber-800" };
  return { t: "Vigente", c: "bg-green-100 text-green-800" };
}

function Demo() {
  return (
    <span className="ml-2 rounded bg-honey/20 px-2 py-0.5 text-[10px] font-bold text-coffee">DEMO</span>
  );
}

export default function AdminInventario() {
  const disponibles = lotes.filter((l) => {
    const d = dias(l.vence);
    return d === null || d >= 0;
  });
  const stock = minimos.map((m) => {
    const total = disponibles
      .filter((l) => l.producto === m.producto)
      .reduce((s, l) => s + l.cantidad, 0);
    return { ...m, total, bajo: total < m.minimo };
  });
  const ordenados = [...lotes].sort((a, b) => (a.vence || "9999").localeCompare(b.vence || "9999"));

  return (
    <div className="space-y-6">
      <p className="inline-block rounded bg-honey/20 px-3 py-1 text-xs font-semibold text-coffee">
        NO FUNCIONAL: datos de ejemplo (DEMO), nada se guarda
      </p>
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl text-forest">Inventario</h1>
        <button disabled className="rounded-lg bg-forest/40 px-3 py-2 text-sm text-cream">
          + Nuevo lote (NO FUNCIONAL)
        </button>
      </div>

      <section className="rounded-xl bg-white p-4 shadow-sm">
        <h2 className="mb-1 text-sm font-semibold text-forest">Stock vs minimo<Demo /></h2>
        <p className="mb-3 text-xs text-coffee">No cuenta los lotes vencidos.</p>
        <ul className="space-y-2 text-sm text-coffee">
          {stock.map((s) => (
            <li key={s.producto} className="flex items-center justify-between gap-2">
              <span>{s.producto}</span>
              <span className="flex items-center gap-2">
                <span className="font-semibold">{s.total} / min {s.minimo}</span>
                <span className={"rounded px-2 py-0.5 text-xs " + (s.bajo ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800")}>
                  {s.bajo ? "Bajo" : "OK"}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-forest">Lotes (vencen primero arriba)<Demo /></h2>
        {ordenados.map((l) => {
          const e = estado(l.vence);
          return (
            <div key={l.lote} className="rounded-xl bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-forest">{l.producto} · {l.presentacion}</p>
                  <p className="text-xs text-coffee">Lote {l.lote}</p>
                </div>
                <span className={"rounded px-2 py-0.5 text-xs " + e.c}>{e.t}</span>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-xs text-coffee">
                <p>Cantidad<br /><span className="text-sm font-semibold">{l.cantidad}</span></p>
                <p>Elaboracion<br /><span className="text-sm font-semibold">{l.elaboracion}</span></p>
                <p>Vence<br /><span className="text-sm font-semibold">{l.vence || "—"}</span></p>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
