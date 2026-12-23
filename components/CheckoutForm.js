"use client";
import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "../context/CartContext";
import { crearPedidoAccion, revalidarCarrito } from "../app/checkout/actions";
import { dia } from "../lib/pedido-flujo.mjs";
import UbicacionGPS from "./UbicacionGPS";

const money = (n) => "Bs " + Number(n).toFixed(2).replace(/\.00$/, "");
const campo = "mt-1 w-full rounded-xl border border-beige-dark bg-white px-4 py-3 text-base text-coffee outline-none transition focus:border-honey";
const VACIO = { name: "", phone: "", address: "", ubicacion: "", method: "entrega", notes: "", alRecoger: false, enPartes: false };
// Los datos del cliente se recuerdan solo en su celular, para no escribirlos en cada compra
const MIS_DATOS = "elixir-cliente";

// Dos opciones a la vista, sin abrir una lista
function Opciones({ titulo, valor, alElegir, lista }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium text-forest">{titulo}</legend>
      <div className="mt-1 grid grid-cols-2 gap-2">
        {lista.map(([v, texto]) => (
          <button key={String(v)} type="button" aria-pressed={valor === v} onClick={() => alElegir(v)}
            className={"min-h-[48px] rounded-xl border px-3 text-sm font-semibold transition " + (valor === v ? "border-forest bg-forest text-beige" : "border-beige-dark bg-white text-coffee")}>
            {texto}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function CheckoutForm() {
  const router = useRouter();
  const { items, total, clear, ready, setPrices } = useCart();
  const [f, setF] = useState(VACIO);
  const [guardado, setGuardado] = useState(false);
  const [nota, setNota] = useState(false);
  const [estimada, setEstimada] = useState(undefined);
  const [enviando, setEnviando] = useState(false);
  const llave = useRef(null);
  const [error, setError] = useState("");
  const [campoError, setCampoError] = useState("");
  const [avisoCarrito, setAvisoCarrito] = useState(null);
  // Lo que se tiene antes que el pan puede ir en una primera entrega
  const puedePartes = f.method === "entrega" && items.some((x) => x.semanal) && items.some((x) => !x.semanal && !x.directo);
  const directos = [...new Set(items.filter((x) => x.directo).map((x) => x.proveedor))];
  const [listo, setListo] = useState(null);
  // Muestra los cambios y pone el precio actual en el carrito. Devuelve true si cambio algun precio
  function aplicarCambios(r) {
    setEstimada(r.estimada || null);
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
      const mios = JSON.parse(localStorage.getItem(MIS_DATOS) || "null");
      if (mios?.name && mios?.phone) { setF((x) => ({ ...x, ...mios })); setGuardado(true); }
    } catch (e) {}
    try {
      const saved = localStorage.getItem("elixir-last-order");
      if (saved) setListo(JSON.parse(saved));
    } catch (e) {}
  }, [ready]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  function borrarDatos() {
    try { localStorage.removeItem(MIS_DATOS); } catch (e) {}
    setF(VACIO); setGuardado(false);
  }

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
      r = await crearPedidoAccion({ ...f, idempotencyKey: (llave.current = llave.current || ((typeof crypto !== "undefined" && crypto.randomUUID) ? crypto.randomUUID() : ([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g, c => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)))), items: items.map((x) => ({ id: x.id, qty: x.qty })), alRecoger: f.method === "recojo" && f.alRecoger, enPartes: puedePartes && f.enPartes });
    } catch (err) {
      r = { ok: false, codigo: "RED-001", mensaje: "No hay conexión o el servidor no respondió. Intenta de nuevo o escríbenos por WhatsApp." };
    }
    setEnviando(false);
    if (!r.ok) {
      let msgErr = r.mensaje + " (" + r.codigo + ")";
      if (r.variantId) { const item = items.find(x => x.id === r.variantId); if (item) msgErr = item.name + ": " + r.mensaje; }
      setError(msgErr); setCampoError(r.campo || "");
      if (r.campo || r.codigo === "PED-004") setGuardado(false);
      return;
    }
    const digitos = f.phone.replace(/[^0-9]/g, "").slice(-4);
    try { localStorage.setItem(MIS_DATOS, JSON.stringify({ name: f.name, phone: f.phone, address: f.address, ubicacion: f.ubicacion, method: f.method, alRecoger: f.alRecoger })); } catch (e) {}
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
      {estimada !== undefined && <p className="rounded-xl bg-honey/20 px-4 py-3 text-sm text-coffee">
        {estimada ? <>Fecha estimada: <strong>{dia(estimada)}</strong>. La confirmamos {f.method === "recojo" && f.alRecoger ? "por WhatsApp" : "con tu pago"}.</> : "Disponible. Coordinamos contigo por WhatsApp."}
      </p>}

      <h2 className="pt-2 font-serif text-xl font-bold text-forest">Tus datos</h2>
      {guardado ? (
        <div className="rounded-2xl border border-beige-dark bg-white p-4 text-sm text-coffee">
          <div className="flex items-start justify-between gap-3">
            <p className="text-base font-semibold text-forest">{f.name}</p>
            <button type="button" onClick={() => setGuardado(false)} className="-my-2 shrink-0 py-2 font-semibold text-forest underline underline-offset-4">Cambiar</button>
          </div>
          <p>{f.phone}</p>
          <p className="mt-1">{f.method === "entrega" ? "A domicilio: " + f.address + (f.ubicacion ? " (con ubicación)" : "") : "Lo recoges" + (f.alRecoger ? " y pagas en efectivo" : "")}</p>
        </div>
      ) : (
        <>
          <label className="block text-sm font-medium text-forest">Nombre
            <input className={campo} value={f.name} onChange={set("name")} autoComplete="name" required minLength={2} />
          </label>
          <label className="block text-sm font-medium text-forest">Celular (WhatsApp)
            <input className={campo} value={f.phone} onChange={set("phone")} inputMode="tel" autoComplete="tel" required />
          </label>
          <Opciones titulo="Cómo lo recibes" valor={f.method} alElegir={(method) => setF({ ...f, method })} lista={[["entrega", "A domicilio"], ["recojo", "Lo recojo"]]} />
          {f.method === "recojo" && <Opciones titulo="Cómo pagas" valor={f.alRecoger} alElegir={(alRecoger) => setF({ ...f, alRecoger })} lista={[[false, "Ahora con QR"], [true, "Efectivo al recoger"]]} />}
          {f.method === "entrega" && (
            <>
              <label className="block text-sm font-medium text-forest">Dirección o referencia
                <input className={campo} value={f.address} onChange={set("address")} autoComplete="street-address" placeholder="Ej: calle 5, portón verde" required maxLength={200} />
              </label>
              <UbicacionGPS valor={f.ubicacion} alCambiar={(ubicacion) => setF((x) => ({ ...x, ubicacion }))} />
            </>
          )}
          <p className="text-xs text-coffee">Este equipo recordará tus datos para tu próxima compra.{f.name && <> <button type="button" onClick={borrarDatos} className="underline underline-offset-2">Borrar</button></>}</p>
        </>
      )}
      {f.method === "entrega" && (
        <p className="text-sm text-coffee">Solo en Santa Cruz. El envío se coordina aparte.{directos.length > 0 ? " Los productos de " + directos.join(" y ") + " los entregan ellos." : ""}</p>
      )}
      {puedePartes && (
        <label className="flex items-start gap-3 text-sm text-coffee">
          <input type="checkbox" className="mt-0.5 h-5 w-5 accent-forest" checked={f.enPartes} onChange={(e) => setF({ ...f, enPartes: e.target.checked })} />
          <span>Quiero recibir antes lo que ya está listo. Pago también el segundo envío.</span>
        </label>
      )}
      {nota ? (
        <label className="block text-sm font-medium text-forest">Nota
          <textarea className={campo} rows={2} value={f.notes} onChange={set("notes")} maxLength={300} autoFocus />
        </label>
      ) : <button type="button" onClick={() => setNota(true)} className="min-h-[44px] text-sm font-semibold text-forest underline underline-offset-4">Agregar una nota</button>}
      {avisoCarrito && <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{avisoCarrito.map((c,i) => <p key={i}>{c.tipo === "no_disponible" ? c.name + " ya no está disponible" : c.tipo === "precio" ? c.name + ": precio cambió de Bs " + c.antes + " a Bs " + c.ahora : c.name + ": solo quedan " + c.disponible + " unidades"}</p>)}</div>}
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={enviando} className="btn-primary w-full disabled:opacity-60">
        {enviando ? "Enviando..." : f.method === "recojo" && f.alRecoger ? "Confirmar pedido" : "Continuar al pago"}
      </button>
    </form>
  );
}
