import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirAdmin } from "../../../../../lib/guard";
import { getSql } from "../../../../../lib/db";
import SeccionEditor from "../../../../../components/admin/SeccionEditor";
import { PageHeader } from "../../../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Editar sección | Admin" };

export default async function SeccionPage({ params }) {
  await exigirAdmin();
  const { id } = await params;
  const cid = Number(id);
  if (!Number.isInteger(cid) || cid <= 0) notFound();
  const sql = getSql();
  const filas = await sql`select id, name, description, sort_order from categories where id = ${cid}`;
  if (!filas[0]) notFound();
  const total = await sql`select count(*)::int as n from categories`;
  const prods = await sql`select id, name, status from products where category_id = ${cid} and status <> 'archived' order by sort_order, id`;
  const productos = prods.map((p) => ({ id: p.id, name: p.name, publicado: p.status === "published" }));
  return (
    <div className="space-y-4">
      <Link href="/admin/productos/secciones" className="text-sm text-coffee">&larr; Secciones</Link>
      <PageHeader title={filas[0].name} subtitle="Edita la sección y ordena sus productos." />
      <SeccionEditor seccion={filas[0]} productos={productos} solo={total[0].n === 1} />
    </div>
  );
}
