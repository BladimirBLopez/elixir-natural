import Link from "next/link";
import { ArrowLeft, PackageCheck } from "lucide-react";
import { usuarioActual } from "../../../../lib/guard";
import { cargarPorPreparar } from "../../../../lib/services/proveedores";
import { dia } from "../../../../lib/pedido-flujo.mjs";
import { PageHeader, Card, EmptyState } from "../../../../components/admin/ui";
import ListaProveedor from "../../../../components/admin/ListaProveedor";
import BotonImprimir from "../../../../components/admin/BotonImprimir";

export const dynamic = "force-dynamic";
export const metadata = { title: "Preparar | Admin" };

export default async function Preparar() {
  await usuarioActual();
  const grupos = await cargarPorPreparar();

  return (
    <div className="area-imprimir space-y-4">
      <Link href="/admin/pedidos" className="no-imprimir inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-coffee">
        <ArrowLeft size={18} /> Pedidos
      </Link>
      <PageHeader title="Preparar" subtitle="Solo pedidos pagados o de clientes que pagan después.">
        {grupos.length > 0 && <BotonImprimir />}
      </PageHeader>

      {grupos.length === 0 && <EmptyState icono={PackageCheck} title="No falta nada" text="Cuando confirmes un pedido, aquí verás qué preparar o pedir." />}

      {grupos.map((g) => (
        <Card key={g.clave}>
          <p className="text-lg font-bold text-forest">{g.proveedor}</p>
          <p className={"text-sm " + (g.atrasado ? "font-semibold text-red-700" : "text-coffee/70")}>
            {g.fecha ? (g.atrasado ? "Atrasado: era para el " : "Para el ") + dia(g.fecha) : "Sin fecha"}
          </p>
          <ul className="mt-3 space-y-1 text-base font-semibold text-coffee">
            {g.productos.map((x) => <li key={x}>{x}</li>)}
          </ul>
          <p className="mt-3 flex flex-wrap gap-x-3 text-sm">
            {g.codigos.map((c) => <Link key={c} href={"/admin/pedidos/" + c} className="inline-flex min-h-[44px] items-center text-forest underline">{c}</Link>)}
          </p>
          <ListaProveedor g={g} />
        </Card>
      ))}
    </div>
  );
}
