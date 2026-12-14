import { usuarioActual } from "../../../lib/guard";
import CambiarClaveForm from "../../../components/admin/CambiarClaveForm";
import { PageHeader, Card } from "../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mi cuenta | Admin" };

export default async function CuentaPage() {
  const u = await usuarioActual();
  return (
    <div className="space-y-4">
      <PageHeader title="Mi cuenta" />
      <Card>
        <div className="space-y-2 text-sm text-coffee">
          <div className="flex justify-between">
            <span className="text-coffee/70">Nombre</span>
            <span className="font-semibold text-forest">{u.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-coffee/70">Correo</span>
            <span className="font-semibold text-forest">{u.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-coffee/70">Rol</span>
            <span className="font-semibold text-forest">{u.role === "admin" ? "Administrador" : "Personal"}</span>
          </div>
        </div>
      </Card>
      <Card>
        <p className="mb-3 text-sm font-semibold text-forest">Cambiar mi clave</p>
        <CambiarClaveForm esTemporal={false} />
      </Card>
    </div>
  );
}
