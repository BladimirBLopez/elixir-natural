import Link from "next/link";
import ProductCard from "../components/ProductCard";
import { getCategories, getFeatured } from "../lib/catalog";

export default async function Home() {
  const [cats, featured] = await Promise.all([getCategories(), getFeatured()]);
  return (
    <>
      <section className="bg-forest text-beige">
        <div className="mx-auto max-w-6xl px-4 py-16 md:py-24">
          <p className="text-sm font-semibold uppercase tracking-widest text-honey">Productos naturales</p>
          <h1 className="mt-3 max-w-2xl font-serif text-4xl font-bold leading-tight md:text-6xl">
            Lo mejor de la naturaleza, en tu mesa
          </h1>
          <p className="mt-4 max-w-xl text-beige-dark">Kéfir, miel, propóleo, café y crema de miel. Hechos con cuidado y entregados con confianza.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/tienda" className="rounded-full bg-honey px-6 py-3 font-semibold text-forest-dark transition hover:bg-honey-light">Ver tienda</Link>
            <Link href="/contacto" className="rounded-full border border-beige-dark/50 px-6 py-3 font-semibold transition hover:bg-forest-light">Contacto</Link>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="font-serif text-2xl font-bold text-forest">Categorías</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {cats.map((c) => (
            <Link key={c.id} href={`/tienda?categoria=${c.slug}`} className="rounded-2xl border border-beige-dark bg-beige p-6 font-serif text-lg font-bold text-coffee transition hover:border-honey">
              {c.name}
            </Link>
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 pb-4">
        <h2 className="font-serif text-2xl font-bold text-forest">Destacados</h2>
        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3">
          {featured.map((p) => <ProductCard key={p.id} p={p} />)}
        </div>
      </section>
    </>
  );
}
