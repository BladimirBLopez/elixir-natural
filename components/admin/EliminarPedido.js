"use client";
import { useCallback, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { eliminarPedidoAccion } from "../../app/admin/pedidos/eliminar-actions";
import Modal from "./Modal";
import { Boton } from "./ui";

// conDinero: hay un cobro registrado. entregado: algo ya salio de la tienda
export default function EliminarPedido({ code, cliente, total, conDinero, entregado, anulado }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [devolver, setDevolver] = useState(true);
  const [texto, setTexto] = useState("");
  const [ocupado, iniciar] = useTransition();
  const cerrar = useCallback(() => { setAbierto(false); setTexto(""); }, []);
  const listo = !conDinero || texto.trim().toUpperCase() === "ELIMINAR";

  function eliminar() {
    iniciar(async () => {
      let r;
      try { r = await eliminarPedidoAccion({ code, conDinero, devolver }); } catch (e) { r = { error: "No hay conexión. Revisa la lista antes de repetir." }; }
      if (r?.error) return void toast.error(r.error);
      toast.success("Pedido eliminado");
      router.replace("/admin/pedidos");
    });
  }

  return (
    <>
      <button type="button" onClick={() => setAbierto(true)} className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-red-700 hover:bg-red-50">
        <Trash2 size={16} /> Eliminar pedido
      </button>
      <Modal abierto={abierto} onCerrar={cerrar} titulo={"Eliminar " + code}
        pie={<div className="grid grid-cols-2 gap-2"><Boton variante="secundario" onClick={cerrar}>Volver</Boton><Boton variante="peligro" disabled={!listo || ocupado} onClick={eliminar}>{ocupado ? "Eliminando..." : "Eliminar"}</Boton></div>}>
        <div className="space-y-4 text-sm text-coffee">
          <p>Vas a borrar para siempre el pedido de <strong>{cliente}</strong> por <strong>{total}</strong>.</p>
          {conDinero && <p className="rounded-xl bg-red-50 p-3 font-semibold text-red-800">Su cobro también se borra de Mis cuentas. Si fue una venta real y devolviste el dinero, usa mejor «Hubo un problema».</p>}
          {!entregado && !anulado && <p>Los productos apartados vuelven al stock.</p>}
          {entregado && !anulado && (
            <label className="flex min-h-[48px] items-center gap-3 rounded-xl border border-beige-dark p-3">
              <input type="checkbox" checked={devolver} onChange={(e) => setDevolver(e.target.checked)} className="h-5 w-5 shrink-0 accent-forest" />
              <span>Devolver los productos entregados al stock. Desmárcalo si ya no los tienes.</span>
            </label>
          )}
          {conDinero && (
            <label className="block font-semibold">Escribe ELIMINAR para confirmar
              <input value={texto} onChange={(e) => setTexto(e.target.value)} autoComplete="off" className="mt-1 min-h-[48px] w-full rounded-xl border-2 border-beige-dark px-3 text-base font-medium focus:border-forest focus:outline-none" />
            </label>
          )}
        </div>
      </Modal>
    </>
  );
}
