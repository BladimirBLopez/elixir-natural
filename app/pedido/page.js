"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

// Entrada a "Mi pedido". Si se compro en este celular, abre el ultimo pedido directo
export default function MiPedido() {
  const router = useRouter();
  const [num, setNum] = useState("");
  useEffect(() => {
    try {
      const u = JSON.parse(localStorage.getItem("elixir-last-order") || "null");
      if (u?.code) router.replace("/pedido/" + u.code);
    } catch (e) {}
  }, []);
  const ir = (e) => { e.preventDefault(); router.push("/pedido/PED-" + num.padStart(4, "0")); };
  return (
    <section className="mx-auto max-w-sm px-4 py-12">
      <h1 className="text-center font-serif text-2xl font-bold text-forest">Mi pedido</h1>
      <form onSubmit={ir} className="mt-6 space-y-4 rounded-3xl border border-beige-dark bg-white p-6">
        <label className="block text-sm font-medium text-forest">Número de pedido
          <span className="mt-2 flex items-center rounded-xl border border-forest/20 bg-cream px-4 text-xl font-semibold text-forest">PED-
            <input inputMode="numeric" required maxLength={7} value={num} onChange={(e) => setNum(e.target.value.replace(/\D/g, ""))} placeholder="0041" className="w-full bg-transparent py-3.5 outline-none" />
          </span>
        </label>
        <button type="submit" className="btn-primary w-full">Ver mi pedido</button>
      </form>
    </section>
  );
}
