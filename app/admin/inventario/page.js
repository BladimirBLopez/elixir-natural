import { cargarInventario } from "@/lib/services/inventario";
import { PageHeader } from "@/components/admin/ui";
import InventarioFiltro from "@/components/admin/InventarioFiltro";
import NuevoLoteForm from "@/components/admin/NuevoLoteForm";
import { Package, AlertTriangle } from "lucide-react";

export const metadata = { title: "Inventario – Elixir Natural" };

export default async function InventarioPage() {
  const { variantes } = await cargarInventario();
  const productos = variantes || [];
  const bajos = productos.filter(
    (p) =>
      p.min_stock > 0 &&
      p.stock <= p.min_stock &&
      !["make_to_order", "scheduled"].includes(p.modalidad)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Package}
        title="Inventario"
        subtitle={`${productos.length} productos`}
      />

      {bajos.length > 0 && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4">
          <div className="flex items-center gap-2 font-semibold text-amber-800 mb-2">
            <AlertTriangle className="h-5 w-5" />
            Stock bajo ({bajos.length})
          </div>
          <ul className="text-sm text-amber-700 space-y-1">
            {bajos.map((p) => (
              <li key={p.id}>
                {p.producto} – {p.label}: quedan {p.stock} (mín {p.min_stock})
              </li>
            ))}
          </ul>
        </div>
      )}

      <InventarioFiltro productos={productos} />
      <NuevoLoteForm variantes={productos} />
    </div>
  );
}
