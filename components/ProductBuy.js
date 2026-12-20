"use client";
import { useState } from "react";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { useRouter } from "next/navigation";
import WhatsAppIcon from "./WhatsAppIcon";
import { useCart } from "../context/CartContext";
import { disponibilidadVariante, itemCarrito } from "../lib/comercial.mjs";

const WA = process.env.NEXT_PUBLIC_WHATSAPP || "59171312890";
const money = (n) => "Bs " + Number(n).toFixed(2).replace(/\.00$/, "");

export default function ProductBuy({ name, image, variants }) {
  const primero = Math.max(0, variants.findIndex((x) => disponibilidadVariante(x).max > 0));
  const [i, setI] = useState(primero);
  const [qty, setQty] = useState(1);
  const { add, setOpen } = useCart();
  const router = useRouter();
  const v = variants[i];
  const disponibilidad = disponibilidadVariante(v);
  const { stock, max, tipo } = disponibilidad;
  const agotado = max === 0;
  const encargo = tipo === "encargo" || tipo === "programado";
  const calendarioInactivo = tipo === "calendario_inactivo";
  const plazo = v.leadHoursMax && v.leadHoursMax > v.leadHours
    ? v.leadHours + "–" + v.leadHoursMax
    : String(v.leadHours || 24);
  const total = v.price * qty;
  const msg = agotado
    ? `Hola Elixir Natural, quisiera saber cuándo habrá disponible: ${name}`
    : `Hola Elixir Natural, quiero pedir: ${qty} x ${name} (${v.label}) = ${money(total)}`;
  const href = `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
  function comprarAhora() {
    add(itemCarrito(v, name, image), qty);
    setOpen(false);
    router.push("/checkout");
  }
  function elegir(k) {
    setI(k);
    setQty(1);
  }
  return (
    <div className="mt-6 rounded-2xl border border-beige-dark bg-white p-5 shadow-lg">
      {variants.length > 1 ? (
        <div>
          <p className="text-sm font-semibold text-forest">Formato</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {variants.map((x, k) => {
              const sin = disponibilidadVariante(x).max === 0;
              return (
                <button
                  key={x.id}
                  type="button"
                  disabled={sin}
                  onClick={() => elegir(k)}
                  className={"inline-flex min-h-[44px] items-center rounded-full border px-4 text-sm font-medium transition " + (k === i ? "border-forest bg-forest text-beige" : "border-beige-dark bg-white text-coffee hover:border-honey") + (sin ? " cursor-not-allowed opacity-50 line-through" : "")}
                >
                  {x.label}{sin ? " (no disponible)" : ""}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        v.label !== "Unidad" ? <p className="text-sm text-coffee/70">Presentación: <span className="font-semibold text-coffee">{v.label}</span></p> : null
      )}
      {Number(v.unitsPerPack) > 1 && qty > 1 && !agotado && (
        <p className="mt-2 text-sm text-coffee/80">
          Total: {qty * v.unitsPerPack} piezas.
          
        </p>
      )}
      <p className="mt-5 font-serif text-4xl font-bold text-forest">{money(total)}</p>
      {calendarioInactivo ? (
        <p className="mt-1 text-sm font-semibold text-honey-dark">
          Producción semanal · Consulta el próximo ciclo por WhatsApp.
        </p>
      ) : agotado ? (
        <p className="mt-1 text-sm font-semibold text-coffee/70">Agotado por ahora</p>
      ) : tipo === "programado" ? (
        <p className="mt-1 text-sm font-semibold text-honey-dark">
          Se elabora el {v.productionDate.split("-").reverse().join("/")} y se entrega desde ese día
        </p>
      ) : encargo ? (
        <p className="mt-1 text-sm font-semibold text-honey-dark">
          A pedido · Preparación estimada: {plazo} horas.
          Fecha a confirmar.
        </p>
      ) : v.semanal && v.productionDate ? (
        <p className="mt-1 text-sm font-semibold text-honey-dark">Llega con el pan el {v.productionDate.split("-").reverse().join("/")}{stock <= 5 ? " · quedan " + stock : ""}</p>
      ) : stock <= 5 ? (
        <p className="mt-1 text-sm font-semibold text-honey-dark">Quedan pocas unidades ({stock})</p>
      ) : (
        <p className="mt-1 text-sm font-semibold text-forest">Disponible</p>
      )}
      <div className="mt-4 flex items-center gap-4">
        <div className="flex items-center rounded-full border border-beige-dark bg-white">
          <button type="button" disabled={agotado} onClick={() => setQty(Math.max(1, qty - 1))} className="flex h-11 w-11 items-center justify-center text-forest disabled:opacity-40" aria-label="Menos"><Minus size={18} /></button>
          <span className="w-8 text-center font-semibold">{agotado ? 0 : qty}</span>
          <button type="button" disabled={agotado || qty >= max} onClick={() => setQty(Math.min(max, qty + 1))} className="flex h-11 w-11 items-center justify-center text-forest disabled:opacity-40" aria-label="Más"><Plus size={18} /></button>
        </div>
        <button
          type="button"
          disabled={agotado}
          onClick={() => add(itemCarrito(v, name, image), qty)}
          className="btn-primary flex-1 py-4 text-base disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ShoppingBag size={20} /> {agotado ? "No disponible" : encargo ? "Encargar" : "Agregar al carrito"}
        </button>
      </div>
      {agotado || calendarioInactivo ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-coffee/80 transition hover:text-honey-dark">
          <WhatsAppIcon size={16} /> {agotado ? "Preguntar por disponibilidad en WhatsApp" : "Consultar por WhatsApp"}
        </a>
      ) : (
        <button type="button" onClick={comprarAhora} className="btn-outline mt-4 w-full py-3">
          Comprar ahora
        </button>
      )}
    </div>
  );
}
