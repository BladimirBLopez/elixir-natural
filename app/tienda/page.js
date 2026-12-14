import Link from "next/link";
import { Search, X, SlidersHorizontal } from "lucide-react";
import ProductCard from "../../components/ProductCard";
import ScrollReveal from "../../components/ScrollReveal";
import { getPublicCategories, getProducts, minPrice } from "../../lib/catalog";
import { ogImagen } from "../../lib/og";
import { TIENDA_TITULO, TIENDA_DESC, TIENDA_CORTA } from "../../lib/textos-tienda";

export async function generateMetadata({ searchParams }) {
  const sp = await searchParams;
  const slug = String(Array.isArray(sp?.categoria) ? sp.categoria[0] : sp?.categoria || "");
  const filtrado = Boolean(sp?.q || sp?.orden);
  const cats = slug ? await getPublicCategories() : [];
  const c = cats.find((x) => x.slug === slug);
  const title = c ? `${c.name} | Elixir Natural` : "Tienda | Elixir Natural";
  const description = c
    ? `${c.name} de Elixir Natural: productos naturales hechos con cuidado, en Bolivia. Mira los productos y haz tu pedido en línea.`
    : `Tienda de Elixir Natural: ${TIENDA_CORTA} En Bolivia. Mira el catálogo y haz tu pedido en línea.`;
  const img = await ogImagen();
  return {
    title,
    description,
    alternates: { canonical: c ? `/tienda?categoria=${c.slug}` : "/tienda" },
    openGraph: { title, description, ...(img ? { images: [img] } : {}) },
    ...(filtrado ? { robots: { index: false, follow: true } } : {}),
  };
}

const ORDENES = [
  { v: "", t: "Destacados" },
  { v: "precio-asc", t: "Precio: menor a mayor" },
  { v: "precio-desc", t: "Precio: mayor a menor" },
  { v: "nombre", t: "Nombre A-Z" },
];

const limpiar = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const ICONOS_CAT = {
  "postres": "🍮",
  "cafe": "☕",
  "panaderia-y-reposteria": "🍞",
  "plantas": "🌱",
  "lacteos": "🥛",
};

export default async function Tienda({ searchParams }) {
  const sp = await searchParams;
  const cat = sp?.categoria || "";
  const q = String(Array.isArray(sp?.q) ? sp.q[0] : sp?.q || "").trim().slice(0, 60);
  const ordenPedido = String(Array.isArray(sp?.orden) ? sp.orden[0] : sp?.orden || "");
  const orden = ORDENES.some((o) => o.v === ordenPedido) ? ordenPedido : "";

  const [cats, todos] = await Promise.all([
    getPublicCategories(),
    getProducts({ category: cat || undefined }),
  ]);

  let products = todos;
  if (q) {
    const n = limpiar(q);
    products = products.filter((p) => limpiar(p.name).includes(n) || limpiar(p.description).includes(n));
  }
  if (orden === "precio-asc") products = [...products].sort((a, b) => minPrice(a) - minPrice(b));
  if (orden === "precio-desc") products = [...products].sort((a, b) => minPrice(b) - minPrice(a));
  if (orden === "nombre") products = [...products].sort((a, b) => a.name.localeCompare(b.name, "es"));

  const href = (c) => {
    const p = new URLSearchParams();
    if (c) p.set("categoria", c);
    if (q) p.set("q", q);
    if (orden) p.set("orden", orden);
    const s = p.toString();
    return s ? `/tienda?${s}` : "/tienda";
  };

  const catActiva = cats.find((c) => c.slug === cat);

  return (
    <>
      <section className="bg-gradient-to-br from-forest-dark via-forest to-forest-light text-beige">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-honey">Catálogo</p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-white md:text-4xl">
            {catActiva ? catActiva.name : "Nuestra tienda"}
          </h1>
          <p className="mt-2 max-w-lg text-sm text-beige/80">{TIENDA_CORTA}</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-12">
        <div className="-mt-7 rounded-2xl border border-beige-dark/60 bg-white p-4 shadow-lg shadow-forest/5">
          <form action="/tienda" method="get" className="flex flex-col gap-3 sm:flex-row">
            {cat ? <input type="hidden" name="categoria" value={cat} /> : null}
            <div className="relative flex-1">
              <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-coffee/40" />
              <input
                type="search"
                name="q"
                defaultValue={q}
                placeholder="¿Qué buscas hoy?"
                className="w-full rounded-xl border border-beige-dark/60 bg-cream/50 py-3 pl-11 pr-4 text-sm text-coffee outline-none transition focus:border-honey focus:bg-white"
              />
            </div>
            <div className="flex gap-2">
              <select
                name="orden"
                defaultValue={orden}
                aria-label="Ordenar"
                className="flex-1 rounded-xl border border-beige-dark/60 bg-cream/50 px-4 py-3 text-sm text-coffee outline-none transition focus:border-honey sm:flex-none"
              >
                {ORDENES.map((o) => <option key={o.v} value={o.v}>{o.t}</option>)}
              </select>
              <button type="submit" className="btn-primary shrink-0">Buscar</button>
            </div>
          </form>
        </div>

        <div className="mt-5 flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          <Link
            href={href("")}
            className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border px-5 text-sm font-medium transition ${
              !cat
                ? "border-forest bg-forest text-beige shadow-sm"
                : "border-beige-dark bg-white text-coffee hover:border-forest/30 hover:bg-beige/50"
            }`}
          >
            Todos
          </Link>
          {cats.map((c) => (
            <Link
              key={c.id}
              href={href(c.slug)}
              className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border px-5 text-sm font-medium transition ${
                cat === c.slug
                  ? "border-forest bg-forest text-beige shadow-sm"
                  : "border-beige-dark bg-white text-coffee hover:border-forest/30 hover:bg-beige/50"
              }`}
            >
              <span className="text-base">{ICONOS_CAT[c.slug] || "📦"}</span>
              {c.name}
            </Link>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between">
          <p className="text-sm text-coffee/70">
            <span className="font-semibold text-forest">{products.length}</span>{" "}
            {products.length === 1 ? "producto" : "productos"}
            {q ? <> para &ldquo;{q}&rdquo;</> : null}
            {catActiva ? <> en <span className="font-medium text-forest">{catActiva.name}</span></> : null}
          </p>
          {(q || cat) ? (
            <Link href="/tienda" className="flex items-center gap-1 rounded-full border border-beige-dark bg-white px-3 py-1.5 text-xs font-medium text-coffee transition hover:bg-beige">
              <X size={14} /> Limpiar
            </Link>
          ) : null}
        </div>

        {products.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-beige-dark bg-beige/40 p-10 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white">
              <Search size={24} className="text-coffee/30" />
            </div>
            <p className="font-serif text-xl font-bold text-forest">No encontramos productos</p>
            <p className="mt-2 text-sm text-coffee/60">Probá con otra palabra o mirá todo el catálogo.</p>
            <Link href="/tienda" className="btn-outline mt-5 inline-flex items-center gap-2">
              <X size={16} /> Limpiar filtros
            </Link>
          </div>
        ) : (
          <ScrollReveal>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
              {products.map((p) => <ProductCard key={p.id} p={p} />)}
            </div>
          </ScrollReveal>
        )}
      </section>
    </>
  );
}
