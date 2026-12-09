import Link from "next/link";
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
  const grupo = Number((await searchParams)?.grupo) || 0;
  const sql = getSql();
  const [productos, marcas, filas] = await Promise.all([
    listarProductosAdmin(),
    sql`select id, name from brands order by name`,
    sql`select id, brand_id from products`,
  ]);
  const marcaDe = Object.fromEntries(filas.map((f) => [f.id, f.brand_id]));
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
  const chips = [
    { id: 0, name: "Todos", n: productos.length },
    ...marcas.map((m) => ({ id: m.id, name: m.name, n: conteo[m.id] || 0 })),
    ...(sinProveedor ? [{ id: -1, name: "Sin proveedor", n: sinProveedor }] : []),
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Productos" subtitle="Prende o apaga cada producto. Para ordenar con las flechas, usa 'Todos'.">
        <Boton href="/admin/productos/secciones" variante="secundario">Secciones</Boton>
        <Boton href="/admin/productos/marcas" variante="secundario">Proveedores</Boton>
        <Boton href="/admin/productos/nuevo">
          <Plus size={18} />
          Nuevo producto
        </Boton>
      </PageHeader>
      <div className="overflow-x-auto">
        <div className="flex w-max gap-2 pb-1">
          {chips.map((c) => {
            const activo = grupo === c.id;
            return (
              <Link
                key={c.id}
                href={c.id ? "/admin/productos?grupo=" + c.id : "/admin/productos"}
                aria-current={activo ? "page" : undefined}
                className={"flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm font-semibold " + (activo ? "border-forest bg-forest text-white" : "border-beige-dark bg-white text-coffee")}
              >
                {c.name}
                <span className={"rounded-full px-2 text-xs " + (activo ? "bg-white/20" : "bg-beige-dark/40")}>{c.n}</span>
              </Link>
            );
          })}
        </div>
      </div>
      <p className="text-sm text-coffee/60">
        {visibles.length} {visibles.length === 1 ? "producto" : "productos"}
      </p>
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
          title="Sin productos aquí"
          text="Este proveedor todavía no tiene productos."
          accion={<Boton href="/admin/productos" variante="secundario">Ver todos</Boton>}
        />
      )}
      {visibles.map((p, i) => (
        <ProductoFila key={p.id} p={p} primero={i === 0} ultimo={i === visibles.length - 1} ordenar={grupo === 0} />
      ))}
    </div>
  );
}
