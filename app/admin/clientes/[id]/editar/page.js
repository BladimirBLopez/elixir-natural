import { notFound } from "next/navigation";
import { exigirAdmin } from "../../../../../lib/guard";
import { getSql } from "../../../../../lib/db";
import EditarClienteForm from "../../../../../components/admin/EditarClienteForm";
import { PageHeader } from "../../../../../components/admin/ui";

export const dynamic = "force-dynamic";

export default async function EditarClientePage({ params }) {
  await exigirAdmin();
  const { id } = await params;
  const sql = getSql();
  const [c] = await sql`
    select id, name, phone, address, puede_pagar_despues
    from customers where id = ${Number(id)} limit 1
  `;
  if (!c) notFound();

  return (
    <div className="space-y-4">
      <PageHeader title="Editar cliente" subtitle="Actualiza datos y permiso de pago." />
      <EditarClienteForm cliente={{
        id: c.id,
        nombre: c.name,
        telefono: c.phone,
        direccion: c.address || "",
        puedePagarDespues: c.puede_pagar_despues === true,
      }} />
    </div>
  );
}
