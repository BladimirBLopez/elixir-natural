import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirAdmin } from "../../../../lib/guard";
import { cargarProductoAdmin } from "../../../../lib/services/productos-admin";
import { getCategories } from "../../../../lib/catalog";
import ProductoForm2 from "../../../../components/admin/ProductoForm2";
import FotosProducto from "../../../../components/admin/FotosProducto";
import EliminarProducto from "../../../../components/admin/EliminarProducto";

export const dynamic = "force-dynamic";
export const metadata = { title: "Editar producto | Admin" };

export default async function EditarProducto({ params }) {
  await exigirAdmin();
  const { id } = await params;
  const n = Number(id);
  if (!Number.isInteger(n) || n < 1) notFound();
  const producto = await cargarProductoAdmin(n);
  if (!producto) notFound();
  const categories = await getCategories();
  return (
    <div className="space-y-4">
      <Link href="/admin/productos" className="text-sm text-coffee">&larr; Productos</Link>
      <div className="flex items-start justify-between gap-3">
        <h1 className="font-serif text-2xl text-forest">{producto.name}</h1>
        <EliminarProducto id={producto.id} nombre={producto.name} />
      </div>
      <p className="text-xs text-coffee/70">Cambiar el precio no toca pedidos ya hechos.</p>
      <ProductoForm2
        producto={producto}
        categories={categories}
        fotoSlot={<FotosProducto id={producto.id} url={producto.image_url || ""} nombre={producto.name} />}
      />
    </div>
  );
}
