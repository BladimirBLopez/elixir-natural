import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirAdmin } from "../../../../../lib/guard";
import { getSql } from "../../../../../lib/db";
import SeccionEditor from "../../../../../components/admin/SeccionEditor";
import SeccionVisible from "../../../../../components/admin/SeccionVisible";
import { PageHeader } from "../../../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Editar sección | Admin" };

export default async function SeccionPage({ params }) {
  await exigirAdmin();
  const { id } = await params;
  const cid = Number(id);
  if (!Number.isInteger(cid) || cid <= 0) notFound();
  const sql = getSql();
  const filas = await sql`select id, name, description, sort_order, visible from categories where id = ${cid}::int`;
  if (!filas[0]) notFound();
  const otras = await sql`select id, name from categories where id <> ${cid}::int order by sort_order, id`;
  const prods = await sql`select id, name, status from products where category_id = ${cid}::int and status <> 'archived' order by sort_order, id`;
  const cand = await sql`select p.id, p.name, c.name as seccion from products p left join categories c on c.id = p.category_id where p.status <> 'archived' and p.category_id is distinct from ${cid}::int order by c.sort_order nulls last, p.name`;
  const productos = prods.map((p) => ({ id: p.id, name: p.name, publicado: p.status === "published" }));
  const candidatos = cand.map((p) => ({ id: p.id, name: p.name, seccion: p.seccion || "sin sección" }));
  return (
    <div className="space-y-4">
      <Link href="/admin/productos/secciones" className="text-sm text-coffee">&larr; Secciones</Link>
      <PageHeader title={filas[0].name} subtitle="Edita la sección y gestiona sus productos." />
      <SeccionVisible id={filas[0].id} visible={filas[0].visible} />
      <SeccionEditor seccion={filas[0]} productos={productos} otras={otras} candidatos={candidatos} solo={otras.length === 0} />
    </div>
  );
}
