import { usuarioActual } from "../../../lib/guard";
import { getAjustes } from "../../../lib/settings";
import ConfigForm from "../../../components/admin/ConfigForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Configuracion | Admin" };

export default async function AdminConfiguracion() {
  const u = await usuarioActual();
  if (!u || u.role !== "admin") {
    return <p className="p-4 text-sm text-coffee/70">Solo el administrador puede cambiar la configuracion.</p>;
  }
  const ajustes = await getAjustes();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-serif text-2xl font-bold text-forest">Configuracion de la tienda</h1>
        <p className="text-sm text-coffee/70">Lo que dejes vacio no se muestra en la tienda.</p>
      </div>
      <ConfigForm inicial={ajustes} />
    </div>
  );
}
