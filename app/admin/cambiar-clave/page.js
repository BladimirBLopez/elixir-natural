import CambiarClaveForm from "../../../components/admin/CambiarClaveForm";
import { salirAccion } from "./actions";

export default function CambiarClavePage() {
  return (
    <div className="mx-auto max-w-sm space-y-4 py-8">
      <h1 className="font-serif text-2xl text-forest">Cambia tu clave</h1>
      <p className="text-sm text-coffee">
        Estas entrando con una clave temporal. Antes de seguir, elige una clave nueva solo tuya.
      </p>
      <CambiarClaveForm />
      <form action={salirAccion}>
        <button type="submit" className="w-full rounded border border-beige px-4 py-2 text-sm text-coffee">
          Salir
        </button>
      </form>
    </div>
  );
}
