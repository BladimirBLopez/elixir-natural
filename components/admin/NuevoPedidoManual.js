"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Minus, Plus, Search, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { crearPedidoManualAccion } from "../../app/admin/pedidos/nuevo/actions";
import { cls } from "./form-ui";

const bs = (n) => "Bs " + Number(n).toFixed(2).replace(/\.00$/, "");
const PASOS = ["Cliente", "Productos", "Confirmar"];

export default function NuevoPedidoManual({ clientes, productos }) {
  const router = useRouter();
  const [pendiente, startTransition] = useTransition();
  const [paso, setPaso] = useState(0);
  const [modoCliente, setModoCliente] = useState("existente");
  const [clienteId, setClienteId] = useState("");
  const [busquedaCliente, setBusquedaCliente] = useState("");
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
    const q = busquedaCliente.trim().toLowerCase();
    const lista = q ? clientes.filter((c) => (c.nombre + " " + c.telefono).toLowerCase().includes(q)) : clientes;
    return lista.slice(0, 8);
  }, [clientes, busquedaCliente]);
  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return !q ? productos : productos.filter((p) => (p.producto + " " + p.label + " " + p.seccion).toLowerCase().includes(q));
  }, [productos, busqueda]);
  const lineas = productos.filter((p) => (cantidades[p.id] || 0) > 0);
  const total = lineas.reduce((s, p) => s + p.price * cantidades[p.id], 0);
  const unidades = lineas.reduce((s, p) => s + cantidades[p.id], 0);
  const clienteValido = modoCliente === "existente" ? !!cliente : nuevoNombre.trim().length >= 2 && nuevoTelefono.trim().length >= 7;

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

  function siguiente() {
    if (paso === 0 && !clienteValido) {
      toast.error(modoCliente === "existente" ? "Selecciona un cliente." : "Completa nombre y celular.");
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
    if (!clienteValido || lineas.length === 0) {
      toast.error("Completa cliente y productos.");
      return;
    }
    startTransition(async () => {
      const r = await crearPedidoManualAccion({
        customerId: modoCliente === "existente" ? Number(clienteId) : undefined,
        newCustomer: modoCliente === "nuevo" ? { name: nuevoNombre, phone: nuevoTelefono, address: nuevoDireccion } : undefined,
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

  const progreso = ((paso + 1) / PASOS.length) * 100;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <nav aria-label="Progreso del pedido" className="rounded-2xl border border-beige-dark bg-white p-3">
        <div className="grid grid-cols-3 gap-2">
          {PASOS.map((label, index) => (
            <button
              type="button"
              key={label}
              onClick={() => {
                if (index <= paso) setPaso(index);
                if (index === 1 && clienteValido) setPaso(1);
                if (index === 2 && clienteValido && lineas.length) setPaso(2);
              }}
              className={"min-h-[44px] rounded-xl px-2 text-sm font-semibold " + (index === paso ? "bg-forest text-white" : index < paso ? "bg-forest/10 text-forest" : "text-coffee/50")}
            >
              {index + 1}. {label}
            </button>
          ))}
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-beige-dark/40">
          <div className="h-full rounded-full bg-forest transition-all" style={{ width: `${progreso}%` }} />
        </div>
      </nav>

      {paso === 0 && (
        <section className="rounded-2xl border border-beige-dark bg-white p-4 sm:p-6">
          <h2 className="text-lg font-bold text-forest">¿Para quién es el pedido?</h2>
          <div className="mt-4 flex rounded-xl border border-beige-dark p-1">
            <button type="button" onClick={() => setModoCliente("existente")} className={"flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg text-sm font-semibold " + (modoCliente === "existente" ? "bg-forest text-white" : "text-coffee")}><Users size={17} /> Cliente conocido</button>
            <button type="button" onClick={() => setModoCliente("nuevo")} className={"flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg text-sm font-semibold " + (modoCliente === "nuevo" ? "bg-forest text-white" : "text-coffee")}><UserPlus size={17} /> Cliente nuevo</button>
          </div>

          {modoCliente === "existente" ? (
            <>
              <div className="relative mt-4">
                <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-coffee/50" />
                <input value={busquedaCliente} onChange={(e) => setBusquedaCliente(e.target.value)} placeholder="Buscar por nombre o celular" className={cls(false) + " pl-10"} />
              </div>
              <div className="mt-2 max-h-52 overflow-y-auto rounded-xl border border-beige-dark">
                {clientesFiltrados.map((c) => (
                  <button type="button" key={c.id} onClick={() => elegirCliente(c)} className={"flex w-full items-center justify-between border-b border-beige-dark px-3 py-3 text-left last:border-0 " + (String(c.id) === clienteId ? "bg-forest/10" : "hover:bg-beige/40")}>
                    <span><span className="block font-semibold text-forest">{c.nombre}</span><span className="text-sm text-coffee/70">{c.telefono}</span></span>
                    {String(c.id) === clienteId && <span className="text-xs font-bold text-forest">Seleccionado</span>}
                  </button>
                ))}
                {clientesFiltrados.length === 0 && <p className="p-4 text-sm text-coffee/70">No encontrado. Puedes crear un cliente nuevo.</p>}
              </div>
            </>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium text-forest">Nombre<input value={nuevoNombre} onChange={(e) => setNuevoNombre(e.target.value)} className={cls(false)} /></label>
              <label className="text-sm font-medium text-forest">Celular<input value={nuevoTelefono} onChange={(e) => setNuevoTelefono(e.target.value)} inputMode="tel" className={cls(false)} /></label>
              <label className="text-sm font-medium text-forest sm:col-span-2">Dirección (opcional)<input value={nuevoDireccion} onChange={(e) => setNuevoDireccion(e.target.value)} className={cls(false)} /></label>
            </div>
          )}

          <fieldset className="mt-5">
            <legend className="text-sm font-medium text-forest">Forma de entrega</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {[["recojo", "Lo recoge"], ["entrega", "Entrega"]].map(([value, label]) => (
                <button type="button" key={value} onClick={() => setMethod(value)} className={"min-h-[48px] rounded-xl border text-sm font-semibold " + (method === value ? "border-forest bg-forest text-white" : "border-beige-dark bg-white text-coffee")}>{label}</button>
              ))}
            </div>
          </fieldset>

          {method === "entrega" && (
            <label className="mt-4 block text-sm font-medium text-forest">Dirección / referencia
              <input value={address} onChange={(e) => setAddress(e.target.value)} className={cls(false) + " mt-1"} placeholder={modoCliente === "existente" ? cliente?.direccion || "" : nuevoDireccion} />
            </label>
          )}
          <label className="mt-4 block text-sm font-medium text-forest">Nota (opcional)<input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} className={cls(false) + " mt-1"} /></label>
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
          <div className="divide-y divide-beige-dark overflow-hidden rounded-2xl border border-beige-dark bg-white">
            {visibles.map((p) => {
              const cantidad = cantidades[p.id] || 0;
              return (
                <div key={p.id} className="flex min-h-[64px] items-center gap-3 px-3 py-2">
                  <div className="min-w-0 flex-1"><p className="truncate font-semibold text-forest">{p.producto}</p><p className="text-xs text-coffee/70">{p.label} · {bs(p.price)}</p></div>
                  <div className="flex items-center rounded-xl border border-beige-dark">
                    <button type="button" onClick={() => cambiarCantidad(p, -1)} disabled={!cantidad} aria-label={"Quitar " + p.producto} className="flex h-11 w-10 items-center justify-center text-forest disabled:opacity-30"><Minus size={16} /></button>
                    <span className="w-7 text-center text-sm font-bold text-forest">{cantidad}</span>
                    <button type="button" onClick={() => cambiarCantidad(p, 1)} aria-label={"Agregar " + p.producto} className="flex h-11 w-10 items-center justify-center text-forest"><Plus size={16} /></button>
                  </div>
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
              <p className="font-semibold text-forest">{modoCliente === "existente" ? cliente?.nombre : nuevoNombre}</p>
              <p className="text-sm text-coffee/70">{modoCliente === "existente" ? cliente?.telefono : nuevoTelefono} · {method === "recojo" ? "Lo recoge" : "Entrega"}</p>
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
            <div className="flex items-end justify-between"><span className="text-sm text-coffee">Total</span><span className="text-3xl font-bold text-forest">{bs(total)}</span></div>
            <label className="mt-5 flex min-h-[48px] items-center gap-3 rounded-xl border border-beige-dark p-3 text-sm text-coffee">
              <input type="checkbox" checked={confirmarPagado} onChange={(e) => setConfirmarPagado(e.target.checked)} className="h-5 w-5 accent-forest" /> Ya pagó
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
            {!confirmarPagado && (
              <p className="mt-3 text-sm text-coffee/70">{modoCliente === "existente" && cliente?.puedePagarDespues ? "Cliente autorizado: puedes prepararlo y entregarlo, y te paga después." : "Quedará esperando el pago antes de prepararlo."}</p>
            )}
            <button type="button" disabled={pendiente} onClick={enviar} className="mt-5 min-h-[48px] w-full rounded-xl bg-forest px-4 font-semibold text-white disabled:opacity-60">
              {pendiente ? "Guardando..." : confirmarPagado ? "Guardar pedido y registrar pago" : "Guardar pedido"}
            </button>
          </aside>
        </section>
      )}

      {paso < 2 ? (
        <div className="flex items-center justify-between">
          <button type="button" disabled={paso === 0} onClick={() => setPaso((x) => x - 1)} className="flex min-h-[44px] items-center gap-1 rounded-xl px-3 text-sm font-semibold text-coffee disabled:opacity-30"><ChevronLeft size={18} /> Atrás</button>
          {paso === 0 && <button type="button" onClick={siguiente} className="flex min-h-[44px] items-center gap-1 rounded-xl bg-forest px-4 text-sm font-semibold text-white">Continuar <ChevronRight size={18} /></button>}
        </div>
      ) : (
        <button type="button" onClick={() => setPaso(1)} className="flex min-h-[44px] items-center gap-1 rounded-xl px-3 text-sm font-semibold text-coffee"><ChevronLeft size={18} /> Editar productos</button>
      )}
    </div>
  );
}
