import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirAdmin } from "../../../../../lib/guard";
import { getSql } from "../../../../../lib/db";
import SeccionEditor from "../../../../../components/admin/SeccionEditor";
import SeccionVisible from "../../../../../components/admin/SeccionVisible";
import EditarSeccion from "../../../../../components/admin/EditarSeccion";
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
  const prods = await sql`select id, name, status, image_url from products where category_id = ${cid}::int and status <> 'archived' order by sort_order, id`;
  const cand = await sql`select p.id, p.name, p.image_url, c.name as seccion from products p left join categories c on c.id = p.category_id where p.status <> 'archived' and p.category_id is distinct from ${cid}::int order by (p.category_id is null) desc, c.sort_order, p.name`;
  const productos = prods.map((p) => ({ id: p.id, name: p.name, image: p.image_url || null, publicado: p.status === "published" }));
  const candidatos = cand.map((p) => ({ id: p.id, name: p.name, image: p.image_url || null, seccion: p.seccion || "sin sección", sinSeccion: !p.seccion }));
  const s = filas[0];
  return (
    <div className="space-y-4">
      <Link href="/admin/productos/secciones" className="inline-flex min-h-[44px] items-center text-sm text-coffee">&larr; Secciones</Link>
      <PageHeader title={s.name} subtitle={s.description || "Sin descripción. Toca el lápiz para agregarla."}>
        <EditarSeccion id={s.id} name={s.name} description={s.description || ""} sortOrder={s.sort_order} />
      </PageHeader>
      <SeccionVisible id={s.id} visible={s.visible} />
      <SeccionEditor seccion={s} productos={productos} otras={otras} candidatos={candidatos} solo={otras.length === 0} />
    </div>
  );
}
