import { Plus, Package } from "lucide-react";
import { exigirAdmin } from "../../../lib/guard";
import { listarProductosAdmin } from "../../../lib/services/productos-admin";
import ProductoFila from "../../../components/admin/ProductoFila";
import { PageHeader, EmptyState, Boton } from "../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Productos | Admin" };

export default async function AdminProductos() {
  await exigirAdmin();
  const productos = await listarProductosAdmin();
  return (
    <div className="space-y-4">
      <PageHeader title="Productos" subtitle="Prende o apaga cada producto y ordenalo con las flechas.">
        <Boton href="/admin/productos/secciones" variante="secundario">Secciones</Boton>
        <Boton href="/admin/productos/marcas" variante="secundario">Marcas</Boton>
        <Boton href="/admin/productos/nuevo">
          <Plus size={18} />
          Nuevo producto
        </Boton>
      </PageHeader>
      {productos.length === 0 && (
        <EmptyState
          icono={Package}
          title="Sin productos"
          text="Crea el primero para que aparezca en la tienda."
          accion={<Boton href="/admin/productos/nuevo"><Plus size={18} />Crear producto</Boton>}
        />
      )}
      {productos.map((p, i) => (
        <ProductoFila key={p.id} p={p} primero={i === 0} ultimo={i === productos.length - 1} />
      ))}
    </div>
  );
}
