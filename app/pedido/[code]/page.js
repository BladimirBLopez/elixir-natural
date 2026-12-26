"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { buscarPedido } from "./actions";
import PagoQR from "../../../components/PagoQR";
import SubirComprobante from "../../../components/SubirComprobante";
import { dia } from "../../../lib/pedido-flujo.mjs";
import WhatsAppIcon from "../../../components/WhatsAppIcon";
import { Package, ChefHat, Truck, CheckCircle2, XCircle, Search } from "lucide-react";

const pasos = [
  { key: "confirmado", label: "Confirmado", icon: Package },
  { key: "preparando", label: "Preparando", icon: ChefHat },
  { key: "enviado", label: "En camino", icon: Truck },
  { key: "entregado", label: "Entregado", icon: CheckCircle2 },
];
const WA = process.env.NEXT_PUBLIC_WHATSAPP || "59171312890";
const money = (n) => "Bs " + Number(n).toFixed(2).replace(/\.00$/, "");

export default function SeguimientoPedido() {
  const { code } = useParams();
  const [digits, setDigits] = useState("");
  const [pedido, setPedido] = useState(null);
  const [error, setError] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [abriendo, setAbriendo] = useState(true);

  // Recien comprado en este celular: se abre sin pedir los 4 digitos
  useEffect(() => {
    try {
      const u = JSON.parse(localStorage.getItem("elixir-last-order") || "null");
      if (u?.digitos && u.code === String(code).toUpperCase()) { setDigits(u.digitos); buscar(null, u.digitos).finally(() => setAbriendo(false)); return; }
    } catch (e) {}
    setAbriendo(false);
  }, [code]);

  // Se actualiza sola: seguido mientras la tienda debe responder, y al volver a la pagina
  const tarea = pedido?.tarea;
  useEffect(() => {
    if (!tarea || ["entregado", "cancelado"].includes(tarea)) return;
    let vivo = true, veces = 0, reloj;
    const parar = () => { clearInterval(reloj); document.removeEventListener("visibilitychange", mirar); };
    async function mirar() {
      if (document.hidden) return;
      try {
        const r = await buscarPedido(code, digits);
        if (!vivo) return;
        if (r.ok) setPedido(r.pedido); else parar();
      } catch (e) {}
    }
    document.addEventListener("visibilitychange", mirar);
    if (["revisar_pago", "confirmar"].includes(tarea)) reloj = setInterval(() => { if (++veces > 60) clearInterval(reloj); else mirar(); }, 20000);
    return () => { vivo = false; parar(); };
  }, [tarea, code]);

  async function buscar(e, d = digits) {
    if (e) e.preventDefault();
    setBuscando(true); setError("");
    let r;
    try { r = await buscarPedido(code, d); } catch (err) { r = { ok: false, mensaje: "No hay conexión. Intenta otra vez." }; }
    setBuscando(false);
    if (!r.ok) return setError(r.mensaje);
    setPedido(r.pedido);
  }

  // Deja atras el QR y sube la pantalla para que se vea que ya se recibio
  function comprobanteSubido(p) {
    setPedido(p);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  if (!pedido && abriendo) return <main className="flex min-h-[60vh] items-center justify-center text-coffee" aria-live="polite">Abriendo tu pedido...</main>;

  if (!pedido) return (
    <main className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-3xl border border-beige-dark bg-white p-8 shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-forest/10">
          <Search size={28} className="text-forest" />
        </div>
        <h1 className="mt-4 text-center font-serif text-2xl font-bold text-forest">Seguimiento de pedido</h1>
        <p className="mt-1 text-center text-sm text-coffee/80">Código: <strong className="text-forest">{code?.toUpperCase()}</strong></p>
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
        <p className="mt-4 text-center text-xs text-coffee/80">Por seguridad verificamos tu identidad</p>
      </div>
    </main>
  );

  // Quien recoge no tiene paso "En camino"
  const camino = pasos.filter((p) => p.key !== "enviado" || pedido.metodo === "entrega");
  const idx = Math.max(0, camino.findIndex((p) => p.key === pedido.estado)), fin = camino.length - 1;
  const wa = "https://wa.me/" + WA + "?text=" + encodeURIComponent("Hola Elixir Natural, te escribo por mi pedido " + pedido.code + ".");
  const cancelado = pedido.estado === "cancelado";

  // Nunca promete antes de lo posible
  const fecha = [pedido.estimada, pedido.fechaPedida].filter(Boolean).sort().pop();
  const pagar = pedido.tarea === "cobrar" && pedido.estado === "pendiente";
  const pagarDespues = pedido.pagoDespues && ["preparar", "recoger", "enviar", "en_camino", "debe"].includes(pedido.tarea) && pedido.pagado < pedido.total;
  const vence = pedido.pagaHasta && new Date(pedido.pagaHasta).toLocaleString("es-BO", { timeZone: "America/La_Paz", weekday: "long", day: "numeric", hour: "2-digit", minute: "2-digit" });
  const cantidad = pedido.partes.reduce((n, x) => n + x.items.reduce((m, i) => m + i.qty, 0), 0);

  const detalle = (
    <>
      {fecha && !cancelado && pedido.estado !== "entregado" && <p className="mt-4 text-sm text-coffee">{pedido.estado === "pendiente" ? "Fecha estimada" : pedido.metodo === "recojo" ? "Listo para recoger" : "Entrega"}: <strong>{dia(fecha)}</strong></p>}
      {pedido.partes.map((parte) => (
        <div key={parte.clave} className="mt-4 space-y-2">
          {pedido.partes.length > 1 && <p className="text-sm font-semibold text-forest">Lo entrega {parte.quien}</p>}
          {parte.items.map((item, i) => (
            <div key={i} className="flex items-center justify-between rounded-xl bg-cream px-4 py-3">
              <div>
                <p className="font-medium text-forest">{item.name}</p>
                <p className="text-sm text-coffee">{item.label} × {item.qty}</p>
                {!pagar && !cancelado && pedido.estado !== "entregado" && pedido.estado !== "pendiente" && <p className="mt-0.5 text-sm text-coffee">{item.cuando}</p>}
              </div>
              <p className="shrink-0 pl-3 font-semibold text-forest">{money(item.price * item.qty)}</p>
            </div>
          ))}
        </div>
      ))}
    </>
  );

  return (
    <main className="mx-auto max-w-md px-4 py-6">
      <div className="rounded-3xl border border-beige-dark bg-white p-5 shadow-sm">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="font-serif text-xl font-bold text-forest">Pedido {pedido.code}</h1>
          {!pagar && <p className="text-sm text-coffee">{new Date(pedido.fecha).toLocaleDateString("es-BO", { timeZone: "America/La_Paz", day: "numeric", month: "long" })}</p>}
        </div>

        {pagar && pedido.qr && (
          <>
            <PagoQR pedido={pedido} digitos={digits} alSubir={comprobanteSubido} />
            {vence && <p className="mt-4 text-center text-sm text-coffee">Tienes hasta el <strong>{vence}</strong></p>}
            <details className="mt-4 border-t border-beige-dark pt-4">
              <summary className="cursor-pointer text-sm font-semibold text-forest">Ver mi pedido ({cantidad} {cantidad === 1 ? "producto" : "productos"})</summary>
              {detalle}
            </details>
          </>
        )}

        {pagar && !pedido.qr && <p className="mt-5 rounded-2xl bg-beige p-4 text-sm text-coffee">Tu pedido está registrado. Escríbenos por WhatsApp y te pasamos los datos para pagar <strong>{money(pedido.total)}</strong>.</p>}

        {pagarDespues && (
          <div className="mt-5 rounded-2xl border border-beige-dark bg-white p-4">
            <p className="font-semibold text-forest">Pago posterior</p>
            {pedido.rechazado && <p className="mt-1 text-sm font-semibold text-red-700">El comprobante anterior no coincide. Sube el correcto o escríbenos.</p>}
            <p className="mt-1 text-sm text-coffee">Cuando pagues, sube el comprobante aquí.</p>
            <SubirComprobante code={pedido.code} digitos={digits} alSubir={comprobanteSubido} />
          </div>
        )}

        {!pagar && (
          <>
            <div aria-live="polite" className={"mt-5 rounded-2xl p-5 text-center " + (cancelado ? "bg-red-50 text-red-800" : "bg-forest/10 text-forest")}>
              {cancelado ? <XCircle size={36} className="mx-auto" /> : <CheckCircle2 size={36} className="mx-auto" />}
              <p className="mt-2 font-serif text-xl font-bold">{pedido.titulo}</p>
              <p className="mt-1 text-sm">{pedido.detalle}</p>
            </div>
            {!cancelado && pedido.estado !== "pendiente" && (
              <div className="relative mt-6 flex items-center justify-between">
                <div className="absolute left-[20px] right-[20px] top-[20px] h-0.5 bg-forest/10" />
                <div className="absolute left-[20px] top-[20px] h-0.5 bg-forest transition-all duration-500"
                  style={{ width: idx <= 0 ? "0%" : `calc(${(idx / fin) * 100}% - ${40 * idx / fin}px)` }} />
                {camino.map((p, i) => {
                  const Icon = p.icon;
                  const activo = i <= idx;
                  return (
                    <div key={p.key} className="relative z-10 flex flex-col items-center gap-2">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${activo ? "bg-forest text-beige" : "border-2 border-beige-dark bg-beige text-coffee/80"}`}>
                        <Icon size={18} />
                      </div>
                      <span className={`text-xs font-medium ${activo ? "text-forest" : "text-coffee/80"}`}>{p.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
            {detalle}
            <div className="mt-5 flex items-center justify-between border-t border-beige-dark pt-4">
              <span className="font-medium text-coffee">{!cancelado && pedido.pagado >= pedido.total ? "Total pagado" : "Total"}</span>
              <span className="text-2xl font-bold tracking-tight text-forest">{money(pedido.total)}</span>
            </div>
          </>
        )}
      </div>

      <a href={wa} target="_blank" rel="noopener noreferrer" className="mt-3 flex min-h-[48px] items-center justify-center gap-2 text-sm font-semibold text-forest underline underline-offset-4">
        <WhatsAppIcon size={18} /> {pagar && pedido.qr ? "¿Problemas para pagar? Escríbenos" : "Escribir por WhatsApp"}
      </a>
    </main>
  );
}
