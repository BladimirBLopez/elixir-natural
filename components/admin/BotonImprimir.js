"use client";
import { Printer } from "lucide-react";

export default function BotonImprimir({ texto = "Imprimir" }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-imprimir inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-beige-dark bg-white px-4 text-sm font-medium text-coffee"
    >
      <Printer size={18} />
      {texto}
    </button>
  );
}
