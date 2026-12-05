"use client";
import Link from "next/link";
import { MessageCircle, Minus, Plus, Trash2, X } from "lucide-react";
import { useCart } from "../context/CartContext";

const WA = process.env.NEXT_PUBLIC_WHATSAPP || "59171312890";
const money = (n) => "Bs " + Number(n).toFixed(2).replace(/\.00$/, "");

export default function CartDrawer() {
  const { items, open, setOpen, setQty, remove, clear, total } = useCart();
  if (!open) return null;
  const lines = items.map((x) => `- ${x.qty} x ${x.name} (${x.label}) = ${money(x.qty * x.price)}`);
  const msg = ["Hola Elixir Natural, quiero hacer este pedido:", ...lines, `Total: ${money(total)}`].join("\n");
  const href = `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
      <aside className="relative flex h-full w-full max-w-md flex-col bg-cream shadow-xl">
        <div className="flex items-center justify-between border-b border-beige-dark p-4">
          <h2 className="font-serif text-xl font-bold text-forest">Tu carrito</h2>
          <button onClick={() => setOpen(false)} aria-label="Cerrar" className="text-forest"><X size={24} /></button>
        </div>
        {items.length === 0 ? (
          <p className="p-6 text-coffee/70">Tu carrito está vacío.</p>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-beige-dark overflow-y-auto px-4">
              {items.map((x) => (
                <li key={x.id} className="py-4">
                  <div className="flex justify-between gap-3">
                    <div>
                      <p className="font-semibold text-forest">{x.name}</p>
                      <p className="text-sm text-coffee/70">{x.label} · {money(x.price)}</p>
                    </div>
                    <p className="font-semibold">{money(x.qty * x.price)}</p>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex items-center rounded-full border border-beige-dark bg-white">
                      <button onClick={() => setQty(x.id, x.qty - 1)} className="p-2 text-forest" aria-label="Menos"><Minus size={16} /></button>
                      <span className="w-7 text-center text-sm font-semibold">{x.qty}</span>
                      <button onClick={() => setQty(x.id, x.qty + 1)} className="p-2 text-forest" aria-label="Más"><Plus size={16} /></button>
                    </div>
                    <button onClick={() => remove(x.id)} className="text-coffee/60 hover:text-red-700" aria-label="Quitar"><Trash2 size={18} /></button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t border-beige-dark p-4">
              <div className="flex justify-between text-lg font-bold text-forest">
                <span>Total</span><span>{money(total)}</span>
              </div>
              <Link href="/checkout" onClick={() => setOpen(false)} className="mt-4 flex items-center justify-center rounded-full bg-forest px-6 py-3 font-semibold text-beige transition hover:bg-forest-light">
                Finalizar pedido
              </Link>
              <a href={href} target="_blank" rel="noopener noreferrer" className="mt-3 flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3 font-semibold text-white transition hover:opacity-90">
                <MessageCircle size={20} /> Pedir por WhatsApp
              </a>
              <button onClick={clear} className="mt-3 w-full text-center text-sm text-coffee/60 hover:text-coffee">Vaciar carrito</button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
