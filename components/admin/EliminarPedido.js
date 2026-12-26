"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { eliminarPedidoAccion } from "../../app/admin/pedidos/eliminar-actions";

export default function EliminarPedido({ code, cliente, pendiente, pagoDespues }) {
  const router = useRouter();
  const [ocupado, iniciar] = useTransition();
  function eliminar() {
    const aviso = pendiente || pagoDespues ? "Se anula y se borra para siempre." : "Se borra para siempre.";
    if (!window.confirm(`¿Eliminar el pedido ${code} de ${cliente}?\n\n${aviso}`)) return;
    iniciar(async () => {
      let r;
      try { r = await eliminarPedidoAccion({ code }); } catch (e) { r = { error: "No hay conexión. Revisa la lista antes de repetir." }; }
      if (r?.error) toast.error(r.error); else toast.success("Pedido eliminado");
      router.refresh();
    });
  }
  return (
    <button type="button" onClick={eliminar} disabled={ocupado} aria-label={"Eliminar pedido " + code} title="Eliminar pedido"
      className="absolute bottom-2 right-2 flex h-11 w-11 items-center justify-center rounded-xl text-red-600 transition-colors hover:bg-red-50 active:bg-red-100 disabled:opacity-40">
      <Trash2 size={18} className={ocupado ? "animate-pulse" : ""} />
    </button>
  );
}
