"use client";
import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "../context/CartContext";
import { crearPedidoAccion, revalidarCarrito } from "../app/checkout/actions";

const money = (n) => "Bs " + Number(n).toFixed(2).replace(/\.00$/, "");
const campo = "mt-1 w-full rounded-xl border border-beige-dark bg-white px-4 py-3 text-coffee outline-none transition focus:border-honey";

export default function CheckoutForm() {
  const router = useRouter();
  const { items, total, clear, ready, setPrices } = useCart();
  const [f, setF] = useState({ name: "", phone: "", address: "", method: "entrega", notes: "", fecha: "", alRecoger: false, enPartes: false });
  const [enviando, setEnviando] = useState(false);
  const llave = useRef(null);
  const [error, setError] = useState("");
  const [campoError, setCampoError] = useState("");
  const [avisoCarrito, setAvisoCarrito] = useState(null);
  const tieneEncargo = items.some(x => x.tipo === "encargo" || x.tipo === "programado" || x.semanal);
  // Lo que se tiene antes que el pan puede ir en una primera entrega
  const puedePartes = f.method === "entrega" && items.some((x) => x.semanal) && items.some((x) => !x.semanal && !x.directo);
  const directos = [...new Set(items.filter((x) => x.directo).map((x) => x.proveedor))];
  // Primera fecha posible: horas de preparacion o proxima produccion semanal (hora de Bolivia)
  const fechaMinima = items.reduce((min, x) => {
    const horas = x.tipo === "encargo" ? Number(x.horas) || 48 : 24;
    const dia = new Date(Date.now() + (horas - 4) * 3600000).toISOString().slice(0, 10);
    return [min, dia, x.desde || ""].sort().pop();
  }, "");
  const [listo, setListo] = useState(null);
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
      r = await crearPedidoAccion({ ...f, idempotencyKey: (llave.current = llave.current || ((typeof crypto !== "undefined" && crypto.randomUUID) ? crypto.randomUUID() : ([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g, c => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)))), items: items.map((x) => ({ id: x.id, qty: x.qty })), fecha: (tieneEncargo && f.fecha) || null, alRecoger: f.method === "recojo" && f.alRecoger, enPartes: puedePartes && f.enPartes });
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
    const digitos = f.phone.replace(/[^0-9]/g, "").slice(-4);
    try { localStorage.setItem("elixir-last-order", JSON.stringify({ code: r.code, digitos })); } catch (e) {}
    setListo({ code: r.code });
    clear();
    llave.current = null;
    router.push("/pedido/" + r.code);
  }

  if (items.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-dashed border-beige-dark bg-white p-8 text-center">
        <p className="font-serif text-xl font-bold text-forest">Tu carrito está vacío</p>
        <p className="mt-2 text-sm text-coffee/70">Agrega productos para hacer tu pedido.</p>
        <Link href="/tienda" className="btn-primary mt-5">Ver tienda</Link>
        {listo && <Link href={"/pedido/" + listo.code} className="btn-outline mt-3 w-full">Ver mi pedido {listo.code}</Link>}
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
          <option value="recojo">Lo recojo yo</option>
        </select>
        <span className="mt-1 block text-xs font-normal text-coffee/70">
          {f.method === "entrega" ? "Solo en Santa Cruz. El costo del envío se coordina aparte." : "Te pasamos la dirección y la hora por WhatsApp."}
          {f.method === "entrega" && directos.length > 0 ? " Los productos de " + directos.join(" y ") + " llegan aparte: los entregan ellos." : ""}
        </span>
      </label>
      {f.method === "recojo" && (
        <label className="block text-sm font-medium text-forest">Cómo pagas
          <select className={campo} value={f.alRecoger ? "si" : "no"} onChange={(e) => setF({ ...f, alRecoger: e.target.value === "si" })}>
            <option value="no">Ahora, con QR</option>
            <option value="si">En efectivo, al recoger</option>
          </select>
        </label>
      )}
      {f.method === "entrega" && (
        <label className="block text-sm font-medium text-forest">Dirección
          <input className={campo} value={f.address} onChange={set("address")} autoComplete="street-address" />
        </label>
      )}
      {puedePartes && (
        <label className="block text-sm font-medium text-forest">Parte de tu pedido está antes que el resto
          <select className={campo} value={f.enPartes ? "si" : "no"} onChange={(e) => setF({ ...f, enPartes: e.target.value === "si" })}>
            <option value="no">Quiero todo junto</option>
            <option value="si">Quiero dos entregas</option>
          </select>
          {f.enPartes && <span className="mt-1 block text-xs font-normal text-coffee/70">Pagas también el segundo envío.</span>}
        </label>
      )}
      {tieneEncargo && <label className="block text-sm font-medium text-forest">{puedePartes && f.enPartes ? "Fecha para la segunda entrega" : f.method === "recojo" ? "¿Qué día lo recoges?" : "¿Qué día lo quieres?"} <input type="date" className={campo} value={f.fecha} onChange={set("fecha")} min={fechaMinima} required />
        {items.some((x) => x.semanal) && <span className="mt-1 block text-xs font-normal text-coffee/70">El sábado se entrega en la tarde.</span>}</label>}
      <label className="block text-sm font-medium text-forest">Notas (opcional)
        <textarea className={campo} rows={2} value={f.notes} onChange={set("notes")} />
      </label>
      {avisoCarrito && <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{avisoCarrito.map((c,i) => <p key={i}>{c.tipo === "no_disponible" ? c.name + " ya no está disponible" : c.tipo === "precio" ? c.name + ": precio cambió de Bs " + c.antes + " a Bs " + c.ahora : c.name + ": solo quedan " + c.disponible + " unidades"}</p>)}</div>}
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={enviando} className="btn-primary w-full disabled:opacity-60">
        {enviando ? "Enviando..." : "Confirmar pedido"}
      </button>
      <p className="text-center text-xs text-coffee/60">En el siguiente paso ves tu pedido{f.method === "recojo" && f.alRecoger ? "" : " y el QR para pagar"}.</p>
    </form>
  );
}
