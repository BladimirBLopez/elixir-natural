import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Snowflake, Star, Truck } from "lucide-react";
import ProductBuy from "../../../components/ProductBuy";
import ProductCard from "../../../components/ProductCard";
import GaleriaProducto from "../../../components/GaleriaProducto";
import CompartirProducto from "../../../components/CompartirProducto";
import { getProduct, getProducts } from "../../../lib/catalog";
import { ogImagen } from "../../../lib/og";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = await getProduct(slug);
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://elixirnatural.shop";
  const img = p && p.image ? (String(p.image).startsWith("http") ? p.image : base + p.image) : null;
  const portada = img ? null : await ogImagen();
  return {
    title: p ? `${p.name} | Elixir Natural` : "Producto | Elixir Natural",
    description: p?.description,
    alternates: p ? { canonical: "/producto/" + p.slug } : undefined,
    openGraph: p ? { title: p.name, description: p.description || undefined, url: "/producto/" + p.slug, images: img ? [img] : portada ? [portada] : undefined } : undefined,
  };
}

export default async function Producto({ params }) {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) notFound();
  const todos = await getProducts();
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://elixirnatural.shop";
  const img = p.image ? (String(p.image).startsWith("http") ? p.image : base + p.image) : undefined;
  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.description || undefined,
    image: img ? [img] : undefined,
    brand: { "@type": "Brand", name: "Elixir Natural" },
    offers: p.variants.map((v) => ({
      "@type": "Offer",
      name: v.label,
      price: Number(v.price),
      priceCurrency: "BOB",
      url: base + "/producto/" + p.slug,
      availability: v.stock > 0 ? "https://schema.org/InStock" : v.saleMode !== "stock" ? "https://schema.org/BackOrder" : "https://schema.org/OutOfStock",
    })),
  };
  const desde = Math.min(...p.variants.map((v) => Number(v.price)));
  const relacionados = todos
    .filter((x) => x.slug !== p.slug)
    .sort((a, b) => (b.categorySlug === p.categorySlug ? 1 : 0) - (a.categorySlug === p.categorySlug ? 1 : 0))
    .slice(0, 4);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <section className="mx-auto max-w-5xl px-4 py-8">
        <nav className="flex flex-wrap items-center gap-1 text-sm text-coffee/70">
          <Link href="/tienda" className="inline-flex items-center gap-1 transition hover:text-honey-dark"><ArrowLeft size={16} /> Tienda</Link>
          <span>›</span>
          <span className="font-medium text-forest">{p.name}</span>
        </nav>
        <div className="mt-4 grid gap-6 md:grid-cols-2 md:gap-10">
          <GaleriaProducto nombre={p.name} principal={p.image || null} extras={p.images || []}>
            {p.featured ? (
              <span className="flex items-center gap-1 rounded-full bg-honey px-3 py-1 text-xs font-semibold text-forest-dark"><Star size={12} /> Destacado</span>
            ) : null}
          </GaleriaProducto>
          <div>
            <div className="flex items-start justify-between gap-3">
              <h1 className="titulo-pagina text-forest">{p.name}</h1>
              <CompartirProducto nombre={p.name} precio={desde} url={base + "/producto/" + p.slug} />
            </div>
            <ProductBuy name={p.name} image={p.image || null} variants={p.variants} />
            <ul className="mt-5 space-y-2 text-sm text-coffee/80">
              <li className="flex items-start gap-3"><Truck size={18} className="mt-0.5 shrink-0 text-forest" /> Entrega a domicilio en Samaipata o recojo.</li>
              {p.coldChain ? (
                <li className="flex items-start gap-3"><Snowflake size={18} className="mt-0.5 shrink-0 text-forest" /> Producto refrigerado: se entrega en frío.</li>
              ) : null}
            </ul>
          </div>
        </div>
        {p.description ? (
          <div className="mt-8 rounded-2xl border border-beige-dark bg-white p-5">
            <h2 className="font-serif text-xl font-bold text-forest">Sobre este producto</h2>
            <p className="mt-2 whitespace-pre-line text-coffee/80">{p.description}</p>
          </div>
        ) : null}
      </section>
      {relacionados.length > 0 ? (
        <section className="mx-auto max-w-5xl px-4 pb-4 pt-6">
          <h2 className="font-serif text-2xl font-bold text-forest">También te puede gustar</h2>
          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
            {relacionados.map((r) => <ProductCard key={r.id} p={r} />)}
          </div>
        </section>
      ) : null}
    </>
  );
}
