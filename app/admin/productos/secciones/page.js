import Link from "next/link";
import { exigirAdmin } from "../../../../lib/guard";
import { getSql } from "../../../../lib/db";
import SeccionesLista from "../../../../components/admin/SeccionesLista";
import NuevaSeccion from "../../../../components/admin/NuevaSeccion";
import { PageHeader } from "../../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Secciones | Admin" };

export default async function Secciones() {
  await exigirAdmin();
  const sql = getSql();
  const f = await sql`select c.id, c.name, c.description, c.visible, (select count(*)::int from products p where p.category_id = c.id) as productos from categories c order by c.sort_order, c.id`;
  return (
    <div className="space-y-4">
      <Link href="/admin/productos" className="text-sm text-coffee">&larr; Productos</Link>
      <PageHeader title="Secciones" subtitle="Toca una sección para editarla. Con las flechas la ordenas en el inicio.">
        <NuevaSeccion />
      </PageHeader>
      <SeccionesLista secciones={f} />
    </div>
  );
}
