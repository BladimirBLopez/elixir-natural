"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Minus, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { crearPedidoManualAccion } from "../../app/admin/pedidos/nuevo/actions";
import { cls } from "./form-ui";

const bs = (n) => "Bs " + Number(n).toFixed(2).replace(/\.00$/, "");
const PASOS = ["Cliente", "Productos", "Confirmar"];

export default function NuevoPedidoManual({ clientes, productos }) {
  const router = useRouter();
  const [pendiente, startTransition] = useTransition();
  const [paso, setPaso] = useState(0);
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
  const unidades = lineas.reduce((s, p) => s + cantidades[p.id], 0);

  function elegirCliente(id) {
    setClienteId(id);
    const elegido = clientes.find((c) => String(c.id) === String(id));
    setAddress(elegido?.direccion || "");
  }

  function cambiarCantidad(producto, delta) {
    setCantidades((actual) => ({
      ...actual,
      [producto.id]: Math.max(0, Math.min(50, (actual[producto.id] || 0) + delta)),
    }));
  }

  function siguiente() {
    if (paso === 0 && !cliente) {
      toast.error("Selecciona un cliente.");
      return;
    }
    if (paso === 0 && method === "entrega" && !address.trim()) {
      toast.error("Escribe la dirección de entrega.");
      return;
    }
    if (paso === 1 && lineas.length === 0) {
      toast.error("Agrega al menos un producto.");
      return;
    }
    setPaso((x) => Math.min(2, x + 1));
  }

  function enviar() {
    if (!cliente || lineas.length === 0) {
      toast.error("Completa cliente y productos.");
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
    <div className="mx-auto max-w-4xl space-y-4">
      <nav aria-label="Pasos del pedido" className="grid grid-cols-3 rounded-2xl border border-beige-dark bg-white p-2">
        {PASOS.map((label, index) => (
          <button
            type="button"
            key={label}
            onClick={() => {
              if (index <= paso || (index === 1 && cliente) || (index === 2 && cliente && lineas.length)) setPaso(index);
            }}
            className={"min-h-[44px] rounded-xl px-2 text-sm font-semibold " + (index === paso ? "bg-forest text-white" : index < paso ? "text-forest" : "text-coffee/50")}
          >
            {index + 1}. {label}
          </button>
        ))}
      </nav>

      {paso === 0 && (
        <section className="rounded-2xl border border-beige-dark bg-white p-4 sm:p-6">
          <h2 className="text-lg font-bold text-forest">¿Para quién es el pedido?</h2>
          <p className="mt-1 text-sm text-coffee/70">Selecciona un cliente conocido.</p>

          <label className="mt-5 block text-sm font-medium text-forest">
            Cliente
            <select value={clienteId} onChange={(e) => elegirCliente(e.target.value)} className={cls(false) + " mt-1"}>
              <option value="">Seleccionar cliente</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>{c.nombre} · {c.telefono}</option>
              ))}
            </select>
          </label>

          {cliente && (
            <div className="mt-3 rounded-xl bg-beige/60 p-3 text-sm text-coffee">
              <p className="font-semibold text-forest">{cliente.nombre}</p>
              <p>{cliente.telefono}</p>
            </div>
          )}

          <fieldset className="mt-5">
            <legend className="text-sm font-medium text-forest">Forma de entrega</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {[["recojo", "Lo recoge"], ["entrega", "Entrega"]].map(([value, label]) => (
                <button type="button" key={value} onClick={() => setMethod(value)} className={"min-h-[48px] rounded-xl border text-sm font-semibold " + (method === value ? "border-forest bg-forest text-white" : "border-beige-dark bg-white text-coffee")}>
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

          {method === "entrega" && (
            <label className="mt-4 block text-sm font-medium text-forest">
              Dirección
              <input value={address} onChange={(e) => setAddress(e.target.value)} className={cls(false) + " mt-1"} placeholder="Dirección o referencia" />
            </label>
          )}

          <label className="mt-4 block text-sm font-medium text-forest">
            Nota (opcional)
            <input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} className={cls(false) + " mt-1"} />
          </label>
        </section>
      )}

      {paso === 1 && (
        <section className="space-y-3">
          <div className="rounded-2xl border border-beige-dark bg-white p-4">
            <h2 className="text-lg font-bold text-forest">Agrega productos</h2>
            <div className="relative mt-3">
              <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-coffee/50" />
              <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar producto" className={cls(false) + " pl-10"} />
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {visibles.map((p) => {
              const cantidad = cantidades[p.id] || 0;
              return (
                <div key={p.id} className={"flex items-center gap-3 rounded-2xl border bg-white p-3 " + (cantidad ? "border-forest ring-1 ring-forest/20" : "border-beige-dark")}>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-forest">{p.producto}</p>
                    <p className="text-xs text-coffee/70">{p.label} · {bs(p.price)}</p>
                  </div>
                  {cantidad > 0 ? (
                    <div className="flex items-center rounded-xl border border-beige-dark">
                      <button type="button" onClick={() => cambiarCantidad(p, -1)} aria-label={"Quitar " + p.producto} className="flex h-11 w-10 items-center justify-center text-forest"><Minus size={16} /></button>
                      <span className="w-7 text-center text-sm font-bold text-forest">{cantidad}</span>
                      <button type="button" onClick={() => cambiarCantidad(p, 1)} aria-label={"Agregar " + p.producto} className="flex h-11 w-10 items-center justify-center text-forest"><Plus size={16} /></button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => cambiarCantidad(p, 1)} className="min-h-[44px] rounded-xl bg-forest px-3 text-sm font-semibold text-white">Agregar</button>
                  )}
                </div>
              );
            })}
          </div>

          {lineas.length > 0 && (
            <div className="sticky bottom-3 z-20 flex items-center justify-between rounded-2xl border border-forest/20 bg-white p-3 shadow-lg">
              <div><p className="text-xs text-coffee/70">{unidades} {unidades === 1 ? "unidad" : "unidades"}</p><p className="text-xl font-bold text-forest">{bs(total)}</p></div>
              <button type="button" onClick={siguiente} className="min-h-[44px] rounded-xl bg-forest px-4 text-sm font-semibold text-white">Continuar</button>
            </div>
          )}
        </section>
      )}

      {paso === 2 && (
        <section className="grid gap-4 md:grid-cols-[minmax(0,1fr)_320px]">
          <div className="rounded-2xl border border-beige-dark bg-white p-4 sm:p-6">
            <h2 className="text-lg font-bold text-forest">Revisa el pedido</h2>
            <div className="mt-4 rounded-xl bg-beige/50 p-4">
              <p className="font-semibold text-forest">{cliente?.nombre}</p>
              <p className="text-sm text-coffee/70">{cliente?.telefono} · {method === "recojo" ? "Lo recoge" : "Entrega"}</p>
              {method === "entrega" && <p className="mt-1 text-sm text-coffee">{address}</p>}
            </div>
            <div className="mt-4 divide-y divide-beige-dark">
              {lineas.map((p) => (
                <div key={p.id} className="flex justify-between gap-3 py-3 text-sm">
                  <span className="text-coffee">{cantidades[p.id]} × {p.producto} <span className="text-coffee/60">({p.label})</span></span>
                  <span className="font-semibold text-forest">{bs(p.price * cantidades[p.id])}</span>
                </div>
              ))}
            </div>
          </div>

          <aside className="h-fit rounded-2xl border border-beige-dark bg-white p-4">
            <div className="flex items-end justify-between">
              <span className="text-sm text-coffee">Total</span>
              <span className="text-3xl font-bold text-forest">{bs(total)}</span>
            </div>

            <label className="mt-5 flex min-h-[48px] items-center gap-3 rounded-xl border border-beige-dark p-3 text-sm text-coffee">
              <input type="checkbox" checked={confirmarPagado} onChange={(e) => setConfirmarPagado(e.target.checked)} className="h-5 w-5 accent-forest" />
              Ya canceló / pagó
            </label>

            {confirmarPagado && (
              <fieldset className="mt-3">
                <legend className="text-sm font-medium text-forest">Método de pago</legend>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {[["efectivo", "Efectivo"], ["transferencia", "QR/Transferencia"]].map(([value, label]) => (
                    <button type="button" key={value} onClick={() => setPaymentMethod(value)} className={"min-h-[44px] rounded-xl border text-xs font-semibold " + (paymentMethod === value ? "border-forest bg-forest text-white" : "border-beige-dark bg-white text-coffee")}>
                      {label}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            <button type="button" disabled={pendiente} onClick={enviar} className="mt-5 min-h-[48px] w-full rounded-xl bg-forest px-4 font-semibold text-white disabled:opacity-60">
              {pendiente ? "Guardando..." : confirmarPagado ? "Confirmar pedido y pago" : "Registrar pedido"}
            </button>
          </aside>
        </section>
      )}

      {paso < 2 && (
        <div className="flex items-center justify-between">
          <button type="button" disabled={paso === 0} onClick={() => setPaso((x) => x - 1)} className="flex min-h-[44px] items-center gap-1 rounded-xl px-3 text-sm font-semibold text-coffee disabled:opacity-30">
            <ChevronLeft size={18} /> Atrás
          </button>
          {paso === 0 ? (
            <button type="button" onClick={siguiente} className="flex min-h-[44px] items-center gap-1 rounded-xl bg-forest px-4 text-sm font-semibold text-white">
              Continuar <ChevronRight size={18} />
            </button>
          ) : null}
        </div>
      )}
      {paso === 2 && (
        <button type="button" onClick={() => setPaso(1)} className="flex min-h-[44px] items-center gap-1 rounded-xl px-3 text-sm font-semibold text-coffee">
          <ChevronLeft size={18} /> Editar productos
        </button>
      )}
    </div>
  );
}
