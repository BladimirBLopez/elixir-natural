import Link from "next/link";
import { Snowflake, Star, MapPin } from "lucide-react";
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
    <div className="group flex h-full min-w-0 flex-col overflow-hidden rounded-[1.35rem] border border-beige-dark/80 bg-white shadow-[0_4px_18px_rgba(31,61,43,0.06)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_14px_32px_rgba(31,61,43,0.13)]">
      <Link href={href} className="relative block overflow-hidden">
        <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-[#f8f6f0]">
          {p.image ? (
            <img src={p.image} alt={p.name} loading="lazy" className={"h-full w-full object-contain p-3 sm:p-4 transition duration-500 group-hover:scale-[1.04] " + (agotado ? "opacity-60" : "")} />
          ) : (
            <span className="font-serif text-6xl text-honey-dark/60">{p.name[0]}</span>
          )}
        </div>
        <div className="absolute left-2 top-2 flex flex-col items-start gap-1.5">
          {p.featured && !ocultarDestacado ? (
            <span className="flex items-center gap-1 rounded-full bg-honey px-2.5 py-1 text-[10px] font-bold tracking-wide text-forest-dark shadow-sm sm:text-xs"><Star size={12} /> Destacado</span>
          ) : null}
          {p.coldChain ? (
            <span className="flex items-center gap-1 rounded-full bg-forest px-2.5 py-1 text-[10px] font-semibold text-beige shadow-sm sm:text-xs"><Snowflake size={12} /> Refrigerado</span>
          ) : null}
        </div>
        {agotado ? (
          <span className="absolute bottom-2 left-2 rounded-full bg-coffee px-3 py-1.5 text-[10px] font-semibold text-beige shadow-md sm:text-xs">{programado ? "Calendario por confirmar" : "Agotado"}</span>
        ) : (encargo || programado) ? (
          <span className="absolute bottom-2 left-2 rounded-full bg-honey px-3 py-1.5 text-[10px] font-bold text-forest-dark shadow-md ring-2 ring-white sm:text-xs">{programado ? "Entrega sábado" : etiquetaPreparacion(p.variants)}</span>
        ) : (
          <span className="absolute bottom-2 left-2 rounded-full bg-forest px-3 py-1.5 text-[10px] font-semibold text-beige shadow-md sm:text-xs">Disponible</span>
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col p-3.5 sm:p-4">
        <Link href={href}>
          <h3 className="min-h-[2.8rem] overflow-hidden font-serif text-[15px] font-bold leading-snug text-forest transition group-hover:text-honey-dark [display:-webkit-box] [-webkit-line-clamp:2] [-webkit-box-orient:vertical] sm:text-lg">{p.name}</h3>
        </Link>
        {p.brandOrigin ? (
          <p className="mt-1 flex items-center gap-1 text-[11px] text-coffee/60 sm:text-xs"><MapPin size={12} className="shrink-0" />{p.brandOrigin}</p>
        ) : null}
        <p className="mt-2 flex min-h-[2.4rem] flex-wrap items-baseline gap-x-1 text-xs leading-snug text-coffee/70 sm:text-sm">
          {multi ? "Desde " : v0.label + " · "}
          <span className="text-lg font-bold tracking-tight text-forest sm:text-xl">{fmt(minPrice(p))}</span>
        </p>
        <div className="mt-auto pt-3">
          {agotado ? (
            programado ? (
              <Link href={href} className="btn-outline min-h-[44px] w-full px-3 text-xs sm:text-sm">
                Consultar disponibilidad
              </Link>
            ) : (
              <span className="block min-h-[44px] rounded-full bg-beige px-2 py-3 text-center text-xs font-semibold text-coffee/60 sm:text-sm">No disponible</span>
            )
          ) : (encargo || programado) ? (
            <Link href={href} className="btn-primary min-h-[44px] w-full px-3 text-xs shadow-sm sm:text-sm">
              {programado ? "Pedir para el sábado" : "Encargar"}
            </Link>
          ) : multi ? (
            <Link href={href} className="btn-outline min-h-[44px] w-full px-3 text-xs sm:text-sm">Ver opciones</Link>
          ) : (
            <AddToCartButton item={{ id: v0.id, name: p.name, label: v0.label, price: v0.price, image: p.image || null }} />
          )}
        </div>
      </div>
    </div>
  );
}
