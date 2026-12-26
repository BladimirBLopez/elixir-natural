"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const Ctx = createContext(null);
const KEY = "elixir-cart-v2";

export function CartProvider({ children }) {
  const pathname = usePathname();
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch {}
  }, [items, ready]);

  useEffect(() => {
    if (!ready || !pathname?.startsWith("/pedido/")) return;
    try {
      const code = pathname.split("/").pop()?.toUpperCase();
      const pending = sessionStorage.getItem("elixir-clear-cart");
      if (pending && pending === code) {
        setItems([]);
        sessionStorage.removeItem("elixir-clear-cart");
      }
    } catch {}
  }, [pathname, ready]);

  const add = (item, qty = 1, showNotice = true) => {
    setItems((prev) => {
      const f = prev.find((x) => x.id === item.id);
      if (f) return prev.map((x) => (x.id === item.id ? { ...x, ...item, qty: Math.min(50, x.qty + qty) } : x));
      return [...prev, { ...item, qty }];
    });
    if (showNotice) setNotice({ name: item.name, qty });
  };
  const setQty = (id, qty) =>
    setItems((prev) => (qty <= 0 ? prev.filter((x) => x.id !== id) : prev.map((x) => (x.id === id ? { ...x, qty: Math.min(50, qty) } : x))));
  const remove = (id) => setItems((prev) => prev.filter((x) => x.id !== id));
  const setPrices = (precios) => setItems((prev) => prev.map((x) => (x.id in precios ? { ...x, price: precios[x.id] } : x)));
  const clear = () => setItems([]);
  const count = items.reduce((a, x) => a + x.qty, 0);
  const total = items.reduce((a, x) => a + x.qty * x.price, 0);

  return <Ctx.Provider value={{ items, add, setQty, remove, setPrices, clear, count, total, open, setOpen, ready, notice, setNotice }}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart fuera de CartProvider");
  return c;
}
