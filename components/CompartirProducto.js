"use client";
import { useState } from "react";
import { Share2, Check } from "lucide-react";

export default function CompartirProducto({ nombre, precio, url }) {
  const [copiado, setCopiado] = useState(false);

  async function compartir() {
    const bs = Number(precio) > 0 ? " · desde Bs " + Number(precio).toFixed(2).replace(/\.00$/, "") : "";
    const texto = nombre + bs + " — Elixir Natural";
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({ title: nombre, text: texto, url });
        return;
      }
    } catch (e) {
      if (e && e.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch (e) {
      window.prompt("Copia este link", url);
    }
  }

  return (
    <button type="button" onClick={compartir} aria-label={"Compartir " + nombre} className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-beige-dark bg-white px-4 text-sm font-medium text-forest transition hover:border-forest active:scale-95">
      {copiado ? <Check size={16} /> : <Share2 size={16} />}
      {copiado ? "¡Link copiado!" : "Compartir"}
    </button>
  );
}
