import CambiarClaveForm from "../../../components/admin/CambiarClaveForm";
import { usuarioActual } from "../../../lib/guard";

export const dynamic = "force-dynamic";

export default async function CuentaPage() {
  const u = await usuarioActual();
  return (
    <div className="mx-auto max-w-sm space-y-4">
      <h1 className="font-serif text-2xl text-forest">Mi cuenta</h1>
      <div className="rounded border border-beige bg-white p-4 text-sm text-coffee">
        <p><span className="font-bold">Nombre:</span> {u.name}</p>
        <p><span className="font-bold">Correo:</span> {u.email}</p>
        <p><span className="font-bold">Rol:</span> {u.role === "admin" ? "Administrador" : "Personal"}</p>
      </div>
      <h2 className="font-serif text-lg text-forest">Cambiar mi clave</h2>
      <CambiarClaveForm esTemporal={false} />
    </div>
  );
}
