"use client";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import WhatsAppIcon from "./WhatsAppIcon";
import { useCart } from "../context/CartContext";

const WA = process.env.NEXT_PUBLIC_WHATSAPP || "59171312890";
const money = (n) => "Bs " + Number(n).toFixed(2).replace(/\.00$/, "");

export default function CartDrawer() {
  const { items, open, setOpen, setQty, remove, clear, total, count } = useCart();
  if (!open) return null;
  const lines = items.map((x) => `- ${x.qty} x ${x.name} (${x.label}) = ${money(x.qty * x.price)}`);
  const msg = ["Hola Elixir Natural, quiero hacer este pedido:", ...lines, `Total: ${money(total)}`].join("\n");
  const href = `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Tu carrito">
      <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
      <aside className="relative flex h-full w-full max-w-md flex-col bg-beige shadow-2xl">
        <div className="flex items-center justify-between border-b border-forest-dark bg-forest p-4">
          <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-beige">
            <ShoppingBag size={22} /> Tu carrito {count > 0 ? <span className="text-sm font-normal text-beige/70">({count})</span> : null}
          </h2>
          <button onClick={() => setOpen(false)} aria-label="Cerrar" className="flex h-11 w-11 items-center justify-center rounded-full text-beige transition hover:bg-forest-light"><X size={22} /></button>
        </div>
        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-honey-dark"><ShoppingBag size={28} /></span>
            <p className="font-serif text-xl font-bold text-forest">Tu carrito está vacío</p>
            <p className="text-sm text-coffee/70">Agrega productos desde la tienda.</p>
            <Link href="/tienda" onClick={() => setOpen(false)} className="btn-primary">Ver tienda</Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 overflow-y-auto px-4">
              {items.map((x) => (
                <li key={x.id} className="my-3 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
                  <div className="flex gap-3"><div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-beige-dark bg-beige">{x.image ? <img src={x.image} alt={x.name} className="h-full w-full object-cover" /> : <span className="font-serif text-3xl text-honey-dark/60">{x.name[0]}</span>}</div><div className="flex flex-1 justify-between gap-3">
                    <div>
                      <p className="font-semibold text-forest">{x.name}</p>
                      <p className="text-sm text-coffee/70">{x.label} · {money(x.price)}</p>
                    </div>
                    <p className="font-bold text-forest">{money(x.qty * x.price)}</p></div>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center rounded-full border border-beige-dark bg-beige">
                      <button onClick={() => setQty(x.id, x.qty - 1)} className="flex h-11 w-11 items-center justify-center text-forest" aria-label="Menos"><Minus size={16} /></button>
                      <span className="w-8 text-center text-sm font-semibold">{x.qty}</span>
                      <button onClick={() => setQty(x.id, x.qty + 1)} className="flex h-11 w-11 items-center justify-center text-forest" aria-label="Más"><Plus size={16} /></button>
                    </div>
                    <button onClick={() => remove(x.id)} className="flex h-11 w-11 items-center justify-center rounded-full text-coffee/60 transition hover:bg-red-50 hover:text-red-700" aria-label="Quitar"><Trash2 size={18} /></button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t-2 border-honey/60 bg-cream p-4">
              <div className="flex justify-between text-lg font-bold text-forest">
                <span>Total</span><span>{money(total)}</span>
              </div>
              <p className="mt-1 text-xs text-coffee/60">La entrega y el pago se coordinan por WhatsApp.</p>
              <Link href="/checkout" onClick={() => setOpen(false)} className="btn-primary mt-4 w-full">
                Finalizar pedido
              </Link>
              <a href={href} target="_blank" rel="noopener noreferrer" className="mt-3 flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90 active:scale-95">
                <WhatsAppIcon size={20} /> Pedir por WhatsApp
              </a>
              <button onClick={clear} className="mt-1 min-h-[44px] w-full text-center text-sm text-coffee/60 transition hover:text-coffee">Vaciar carrito</button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
