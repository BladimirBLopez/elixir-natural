import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Phone, Calendar, MapPin, FileText } from "lucide-react";
import { usuarioActual } from "../../../../lib/guard";
import { obtenerPedido } from "../../../../lib/services/pedidos-admin";
import { fmt } from "../../../../lib/catalog";
import { EstadoBadge, PagoBadge, totalPedido } from "../../../../components/admin/pedido-ui";
import { Card, Section } from "../../../../components/admin/ui";
import PedidoAcciones from "../../../../components/admin/PedidoAcciones";
import PedidoPago from "../../../../components/admin/PedidoPago";
import PedidoWhatsApp from "../../../../components/admin/PedidoWhatsApp";
import BotonImprimir from "../../../../components/admin/BotonImprimir";
import { pasoPedido, metodoDe } from "../../../../lib/pedido-flujo.mjs";
import { getAjustes } from "../../../../lib/settings";

export const metadata = { title: "Pedido | Admin" };

export default async function AdminPedido({ params }) {
  const { id } = await params;
  const u = await usuarioActual();
  const p = await obtenerPedido(id);
  let logo = "";
  try { const aj = await getAjustes(); logo = aj.logo_url || ""; } catch {}
  if (!p) notFound();

  const porElaborar = p.items.filter((i) => i.produccionControlable && i.cantidadProducida < i.cantidad).length;
  const paso = pasoPedido({ estado: p.estado, pago: p.pago, metodo: metodoDe(p.entrega), porElaborar });
  const tonos = {
    ambar: "border-amber-300 bg-amber-50 text-amber-900",
    verde: "border-green-300 bg-green-50 text-green-900",
    rojo: "border-red-300 bg-red-50 text-red-900",
  };
  const terminado = ["entregado", "cancelado"].includes(p.estado);

  const thCls = "px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-coffee/50";
  const thR = "px-3 py-2 text-right text-xs font-semibold uppercase tracking-wider text-coffee/50";

  return (
    <div className="area-imprimir space-y-4">
      {/* --- Encabezado de impresion --- */}
      <div className="solo-imprimir border-b-2 border-forest pb-3">
        {logo ? <img src={logo} alt="Elixir Natural" className="h-14 w-auto" /> : <p className="font-serif text-2xl font-bold">Elixir Natural</p>}
        <p className="text-xs">WhatsApp 71312890 · leiva.wc@gmail.com</p>
        <p className="text-xs">elixirnatural.shop · Ticket de pedido</p>
      </div>

      {/* --- Volver --- */}
      <Link href="/admin/pedidos" className="no-imprimir inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-coffee hover:text-forest transition-colors">
        <ArrowLeft size={18} /> Pedidos
      </Link>

      {/* --- Cabecera del pedido --- */}
      <Card>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-coffee/50">Pedido</p>
            <h1 className="font-serif text-2xl font-bold text-forest">{p.id}</h1>
            <p className="mt-1 truncate text-lg font-bold text-forest-dark">{p.cliente}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            <EstadoBadge estado={p.estado} />
            <PagoBadge pago={p.pago} />
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 border-t-2 border-beige-dark pt-3 text-sm sm:grid-cols-2">
          {p.telefono && (
            <a href={"tel:" + p.telefono} className="flex items-center gap-2 rounded-xl bg-beige/40 px-3 py-2 text-coffee hover:bg-beige transition-colors">
              <Phone size={16} className="shrink-0 text-forest" /> {p.telefono}
            </a>
          )}
          <div className="flex items-center gap-2 rounded-xl bg-beige/40 px-3 py-2 text-coffee">
            <Calendar size={16} className="shrink-0 text-forest" /> {p.fecha}
          </div>
          {p.entrega && (
            <div className="flex items-center gap-2 rounded-xl bg-beige/40 px-3 py-2 text-coffee sm:col-span-2">
              <MapPin size={16} className="shrink-0 text-forest" /> {p.entrega}
            </div>
          )}
          {p.confirmado && (
            <div className="text-xs text-coffee/60 px-3">Confirmado: {p.confirmado}</div>
          )}
          {p.fechaEntrega && (
            <div className="text-xs text-coffee/60 px-3">Entrega programada: {p.fechaEntrega}</div>
          )}
        </div>
      </Card>

      {/* --- Qué hacer ahora --- */}
      {!terminado && (
        <div className={"no-imprimir rounded-2xl border-2 p-4 " + (tonos[paso.tono] || "border-beige-dark bg-beige text-coffee")}>
          <p className="text-lg font-bold">{paso.titulo}</p>
          <p className="mt-1 text-sm">{paso.detalle}</p>
        </div>
      )}

      {/* --- Acciones --- */}
      {!terminado && (
        <div className="no-imprimir space-y-3">
          {p.pago !== "verificado" && (
            <Card>
              <p className="mb-3 text-sm font-bold text-forest">
                Confirmar pago recibido
              </p>
              {u.role === "admin" ? (
                <PedidoPago
                  code={p.id}
                  pago={p.pago}
                  estado={p.estado}
                  esAdmin={true}
                  total={totalPedido(p)}
                />
              ) : (
                <p className="text-sm text-coffee/70">
                  El administrador debe verificar el pago.
                </p>
              )}
            </Card>
          )}

          <Card>
            <p className="mb-3 text-xs font-bold uppercase tracking-widest text-coffee/40">Estado del pedido</p>
            <PedidoAcciones code={p.id} estado={p.estado} pago={p.pago} esAdmin={u.role === "admin"} items={p.items} metodo={metodoDe(p.entrega)} />
          </Card>

          {p.pago === "verificado" && u.role === "admin" && (
            <details className="rounded-2xl border border-beige-dark bg-white p-4">
              <summary className="cursor-pointer text-sm font-semibold text-coffee">
                Otras operaciones de pago
              </summary>
              <div className="mt-3">
                <PedidoPago
                  code={p.id}
                  pago={p.pago}
                  estado={p.estado}
                  esAdmin={true}
                  total={totalPedido(p)}
                />
              </div>
            </details>
          )}

          <Card>
            <p className="mb-3 text-xs font-bold uppercase tracking-widest text-coffee/40">Comunicación</p>
            <div className="flex flex-wrap gap-2">
              <PedidoWhatsApp code={p.id} cliente={p.cliente} telefono={p.telefono} estado={p.estado} pago={p.pago} metodo={metodoDe(p.entrega)} porElaborar={porElaborar} total={totalPedido(p)} />
              <BotonImprimir texto="Imprimir ticket" />
            </div>
          </Card>
        </div>
      )}

      {/* --- Terminado: solo comunicación --- */}
      {terminado && (
        <div className="no-imprimir">
          <Card>
            <div className="flex flex-wrap gap-2">
              <PedidoWhatsApp code={p.id} cliente={p.cliente} telefono={p.telefono} estado={p.estado} pago={p.pago} metodo={metodoDe(p.entrega)} porElaborar={porElaborar} total={totalPedido(p)} />
              <BotonImprimir texto="Imprimir ticket" />
            </div>
          </Card>
        </div>
      )}

      {/* --- Productos: tabla profesional --- */}
      <Card className="overflow-hidden p-0">
        <div className="border-b-2 border-beige-dark bg-beige/30 px-4 py-3">
          <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-coffee/60">
            <FileText size={16} /> Productos ({p.items.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-beige-dark">
                <th className={thCls}>Cant.</th>
                <th className={thCls}>Producto</th>
                <th className={thR}>Precio</th>
                <th className={thR}>Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige-dark">
              {p.items.map((i, n) => (
                <tr key={n} className="hover:bg-beige/20 transition-colors">
                  <td className="px-3 py-3">
                    <span className="inline-flex h-8 min-w-[2rem] items-center justify-center rounded-lg bg-forest/10 px-2 text-xs font-bold text-forest">{i.cantidad}x</span>
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-bold text-forest-dark">{i.producto}</p>
                    <p className="text-xs text-coffee/50">{i.presentacion}</p>
                    {i.piezasPorPaquete > 1 && (
                      <p className="text-xs text-coffee/60">{i.piezasPorPaquete} pzas/paq · {i.cantidad * i.piezasPorPaquete} pzas total</p>
                    )}
                    {i.produccion && <p className="text-xs text-honey-dark">Elaboración: {i.produccion}</p>}
                    {i.desde && <p className="text-xs text-coffee/50">Desde {i.desde}{i.hasta ? " hasta " + i.hasta : ""}</p>}
                  </td>
                  <td className="px-3 py-3 text-right text-coffee/70">{fmt(i.precio)}</td>
                  <td className="px-3 py-3 text-right font-bold text-forest-dark">{fmt(i.cantidad * i.precio)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-beige-dark bg-beige/20">
                <td colSpan={3} className="px-3 py-3 text-right text-sm font-bold uppercase text-coffee/60">Total</td>
                <td className="px-3 py-3 text-right text-xl font-bold text-forest">{fmt(totalPedido(p))}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>

      {/* --- Nota --- */}
      {p.nota && (
        <Card>
          <p className="mb-1 text-xs font-bold uppercase tracking-widest text-coffee/40">Nota del cliente</p>
          <p className="text-sm text-coffee">{p.nota}</p>
        </Card>
      )}
    </div>
  );
}
