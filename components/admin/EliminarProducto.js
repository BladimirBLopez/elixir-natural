"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { eliminarProductoAccion } from "../../app/admin/productos/eliminar-actions";

export default function EliminarProducto({ id, nombre }) {
  const router = useRouter();
  const [ocupado, iniciar] = useTransition();
  function eliminar() {
    if (!window.confirm(`¿Eliminar "${nombre}"? Si tiene historial, se archiva.`)) return;
    iniciar(async () => {
      const r = await eliminarProductoAccion({ id });
      if (r.error) {
        toast.error(r.error);
        return;
      }
      toast.success(r.resultado === "eliminado" ? "Producto eliminado" : "Producto archivado (tiene historial)");
      router.replace("/admin/productos");
    });
  }
  return (
    <button type="button" onClick={eliminar} disabled={ocupado} className="flex shrink-0 items-center gap-1 rounded-lg bg-red-600 px-3 py-2 text-sm text-white disabled:opacity-50">
      <Trash2 size={16} /> {ocupado ? "Eliminando..." : "Eliminar"}
    </button>
  );
}
