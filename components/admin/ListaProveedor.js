"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { marcarListoAccion, marcarPedidoAccion } from "../../app/admin/pedidos/actions";
import { claseBoton } from "./ui";

export default function ListaProveedor({ g }) {
  const router = useRouter();
  const [pend, start] = useTransition();
  const num = String(g.whatsapp || "").replace(/\D/g, "");
  const wa = "https://wa.me/" + (num.length === 8 ? "591" + num : num) + "?text=" + encodeURIComponent(g.texto);

  const correr = (accion, ids, listo) => start(async () => {
    let r;
    try { r = await accion({ ids }); } catch (e) { r = { error: "No hay conexión. Intenta otra vez." }; }
    if (r?.error) toast.error(r.error); else if (listo) toast.success(listo);
    router.refresh();
  });

  return (
    <div className="no-imprimir mt-4 grid gap-2">
      {g.afuera && (
        <a href={wa} target="_blank" rel="noopener noreferrer" onClick={() => correr(marcarPedidoAccion, g.idsPedir)} className={claseBoton(g.faltaPedir ? "principal" : "secundario", "w-full")}>
          {g.faltaPedir ? "Enviar pedido por WhatsApp" : "Ya lo pediste. Enviar otra vez"}
        </a>
      )}
      {g.directo
        ? <p className="text-sm text-coffee/70">Cuando lo entreguen, márcalo dentro del pedido.</p>
        : (
          <button type="button" disabled={pend} className={claseBoton(g.afuera && g.faltaPedir ? "secundario" : "principal", "w-full")}
            onClick={() => window.confirm((g.afuera ? "¿Llegó todo lo de " + g.proveedor : "¿Ya está todo hecho") + "? Se marcará en " + g.codigos.length + (g.codigos.length === 1 ? " pedido." : " pedidos.")) && correr(marcarListoAccion, g.ids, "Listo")}>
            {pend ? "Guardando..." : g.afuera ? "Llegó todo" : "Ya está hecho"}
          </button>
        )}
    </div>
  );
}
