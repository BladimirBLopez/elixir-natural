import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, MessageCircle, Snowflake, Star, Truck } from "lucide-react";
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
      availability: v.stock > 0 ? "https://schema.org/InStock" : v.porPedido ? "https://schema.org/BackOrder" : "https://schema.org/OutOfStock",
    })),
  };
  const desde = Math.min(...p.variants.map((v) => Number(v.price)));
  const plazo = p.leadHoursMax && p.leadHoursMax > p.leadHours ? p.leadHours + "–" + p.leadHoursMax : String(p.leadHours || 24);
  const etiquetaVenta = p.saleMode === "scheduled" ? "Entrega programada · sábado" : p.saleMode === "make_to_order" ? "Por pedido · " + plazo + " horas" : p.saleMode === "hybrid" ? "Disponible o por pedido" : null;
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
        <div className="mt-4 grid gap-8 md:grid-cols-2">
          <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-3xl border border-beige-dark bg-beige shadow-lg">
            {p.image ? (
              <GaleriaProducto nombre={p.name} principal={p.image} extras={p.images || []} />
            ) : (
              <span className="font-serif text-8xl text-honey-dark/60">{p.name[0]}</span>
            )}
            <div className="absolute left-3 top-3 flex flex-col items-start gap-1">
              {p.featured ? (
                <span className="flex items-center gap-1 rounded-full bg-honey px-3 py-1 text-xs font-semibold text-forest-dark"><Star size={12} /> Destacado</span>
              ) : null}
              {p.coldChain ? (
                <span className="flex items-center gap-1 rounded-full bg-forest px-3 py-1 text-xs text-beige"><Snowflake size={12} /> Refrigerado</span>
              ) : null}
            </div>
          </div>
          <div>
            <div className="flex items-start justify-between gap-3">
              <h1 className="titulo-pagina text-forest">{p.name}</h1>
              <CompartirProducto nombre={p.name} precio={desde} url={base + "/producto/" + p.slug} />
            </div>
            {etiquetaVenta ? <p className="mt-2 inline-block rounded-full bg-beige px-3 py-1 text-xs font-semibold text-forest">{etiquetaVenta}</p> : null}
            <ProductBuy name={p.name} image={p.image || null} variants={p.variants} />
            {p.description ? <p className="mt-3 whitespace-pre-line text-coffee/80">{p.description}</p> : null}
            <ul className="mt-5 grid gap-3 text-sm text-coffee/80">
              <li className="flex items-start gap-3 rounded-xl bg-beige p-3"><Truck size={18} className="mt-0.5 shrink-0 text-forest" /> Entrega a domicilio en Samaipata. También puedes recoger tu pedido.</li>
              {p.coldChain ? (
                <li className="flex items-start gap-3 rounded-xl bg-beige p-3"><Snowflake size={18} className="mt-0.5 shrink-0 text-forest" /> Producto refrigerado: se entrega en frío y se coordina por WhatsApp.</li>
              ) : null}
              <li className="flex items-start gap-3 rounded-xl bg-beige p-3"><MessageCircle size={18} className="mt-0.5 shrink-0 text-forest" /> La entrega y el pago se coordinan por WhatsApp.</li>
            </ul>
          </div>
        </div>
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
