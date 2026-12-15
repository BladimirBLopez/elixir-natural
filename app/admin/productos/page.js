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
  const [productos, marcas, filas, cats] = await Promise.all([
    listarProductosAdmin(),
    sql`select id, name from brands order by name`,
    sql`select id, brand_id, category_id from products`,
    sql`select id, name from categories order by sort_order, id`,
  ]);
  const marcaDe = Object.fromEntries(filas.map((f) => [f.id, f.brand_id]));
  const catDe = Object.fromEntries(filas.map((f) => [f.id, f.category_id]));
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

  // Agrupar por seccion (mismo orden que en la tienda)
  const idsCat = new Set(cats.map((c) => c.id));
  const grupos = [];
  for (const c of cats) {
    const items = visibles.filter((p) => catDe[p.id] === c.id);
    if (items.length) grupos.push({ key: "c" + c.id, nombre: c.name, items });
  }
  const sinSeccion = visibles.filter((p) => !idsCat.has(catDe[p.id]));
  if (sinSeccion.length) grupos.push({ key: "sin", nombre: "Sin sección", items: sinSeccion });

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
          Las flechas cambian el orden dentro de cada sección. Toca el título de una sección para cerrarla o abrirla.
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
      {grupos.map((g) => (
        <details key={g.key} open>
          <summary className="flex cursor-pointer items-center justify-between rounded-xl bg-beige px-3 py-2 text-sm font-semibold text-coffee">
            <span>{g.nombre}</span>
            <span className="text-xs font-normal text-coffee/70">{g.items.length}</span>
          </summary>
          <div className="mt-3 space-y-4">
            {g.items.map((p, i) => (
              <ProductoFila
                key={p.id}
                p={p}
                primero={i === 0}
                ultimo={i === g.items.length - 1}
                ordenar={grupo === 0}
                proveedor={nombreMarca[marcaDe[p.id]] || ""}
              />
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}
