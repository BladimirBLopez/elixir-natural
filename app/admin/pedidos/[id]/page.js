import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Phone, MapPin, Store, CalendarCheck, StickyNote } from "lucide-react";
import { usuarioActual } from "../../../../lib/guard";
import { obtenerPedido } from "../../../../lib/services/pedidos-admin";
import { fmt } from "../../../../lib/catalog";
import { MarcasPedido, ProgresoPedido, totalPedido } from "../../../../components/admin/pedido-ui";
import { Card } from "../../../../components/admin/ui";
import PedidoAcciones from "../../../../components/admin/PedidoAcciones";
import PedidoWhatsApp from "../../../../components/admin/PedidoWhatsApp";
import DocumentoPedido from "../../../../components/admin/DocumentoPedido";
import EliminarPedido from "../../../../components/admin/EliminarPedido";
import { pasoPedido, tareaPedido, metodoDe, dia } from "../../../../lib/pedido-flujo.mjs";

export const metadata = { title: "Pedido | Admin" };

const TONOS = { ambar: "border-t-amber-500", verde: "border-t-green-600", rojo: "border-t-red-600" };

function Dato({ icono: Icono, children }) {
  return <div className="flex items-start gap-3 text-sm text-coffee"><Icono size={18} className="mt-0.5 shrink-0 text-forest" /><div className="min-w-0 flex-1 break-words">{children}</div></div>;
}

export default async function AdminPedido({ params }) {
  const { id } = await params;
  const u = await usuarioActual();
  const p = await obtenerPedido(id);
  if (!p) notFound();

  const metodo = metodoDe(p.entrega);
  const situacion = { estado: p.estado, pago: p.pago, metodo, porElaborar: p.items.filter((i) => i.falta).length, alRecoger: p.alRecoger, pagoDespues: p.pagoDespues, comprobante: p.comprobante?.estado };
  const tarea = tareaPedido(situacion);
  const paso = pasoPedido(situacion);
  const terminado = ["entregado", "cancelado"].includes(tarea);
  const total = totalPedido(p);
  const esAdmin = u.role === "admin";

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <Link href="/admin/pedidos" className="-my-2 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-coffee hover:text-forest">
        <ArrowLeft size={18} /> Pedidos
      </Link>

      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="break-words text-2xl font-bold tracking-tight text-forest-dark">{p.cliente}</h1>
          <p className="mt-0.5 text-sm text-coffee/70">{p.id} · {p.fecha}</p>
          <div className="mt-2 flex flex-wrap gap-2"><MarcasPedido situacion={situacion} total={total} /></div>
        </div>
        <p className="shrink-0 text-2xl font-bold tracking-tight text-forest">{fmt(total)}</p>
      </header>

      {p.estado !== "cancelado" && <ProgresoPedido situacion={situacion} />}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4 lg:col-start-2 lg:row-start-1">
          <Card className={"border-t-4 " + (TONOS[paso.tono] || "")}>
            <h2 className="text-lg font-bold text-forest-dark">{terminado ? paso.titulo : "Ahora: " + paso.titulo.toLowerCase()}</h2>
            <p className="mb-4 mt-1 text-sm text-coffee/80">{paso.detalle}</p>
            <PedidoAcciones pedido={p} tarea={tarea} esAdmin={esAdmin} />
          </Card>
          <div className="space-y-2">
            <PedidoWhatsApp code={p.id} cliente={p.cliente} telefono={p.telefono} total={total} {...situacion} />
            <DocumentoPedido code={p.id} />
          </div>
        </div>

        <div className="space-y-4 lg:col-start-1 lg:row-start-1">
          <Card className="overflow-hidden !p-0">
            <h2 className="border-b border-beige-dark px-4 py-3 text-sm font-bold text-forest-dark">Productos</h2>
            <ul className="divide-y divide-beige-dark">
              {p.items.map((i) => (
                <li key={i.itemId} className="flex items-start gap-3 px-4 py-3">
                  <span className="flex h-8 min-w-[2rem] shrink-0 items-center justify-center rounded-lg bg-forest/10 px-1.5 text-sm font-bold text-forest">{i.cantidad}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-forest-dark">{i.producto}</p>
                    <p className="text-sm text-coffee/70">{i.presentacion} · {fmt(i.precio)}{i.piezas > 1 ? " · " + i.cantidad * i.piezas + " piezas" : ""}</p>
                    {!terminado && <p className="text-sm text-honey-dark">{i.proveedor} · {i.cuando}</p>}
                  </div>
                  <p className="shrink-0 font-semibold text-forest-dark">{fmt(i.cantidad * i.precio)}</p>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="space-y-3">
            <h2 className="text-sm font-bold text-forest-dark">Entrega</h2>
            {p.telefono && /\d/.test(p.telefono) && <Dato icono={Phone}><a href={"tel:" + p.telefono} className="font-semibold text-forest underline underline-offset-4">{p.telefono}</a></Dato>}
            <Dato icono={metodo === "recojo" ? Store : MapPin}>
              {metodo === "recojo" ? "Lo recoge en la tienda" : p.entrega.replace(/^Entrega: /, "")}
              {p.ubicacion && <a href={"https://www.google.com/maps?q=" + p.ubicacion} target="_blank" rel="noopener noreferrer" className="mt-1 block font-semibold text-forest underline underline-offset-4">Abrir mapa</a>}
            </Dato>
            {p.fechaEntrega && !terminado && <Dato icono={CalendarCheck}>Prometido para el <strong>{dia(p.fechaEntrega)}</strong></Dato>}
            {p.nota && <Dato icono={StickyNote}>{p.nota}</Dato>}
          </Card>

          {esAdmin && <EliminarPedido code={p.id} cliente={p.cliente} total={fmt(total)} conDinero={p.conDinero} anulado={p.estado === "cancelado"} entregado={p.estado === "entregado" || p.items.some((i) => i.entregado)} />}
        </div>
      </div>
    </div>
  );
}
