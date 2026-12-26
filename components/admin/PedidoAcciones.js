"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { marcarEnviadoAccion, cancelarPedidoAccion, confirmarPedidoAccion, marcarListoAccion, entregarAccion, adelantarPanAccion, quitarFaltanteAccion } from "../../app/admin/pedidos/actions";
import { registrarPagoAccion, rechazarComprobanteAccion, reembolsarPagoAccion } from "../../app/admin/pedidos/pago-actions";
import { partesPedido, dia } from "../../lib/pedido-flujo.mjs";
import { claseBoton } from "./ui";

const campo = "min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3 text-base focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 md:text-sm";
const bs = (n) => "Bs " + Number(n).toFixed(2).replace(/\.00$/, "");

// Muestra solo lo que toca hacer ahora con este pedido
export default function PedidoAcciones({ pedido: p, tarea, esAdmin }) {
  const router = useRouter();
  const [pend, start] = useTransition();
  const [metodo, setMetodo] = useState("transferencia");
  const [motivo, setMotivo] = useState("");
  const code = p.id;

  function correr(accion, datos, listo, pregunta) {
    if (pregunta && !window.confirm(pregunta)) return;
    start(async () => {
      let r;
      try { r = await accion(datos); } catch (e) { r = { error: "No hay conexión. Revisa el pedido antes de repetir." }; }
      if (r?.error) toast.error(r.error); else toast.success(typeof listo === "function" ? listo(r) : listo);
      router.refresh();
    });
  }
  const Btn = ({ v = "principal", children, ...r }) => <button type="button" disabled={pend} className={claseBoton(v, "w-full")} {...r}>{children}</button>;

  const activo = ["confirmado", "preparando", "enviado"].includes(p.estado);
  const partes = partesPedido(p.items, p.enPartes);
  const porPartes = partes.length > 1 || partes.some((x) => x.directo);
  const adelantable = p.items.find((i) => i.adelantable)?.adelantable;
  const anulable = ["pendiente", "confirmado", "preparando"].includes(p.estado);
  const pagado = p.pago === "verificado";
  const pedidoAfuera = p.items.some((i) => i.pedido);
  const seCobra = !pagado && p.alRecoger;
  const fia = !pagado && p.pagoDespues;

  const cobro = (
    <>
      <select aria-label="Cómo te pagó" value={metodo} onChange={(e) => setMetodo(e.target.value)} className={campo}>
        <option value="transferencia">Transferencia o QR</option>
        <option value="efectivo">Efectivo</option>
      </select>
      <Btn onClick={() => correr(registrarPagoAccion, { code, metodo, ref: "" }, "Pago registrado")}>Ya me pagó {bs(p.total)}</Btn>
    </>
  );

  return (
    <div className="space-y-3">
      {tarea === "revisar_pago" && p.comprobante && (
        <>
          {p.comprobante.hay && (
            <a href={"/admin/pedidos/comprobante/" + p.comprobante.id} target="_blank" rel="noopener noreferrer">
              <img src={"/admin/pedidos/comprobante/" + p.comprobante.id} alt="Comprobante del cliente" className="mx-auto max-h-96 rounded-xl border border-beige-dark" />
            </a>
          )}
          {p.comprobante.repetido && <p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">Ojo: este mismo comprobante ya se usó en otro pedido.</p>}
          <p className="text-center text-sm text-coffee">Debe haber llegado a tu banco <strong>{bs(p.total)}</strong></p>
          {esAdmin ? (
            <div className="grid grid-cols-2 gap-2">
              <Btn onClick={() => correr(registrarPagoAccion, { code, metodo: "transferencia", ref: "" }, "Pago confirmado")}>Sí llegó</Btn>
              <Btn v="peligroSuave" onClick={() => correr(rechazarComprobanteAccion, { code }, "Guardado. El cliente lo ve en su pedido")}>No coincide</Btn>
            </div>
          ) : <p className="text-sm text-coffee/70">El administrador debe revisar el pago.</p>}
        </>
      )}

      {tarea === "confirmar" && <Btn onClick={() => correr(confirmarPedidoAccion, { code }, "Pedido confirmado")}>Confirmar pedido</Btn>}

      {tarea === "cobrar" && esAdmin && (
        <>
          {p.pagaHasta && <p className="text-sm text-coffee/70">Se anula solo el {p.pagaHasta} si no paga.</p>}
          {cobro}
        </>
      )}
      {["cobrar", "debe"].includes(tarea) && !esAdmin && <p className="text-sm text-coffee/70">El administrador debe registrar el pago.</p>}
      {tarea === "debe" && esAdmin && cobro}

      {adelantable && esAdmin && activo && (
        <div className="rounded-xl bg-beige p-3 text-sm text-coffee">
          <p>Pidió después del cierre: su pan es para el {dia(adelantable)}.</p>
          <Btn v="secundario" onClick={() => correr(adelantarPanAccion, { code }, "Pasó a este sábado")}>Calei tiene extra para este sábado</Btn>
        </div>
      )}

      {activo && partes.map((parte) => {
        const quedan = parte.items.filter((i) => !i.entregado);
        const faltan = quedan.filter((i) => i.falta);
        const ids = (l) => l.map((i) => i.itemId);
        if (!quedan.length) return <p key={parte.clave} className="rounded-xl bg-green-50 p-3 text-sm font-semibold text-green-800">Entregado: {parte.items.map((i) => i.producto).join(", ")}</p>;
        return (
          <div key={parte.clave} className={porPartes ? "space-y-2 rounded-xl border border-beige-dark p-3" : "space-y-2"}>
            {porPartes && <p className="text-sm font-bold text-forest">{parte.directo ? "Lo entrega " + parte.quien : "Lo entregas tú"}: {quedan.map((i) => i.producto).join(", ")}</p>}
            {parte.directo
              ? <Btn onClick={() => correr(entregarAccion, { code, ids: ids(quedan) }, "Entrega registrada")}>{parte.quien} ya lo entregó</Btn>
              : faltan.length > 0
                ? <Btn v="secundario" onClick={() => correr(marcarListoAccion, { ids: ids(faltan) }, "Marcado como listo")}>Ya está listo: {faltan.map((i) => i.cantidad + " " + i.producto).join(", ")}</Btn>
                : !porPartes && p.entrega !== "Recojo" && ["confirmado", "preparando"].includes(p.estado)
                  ? <Btn onClick={() => correr(marcarEnviadoAccion, { code }, "En camino")}>Marcar en camino</Btn>
                  : <Btn onClick={() => correr(entregarAccion, { code, ids: ids(quedan), cobrar: seCobra }, (r) => r.termino ? "Pedido terminado" : "Entrega registrada")}>{seCobra ? "Cobré " + bs(p.total) + " y entregué" : fia ? "Entregado, paga después" : "Marcar entregado"}</Btn>}
          </div>
        );
      })}

      {fia && activo && esAdmin && tarea !== "revisar_pago" && (
        <details className="rounded-xl border border-beige-dark bg-white p-3">
          <summary className="cursor-pointer text-sm font-semibold text-coffee">Ya me pagó</summary>
          <div className="mt-3 space-y-3">{cobro}</div>
        </details>
      )}

      {esAdmin && (anulable || (pagado && p.estado === "entregado")) && (
        <details className="rounded-xl border border-beige-dark bg-white p-3">
          <summary className="cursor-pointer text-sm font-semibold text-coffee">Hubo un problema</summary>
          <div className="mt-3 space-y-3">
            {activo && p.items.length > 1 && p.items.filter((i) => i.quitable).map((i) => (
              <Btn key={i.itemId} v="peligroSuave" onClick={() => correr(quitarFaltanteAccion, { code, id: i.itemId }, (r) => r.monto > 0 ? "Devuélvele " + bs(r.monto) + " al cliente" : "Producto quitado", "¿Quitar " + i.producto + " del pedido?" + (pagado ? " Debes devolverle " + bs(i.precio * i.cantidad) + "." : ""))}>
                No va a llegar: {i.producto}
              </Btn>
            ))}
            {pagado && pedidoAfuera && <p className="text-sm text-honey-dark">Ya lo pediste al proveedor. Si el cliente se arrepiente, la regla es no devolver.</p>}
            <input aria-label="Motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Motivo" maxLength={200} className={campo} />
            <Btn v="peligro" onClick={() => motivo.trim().length < 3 ? toast.error("Escribe el motivo") : correr(anulable ? cancelarPedidoAccion : reembolsarPagoAccion, { code, motivo }, pagado ? "Devuélvele " + bs(p.total) + " al cliente" : "Pedido anulado")}>
              {!anulable ? "Devolver " + bs(p.total) : pagado ? "Devolver " + bs(p.total) + " y anular" : "Anular pedido"}
            </Btn>
          </div>
        </details>
      )}
    </div>
  );
}
