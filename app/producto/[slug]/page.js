import { notFound } from "next/navigation";
import Link from "next/link";
import ProductBuy from "../../../components/ProductBuy";
import { getProduct } from "../../../lib/catalog";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = await getProduct(slug);
  return { title: p ? `${p.name} | Elixir Natural` : "Producto | Elixir Natural", description: p?.description };
}

export default async function Producto({ params }) {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) notFound();
  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <Link href="/tienda" className="text-sm text-coffee/70 hover:text-honey-dark">← Volver a la tienda</Link>
      <div className="mt-4 grid gap-8 md:grid-cols-2">
        <div className="flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-beige">
          {p.image ? (
            <img src={p.image} alt={p.name} className="h-full w-full object-cover" />
          ) : (
            <span className="font-serif text-8xl text-honey-dark/60">{p.name[0]}</span>
          )}
        </div>
        <div>
          <h1 className="font-serif text-3xl font-bold text-forest">{p.name}</h1>
          <p className="mt-3 text-coffee/80">{p.description}</p>
          {p.coldChain ? (
            <p className="mt-3 rounded-xl bg-forest/10 p-3 text-sm text-forest">Producto refrigerado: se entrega en frío y se coordina por WhatsApp.</p>
          ) : null}
          <ProductBuy name={p.name} variants={p.variants} />
        </div>
      </div>
    </section>
  );
}
