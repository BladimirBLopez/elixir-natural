import Link from "next/link";
import { getProducts, getCategories, fmt } from "../../../lib/catalog";

export const metadata = { title: "Productos | Admin" };

export default async function AdminProductos() {
  const products = await getProducts();
  const cats = await getCategories();
  const catName = (slug) => (cats.find((c) => c.slug === slug) || {}).name || slug;

  return (
    <div className="space-y-4">
      <p className="inline-block rounded bg-honey/20 px-3 py-1 text-xs font-semibold text-coffee">
        NO FUNCIONAL: datos PROVISIONALES, el estado es DEMO
      </p>
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl text-forest">Productos</h1>
        <Link href="/admin/productos/nuevo" className="rounded-lg bg-forest px-3 py-2 text-sm text-cream">
          + Nuevo
        </Link>
      </div>
      <ul className="space-y-3">
        {products.map((p) => (
          <li key={p.id} className="rounded-xl bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-forest">{p.name}</p>
                <p className="text-xs text-coffee">{catName(p.categorySlug)}{p.coldChain ? " · Cadena de frio" : ""}</p>
              </div>
              <span className="rounded bg-green-100 px-2 py-0.5 text-xs text-green-800">Activo (DEMO)</span>
            </div>
            <ul className="mt-2 space-y-1 text-sm text-coffee">
              {p.variants.map((v) => (
                <li key={v.id} className="flex justify-between">
                  <span>{v.label} <span className="text-xs opacity-60">{v.sku}</span></span>
                  <span className="font-semibold">{fmt(v.price)}</span>
                </li>
              ))}
            </ul>
            <Link href={"/admin/productos/" + p.id} className="mt-3 inline-block text-sm text-honey-dark">
              Editar
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
