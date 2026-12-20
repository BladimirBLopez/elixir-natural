import { MapPin, Flame, Clock, CalendarDays, Truck } from "lucide-react";
import { fichaProducto } from "../lib/producto-info.mjs";

export default function FichaProducto({ saleMode, brandOrigin, categorySlug, leadHours, leadHoursMax, semanal }) {
  const { origen, preparacion, entrega, pedidos } = fichaProducto({ saleMode, brandOrigin, categorySlug, leadHours, leadHoursMax, semanal });

  if (!origen && !preparacion) return null;

  const celdas = [];
  if (origen) celdas.push({ icono: MapPin, color: "text-forest", label: "Origen", valor: origen });
  if (preparacion) celdas.push({ icono: Flame, color: "text-honey-dark", label: "Preparación", valor: preparacion });
  if (pedidos) celdas.push({ icono: CalendarDays, color: "text-forest", label: "Pedidos", valor: pedidos });
  if (entrega && entrega !== "Disponible") celdas.push({ icono: Clock, color: "text-honey-dark", label: "Entrega", valor: entrega });

  return (
    <div className="mt-5 overflow-hidden rounded-2xl border border-beige-dark bg-white">
      <div className={"grid gap-0 " + (celdas.length <= 2 ? "grid-cols-2" : celdas.length === 3 ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2")}>
        {celdas.map((c, i) => {
          const Ic = c.icono;
          return (
            <div key={i} className={"border-b border-beige-dark p-3 " + (i % 2 === 0 && i < celdas.length - 1 ? "border-r border-beige-dark" : "")}>
              <div className="flex items-center gap-1.5">
                <Ic size={15} className={"shrink-0 " + c.color} />
                <span className="text-[10px] font-semibold uppercase tracking-wider text-coffee/50">{c.label}</span>
              </div>
              <p className="mt-1 text-sm font-medium text-coffee">{c.valor}</p>
            </div>
          );
        })}
      </div>
      {entrega === "Desde el sábado" && (
        <div className="border-b border-beige-dark bg-forest/5 px-3 py-3">
          <p className="text-sm font-semibold text-forest">
            Se entrega desde el sábado en la tarde
          </p>
          <p className="mt-1 text-xs text-coffee/70">
            Para entrega a domicilio se paga antes. Si lo recoges, puedes pagar al recoger.
          </p>
        </div>
      )}
      <div className="flex items-center gap-2 bg-beige/40 px-3 py-2.5">
        <Truck size={15} className="shrink-0 text-coffee/50" />
        <span className="text-xs text-coffee/60">Entregas en Santa Cruz · El envío se coordina aparte</span>
      </div>
    </div>
  );
}
