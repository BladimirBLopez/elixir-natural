import Link from "next/link";
import { exigirAdmin } from "../../../../lib/guard";
import { getSql } from "../../../../lib/db";
import SeccionesPanel from "../../../../components/admin/SeccionesPanel";
import { PageHeader } from "../../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Secciones | Admin" };

export default async function Secciones() {
  await exigirAdmin();
  const sql = getSql();
  const f = await sql`select c.id, c.name, c.image_url, c.description, c.sort_order, (select count(*)::int from products p where p.category_id = c.id) as productos from categories c order by c.sort_order, c.id`;
  return (
    <div className="space-y-4">
      <Link href="/admin/productos" className="text-sm text-coffee">&larr; Productos</Link>
      <PageHeader title="Secciones" subtitle="Los grupos en que se ordena tu tienda." />
      <Link href="/admin/productos/orden-inicio" className="inline-flex min-h-[44px] items-center rounded-lg bg-forest px-4 text-sm font-medium text-cream">Ordenar el inicio (secciones y productos)</Link>
      <SeccionesPanel secciones={f} />
    </div>
  );
}
