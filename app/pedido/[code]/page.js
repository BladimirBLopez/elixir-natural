"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { buscarPedido } from "./actions";
import PagoQR from "../../../components/PagoQR";
import SubirComprobante from "../../../components/SubirComprobante";
import { dia } from "../../../lib/pedido-flujo.mjs";
import WhatsAppIcon from "../../../components/WhatsAppIcon";
import { Package, ChefHat, Truck, CheckCircle2, XCircle, Leaf, Search } from "lucide-react";

const pasos = [
  { key: "pendiente", label: "Recibido", icon: Package },
  { key: "preparando", label: "Preparando", icon: ChefHat },
  { key: "enviado", label: "En camino", icon: Truck },
  { key: "entregado", label: "Entregado", icon: CheckCircle2 },
];
const WA = process.env.NEXT_PUBLIC_WHATSAPP || "59171312890";
const money = (n) => "Bs " + Number(n).toFixed(2);

export default function SeguimientoPedido() {
  const { code } = useParams();
  const [digits, setDigits] = useState("");
  const [pedido, setPedido] = useState(null);
  const [error, setError] = useState("");
  const [buscando, setBuscando] = useState(false);

  // Recien comprado en este celular: se abre sin pedir los 4 digitos
  useEffect(() => {
    try {
      const u = JSON.parse(localStorage.getItem("elixir-last-order") || "null");
      if (u?.digitos && u.code === String(code).toUpperCase()) { setDigits(u.digitos); buscar(null, u.digitos); }
    } catch (e) {}
  }, [code]);

  async function buscar(e, d = digits) {
    if (e) e.preventDefault();
    setBuscando(true); setError("");
    let r;
    try { r = await buscarPedido(code, d); } catch (err) { r = { ok: false, mensaje: "No hay conexión. Intenta otra vez." }; }
    setBuscando(false);
    if (!r.ok) return setError(r.mensaje);
    setPedido(r.pedido);
  }

  if (!pedido) return (
    <main className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-3xl border border-beige-dark bg-white p-8 shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-forest/10">
          <Search size={28} className="text-forest" />
        </div>
        <h1 className="mt-4 text-center font-serif text-2xl font-bold text-forest">Seguimiento de pedido</h1>
        <p className="mt-1 text-center text-sm text-coffee/60">Código: <strong className="text-forest">{code?.toUpperCase()}</strong></p>
        <form onSubmit={buscar} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-forest">Últimos 4 dígitos de tu celular</label>
            <input type="text" inputMode="numeric" maxLength={4} pattern="[0-9]{4}"
              className="mt-2 block w-full rounded-xl border border-forest/20 bg-cream px-4 py-3.5 text-center text-xl tracking-[0.3em] font-semibold text-forest placeholder:text-coffee/30 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
              value={digits} onChange={e => setDigits(e.target.value.replace(/\D/g,"").slice(0,4))}
              placeholder="••••" required autoFocus />
          </div>
          {error && <p className="rounded-xl bg-red-50 p-3 text-center text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={buscando || digits.length < 4}
            className="btn-primary w-full disabled:opacity-60">
            {buscando ? "Buscando..." : "Ver mi pedido"}
          </button>
        </form>
        <p className="mt-4 text-center text-xs text-coffee/40">Por seguridad verificamos tu identidad</p>
      </div>
    </main>
  );

  const idx = Math.max(0, pasos.findIndex(p => p.key === pedido.estado));
  const wa = "https://wa.me/" + WA + "?text=" + encodeURIComponent("Hola Elixir Natural, te escribo por mi pedido " + pedido.code + ".");
  const cancelado = pedido.estado === "cancelado";

  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <div className="rounded-3xl border border-beige-dark bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-serif text-2xl font-bold text-forest">Pedido {pedido.code}</h1>
            <p className="mt-0.5 text-sm text-coffee/50">
              {new Date(pedido.fecha).toLocaleDateString("es-BO", { day: "numeric", month: "long", year: "numeric" })}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-forest/10">
            <Leaf size={20} className="text-forest" />
          </div>
        </div>

        {cancelado ? (
          <div className="mt-6 rounded-2xl bg-red-50 p-5 text-center">
            <XCircle size={40} className="mx-auto text-red-400" />
            <p className="mt-2 font-serif text-lg font-bold text-red-700">{pedido.titulo}</p>
            <p className="mt-1 text-sm text-red-700">{pedido.detalle}</p>
          </div>
        ) : (
          <div className="mt-8">
            <div className="relative flex items-center justify-between">
              <div className="absolute left-[20px] right-[20px] top-[20px] h-0.5 bg-forest/10" />
              <div className="absolute left-[20px] top-[20px] h-0.5 bg-forest transition-all duration-500"
                style={{ width: idx <= 0 ? "0%" : idx >= 3 ? "calc(100% - 40px)" : `calc(${(idx / 3) * 100}% - ${40 * idx / 3}px)` }} />
              {pasos.map((p, i) => {
                const Icon = p.icon;
                const activo = i <= idx;
                return (
                  <div key={p.key} className="relative z-10 flex flex-col items-center gap-2">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${activo ? "bg-forest text-beige shadow-md shadow-forest/20" : "bg-beige border-2 border-forest/10 text-forest/30"}`}>
                      <Icon size={18} />
                    </div>
                    <span className={`text-xs font-medium ${activo ? "text-forest" : "text-coffee/35"}`}>{p.label}</span>
                  </div>
                );
              })}
            </div>
            <div className="mt-6 rounded-2xl bg-forest/5 p-4">
              <p className="font-serif text-lg font-bold text-forest">{pedido.titulo}</p>
              <p className="mt-1 text-sm text-coffee/80">{pedido.detalle}</p>
            </div>
          </div>
        )}

        {pedido.pagaHasta && <p className="mt-4 rounded-xl bg-honey/20 p-3 text-center text-sm font-medium text-honey-dark">Tienes hasta el {new Date(pedido.pagaHasta).toLocaleString("es-BO", { timeZone: "America/La_Paz", weekday: "long", day: "numeric", hour: "2-digit", minute: "2-digit" })}</p>}
        {pedido.qr && <PagoQR qr={pedido.qr} total={pedido.total} />}
        {pedido.tarea === "cobrar" && pedido.estado === "pendiente" && <SubirComprobante code={pedido.code} digitos={digits} alSubir={setPedido} />}
        <a href={wa} target="_blank" rel="noopener noreferrer" className="mt-4 flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 font-semibold text-white">
          <WhatsAppIcon size={20} /> Escribir por WhatsApp
        </a>

        {pedido.partes.map((parte) => (
          <div key={parte.clave} className="mt-8 space-y-2">
            <p className="text-sm font-semibold text-forest">
              {pedido.metodo === "recojo" ? "Lo recoges" : "Lo entrega " + parte.quien}
            </p>
            {parte.items.map((item, i) => (
              <div key={i} className="flex items-center justify-between rounded-xl bg-cream/70 px-4 py-3">
                <div>
                  <p className="font-medium text-forest">{item.name}</p>
                  <p className="text-sm text-coffee/70">{item.label} × {item.qty}</p>
                  {!cancelado && pedido.estado !== "entregado" && <p className="mt-0.5 text-sm text-honey-dark">{item.cuando}</p>}
                </div>
                <p className="shrink-0 pl-3 font-semibold text-forest">{money(item.price * item.qty)}</p>
              </div>
            ))}
          </div>
        ))}
        {pedido.metodo === "entrega" && !cancelado && <p className="mt-4 text-sm text-coffee/70">El costo del envío se coordina aparte{pedido.partes.length > 1 ? ", uno por cada entrega" : ""}.</p>}

        <div className="mt-5 flex items-center justify-between border-t border-forest/10 pt-4">
          <span className="font-medium text-coffee/70">Total</span>
          <span className="font-serif text-2xl font-bold text-forest">{money(pedido.total)}</span>
        </div>

        {pedido.pagado > 0 && (
          <div className={`mt-3 flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium ${pedido.pagado >= pedido.total ? "bg-forest/10 text-forest" : "bg-honey/20 text-honey-dark"}`}>
            <CheckCircle2 size={16} />
            Pagado: {money(pedido.pagado)} {pedido.pagado >= pedido.total ? " — Completo" : ""}
          </div>
        )}
      </div>

      <p className="mt-4 text-center text-xs text-coffee/40">Hola {pedido.nombre}, gracias por tu compra</p>
    </main>
  );
}
