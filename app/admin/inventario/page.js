import { cargarInventario } from "@/lib/services/inventario";
import { PageHeader } from "@/components/admin/ui";
import InventarioFiltro from "@/components/admin/InventarioFiltro";
import NuevoLoteForm from "@/components/admin/NuevoLoteForm";
import { Package, AlertTriangle } from "lucide-react";

export const metadata = { title: "Inventario – Elixir Natural" };

export default async function InventarioPage() {
  const { variantes } = await cargarInventario();
  const productos = variantes || [];
  const bajos = productos.filter(p => p.min_stock > 0 && p.stock <= p.min_stock && !["make_to_order","scheduled"].includes(p.modalidad));

  return (
    <div className="space-y-4">
      <PageHeader icon={Package} title="Inventario" />

      {bajos.length > 0 && (
        <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-3">
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle size={16} className="text-amber-600" />
            <span className="text-sm font-bold text-amber-800">Reponer</span>
          </div>
          <p className="text-xs text-amber-700">
            {bajos.map(p => p.producto).join(", ")}
          </p>
        </div>
      )}

      <div className="rounded-2xl border-2 border-beige-dark bg-white overflow-hidden">
        <InventarioFiltro productos={productos} />
      </div>

      <div className="rounded-2xl border-2 border-beige-dark bg-white overflow-hidden">
        <NuevoLoteForm productos={productos} />
      </div>
    </div>
  );
}
