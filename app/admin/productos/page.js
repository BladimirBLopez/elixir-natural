import { Plus, Package } from "lucide-react";
import { exigirAdmin } from "../../../lib/guard";
import { getSql } from "../../../lib/db";
import { listarProductosAdmin } from "../../../lib/services/productos-admin";
import ProductoFila from "../../../components/admin/ProductoFila";
import { PageHeader, EmptyState, Boton } from "../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Productos | Admin" };

export default async function AdminProductos({ searchParams }) {
  await exigirAdmin();
  const productos = await listarProductosAdmin();
  const grupo = Number((await searchParams)?.grupo) || 0;
  const sql = getSql();
  const marcas = await sql`select id, name from brands order by name`;
  const filas = await sql`select id, brand_id from products`;
  const marcaDe = Object.fromEntries(filas.map((f) => [f.id, f.brand_id]));
  return (
    <div className="space-y-4">
      <PageHeader title="Productos" subtitle="Prende o apaga cada producto y ordenalo con las flechas.">
        <Boton href="/admin/productos/secciones" variante="secundario">Secciones</Boton>
        <Boton href="/admin/productos/marcas" variante="secundario">Proveedores</Boton>
        <Boton href="/admin/productos/nuevo">
          <Plus size={18} />
          Nuevo producto
        </Boton>
      </PageHeader>
      <div className="flex flex-wrap gap-2">
        {[{ id: 0, name: "Todos" }, ...marcas].map((m) => (
          <Boton key={m.id} href={m.id ? "/admin/productos?grupo=" + m.id : "/admin/productos"} variante={grupo === m.id ? undefined : "secundario"}>{m.name}</Boton>
        ))}
      </div>
      {productos.length === 0 && (
        <EmptyState
          icono={Package}
          title="Sin productos"
          text="Crea el primero para que aparezca en la tienda."
          accion={<Boton href="/admin/productos/nuevo"><Plus size={18} />Crear producto</Boton>}
        />
      )}
      {productos.map((p, i) => (grupo && marcaDe[p.id] !== grupo ? null :
        <ProductoFila key={p.id} p={p} primero={i === 0} ultimo={i === productos.length - 1} />
      ))}
    </div>
  );
}
