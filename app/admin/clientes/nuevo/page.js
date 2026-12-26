import { exigirAdmin } from "../../../../lib/guard";
import NuevoClienteForm from "../../../../components/admin/NuevoClienteForm";
import { PageHeader } from "../../../../components/admin/ui";

export const metadata = { title: "Nuevo cliente | Admin" };
export const dynamic = "force-dynamic";

export default async function NuevoClientePage() {
  await exigirAdmin();
  return (
    <div className="space-y-4">
      <PageHeader title="Nuevo cliente" subtitle="Crea la ficha y configura si puede pagar después." />
      <NuevoClienteForm />
    </div>
  );
}
