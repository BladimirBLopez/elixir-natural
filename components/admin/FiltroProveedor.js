"use client";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";

export default function FiltroProveedor({ opciones, actual }) {
  const router = useRouter();
  return (
    <div className="relative">
      <select
        aria-label="Filtrar por proveedor"
        value={actual}
        onChange={(e) => {
          const v = Number(e.target.value);
          router.push(v ? "/admin/productos?grupo=" + v : "/admin/productos");
        }}
        className="min-h-[44px] w-full appearance-none rounded-xl border border-beige-dark bg-white px-3 pr-10 text-base font-semibold text-coffee focus:outline-none focus:ring-2 focus:ring-forest/40 md:text-sm"
      >
        {opciones.map((o) => (
          <option key={o.id} value={o.id}>
            {o.id === 0 ? "Todos los proveedores" : o.name} ({o.n})
          </option>
        ))}
      </select>
      <ChevronDown size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-coffee/60" />
    </div>
  );
}
