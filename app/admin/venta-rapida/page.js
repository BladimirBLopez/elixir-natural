import { usuarioActual } from "../../../lib/guard";
import { listarParaVenta } from "../../../lib/services/ventas";
import VentaRapida from "../../../components/admin/VentaRapida";
import { PageHeader } from "../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Venta rapida | Admin" };

export default async function PaginaVentaRapida() {
  await usuarioActual();
  const productos = await listarParaVenta();
  return (
    <div className="space-y-4">
      <PageHeader title="Venta rapida" subtitle="Venta en mostrador. Baja el stock del lote que vence primero." />
      <VentaRapida productos={productos} />
    </div>
  );
}
