import { exigirAdmin } from "../../../../lib/guard";
import { getSql } from "../../../../lib/db";
import Marcas from "../../../../components/admin/Marcas";
import { PageHeader, Boton } from "../../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Marcas | Admin" };

export default async function PaginaMarcas() {
  await exigirAdmin();
  const sql = getSql();
  const marcas = await sql`select id, name, origin, commission_pct::float8 as pct, whatsapp, semanal, entrega_directa as directa from brands order by name`;
  const productos = await sql`select p.id, p.name, p.brand_id as marca, coalesce(c.name, 'Sin sección') as seccion from products p left join categories c on c.id = p.category_id where p.status <> 'archived' order by p.name`;
  return (
    <div className="space-y-4">
      <PageHeader title="Proveedores" subtitle="Sus productos, su WhatsApp y tu porcentaje.">
        <Boton href="/admin/productos" variante="secundario">Volver</Boton>
      </PageHeader>
      <Marcas marcas={marcas} productos={productos} />
    </div>
  );
}
