"use client";
import { useState } from "react";
import { useCart } from "../context/CartContext";
import { crearPedidoAccion } from "../app/checkout/actions";

const WA = process.env.NEXT_PUBLIC_WHATSAPP || "59171312890";
const money = (n) => "Bs " + Number(n).toFixed(2).replace(/\.00$/, "");
const campo = "mt-1 w-full rounded-xl border border-beige-dark bg-white px-4 py-3 text-coffee";

export default function CheckoutForm() {
  const { items, total, clear } = useCart();
  const [f, setF] = useState({ name: "", phone: "", email: "", address: "", method: "entrega", notes: "" });
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [listo, setListo] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function enviar() {
    setError("");
    setEnviando(true);
    const r = await crearPedidoAccion({ ...f, items: items.map((x) => ({ id: x.id, qty: x.qty })) });
    setEnviando(false);
    if (!r.ok) {
      setError(r.mensaje + " (" + r.codigo + ")");
      return;
    }
    const msg = `Hola Elixir Natural, hice el pedido ${r.code} por ${money(r.total)}. Soy ${f.name}.`;
    setListo({ code: r.code, total: r.total, href: `https://wa.me/${WA}?text=${encodeURIComponent(msg)}` });
    clear();
  }

  if (listo) {
    return (
      <div className="mt-8 rounded-2xl border border-beige-dark bg-white p-6">
        <p className="font-serif text-2xl font-bold text-forest">Pedido {listo.code}</p>
        <p className="mt-2 text-coffee/80">Total: {money(listo.total)}. Pago: FALTA definir metodo, te lo confirmamos por WhatsApp.</p>
        <a href={listo.href} target="_blank" rel="noopener noreferrer" className="mt-4 flex items-center justify-center rounded-full bg-[#25D366] px-6 py-3 font-semibold text-white">Avisar por WhatsApp</a>
      </div>
    );
  }

  if (items.length === 0) return <p className="mt-8 text-coffee/70">Tu carrito esta vacio.</p>;

  return (
    <div className="mt-8 space-y-4">
      <ul className="divide-y divide-beige-dark rounded-2xl border border-beige-dark bg-white px-4">
        {items.map((x) => (
          <li key={x.id} className="flex justify-between py-3 text-sm">
            <span>{x.qty} x {x.name} ({x.label})</span>
            <span className="font-semibold">{money(x.qty * x.price)}</span>
          </li>
        ))}
        <li className="flex justify-between py-3 font-bold text-forest"><span>Total</span><span>{money(total)}</span></li>
      </ul>
      <label className="block text-sm font-medium text-forest">Nombre
        <input className={campo} value={f.name} onChange={set("name")} autoComplete="name" />
      </label>
      <label className="block text-sm font-medium text-forest">Telefono
        <input className={campo} value={f.phone} onChange={set("phone")} inputMode="tel" autoComplete="tel" />
      </label>
      <label className="block text-sm font-medium text-forest">Correo (opcional)
        <input className={campo} value={f.email} onChange={set("email")} inputMode="email" autoComplete="email" />
      </label>
      <label className="block text-sm font-medium text-forest">Como lo recibes
        <select className={campo} value={f.method} onChange={set("method")}>
          <option value="entrega">Entrega a domicilio</option>
          <option value="recojo">Recojo</option>
        </select>
      </label>
      {f.method === "entrega" && (
        <label className="block text-sm font-medium text-forest">Direccion
          <input className={campo} value={f.address} onChange={set("address")} autoComplete="street-address" />
        </label>
      )}
      <label className="block text-sm font-medium text-forest">Notas (opcional)
        <textarea className={campo} rows={2} value={f.notes} onChange={set("notes")} />
      </label>
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button onClick={enviar} disabled={enviando} className="w-full rounded-full bg-forest px-6 py-3 font-semibold text-beige disabled:opacity-60">
        {enviando ? "Enviando..." : "Confirmar pedido"}
      </button>
    </div>
  );
}
