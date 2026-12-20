import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Snowflake, Star, Truck, Shield, Clock } from "lucide-react";
import ProductBuy from "../../../components/ProductBuy";
import ProductCard from "../../../components/ProductCard";
import GaleriaProducto from "../../../components/GaleriaProducto";
import CompartirProducto from "../../../components/CompartirProducto";
import FichaProducto from "../../../components/FichaProducto";
import ScrollReveal from "../../../components/ScrollReveal";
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

      {/* Breadcrumb */}
      <div className="border-b border-beige-dark/50 bg-beige/50">
        <nav className="mx-auto flex max-w-5xl items-center gap-1.5 px-4 py-3 text-sm text-coffee/60">
          <Link href="/" className="transition hover:text-forest">Inicio</Link>
          <span>›</span>
          <Link href="/tienda" className="transition hover:text-forest">Tienda</Link>
          <span>›</span>
          <span className="truncate font-medium text-forest">{p.name}</span>
        </nav>
      </div>

      {/* Producto principal */}
      <section className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
        <div className="grid gap-6 md:grid-cols-2 md:gap-10 lg:gap-14">
          {/* Galería */}
          <div className="relative">
            <GaleriaProducto nombre={p.name} principal={p.image || null} extras={p.images || []}>
              {p.featured ? (
                <span className="flex items-center gap-1 rounded-full bg-honey px-3 py-1 text-xs font-semibold text-forest-dark"><Star size={12} /> Destacado</span>
              ) : null}
            </GaleriaProducto>
          </div>

          {/* Info */}
          <div className="flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <h1 className="font-serif text-2xl font-bold leading-tight text-forest sm:text-3xl">{p.name}</h1>
              <CompartirProducto nombre={p.name} precio={desde} url={base + "/producto/" + p.slug} />
            </div>

            {/* Compra */}
            <ProductBuy name={p.name} image={p.image || null} variants={p.variants} />

            {/* Ficha del producto */}
            <FichaProducto saleMode={p.saleMode} brandOrigin={p.brandOrigin} categorySlug={p.categorySlug} leadHours={p.leadHours} leadHoursMax={p.leadHoursMax} semanal={p.semanal} />

            {/* Garantías */}
            <div className={(p.coldChain ? "grid-cols-3" : "grid-cols-2") + " mt-5 grid gap-2 border-t border-beige-dark/50 pt-5"}>
              <div className="flex flex-col items-center gap-1 text-center">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-forest/[0.07] text-forest"><Shield size={15} /></span>
                <span className="text-[10px] font-medium text-coffee/60 sm:text-[11px]">100% natural</span>
              </div>
              {p.coldChain && <div className="flex flex-col items-center gap-1 text-center">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-forest/[0.07] text-forest"><Snowflake size={15} /></span>
                <span className="text-[10px] font-medium text-coffee/60 sm:text-[11px]">Cadena de frío</span>
              </div>}
              <div className="flex flex-col items-center gap-1 text-center">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-forest/[0.07] text-forest"><Truck size={15} /></span>
                <span className="text-[10px] font-medium text-coffee/60 sm:text-[11px]">Delivery</span>
              </div>
            </div>
          </div>
        </div>

        {/* Descripción */}
        {p.description ? (
          <div className="mt-10 border-t border-beige-dark/50 pt-8">
            <h2 className="font-serif text-xl font-bold text-forest">Sobre este producto</h2>
            <p className="mt-3 max-w-2xl whitespace-pre-line text-sm leading-relaxed text-coffee/75 sm:text-base">{p.description}</p>
          </div>
        ) : null}
      </section>

      {/* Relacionados */}
      {relacionados.length > 0 ? (
        <section className="bg-beige/50">
          <div className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
            <ScrollReveal>
              <h2 className="font-serif text-2xl font-bold text-forest">También te puede gustar</h2>
            </ScrollReveal>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
              {relacionados.map((r, i) => (
                <ScrollReveal key={r.id} delay={Math.min(i + 1, 3)}>
                  <ProductCard p={r} />
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
