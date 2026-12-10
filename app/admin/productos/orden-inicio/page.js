import Link from "next/link";
import { exigirAdmin } from "../../../../lib/guard";
import { getSql } from "../../../../lib/db";
import OrdenInicio from "../../../../components/admin/OrdenInicio";
import { PageHeader } from "../../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Orden del inicio | Admin" };

export default async function OrdenInicioPage() {
  await exigirAdmin();
  const sql = getSql();
  const cats = await sql`select id, name from categories order by sort_order, id`;
  const prods = await sql`select id, name, status, category_id from products where status <> 'archived' order by sort_order, id`;
  const secciones = cats.map((c) => ({
    id: c.id,
    name: c.name,
    productos: prods.filter((p) => p.category_id === c.id).map((p) => ({ id: p.id, name: p.name, publicado: p.status === "published" })),
  }));
  return (
    <div className="space-y-4">
      <Link href="/admin/productos/secciones" className="text-sm text-coffee">&larr; Secciones</Link>
      <PageHeader title="Orden del inicio" subtitle="Usa las flechas para ordenar las secciones y sus productos." />
      <OrdenInicio secciones={secciones} />
    </div>
  );
}
