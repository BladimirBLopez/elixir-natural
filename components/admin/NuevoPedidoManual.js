"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { crearPedidoManualAccion } from "../../app/admin/pedidos/nuevo/actions";
import { cls } from "./form-ui";

const bs = (n) => "Bs " + Number(n).toFixed(2).replace(/\.00$/, "");

export default function NuevoPedidoManual({ clientes, productos }) {
  const router = useRouter();
  const [pendiente, startTransition] = useTransition();
  const [clienteId, setClienteId] = useState("");
  const [method, setMethod] = useState("recojo");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [cantidades, setCantidades] = useState({});
  const [confirmarPagado, setConfirmarPagado] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("efectivo");
  const [busqueda, setBusqueda] = useState("");

  const cliente = clientes.find((c) => String(c.id) === String(clienteId));
  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return productos.filter((p) => !q || (p.producto + " " + p.label + " " + p.seccion).toLowerCase().includes(q));
  }, [productos, busqueda]);
  const lineas = productos.filter((p) => (cantidades[p.id] || 0) > 0);
  const total = lineas.reduce((s, p) => s + p.price * cantidades[p.id], 0);

  function elegirCliente(id) {
    setClienteId(id);
    const elegido = clientes.find((c) => String(c.id) === String(id));
    setAddress(elegido?.direccion || "");
  }

  function enviar() {
    if (!cliente || lineas.length === 0) {
      toast.error("Selecciona un cliente y al menos un producto.");
      return;
    }
    startTransition(async () => {
      const r = await crearPedidoManualAccion({
        customerId: Number(clienteId),
        method,
        address: method === "entrega" ? address : "",
        notes,
        confirmarPagado,
        paymentMethod: confirmarPagado ? paymentMethod : undefined,
        items: lineas.map((p) => ({ id: p.id, qty: cantidades[p.id] })),
      });
      if (!r?.ok) {
        toast.error(r?.error || "No se pudo crear el pedido.");
        return;
      }
      toast.success("Pedido " + r.code + " creado");
      router.push("/admin/pedidos/" + r.code);
      router.refresh();
    });
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section className="space-y-4">
        <div className="rounded-2xl border border-beige-dark bg-white p-4">
          <label className="block text-sm font-medium text-forest">
            Cliente conocido
            <select value={clienteId} onChange={(e) => elegirCliente(e.target.value)} className={cls(false) + " mt-1"}>
              <option value="">Seleccionar cliente</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>{c.nombre} · {c.telefono}</option>
              ))}
            </select>
          </label>
          {cliente && <p className="mt-2 text-sm text-coffee/70">{cliente.telefono}{cliente.direccion ? " · " + cliente.direccion : ""}</p>}

          <div className="mt-4 grid grid-cols-2 gap-2">
            {[["recojo", "Lo recoge"], ["entrega", "Entrega"]].map(([value, label]) => (
              <button type="button" key={value} onClick={() => setMethod(value)} className={"min-h-[44px] rounded-xl border text-sm font-semibold " + (method === value ? "border-forest bg-forest text-white" : "border-beige-dark bg-white text-coffee")}>
                {label}
              </button>
            ))}
          </div>
          {method === "entrega" && (
            <label className="mt-4 block text-sm font-medium text-forest">
              Dirección
              <input value={address} onChange={(e) => setAddress(e.target.value)} className={cls(false) + " mt-1"} />
            </label>
          )}
          <label className="mt-4 block text-sm font-medium text-forest">
            Nota
            <input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} className={cls(false) + " mt-1"} />
          </label>
        </div>

        <div className="rounded-2xl border border-beige-dark bg-white p-4">
          <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar producto" className={cls(false)} />
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {visibles.map((p) => (
              <div key={p.id} className="flex items-center gap-3 rounded-xl border border-beige-dark p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-forest">{p.producto}</p>
                  <p className="text-xs text-coffee/70">{p.label} · {bs(p.price)}</p>
                </div>
                <input
                  aria-label={"Cantidad de " + p.producto}
                  type="number"
                  min="0"
                  max="50"
                  value={cantidades[p.id] || ""}
                  onChange={(e) => setCantidades((x) => ({ ...x, [p.id]: Math.max(0, Math.min(50, Number(e.target.value) || 0)) }))}
                  className="h-11 w-16 rounded-xl border border-beige-dark px-2 text-center"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      <aside className="h-fit rounded-2xl border border-beige-dark bg-white p-4 lg:sticky lg:top-4">
        <p className="text-sm font-medium text-forest">Resumen</p>
        <div className="mt-3 space-y-2">
          {lineas.map((p) => (
            <div key={p.id} className="flex justify-between gap-3 text-sm text-coffee">
              <span>{cantidades[p.id]} × {p.producto}</span>
              <span className="font-semibold">{bs(p.price * cantidades[p.id])}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-between border-t border-beige-dark pt-3 text-lg font-bold text-forest">
          <span>Total</span><span>{bs(total)}</span>
        </div>

        <label className="mt-4 flex items-start gap-3 text-sm text-coffee">
          <input type="checkbox" checked={confirmarPagado} onChange={(e) => setConfirmarPagado(e.target.checked)} className="mt-0.5 h-5 w-5 accent-forest" />
          <span>Confirmar pedido y registrar pago ahora</span>
        </label>
        {confirmarPagado && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            {[["efectivo", "Efectivo"], ["transferencia", "QR/Transferencia"]].map(([value, label]) => (
              <button type="button" key={value} onClick={() => setPaymentMethod(value)} className={"min-h-[44px] rounded-xl border text-xs font-semibold " + (paymentMethod === value ? "border-forest bg-forest text-white" : "border-beige-dark bg-white text-coffee")}>
                {label}
              </button>
            ))}
          </div>
        )}
        <button type="button" disabled={pendiente} onClick={enviar} className="mt-4 min-h-[48px] w-full rounded-xl bg-forest px-4 font-semibold text-white disabled:opacity-60">
          {pendiente ? "Guardando..." : confirmarPagado ? "Confirmar pedido y pago" : "Registrar pedido pendiente"}
        </button>
      </aside>
    </div>
  );
}
