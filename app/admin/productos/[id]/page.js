import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirAdmin } from "../../../../lib/guard";
import { cargarProductoAdmin } from "../../../../lib/services/productos-admin";
import ProductoEditar from "../../../../components/admin/ProductoEditar";

export const dynamic = "force-dynamic";
export const metadata = { title: "Editar producto | Admin" };

export default async function EditarProducto({ params }) {
  await exigirAdmin();
  const { id } = await params;
  const n = Number(id);
  if (!Number.isInteger(n) || n < 1) notFound();
  const producto = await cargarProductoAdmin(n);
  if (!producto) notFound();
  return (
    <div className="space-y-4">
      <Link href="/admin/productos" className="text-sm text-coffee">&larr; Productos</Link>
      <h1 className="font-serif text-2xl text-forest">Editar: {producto.name}</h1>
      <p className="text-xs text-coffee/70">Cambiar el precio no toca pedidos ya hechos. La direccion (slug) y la foto no se editan aqui todavia.</p>
      <ProductoEditar producto={producto} />
    </div>
  );
}
