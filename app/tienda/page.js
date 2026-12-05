import Link from "next/link";
import ProductCard from "../../components/ProductCard";
import { getCategories, getProducts } from "../../lib/catalog";

export const metadata = { title: "Tienda | Elixir Natural" };

export default async function Tienda({ searchParams }) {
  const sp = await searchParams;
  const cat = sp?.categoria || "";
  const [cats, products] = await Promise.all([
    getCategories(),
    getProducts({ category: cat || undefined }),
  ]);
  const pill = "rounded-full border px-4 py-2 text-sm font-medium transition ";
  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-serif text-3xl font-bold text-forest">Tienda</h1>
      <div className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-2">
        <Link href="/tienda" className={pill + (!cat ? "border-forest bg-forest text-beige" : "border-beige-dark bg-white text-coffee")}>Todos</Link>
        {cats.map((c) => (
          <Link key={c.id} href={`/tienda?categoria=${c.slug}`} className={pill + "shrink-0 " + (cat === c.slug ? "border-forest bg-forest text-beige" : "border-beige-dark bg-white text-coffee")}>
            {c.name}
          </Link>
        ))}
      </div>
      {products.length === 0 ? (
        <p className="mt-10 text-coffee/70">No hay productos en esta categoría.</p>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => <ProductCard key={p.id} p={p} />)}
        </div>
      )}
    </section>
  );
}
