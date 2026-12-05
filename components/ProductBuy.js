"use client";
import { useState } from "react";
import { MessageCircle, Minus, Plus, ShoppingBag } from "lucide-react";
import { useCart } from "../context/CartContext";

const WA = process.env.NEXT_PUBLIC_WHATSAPP || "59171312890";
const money = (n) => "Bs " + Number(n).toFixed(2).replace(/\.00$/, "");

export default function ProductBuy({ name, variants }) {
  const [i, setI] = useState(0);
  const [qty, setQty] = useState(1);
  const { add } = useCart();
  const v = variants[i];
  const total = v.price * qty;
  const msg = `Hola Elixir Natural, quiero pedir: ${qty} x ${name} (${v.label}) = ${money(total)}`;
  const href = `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
  return (
    <div className="mt-6">
      {variants.length > 1 ? (
        <div className="flex flex-wrap gap-2">
          {variants.map((x, k) => (
            <button key={x.id} onClick={() => setI(k)} className={"rounded-full border px-4 py-2 text-sm font-medium transition " + (k === i ? "border-forest bg-forest text-beige" : "border-beige-dark bg-white text-coffee")}>
              {x.label}
            </button>
          ))}
        </div>
      ) : (
        <p className="text-sm text-coffee/70">Presentación: {v.label}</p>
      )}
      <p className="mt-5 font-serif text-3xl font-bold text-forest">{money(total)}</p>
      <div className="mt-4 flex items-center gap-4">
        <div className="flex items-center rounded-full border border-beige-dark bg-white">
          <button onClick={() => setQty(Math.max(1, qty - 1))} className="p-3 text-forest" aria-label="Menos"><Minus size={18} /></button>
          <span className="w-8 text-center font-semibold">{qty}</span>
          <button onClick={() => setQty(Math.min(20, qty + 1))} className="p-3 text-forest" aria-label="Más"><Plus size={18} /></button>
        </div>
        <button onClick={() => add({ id: v.id, name, label: v.label, price: v.price }, qty)} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-forest px-6 py-3 font-semibold text-beige transition hover:bg-forest-light">
          <ShoppingBag size={20} /> Agregar al carrito
        </button>
      </div>
      <a href={href} target="_blank" rel="noopener noreferrer" className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-coffee/80 hover:text-honey-dark">
        <MessageCircle size={16} /> Pedir solo este producto por WhatsApp
      </a>
    </div>
  );
}
