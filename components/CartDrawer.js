"use client";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X, ArrowRight } from "lucide-react";
import { useCart } from "../context/CartContext";

const money = (n) => "Bs " + Number(n).toFixed(2).replace(/\.00$/, "");

export default function CartDrawer() {
  const { items, open, setOpen, setQty, remove, clear, total, count } = useCart();
  if (!open) return null;

  function seguirComprando() {
    setOpen(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Tu carrito">
      <div
        className="absolute inset-0 bg-forest-dark/60 backdrop-blur-sm"
        onClick={() => setOpen(false)}
      />

      <aside className="relative flex h-full w-full max-w-md flex-col bg-cream shadow-2xl">
        <div className="flex items-center justify-between border-b border-beige-dark px-5 py-4">
          <h2 className="flex items-center gap-2.5 font-serif text-xl font-bold text-forest">
            <ShoppingBag size={22} className="text-honey-dark" />
            Tu carrito
            {count > 0 ? (
              <span className="rounded-full bg-honey/20 px-2.5 py-0.5 text-xs font-semibold text-honey-dark">
                {count} {count === 1 ? "item" : "items"}
              </span>
            ) : null}
          </h2>
          <button
            onClick={() => setOpen(false)}
            aria-label="Cerrar"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-coffee/80 transition hover:bg-beige hover:text-forest"
          >
            <X size={20} />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 p-8 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-beige">
              <ShoppingBag size={32} className="text-coffee/30" />
            </div>
            <div>
              <p className="font-serif text-xl font-bold text-forest">Carrito vacío</p>
              <p className="mt-1 text-sm text-coffee/80">Agrega productos desde la tienda.</p>
            </div>
            <Link
              href="/tienda"
              onClick={() => setOpen(false)}
              className="btn-primary inline-flex items-center gap-2"
            >
              Ver tienda <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 space-y-3 overflow-y-auto p-4">
              {items.map((x) => (
                <li key={x.id} className="rounded-2xl border border-beige-dark/60 bg-white p-3">
                  <div className="flex gap-3">
                    <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-beige">
                      {x.image ? (
                        <img src={x.image} alt={x.name} className="h-full w-full object-cover" />
                      ) : (
                        <span className="font-serif text-2xl text-honey-dark/50">{x.name[0]}</span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <p className="text-sm font-semibold leading-tight text-forest">{x.name}</p>
                        <p className="mt-0.5 text-xs text-coffee/80">{x.label}</p>
                      </div>
                      <div className="flex items-end justify-between">
                        <p className="text-xs text-coffee/80">{money(x.price)} c/u</p>
                        <p className="text-sm font-bold text-forest">{money(x.qty * x.price)}</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between border-t border-beige pt-2.5">
                    <div className="flex items-center gap-1 rounded-xl bg-beige/60 p-0.5">
                      <button
                        onClick={() => setQty(x.id, x.qty - 1)}
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-coffee transition hover:bg-white"
                        aria-label="Menos"
                      >
                        <Minus size={15} />
                      </button>
                      <span className="w-8 text-center text-sm font-semibold text-forest">{x.qty}</span>
                      <button
                        onClick={() => setQty(x.id, x.qty + 1)}
                        disabled={x.qty >= (x.max || 50)}
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-coffee transition hover:bg-white disabled:opacity-30"
                        aria-label="Más"
                      >
                        <Plus size={15} />
                      </button>
                    </div>
                    <button
                      onClick={() => remove(x.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-coffee/80 transition hover:bg-red-50 hover:text-red-600"
                      aria-label="Quitar"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <div className="border-t border-beige-dark bg-white p-5">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-coffee/80">Subtotal</span>
                <span className="text-2xl font-bold tracking-tight text-forest">{money(total)}</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={seguirComprando}
                  className="min-h-[48px] rounded-xl border border-beige-dark bg-white px-3 text-sm font-semibold text-forest"
                >
                  Seguir comprando
                </button>
                <Link
                  href="/checkout"
                  onClick={() => setOpen(false)}
                  className="btn-primary min-h-[48px] px-3 text-sm"
                >
                  Continuar pedido <ArrowRight size={16} />
                </Link>
              </div>
              <p className="mt-2 text-center text-xs text-coffee/70">Entrega coordinada por WhatsApp. No está incluida en el total.</p>
              <button
                onClick={clear}
                className="mt-2 min-h-[44px] w-full text-center text-xs font-medium text-coffee/80 transition hover:text-coffee/70"
              >
                Vaciar carrito
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
