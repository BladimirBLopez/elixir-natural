import { cargarInventario } from "@/lib/services/inventario";
import { PageHeader } from "@/components/admin/ui";
import InventarioPanel from "@/components/admin/InventarioPanel";
import { Boxes } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Inventario – Elixir Natural" };

export default async function InventarioPage() {
  const { variantes } = await cargarInventario();
  const productos = variantes || [];

  const soloStock = productos.filter(
    (p) => !["make_to_order", "scheduled"].includes(p.modalidad)
  );
  const agotados = soloStock.filter((p) => p.stock === 0).length;
  const bajos = soloStock.filter(
    (p) => p.min_stock > 0 && p.stock > 0 && p.stock <= p.min_stock
  ).length;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Inventario"
        subtitle={soloStock.length + " productos con stock"}
      />

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl border border-beige-dark bg-white p-3 text-center">
          <p className="text-2xl font-bold text-forest">{soloStock.length}</p>
          <p className="text-[11px] text-coffee/50">Total</p>
        </div>
        <div className="rounded-2xl border border-red-200 bg-red-50 p-3 text-center">
          <p className="text-2xl font-bold text-red-600">{agotados}</p>
          <p className="text-[11px] text-red-600/70">Agotados</p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-center">
          <p className="text-2xl font-bold text-amber-600">{bajos}</p>
          <p className="text-[11px] text-amber-600/70">Stock bajo</p>
        </div>
      </div>

      <InventarioPanel productos={productos} />
    </div>
  );
}
