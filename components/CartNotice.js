"use client";

import { useEffect } from "react";
import { Check, ShoppingBag } from "lucide-react";
import { useCart } from "../context/CartContext";

export default function CartNotice() {
  const { notice, setNotice, count, setOpen } = useCart();

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [notice, setNotice]);

  if (!notice) return null;

  function verPedido() {
    setNotice(null);
    setOpen(true);
  }

  return (
    <div className="fixed bottom-3 left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 rounded-2xl border border-white/15 bg-forest-dark p-3 text-white shadow-2xl sm:bottom-5">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-honey text-forest-dark">
          <Check size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">Agregado a tu pedido</p>
          <p className="truncate text-xs text-white/75">{notice.qty} × {notice.name}</p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setNotice(null)} className="min-h-[44px] rounded-xl border border-white/30 text-sm font-semibold">
          Seguir comprando
        </button>
        <button type="button" onClick={verPedido} className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-honey px-3 text-sm font-bold text-forest-dark">
          <ShoppingBag size={17} /> Ver pedido ({count})
        </button>
      </div>
    </div>
  );
}
