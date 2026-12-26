import { exigirAdmin } from "../../../../lib/guard";
import { listarClientesParaPedido } from "../../../../lib/services/clientes";
import { listarParaPedidoManual } from "../../../../lib/services/ventas";
import NuevoPedidoManual from "../../../../components/admin/NuevoPedidoManual";
import { PageHeader } from "../../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Nuevo pedido | Admin" };

export default async function NuevoPedidoPage() {
  await exigirAdmin();
  const [clientes, productos] = await Promise.all([
    listarClientesParaPedido(),
    listarParaPedidoManual(),
  ]);
  return (
    <div className="space-y-4">
      <PageHeader title="Nuevo pedido" subtitle="Registra un pedido para un cliente conocido o nuevo." />
      <NuevoPedidoManual clientes={clientes} productos={productos} />
    </div>
  );
}
