import Link from "next/link";
import { Snowflake, Star } from "lucide-react";
import { fmt, minPrice } from "../lib/catalog";
import AddToCartButton from "./AddToCartButton";
import { disponibilidadVariante, etiquetaPreparacion } from "../lib/comercial.mjs";

export default function ProductCard({ p, ocultarDestacado = false }) {
  const multi = p.variants.length > 1;
  const opciones = p.variants.map(disponibilidadVariante);
  const agotado = opciones.every((x) => x.max === 0);
  const programado = p.saleMode === "scheduled";
  const encargo = !agotado && opciones.every(
    (x) => x.tipo === "encargo"
  );
  const v0 = p.variants[0];
  const href = `/producto/${p.slug}`;
  return (
    <div className="group flex h-full flex-col overflow-hidden rounded-2xl border border-beige-dark bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <Link href={href} className="relative block">
        <div className="flex aspect-square items-center justify-center overflow-hidden bg-beige">
          {p.image ? (
            <img src={p.image} alt={p.name} loading="lazy" className={"h-full w-full object-cover transition duration-500 group-hover:scale-105 " + (agotado ? "opacity-60" : "")} />
          ) : (
            <span className="font-serif text-6xl text-honey-dark/60">{p.name[0]}</span>
          )}
        </div>
        <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
          {p.featured && !ocultarDestacado ? (
            <span className="flex items-center gap-1 rounded-full bg-honey px-2 py-0.5 text-xs font-semibold text-forest-dark"><Star size={12} /> Destacado</span>
          ) : null}
          {p.coldChain ? (
            <span className="flex items-center gap-1 rounded-full bg-forest px-2 py-0.5 text-xs text-beige"><Snowflake size={12} /> Refrigerado</span>
          ) : null}
        </div>
        {agotado ? (
          <span className="absolute bottom-2 left-2 rounded-full bg-coffee px-3 py-1 text-xs font-semibold text-beige">{programado ? "Calendario por confirmar" : "Agotado"}</span>
        ) : (encargo || programado) ? (
          <span className="absolute bottom-2 left-2 rounded-full bg-honey px-3 py-1 text-xs font-bold text-forest-dark shadow-md ring-2 ring-white">{programado ? "Entrega sábado" : etiquetaPreparacion(p.variants)}</span>
        ) : (
          <span className="absolute bottom-2 left-2 rounded-full bg-forest px-3 py-1 text-xs font-semibold text-beige">Disponible</span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <Link href={href}>
          <h3 className="font-serif text-lg font-bold text-forest transition group-hover:text-honey-dark">{p.name}</h3>
        </Link>
        <p className="mt-1 flex flex-wrap items-baseline gap-x-1 text-sm text-coffee/70">
          {multi ? "Desde " : v0.label + " · "}
          <span className="text-xl font-bold text-forest">{fmt(minPrice(p))}</span>
        </p>
        <div className="mt-auto pt-3">
          {agotado ? (
            programado ? (
              <Link href={href} className="btn-outline w-full px-4">
                Consultar disponibilidad
              </Link>
            ) : (
              <span className="block rounded-full bg-beige py-3 text-center text-sm font-semibold text-coffee/60">No disponible</span>
            )
          ) : (encargo || programado) ? (
            <Link href={href} className="btn-primary w-full px-4">
              {programado ? "Pedir para el sábado" : "Encargar"}
            </Link>
          ) : multi ? (
            <Link href={href} className="btn-outline w-full px-4">Ver opciones</Link>
          ) : (
            <AddToCartButton item={{ id: v0.id, name: p.name, label: v0.label, price: v0.price, image: p.image || null }} />
          )}
        </div>
      </div>
    </div>
  );
}
