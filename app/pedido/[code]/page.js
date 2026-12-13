"use client";
import { useState } from "react";
import { useParams } from "next/navigation";
import { buscarPedido } from "./actions";

const pasos = ["pendiente", "preparando", "enviado", "entregado"];
const iconos = { pendiente: "🕐", preparando: "👩‍🍳", enviado: "🚚", entregado: "✅", cancelado: "❌" };
const money = (n) => "Bs " + Number(n).toFixed(2);

export default function SeguimientoPedido() {
  const { code } = useParams();
  const [digits, setDigits] = useState("");
  const [pedido, setPedido] = useState(null);
  const [error, setError] = useState("");
  const [buscando, setBuscando] = useState(false);

  async function buscar(e) {
    e.preventDefault();
    setBuscando(true); setError("");
    const r = await buscarPedido(code, digits);
    setBuscando(false);
    if (!r.ok) return setError(r.mensaje);
    setPedido(r.pedido);
  }

  if (!pedido) return (
    <main className="mx-auto max-w-md px-4 py-12">
      <h1 className="font-serif text-2xl font-bold text-forest">Seguimiento de pedido</h1>
      <p className="mt-2 text-coffee/70">Código: <strong>{code?.toUpperCase()}</strong></p>
      <form onSubmit={buscar} className="mt-6 space-y-4">
        <label className="block text-sm font-medium text-forest">
          Últimos 4 dígitos de tu celular
          <input type="text" inputMode="numeric" maxLength={4} pattern="[0-9]{4}"
            className="mt-1 block w-full rounded-xl border border-forest/20 bg-cream px-4 py-3 text-lg tracking-widest text-center"
            value={digits} onChange={e => setDigits(e.target.value.replace(/\D/g,"").slice(0,4))}
            placeholder="••••" required />
        </label>
        {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={buscando || digits.length < 4}
          className="btn-primary w-full disabled:opacity-60">
          {buscando ? "Buscando..." : "Ver mi pedido"}
        </button>
      </form>
    </main>
  );

  const idx = pasos.indexOf(pedido.estado);
  const cancelado = pedido.estado === "cancelado";

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <h1 className="font-serif text-2xl font-bold text-forest">Pedido {pedido.code}</h1>
      <p className="mt-1 text-sm text-coffee/60">{new Date(pedido.fecha).toLocaleDateString("es-BO", { day:"numeric", month:"long", year:"numeric" })}</p>

      {cancelado ? (
        <div className="mt-6 rounded-xl bg-red-50 p-4 text-center">
          <p className="text-2xl">❌</p>
          <p className="mt-1 font-semibold text-red-700">Pedido cancelado</p>
        </div>
      ) : (
        <div className="mt-6 flex items-center justify-between">
          {pasos.map((p, i) => (
            <div key={p} className="flex flex-col items-center gap-1">
              <div className={`flex h-10 w-10 items-center justify-center rounded-full text-lg ${i <= idx ? "bg-forest text-beige" : "bg-forest/10 text-forest/40"}`}>
                {iconos[p]}
              </div>
              <span className={`text-xs capitalize ${i <= idx ? "font-semibold text-forest" : "text-coffee/40"}`}>{p}</span>
            </div>
          ))}
        </div>
      )}

      <div className="mt-8 space-y-2">
        {pedido.items.map((item, i) => (
          <div key={i} className="flex justify-between rounded-lg bg-cream p-3">
            <div>
              <p className="font-medium text-forest">{item.name}</p>
              <p className="text-sm text-coffee/60">{item.label} × {item.qty}</p>
            </div>
            <p className="font-semibold text-forest">{money(item.price * item.qty)}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 flex justify-between border-t border-forest/10 pt-4">
        <span className="font-semibold text-forest">Total</span>
        <span className="font-serif text-xl font-bold text-forest">{money(pedido.total)}</span>
      </div>

      {pedido.pagado > 0 && (
        <p className="mt-2 text-sm text-forest/70">Pagado: {money(pedido.pagado)} {pedido.pagado >= pedido.total ? "✅" : ""}</p>
      )}
    </main>
  );
}
