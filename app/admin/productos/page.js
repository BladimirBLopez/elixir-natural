import { Plus, Package } from "lucide-react";
import { exigirAdmin } from "../../../lib/guard";
import { getSql } from "../../../lib/db";
import { listarProductosAdmin } from "../../../lib/services/productos-admin";
import ProductoFila from "../../../components/admin/ProductoFila";
import FiltroProveedor from "../../../components/admin/FiltroProveedor";
import { PageHeader, EmptyState, Boton } from "../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Productos | Admin" };

export default async function AdminProductos({ searchParams }) {
  await exigirAdmin();
  const grupo = Number((await searchParams)?.grupo) || 0;
  const sql = getSql();
  const [productos, marcas, filas] = await Promise.all([
    listarProductosAdmin(),
    sql`select id, name from brands order by name`,
    sql`select id, brand_id from products`,
  ]);
  const marcaDe = Object.fromEntries(filas.map((f) => [f.id, f.brand_id]));
  const nombreMarca = Object.fromEntries(marcas.map((m) => [m.id, m.name]));
  const conteo = {};
  let sinProveedor = 0;
  for (const p of productos) {
    const b = marcaDe[p.id];
    if (b) conteo[b] = (conteo[b] || 0) + 1;
    else sinProveedor++;
  }
  const visibles =
    grupo === 0 ? productos
    : grupo === -1 ? productos.filter((p) => !marcaDe[p.id])
    : productos.filter((p) => marcaDe[p.id] === grupo);

  const activos = productos.filter((p) => p.status === "published").length;
  const ocultos = productos.length - activos;

  const chips = [
    { id: 0, name: "Todos", n: productos.length },
    ...marcas.map((m) => ({ id: m.id, name: m.name, n: conteo[m.id] || 0 })),
    ...(sinProveedor ? [{ id: -1, name: "Sin proveedor", n: sinProveedor }] : []),
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Productos" subtitle={activos + " activos" + (ocultos > 0 ? " · " + ocultos + " ocultos" : "")}>
        <Boton href="/admin/productos/secciones" variante="secundario">Secciones</Boton>
        <Boton href="/admin/productos/marcas" variante="secundario">Proveedores</Boton>
        <Boton href="/admin/productos/nuevo">
          <Plus size={18} />
          Nuevo
        </Boton>
      </PageHeader>

      <FiltroProveedor opciones={chips} actual={grupo} />

      {grupo === 0 && productos.length > 1 && (
        <p className="rounded-xl bg-beige p-3 text-xs text-coffee/70">
          Usa las flechas para cambiar el orden en que aparecen en la tienda.
        </p>
      )}

      {productos.length === 0 && (
        <EmptyState
          icono={Package}
          title="Sin productos"
          text="Crea el primero para que aparezca en la tienda."
          accion={<Boton href="/admin/productos/nuevo"><Plus size={18} />Crear producto</Boton>}
        />
      )}
      {productos.length > 0 && visibles.length === 0 && (
        <EmptyState
          icono={Package}
          title="Sin productos aqui"
          text="Este proveedor todavia no tiene productos."
          accion={<Boton href="/admin/productos" variante="secundario">Ver todos</Boton>}
        />
      )}
      {visibles.map((p, i) => (
        <ProductoFila key={p.id} p={p} primero={i === 0} ultimo={i === visibles.length - 1} ordenar={grupo === 0} proveedor={nombreMarca[marcaDe[p.id]] || ""} />
      ))}
    </div>
  );
}
