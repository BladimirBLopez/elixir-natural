import UsuariosPanel from "../../../components/admin/UsuariosPanel";
import { getSql } from "../../../lib/db";
import { exigirAdmin } from "../../../lib/guard";
import { PageHeader } from "../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Usuarios | Admin" };

export default async function UsuariosPage() {
  const yo = await exigirAdmin();
  const sql = getSql();
  const filas = await sql`select id, email, name, role, active, must_change_password, to_char(created_at, 'YYYY-MM-DD') as creado from users where role in ('admin','staff') order by id`;
  return (
    <div className="space-y-4">
      <PageHeader title="Usuarios" subtitle="Personal que puede entrar al admin" />
      <UsuariosPanel usuarios={filas} yoId={yo.id} />
    </div>
  );
}
