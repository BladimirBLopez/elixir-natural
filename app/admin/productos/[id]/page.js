import Link from "next/link";
import { notFound } from "next/navigation";
import ProductForm from "../../../../components/admin/ProductForm";
import { getProducts, getCategories } from "../../../../lib/catalog";

export const metadata = { title: "Editar producto | Admin" };

export default async function EditarProducto({ params }) {
  const { id } = await params;
  const products = await getProducts();
  const product = products.find((p) => String(p.id) === String(id));
  if (!product) notFound();
  const categories = await getCategories();
  return (
    <div className="space-y-4">
      <Link href="/admin/productos" className="text-sm text-coffee">&larr; Productos</Link>
      <p className="inline-block rounded bg-honey/20 px-3 py-1 text-xs font-semibold text-coffee">
        NO FUNCIONAL: valida pero no guarda
      </p>
      <h1 className="font-serif text-2xl text-forest">Editar: {product.name}</h1>
      <ProductForm product={product} categories={categories} />
    </div>
  );
}
