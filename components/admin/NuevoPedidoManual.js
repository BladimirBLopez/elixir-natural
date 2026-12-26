"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, Search, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { crearPedidoManualAccion } from "../../app/admin/pedidos/nuevo/actions";
import { cls } from "./form-ui";

const bs = (n) => "Bs " + Number(n).toFixed(2).replace(/\.00$/, "");

export default function NuevoPedidoManual({ clientes, productos }) {
  const router = useRouter();
  const [pendiente, startTransition] = useTransition();
  const [modoCliente, setModoCliente] = useState("existente");
  const [clienteId, setClienteId] = useState("");
  const [clienteBusqueda, setClienteBusqueda] = useState("");
  const [nuevoNombre, setNuevoNombre] = useState("");
  const [nuevoTelefono, setNuevoTelefono] = useState("");
  const [nuevoDireccion, setNuevoDireccion] = useState("");
  const [method, setMethod] = useState("recojo");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [cantidades, setCantidades] = useState({});
  const [confirmarPagado, setConfirmarPagado] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("efectivo");
  const [busqueda, setBusqueda] = useState("");

  const cliente = clientes.find((c) => String(c.id) === String(clienteId));
  const clientesFiltrados = useMemo(() => {
    const q = clienteBusqueda.trim().toLowerCase();
    if (!q) return clientes.slice(0, 8);
    return clientes.filter((c) => (c.nombre + " " + c.telefono).toLowerCase().includes(q)).slice(0, 8);
  }, [clientes, clienteBusqueda]);
  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return productos;
    return productos.filter((p) => (p.producto + " " + p.label + " " + p.seccion).toLowerCase().includes(q));
  }, [productos, busqueda]);
  const lineas = productos.filter((p) => (cantidades[p.id] || 0) > 0);
  const total = lineas.reduce((s, p) => s + p.price * cantidades[p.id], 0);
  const unidades = lineas.reduce((s, p) => s + cantidades[p.id], 0);

  function elegirCliente(c) {
    setClienteId(String(c.id));
    setAddress(c.direccion || "");
  }

  function cambiarCantidad(p, delta) {
    setCantidades((actual) => ({
      ...actual,
      [p.id]: Math.max(0, Math.min(50, (actual[p.id] || 0) + delta)),
    }));
  }

  function enviar() {
    const clienteValido = modoCliente === "existente" ? cliente : nuevoNombre.trim().length >= 2 && nuevoTelefono.trim();
    if (!clienteValido) {
      toast.error(modoCliente === "existente" ? "Selecciona un cliente." : "Completa nombre y celular.");
      return;
    }
    if (lineas.length === 0) {
      toast.error("Agrega al menos un producto.");
      return;
    }
    if (method === "entrega" && !address.trim()) {
      toast.error("Escribe la dirección de entrega.");
      return;
    }
    if (confirmarPagado && !paymentMethod) {
      toast.error("Elige el método de pago.");
      return;
    }

    startTransition(async () => {
      const r = await crearPedidoManualAccion({
        customerId: modoCliente === "existente" ? Number(clienteId) : undefined,
        newCustomer: modoCliente === "nuevo" ? {
          name: nuevoNombre,
          phone: nuevoTelefono,
          address: nuevoDireccion,
        } : undefined,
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
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0 space-y-4">
        <section className="rounded-2xl border border-beige-dark bg-white p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-forest">Cliente</h2>
              <p className="text-sm text-coffee/70">Busca uno conocido o crea uno nuevo.</p>
            </div>
            <div className="flex rounded-xl border border-beige-dark p-1">
              <button type="button" onClick={() => setModoCliente("existente")} className={"flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-sm font-semibold " + (modoCliente === "existente" ? "bg-forest text-white" : "text-coffee")}><Users size={16} /> Conocido</button>
              <button type="button" onClick={() => setModoCliente("nuevo")} className={"flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-sm font-semibold " + (modoCliente === "nuevo" ? "bg-forest text-white" : "text-coffee")}><UserPlus size={16} /> Nuevo</button>
            </div>
          </div>

          {modoCliente === "existente" ? (
            <>
              <div className="relative mt-4">
                <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-coffee/50" />
                <input value={clienteBusqueda} onChange={(e) => setClienteBusqueda(e.target.value)} placeholder="Buscar nombre o celular" className={cls(false) + " pl-10"} />
              </div>
              <div className="mt-2 max-h-48 overflow-y-auto rounded-xl border border-beige-dark">
                {clientesFiltrados.length === 0 ? (
                  <p className="p-4 text-sm text-coffee/70">No encontrado. Puedes crear un cliente nuevo.</p>
                ) : clientesFiltrados.map((c) => (
                  <button type="button" key={c.id} onClick={() => elegirCliente(c)} className={"flex w-full items-center justify-between border-b border-beige-dark px-3 py-3 text-left last:border-0 " + (String(c.id) === clienteId ? "bg-forest/10" : "hover:bg-beige/40")}>
                    <span><span className="block font-semibold text-forest">{c.nombre}</span><span className="text-sm text-coffee/70">{c.telefono}</span></span>
                    {String(c.id) === clienteId && <span className="text-xs font-bold text-forest">Seleccionado</span>}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium text-forest">Nombre<input value={nuevoNombre} onChange={(e) => setNuevoNombre(e.target.value)} className={cls(false)} /></label>
              <label className="text-sm font-medium text-forest">Celular<input value={nuevoTelefono} onChange={(e) => setNuevoTelefono(e.target.value)} inputMode="tel" className={cls(false)} /></label>
              <label className="text-sm font-medium text-forest sm:col-span-2">Dirección (opcional)<input value={nuevoDireccion} onChange={(e) => setNuevoDireccion(e.target.value)} className={cls(false)} /></label>
            </div>
          )}

          <div className="mt-4 grid gap-3 sm:grid-cols-[220px_1fr]">
            <fieldset>
              <legend className="text-sm font-medium text-forest">Entrega</legend>
              <div className="mt-1 grid grid-cols-2 gap-2">
                {[["recojo", "Lo recoge"], ["entrega", "Entrega"]].map(([value, label]) => (
                  <button type="button" key={value} onClick={() => setMethod(value)} className={"min-h-[44px] rounded-xl border text-sm font-semibold " + (method === value ? "border-forest bg-forest text-white" : "border-beige-dark text-coffee")}>{label}</button>
                ))}
              </div>
            </fieldset>
            {(method === "entrega" || cliente) && (
              <label className="text-sm font-medium text-forest">Dirección / referencia
                <input value={address} onChange={(e) => setAddress(e.target.value)} className={cls(false)} placeholder={cliente?.direccion || ""} />
              </label>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-beige-dark bg-white p-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><h2 className="font-bold text-forest">Productos</h2><p className="text-sm text-coffee/70">Busca y agrega cantidades.</p></div>
            <div className="relative w-full sm:w-72">
              <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-coffee/50" />
              <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar producto" className={cls(false) + " pl-10"} />
            </div>
          </div>
          <div className="mt-3 divide-y divide-beige-dark rounded-xl border border-beige-dark">
            {visibles.map((p) => {
              const cantidad = cantidades[p.id] || 0;
              return (
                <div key={p.id} className="flex min-h-[64px] items-center gap-3 px-3 py-2">
                  <div className="min-w-0 flex-1"><p className="truncate font-semibold text-forest">{p.producto}</p><p className="text-xs text-coffee/70">{p.label}</p></div>
                  <p className="w-20 text-right text-sm font-semibold text-forest">{bs(p.price)}</p>
                  <div className="flex items-center rounded-xl border border-beige-dark">
                    <button type="button" onClick={() => cambiarCantidad(p, -1)} disabled={!cantidad} aria-label={"Quitar " + p.producto} className="flex h-11 w-10 items-center justify-center text-forest disabled:opacity-30"><Minus size={16} /></button>
                    <span className="w-7 text-center text-sm font-bold text-forest">{cantidad}</span>
                    <button type="button" onClick={() => cambiarCantidad(p, 1)} aria-label={"Agregar " + p.producto} className="flex h-11 w-10 items-center justify-center text-forest"><Plus size={16} /></button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <aside className="h-fit rounded-2xl border border-beige-dark bg-white p-4 lg:sticky lg:top-4">
        <h2 className="font-bold text-forest">Resumen</h2>
        {lineas.length === 0 ? (
          <p className="mt-3 text-sm text-coffee/70">Aún no agregaste productos.</p>
        ) : (
          <div className="mt-3 max-h-64 divide-y divide-beige-dark overflow-y-auto">
            {lineas.map((p) => (
              <div key={p.id} className="flex justify-between gap-3 py-2 text-sm"><span className="text-coffee">{cantidades[p.id]} × {p.producto}</span><span className="shrink-0 font-semibold text-forest">{bs(p.price * cantidades[p.id])}</span></div>
            ))}
          </div>
        )}
        <div className="mt-4 flex items-end justify-between border-t border-beige-dark pt-3"><span className="text-sm text-coffee">{unidades} unidades</span><span className="text-3xl font-bold text-forest">{bs(total)}</span></div>

        <label className="mt-5 flex min-h-[48px] items-center gap-3 rounded-xl border border-beige-dark p-3 text-sm text-coffee">
          <input type="checkbox" checked={confirmarPagado} onChange={(e) => setConfirmarPagado(e.target.checked)} className="h-5 w-5 accent-forest" />
          Ya pagó
        </label>
        {confirmarPagado && (
          <fieldset className="mt-3">
            <legend className="text-sm font-medium text-forest">Método de pago</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {[["efectivo", "Efectivo"], ["transferencia", "QR/Transferencia"]].map(([value, label]) => (
                <button type="button" key={value} onClick={() => setPaymentMethod(value)} className={"min-h-[44px] rounded-xl border text-xs font-semibold " + (paymentMethod === value ? "border-forest bg-forest text-white" : "border-beige-dark text-coffee")}>{label}</button>
              ))}
            </div>
          </fieldset>
        )}
        <button type="button" disabled={pendiente} onClick={enviar} className="mt-5 min-h-[48px] w-full rounded-xl bg-forest px-4 font-semibold text-white disabled:opacity-60">
          {pendiente ? "Guardando..." : confirmarPagado ? "Guardar pedido y registrar pago" : "Guardar pedido pendiente"}
        </button>
        <label className="mt-3 block text-sm font-medium text-forest">Nota (opcional)<input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} className={cls(false)} /></label>
      </aside>
    </div>
  );
}
