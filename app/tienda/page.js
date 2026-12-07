import Link from "next/link";
import { Search, X } from "lucide-react";
import ProductCard from "../../components/ProductCard";
import { getCategories, getProducts, minPrice } from "../../lib/catalog";
import { ogImagen } from "../../lib/og";
import { TIENDA_TITULO, TIENDA_DESC, TIENDA_CORTA } from "../../lib/textos-tienda";

export async function generateMetadata({ searchParams }) {
  const sp = await searchParams;
  const slug = String(Array.isArray(sp?.categoria) ? sp.categoria[0] : sp?.categoria || "");
  const filtrado = Boolean(sp?.q || sp?.orden);
  const cats = slug ? await getCategories() : [];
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

export default async function Tienda({ searchParams }) {
  const sp = await searchParams;
  const cat = sp?.categoria || "";
  const q = String(Array.isArray(sp?.q) ? sp.q[0] : sp?.q || "").trim().slice(0, 60);
  const ordenPedido = String(Array.isArray(sp?.orden) ? sp.orden[0] : sp?.orden || "");
  const orden = ORDENES.some((o) => o.v === ordenPedido) ? ordenPedido : "";

  const [cats, todos] = await Promise.all([
    getCategories(),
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
  const pill = "shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition ";
  const on = "border-forest bg-forest text-beige";
  const off = "border-beige-dark bg-white text-coffee hover:border-honey";

  return (
    <>
      <section className="bg-gradient-to-br from-forest-dark via-forest to-forest-light text-beige">
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-honey">Elixir Natural</p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-white md:text-4xl">Tienda</h1>
          <p className="mt-2 text-sm text-beige-dark">{TIENDA_CORTA}</p>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 pb-8">
        <div className="-mt-8 rounded-2xl border border-beige-dark bg-white p-4 shadow-lg">
        <form action="/tienda" method="get" className="flex flex-col gap-3 sm:flex-row">
          {cat ? <input type="hidden" name="categoria" value={cat} /> : null}
          <div className="relative flex-1">
            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-coffee/50" />
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Buscar productos"
              className="w-full rounded-full border border-beige-dark bg-white py-3 pl-11 pr-4 text-sm text-coffee outline-none transition focus:border-honey"
            />
          </div>
          <select
            name="orden"
            defaultValue={orden}
            aria-label="Ordenar"
            className="rounded-full border border-beige-dark bg-white px-4 py-3 text-sm text-coffee outline-none transition focus:border-honey"
          >
            {ORDENES.map((o) => <option key={o.v} value={o.v}>{o.t}</option>)}
          </select>
          <button type="submit" className="btn-primary">Buscar</button>
        </form>

        <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1">
          <Link href={href("")} className={pill + (!cat ? on : off)}>Todos</Link>
          {cats.map((c) => (
            <Link key={c.id} href={href(c.slug)} className={pill + (cat === c.slug ? on : off)}>
              {c.name}
            </Link>
          ))}
        </div>

        </div>

        <p className="mt-5 text-sm font-medium text-coffee">
          {products.length} {products.length === 1 ? "producto" : "productos"}
          {q ? <> para “{q}”</> : null}
        </p>

        {products.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-beige-dark bg-white p-10 text-center">
            <p className="font-serif text-xl font-bold text-forest">No encontramos productos</p>
            <p className="mt-2 text-sm text-coffee/70">Prueba con otra palabra o mira todo el catálogo.</p>
            <Link href="/tienda" className="btn-outline mt-5"><X size={16} /> Limpiar filtros</Link>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => <ProductCard key={p.id} p={p} />)}
          </div>
        )}
      </section>
    </>
  );
}
