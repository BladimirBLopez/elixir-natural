import Link from "next/link";
import ProductForm from "../../../../components/admin/ProductForm";
import { getCategories } from "../../../../lib/catalog";

export const metadata = { title: "Nuevo producto | Admin" };

export default async function NuevoProducto() {
  const categories = await getCategories();
  return (
    <div className="space-y-4">
      <Link href="/admin/productos" className="text-sm text-coffee">&larr; Productos</Link>
      <p className="inline-block rounded bg-honey/20 px-3 py-1 text-xs font-semibold text-coffee">
        NO FUNCIONAL: valida pero no guarda
      </p>
      <h1 className="font-serif text-2xl text-forest">Nuevo producto</h1>
      <ProductForm categories={categories} />
    </div>
  );
}
