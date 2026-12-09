import Link from "next/link";
import { exigirAdmin } from "../../../../lib/guard";
import ProductoForm2 from "../../../../components/admin/ProductoForm2";
import { getCategories } from "../../../../lib/catalog";
import { getSql } from "../../../../lib/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "Nuevo producto | Admin" };

export default async function NuevoProducto() {
  await exigirAdmin();
  const categories = await getCategories();
  const sql = getSql();
  const marcas = (await sql`select id, name from brands order by name`).map((m) => ({ id: String(m.id), name: m.name }));
  return (
    <div className="space-y-4">
      <Link href="/admin/productos" className="text-sm text-coffee">&larr; Productos</Link>
      <h1 className="font-serif text-2xl text-forest">Nuevo producto</h1>
      <ProductoForm2 categories={categories} marcas={marcas} />
    </div>
  );
}
