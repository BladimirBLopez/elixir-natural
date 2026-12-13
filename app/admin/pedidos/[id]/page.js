import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Phone, Calendar, MapPin } from "lucide-react";
import { usuarioActual } from "../../../../lib/guard";
import { obtenerPedido } from "../../../../lib/services/pedidos-admin";
import { fmt } from "../../../../lib/catalog";
import { EstadoBadge, PagoBadge, totalPedido } from "../../../../components/admin/pedido-ui";
import { Card } from "../../../../components/admin/ui";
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
  const tonos = { ambar: "bg-amber-100 text-amber-900", verde: "bg-green-100 text-green-900", rojo: "bg-red-100 text-red-900" };
  const terminado = ["entregado", "cancelado"].includes(p.estado);

  return (
    <div className="area-imprimir space-y-4">
      {/* --- Encabezado de impresion --- */}
      <div className="solo-imprimir border-b-2 border-forest pb-3">
        {logo ? <img src={logo} alt="Elixir Natural" className="h-14 w-auto" /> : <p className="font-serif text-2xl font-bold">Elixir Natural</p>}
        <p className="text-xs">WhatsApp 71312890 · leiva.wc@gmail.com</p>
        <p className="text-xs">elixirnatural.shop · Ticket de pedido</p>
      </div>

      {/* --- Volver --- */}
      <Link href="/admin/pedidos" className="no-imprimir inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-coffee">
        <ArrowLeft size={18} />
        Pedidos
      </Link>

      {/* --- Info del pedido --- */}
      <Card>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-serif text-3xl font-bold text-forest">{p.id}</h1>
            <p className="mt-1 truncate text-base font-semibold text-coffee">{p.cliente}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            <EstadoBadge estado={p.estado} />
            <PagoBadge pago={p.pago} />
          </div>
        </div>
        <ul className="mt-3 space-y-1.5 border-t border-beige-dark pt-3 text-sm text-coffee/80">
          {p.telefono && <li className="flex items-center gap-2"><Phone size={16} className="shrink-0 text-coffee/50" />{p.telefono}</li>}
          <li className="flex items-center gap-2"><Calendar size={16} className="shrink-0 text-coffee/50" />{p.fecha}</li>
          {p.confirmado && <li>Confirmado: {p.confirmado}</li>}
          {p.fechaEntrega && <li>Entrega programada: {p.fechaEntrega}</li>}
          {p.entrega && <li className="flex items-center gap-2"><MapPin size={16} className="shrink-0 text-coffee/50" />{p.entrega}</li>}
        </ul>
      </Card>

      {/* --- Que hacer ahora (solo si no esta terminado) --- */}
      {!terminado && (
        <div className={"no-imprimir rounded-2xl p-4 " + (tonos[paso.tono] || "bg-beige text-coffee")}>
          <p className="text-lg font-bold">{paso.titulo}</p>
          <p className="mt-1 text-sm">{paso.detalle}</p>
        </div>
      )}

      {/* --- Acciones organizadas --- */}
      {!terminado && (
        <div className="no-imprimir space-y-3">
          <Card>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-coffee/50">Pago</p>
            <PedidoPago code={p.id} pago={p.pago} estado={p.estado} esAdmin={u.role === "admin"} />
          </Card>

          <Card>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-coffee/50">Estado del pedido</p>
            <PedidoAcciones code={p.id} estado={p.estado} pago={p.pago} esAdmin={u.role === "admin"} items={p.items} metodo={metodoDe(p.entrega)} />
          </Card>

          <Card>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-coffee/50">Comunicacion</p>
            <div className="flex flex-wrap gap-2">
              <PedidoWhatsApp code={p.id} cliente={p.cliente} telefono={p.telefono} estado={p.estado} pago={p.pago} metodo={metodoDe(p.entrega)} />
              <BotonImprimir texto="Imprimir ticket" />
            </div>
          </Card>
        </div>
      )}

      {/* --- Si ya termino, solo WhatsApp e imprimir --- */}
      {terminado && (
        <div className="no-imprimir">
          <Card>
            <div className="flex flex-wrap gap-2">
              <PedidoWhatsApp code={p.id} cliente={p.cliente} telefono={p.telefono} estado={p.estado} pago={p.pago} metodo={metodoDe(p.entrega)} />
              <BotonImprimir texto="Imprimir ticket" />
            </div>
          </Card>
        </div>
      )}

      {/* --- Productos --- */}
      <Card>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-coffee/70">Productos</h2>
        <ul className="divide-y divide-beige-dark text-sm text-coffee">
          {p.items.map((i, n) => (
            <li key={n} className="flex items-center gap-3 py-2.5">
              <span className="flex h-8 min-w-[2rem] shrink-0 items-center justify-center rounded-lg bg-beige px-1.5 text-xs font-bold text-forest">{i.cantidad}x</span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-forest">{i.producto}</span>
                <span className="block text-xs text-coffee/60">{i.presentacion}</span>
                {i.piezasPorPaquete > 1 && (
                  <span className="block text-xs text-coffee">
                    {i.piezasPorPaquete} piezas por paquete · Total: {i.cantidad * i.piezasPorPaquete} piezas
                  </span>
                )}
                {i.modalidad && (
                  <span className="block text-xs font-medium text-forest">{i.modalidad}</span>
                )}
                {i.produccion && (
                  <span className="block text-xs text-honey-dark">Elaboracion: {i.produccion}</span>
                )}
                {i.desde && (
                  <span className="block text-xs text-coffee">Desde: {i.desde}</span>
                )}
                {i.hasta && (
                  <span className="block text-xs text-coffee">Hasta: {i.hasta}</span>
                )}
                {i.porElaborar && !i.modalidad && (
                  <span className="block text-xs text-honey-dark">Encargo antiguo sin clasificar</span>
                )}
              </span>
              <span className="shrink-0 font-semibold">{fmt(i.cantidad * i.precio)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 flex items-center justify-between border-t border-beige-dark pt-3">
          <span className="text-sm font-semibold text-coffee">Total</span>
          <span className="text-2xl font-bold text-forest">{fmt(totalPedido(p))}</span>
        </p>
      </Card>

      {p.nota && (
        <Card>
          <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-coffee/70">Nota del pedido</h2>
          <p className="text-sm text-coffee">{p.nota}</p>
        </Card>
      )}
    </div>
  );
}
