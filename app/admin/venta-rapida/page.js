import { usuarioActual } from "../../../lib/guard";
import { listarParaVenta, listarVentasHoy } from "../../../lib/services/ventas";
import VentaRapidaPantalla from "../../../components/admin/VentaRapidaPantalla";
import { PageHeader } from "../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Venta rapida | Admin" };

export default async function PaginaVentaRapida() {
  await usuarioActual();
  const [productos, ventas] = await Promise.all([listarParaVenta(), listarVentasHoy()]);
  return (
    <div className="space-y-4">
      <PageHeader title="Venta rapida" subtitle="Venta en mostrador. El stock baja solo." />
      <VentaRapidaPantalla productos={productos} ventas={ventas} />
    </div>
  );
}
