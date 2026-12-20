"use client";
import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import { CheckCircle2, Download, Copy, Check, QrCode } from "lucide-react";
import WhatsAppIcon from "./WhatsAppIcon";
import { useCart } from "../context/CartContext";
import { crearPedidoAccion, revalidarCarrito } from "../app/checkout/actions";

const WA = process.env.NEXT_PUBLIC_WHATSAPP || "59171312890";
const money = (n) => "Bs " + Number(n).toFixed(2).replace(/\.00$/, "");
const campo = "mt-1 w-full rounded-xl border border-beige-dark bg-white px-4 py-3 text-coffee outline-none transition focus:border-honey";

export default function CheckoutForm({ qr = "" }) {
  const { items, total, clear, ready, setPrices } = useCart();
  const [f, setF] = useState({ name: "", phone: "", email: "", address: "", method: "entrega", notes: "", fecha: "" });
  const [enviando, setEnviando] = useState(false);
  const llave = useRef(null);
  const [error, setError] = useState("");
  const [campoError, setCampoError] = useState("");
  const [avisoCarrito, setAvisoCarrito] = useState(null);
  const tieneEncargo = items.some(x => x.tipo === "encargo" || x.tipo === "programado");
  // Primera fecha posible: horas de preparacion o proxima produccion semanal (hora de Bolivia)
  const fechaMinima = items.reduce((min, x) => {
    const horas = x.tipo === "encargo" ? Number(x.horas) || 48 : 24;
    const dia = new Date(Date.now() + (horas - 4) * 3600000).toISOString().slice(0, 10);
    return [min, dia, (x.tipo === "programado" && x.desde) || ""].sort().pop();
  }, "");
  const [listo, setListo] = useState(null);
  const [copiado, setCopiado] = useState(false);
  // Muestra los cambios y pone el precio actual en el carrito. Devuelve true si cambio algun precio
  function aplicarCambios(r) {
    if (r.ok) return false;
    setAvisoCarrito(r.cambios);
    const precios = r.cambios.filter((c) => c.tipo === "precio").map((c) => [c.id, c.ahora]);
    if (precios.length > 0) setPrices(Object.fromEntries(precios));
    return precios.length > 0;
  }
  useEffect(() => { if (items.length > 0) revalidarCarrito(items).then(aplicarCambios).catch(() => {}); }, [items.length]);
  useEffect(() => {
    if (!ready) return;
    try {
      if (items.length > 0) { localStorage.removeItem("elixir-last-order"); return; }
      const saved = localStorage.getItem("elixir-last-order");
      if (saved) setListo(JSON.parse(saved));
    } catch (e) {}
  }, [ready]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function enviar(e) {
    if (e) e.preventDefault();
    if (enviando) return;
    setError(""); setCampoError("");
    setEnviando(true);
    let r;
    try {
      if (aplicarCambios(await revalidarCarrito(items))) {
        setEnviando(false);
        setError("Cambió un precio y ya actualizamos tu total. Revísalo y confirma otra vez.");
        return;
      }
      r = await crearPedidoAccion({ ...f, idempotencyKey: (llave.current = llave.current || ((typeof crypto !== "undefined" && crypto.randomUUID) ? crypto.randomUUID() : ([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g, c => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)))), items: items.map((x) => ({ id: x.id, qty: x.qty })), fecha: (tieneEncargo && f.fecha) || null });
    } catch (err) {
      r = { ok: false, codigo: "RED-001", mensaje: "No hay conexión o el servidor no respondió. Intenta de nuevo o escríbenos por WhatsApp." };
    }
    setEnviando(false);
    if (!r.ok) {
      let msgErr = r.mensaje + " (" + r.codigo + ")";
      if (r.variantId) { const item = items.find(x => x.id === r.variantId); if (item) msgErr = item.name + ": " + r.mensaje; }
      setError(msgErr); setCampoError(r.campo || "");
      return;
    }
    const detalle = items.map((x) => "- " + x.qty + " x " + x.name + " (" + x.label + ")").join("\n");
    const entrega = f.method === "entrega" ? "Entrega a domicilio" + (f.address ? ": " + f.address : "") : "Recojo";
    const msg = "Hola Elixir Natural, hice el pedido " + r.code + " por " + money(r.total) + ".\nSoy " + f.name + ".\n\n" + detalle + "\n\n" + entrega + (f.notes ? "\nNotas: " + f.notes : "");
    const confirmacion = { code: r.code, total: r.total, href: `https://wa.me/${WA}?text=${encodeURIComponent(msg)}` };
    setListo(confirmacion);
    try { localStorage.setItem("elixir-last-order", JSON.stringify(confirmacion)); } catch (e) {}
    clear();
    llave.current = null;
    try {
      const w = qr ? null : window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(msg), "_blank");
      if (w) w.opener = null;
    } catch (err) {}
  }

  async function copiarMonto() {
    try {
      await navigator.clipboard.writeText(String(listo.total));
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch (err) {}
  }

  if (listo) {
    return (
      <div className="mt-8 rounded-3xl border border-beige-dark bg-white p-6 text-center">
        <CheckCircle2 size={48} className="mx-auto text-forest" />
        <p className="mt-3 font-serif text-2xl font-bold text-forest">¡Pedido {listo.code} recibido!</p>
        <a href={"/pedido/" + listo.code} className="mt-1 inline-block text-sm text-forest underline">Ver estado de mi pedido</a>
        <p className="mt-2 text-coffee/80">Total: {money(listo.total)}. Para confirmar el pago y la entrega, envíanos tu pedido por WhatsApp.</p>
        {qr && (
          <div className="mt-6 overflow-hidden rounded-2xl border border-beige-dark bg-beige text-left shadow-sm">
            <div className="flex items-center gap-2 bg-forest px-4 py-3">
              <QrCode size={20} className="text-honey" />
              <p className="font-serif text-lg font-bold text-beige">Paga con QR</p>
            </div>
            <div className="p-4">
              <div className="rounded-2xl border border-honey/60 bg-cream p-3 text-center">
                <p className="text-xs font-semibold uppercase tracking-widest text-coffee/60">Monto a pagar</p>
                <p className="mt-1 font-serif text-4xl font-bold text-honey-dark">{money(listo.total)}</p>
              </div>
              <div className="mx-auto mt-4 w-fit rounded-2xl border border-beige-dark bg-white p-3 shadow-sm">
                <img src={qr} alt="QR de pago" className="h-56 w-56 max-w-full object-contain" />
              </div>
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <a href={qr.replace("/upload/", "/upload/fl_attachment/")} className="btn-primary w-full">
                  <Download size={18} /> Descargar QR
                </a>
                <button type="button" onClick={copiarMonto} className="btn-outline w-full">
                  {copiado ? <Check size={18} /> : <Copy size={18} />} {copiado ? "¡Copiado!" : "Copiar monto"}
                </button>
              </div>
              <ol className="mt-5 space-y-3 text-sm text-coffee/80">
                <li className="flex items-start gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-beige">1</span><span>Descarga el QR o escanéalo desde otro celular con la app de tu banco.</span></li>
                <li className="flex items-start gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-beige">2</span><span>Paga exactamente <strong className="text-forest">{money(listo.total)}</strong>.</span></li>
                <li className="flex items-start gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-beige">3</span><span>Envíanos el comprobante por WhatsApp para confirmar tu pedido.</span></li>
              </ol>
            </div>
          </div>
        )}
        <a href={listo.href} target="_blank" rel="noopener noreferrer" className="mt-5 flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3 font-semibold text-white transition hover:opacity-90 active:scale-95">
          <WhatsAppIcon size={20} /> Enviar mi pedido por WhatsApp
        </a>
        <Link href="/tienda" className="btn-outline mt-3 w-full">Seguir comprando</Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-dashed border-beige-dark bg-white p-8 text-center">
        <p className="font-serif text-xl font-bold text-forest">Tu carrito está vacío</p>
        <p className="mt-2 text-sm text-coffee/70">Agrega productos para hacer tu pedido.</p>
        <Link href="/tienda" className="btn-primary mt-5">Ver tienda</Link>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="mt-8 space-y-4">
      <div>
        <h2 className="font-serif text-xl font-bold text-forest">Tu pedido</h2>
        <ul className="mt-2 divide-y divide-beige-dark rounded-2xl border border-beige-dark bg-white px-4">
          {items.map((x) => (
            <li key={x.id} className="flex justify-between gap-3 py-3 text-sm">
              <span>{x.qty} x {x.name} ({x.label})</span>
              <span className="font-semibold">{money(x.qty * x.price)}</span>
            </li>
          ))}
          <li className="flex justify-between py-3 font-bold text-forest"><span>Total</span><span>{money(total)}</span></li>
        </ul>
      </div>
      <h2 className="pt-2 font-serif text-xl font-bold text-forest">Tus datos</h2>
      <label className="block text-sm font-medium text-forest">Nombre
        <input className={campo} value={f.name} onChange={set("name")} autoComplete="name" />
      </label>
      <label className="block text-sm font-medium text-forest">Celular (WhatsApp)
        <input className={campo} value={f.phone} onChange={set("phone")} inputMode="tel" autoComplete="tel" />
      </label>
      <label className="block text-sm font-medium text-forest">Cómo lo recibes
        <select className={campo} value={f.method} onChange={set("method")}>
          <option value="entrega">Entrega a domicilio</option>
          <option value="recojo">Recojo</option>
        </select>
      </label>
      {f.method === "entrega" && (
        <label className="block text-sm font-medium text-forest">Dirección
          <input className={campo} value={f.address} onChange={set("address")} autoComplete="street-address" />
        </label>
      )}
      {tieneEncargo && <label className="block text-sm font-medium text-forest">Fecha deseada de entrega <input type="date" className={campo} value={f.fecha} onChange={set("fecha")} min={fechaMinima} required /></label>}
      <label className="block text-sm font-medium text-forest">Notas (opcional)
        <textarea className={campo} rows={2} value={f.notes} onChange={set("notes")} />
      </label>
      {avisoCarrito && <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{avisoCarrito.map((c,i) => <p key={i}>{c.tipo === "no_disponible" ? c.name + " ya no está disponible" : c.tipo === "precio" ? c.name + ": precio cambió de Bs " + c.antes + " a Bs " + c.ahora : c.name + ": solo quedan " + c.disponible + " unidades"}</p>)}</div>}
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={enviando} className="btn-primary w-full disabled:opacity-60">
        {enviando ? "Enviando..." : "Confirmar pedido"}
      </button>
      <p className="text-center text-xs text-coffee/60">Te confirmamos el pago y la entrega por WhatsApp.</p>
    </form>
  );
}
