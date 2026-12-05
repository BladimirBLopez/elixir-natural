import { listarClientes } from "../../../lib/services/clientes";
import { PageHeader, Card, EmptyState } from "../../../components/admin/ui";

export const metadata = { title: "Clientes | Admin" };
export const dynamic = "force-dynamic";

const bs = (n) => "Bs " + Number(n).toFixed(2).replace(/\.00$/, "");

function whatsapp(tel) {
  let d = String(tel || "").replace(/[^0-9]/g, "");
  if (d.length === 11 && d.startsWith("591")) d = d.slice(3);
  if (d.length === 8 && /^[67]/.test(d)) return "https://wa.me/591" + d;
  return null;
}

export default async function AdminClientes() {
  let clientes = [];
  try {
    clientes = await listarClientes();
  } catch (e) {
    return (
      <div className="space-y-4">
        <PageHeader title="Clientes" />
        <EmptyState title="No se pudo cargar" text="CLI-500: avisa al administrador." />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Clientes" subtitle="Salen solos de los pedidos. Nada que cargar a mano." />
      {clientes.length === 0 ? (
        <EmptyState title="Todavia no hay clientes" text="Aparecen cuando entra el primer pedido de la tienda." />
      ) : (
        <ul className="space-y-3">
          {clientes.map((c) => {
            const wa = whatsapp(c.telefono);
            return (
              <li key={c.clave}>
                <Card>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-forest">{c.nombre}</p>
                      <p className="text-xs text-coffee">{c.telefono}</p>
                      <p className="text-xs text-coffee">
                        {c.pedidos} {c.pedidos === 1 ? "pedido" : "pedidos"} · ultimo: {c.ultimo}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-forest">{bs(c.cobrado)}</p>
                      <p className="text-[10px] text-coffee">cobrado</p>
                    </div>
                  </div>
                  <div className="mt-2">
                    {wa ? (
                      <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-block rounded-lg border border-beige-dark px-3 py-2 text-xs font-semibold text-forest">WhatsApp</a>
                    ) : (
                      <span className="text-xs text-coffee">Telefono no valido</span>
                    )}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
