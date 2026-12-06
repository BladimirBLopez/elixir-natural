import { usuarioActual } from "../../../lib/guard";
import { getAjustes } from "../../../lib/settings";
import ConfigForm from "../../../components/admin/ConfigForm";
import { PageHeader, Card } from "../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Configuracion | Admin" };

export default async function AdminConfiguracion() {
  const u = await usuarioActual();
  if (!u || u.role !== "admin") {
    return (
      <Card>
        <p className="text-sm text-coffee/70">Solo el administrador puede cambiar la configuracion.</p>
      </Card>
    );
  }
  const ajustes = await getAjustes();
  return (
    <div className="space-y-4">
      <PageHeader title="Configuracion de la tienda" subtitle="Lo que dejes vacio no se muestra en la tienda." />
      <ConfigForm inicial={ajustes} />
    </div>
  );
}
