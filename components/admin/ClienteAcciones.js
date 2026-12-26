"use client";

import Link from "next/link";
import { toast } from "sonner";
import { eliminarClienteAccion } from "../../app/admin/clientes/actions";
import { claseBoton } from "./ui";

export default function ClienteAcciones({ cliente }) {
  async function eliminar() {
    if (!window.confirm("¿Eliminar este cliente? Solo se podrá si no tiene pedidos.")) return;
    const r = await eliminarClienteAccion({ id: cliente.id });
    if (!r?.ok) toast.error(r?.error || "No se pudo eliminar.");
    else toast.success("Cliente eliminado");
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Link href={`/admin/clientes/${cliente.id}/editar`} className={claseBoton("secundario")}>
        Editar
      </Link>
      <button type="button" onClick={eliminar} className={claseBoton("secundario")}>
        Eliminar
      </button>
    </div>
  );
}
