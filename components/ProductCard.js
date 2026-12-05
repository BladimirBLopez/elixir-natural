import Link from "next/link";
import { fmt, minPrice } from "../lib/catalog";

export default function ProductCard({ p }) {
  const multi = p.variants.length > 1;
  return (
    <Link href={`/producto/${p.slug}`} className="group block overflow-hidden rounded-2xl border border-beige-dark bg-white transition hover:shadow-lg">
      <div className="flex aspect-square items-center justify-center bg-beige">
        {p.image ? (
          <img src={p.image} alt={p.name} loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <span className="font-serif text-6xl text-honey-dark/60">{p.name[0]}</span>
        )}
      </div>
      <div className="p-4">
        <h3 className="font-serif text-lg font-bold text-forest group-hover:text-honey-dark">{p.name}</h3>
        <p className="mt-1 text-sm text-coffee/70">{multi ? "Desde " : ""}<span className="font-semibold text-coffee">{fmt(minPrice(p))}</span></p>
        {p.coldChain ? <span className="mt-2 inline-block rounded-full bg-forest/10 px-2 py-0.5 text-xs text-forest">Refrigerado</span> : null}
      </div>
    </Link>
  );
}
