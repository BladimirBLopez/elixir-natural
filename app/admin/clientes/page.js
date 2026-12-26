import { usuarioActual } from "../../../lib/guard";
import { Users, AlertTriangle, MessageCircle, Phone } from "lucide-react";
import { listarClientes } from "../../../lib/services/clientes";
import { actualizarPagoDespuesAccion } from "./actions";
import ClienteAcciones from "../../../components/admin/ClienteAcciones";
import { PageHeader, Card, EmptyState, Boton, claseBoton } from "../../../components/admin/ui";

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
  await usuarioActual();
  let clientes = [];
  try {
    clientes = await listarClientes();
  } catch (e) {
    return (
      <div className="space-y-4">
        <PageHeader title="Clientes" />
        <EmptyState icono={AlertTriangle} title="No se pudo cargar" text="CLI-500: avisa al administrador." />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Clientes" subtitle="Clientes registrados y creados desde pedidos o el panel.">
        <Boton href="/admin/clientes/nuevo">Nuevo cliente</Boton>
      </PageHeader>
      {clientes.length === 0 ? (
        <EmptyState icono={Users} title="Todavia no hay clientes" text="Crea el primero o aparece cuando entra un pedido." />
      ) : (
        <ul className="space-y-3">
          {clientes.map((c) => {
            const wa = whatsapp(c.telefono);
            const inicial = String(c.nombre || "?").trim().charAt(0).toUpperCase() || "?";
            return (
              <li key={c.clave}>
                <Card>
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-beige text-base font-bold text-forest">
                      {inicial}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-forest">{c.nombre}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-coffee/70">
                        <Phone size={12} className="shrink-0" />
                        {c.telefono}
                      </p>
                      <p className="mt-0.5 text-xs text-coffee/70">
                        {c.pedidos} {c.pedidos === 1 ? "pedido" : "pedidos"} · ultimo: {c.ultimo}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-lg font-bold text-forest">{bs(c.cobrado)}</p>
                      <p className="text-xs text-coffee/60">cobrado</p>
                    </div>
                  </div>
                  <div className="mt-3 border-t border-beige-dark pt-3">
                    <div className="flex flex-wrap gap-2">
                      {wa ? (
                        <a href={wa} target="_blank" rel="noopener noreferrer" className={claseBoton("secundario")}>
                          <MessageCircle size={18} />
                          WhatsApp
                        </a>
                      ) : (
                        <span className="text-xs text-coffee/70">Telefono no valido</span>
                      )}
                      <form action={actualizarPagoDespuesAccion}>
                        <input type="hidden" name="id" value={c.id} />
                        <input type="hidden" name="permitido" value={c.puedePagarDespues ? "no" : "si"} />
                        <button type="submit" className={claseBoton(c.puedePagarDespues ? "secundario" : "principal")}>
                          {c.puedePagarDespues ? "Quitar pago después" : "Permitir pagar después"}
                        </button>
                      </form>
                      <ClienteAcciones cliente={c} />
                    </div>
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
