"use client";
import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { quitarPresentacionAccion } from "../../app/admin/productos/presentacion-actions";

export default function QuitarPresentacion({ productoId, id, nombre }) {
  const [ocupado, iniciar] = useTransition();
  function quitar() {
    if (!window.confirm(`¿Quitar "${nombre}"? Los cambios sin guardar se pierden.`)) return;
    iniciar(async () => {
      const r = await quitarPresentacionAccion({ productoId, id });
      if (r.error) {
        toast.error(r.error);
        return;
      }
      window.alert(r.resultado === "eliminada" ? "Presentación eliminada" : "Tiene historial: quedó oculta");
      window.location.reload();
    });
  }
  return (
    <button type="button" aria-label="Quitar presentación" onClick={quitar} disabled={ocupado} className="flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50">
      <Trash2 size={16} /> Quitar
    </button>
  );
}
