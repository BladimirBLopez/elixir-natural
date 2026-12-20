import Link from "next/link";
import { Snowflake, Star, MapPin } from "lucide-react";
import { fmt, minPrice } from "../lib/catalog";
import AddToCartButton from "./AddToCartButton";
import { fichaProducto } from "../lib/producto-info.mjs";
import { disponibilidadVariante, etiquetaPreparacion } from "../lib/comercial.mjs";

export default function ProductCard({ p, ocultarDestacado = false }) {
  const multi = p.variants.length > 1;
  const opciones = p.variants.map(disponibilidadVariante);
  const agotado = opciones.every((x) => x.max === 0);
  const programado = p.saleMode === "scheduled";
  const info = fichaProducto(p);
  const finSemana = programado && info.entrega === "Sábado y domingo";
  const encargo = !agotado && opciones.every(
    (x) => x.tipo === "encargo"
  );
  const v0 = p.variants[0];
  const href = `/producto/${p.slug}`;

  // Estado de disponibilidad
  let estadoColor = "bg-emerald-500";
  let estadoTexto = "Disponible";
  if (agotado) {
    estadoColor = "bg-coffee/40";
    estadoTexto = programado ? "Por confirmar" : "Agotado";
  } else if (programado) {
    estadoColor = "bg-amber-500";
    estadoTexto = finSemana ? "Fines de semana" : "Sábados";
  } else if (encargo) {
    estadoColor = "bg-blue-500";
    estadoTexto = "A pedido";
  }

  return (
    <div className="card-producto group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-beige-dark/60 bg-white">
      <Link href={href} className="relative block overflow-hidden">
        <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-gradient-to-b from-beige/80 to-beige-dark/20">
          {p.image ? (
            <img src={p.image} alt={p.name} loading="lazy" className={"h-full w-full object-contain p-4 transition duration-500 group-hover:scale-105 " + (agotado ? "opacity-50 grayscale-[30%]" : "")} />
          ) : (
            <span className="font-serif text-5xl text-honey-dark/30">{p.name[0]}</span>
          )}
        </div>
        {/* Badges superiores */}
        <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
          {p.featured && !ocultarDestacado ? (
            <span className="badge-glass flex items-center gap-1 rounded-full bg-honey/90 px-2.5 py-1 text-[10px] font-bold text-forest-dark shadow-sm sm:text-xs"><Star size={11} /> Destacado</span>
          ) : null}
          {p.coldChain ? (
            <span className="badge-glass flex items-center gap-1 rounded-full bg-forest/85 px-2.5 py-1 text-[10px] font-semibold text-beige shadow-sm sm:text-xs"><Snowflake size={11} /> Frío</span>
          ) : null}
        </div>
      </Link>
      <div className="flex min-w-0 flex-1 flex-col p-3.5 sm:p-4">
        {/* Estado de disponibilidad */}
        <div className="mb-2 flex items-center gap-1.5">
          <span className={"inline-block h-1.5 w-1.5 rounded-full " + estadoColor} />
          <span className="text-[10px] font-semibold uppercase tracking-wider text-coffee/50 sm:text-[11px]">{estadoTexto}</span>
        </div>

        <Link href={href}>
          <h3 className="overflow-hidden font-serif text-[15px] font-bold leading-snug text-forest transition group-hover:text-honey-dark [display:-webkit-box] [-webkit-line-clamp:2] [-webkit-box-orient:vertical] sm:text-base">{p.name}</h3>
        </Link>

        {p.brandOrigin ? (
          <p className="mt-1 flex items-center gap-1 text-[10px] text-coffee/50 sm:text-[11px]"><MapPin size={10} className="shrink-0" />{p.brandOrigin}</p>
        ) : null}

        <div className="mt-auto pt-3">
          <p className="flex items-baseline gap-1 text-xs text-coffee/60">
            {multi ? "Desde " : ""}
            <span className="text-lg font-bold tracking-tight text-forest sm:text-xl">{fmt(minPrice(p))}</span>
            {!multi && <span className="text-[10px] text-coffee/40">/ {v0.label}</span>}
          </p>

          <div className="mt-3">
            {agotado ? (
              programado ? (
                <Link href={href} className="btn-outline min-h-[42px] w-full px-3 text-xs sm:text-sm">
                  Consultar
                </Link>
              ) : (
                <span className="block min-h-[42px] rounded-full bg-beige/80 px-2 py-3 text-center text-xs font-medium text-coffee/40 sm:text-sm">No disponible</span>
              )
            ) : (encargo || programado) ? (
              <Link href={href} className="btn-primary min-h-[42px] w-full px-3 text-xs sm:text-sm">
                {programado ? (finSemana ? "Pedir para el fin de semana" : "Pedir para sábado") : "Encargar"}
              </Link>
            ) : multi ? (
              <Link href={href} className="btn-outline min-h-[42px] w-full px-3 text-xs sm:text-sm">Ver opciones</Link>
            ) : (
              <AddToCartButton item={{ id: v0.id, name: p.name, label: v0.label, price: v0.price, image: p.image || null }} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
