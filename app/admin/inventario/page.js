import { usuarioActual } from "../../../lib/guard";
import { cargarInventario } from "@/lib/services/inventario";
import { PageHeader } from "@/components/admin/ui";
import InventarioPanel from "@/components/admin/InventarioPanel";
import { Package, AlertTriangle, XCircle } from "lucide-react";

export const metadata = { title: "Inventario – Elixir Natural" };

export default async function InventarioPage() {
  await usuarioActual();
  const { variantes } = await cargarInventario();
  const productos = variantes || [];

  const soloStock = productos.filter(
    (v) => v.modalidad === "stock"
  );
  const agotados = soloStock.filter((v) => v.stock <= 0).length;
  const bajos = soloStock.filter((v) => v.stock > 0 && v.stock <= (v.min_stock || 0)).length;

  return (
    <div className="space-y-4">
      <PageHeader title="Inventario" subtitle={`${soloStock.length} productos con stock`} />

      {/* Métricas */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl bg-white border border-gray-100 p-3 text-center">
          <p className="text-2xl font-bold text-gray-800">{soloStock.length}</p>
          <p className="text-xs text-gray-500">Total</p>
        </div>
        <div className="rounded-xl bg-white border border-gray-100 p-3 text-center">
          <p className="text-2xl font-bold text-red-600">{agotados}</p>
          <p className="text-xs text-gray-500">Agotados</p>
        </div>
        <div className="rounded-xl bg-white border border-gray-100 p-3 text-center">
          <p className="text-2xl font-bold text-amber-600">{bajos}</p>
          <p className="text-xs text-gray-500">Stock bajo</p>
        </div>
      </div>

      <InventarioPanel variantes={productos} />
    </div>
  );
}
