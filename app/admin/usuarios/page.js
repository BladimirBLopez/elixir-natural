import UsuariosPanel from "../../../components/admin/UsuariosPanel";
import { getSql } from "../../../lib/db";
import { exigirAdmin } from "../../../lib/guard";

export const dynamic = "force-dynamic";

export default async function UsuariosPage() {
  const yo = await exigirAdmin();
  const sql = getSql();
  const filas = await sql`select id, email, name, role, active, must_change_password, to_char(created_at, 'YYYY-MM-DD') as creado from users where role in ('admin','staff') order by id`;
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="font-serif text-2xl text-forest">Usuarios</h1>
      <p className="text-sm text-coffee">Personal que puede entrar al admin. Solo el administrador ve esta pantalla.</p>
      <UsuariosPanel usuarios={filas} yoId={yo.id} />
    </div>
  );
}
