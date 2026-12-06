"use client";
import { useState, useTransition } from "react";
import { Minus, Plus, ScanLine } from "lucide-react";
import { Etiqueta } from "./ui";
import { toast } from "sonner";
import Escaner from "./Escaner";
import { ventaMostradorAccion } from "../../app/admin/venta-rapida/actions";

const bs = (n) => "Bs " + Number(n).toFixed(2).replace(/\.00$/, "");

const norm = (t) => String(t || "").normalize("NFD").toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();

export default function VentaRapida({ productos }) {
  const [q, setQ] = useState({});
  const [pago, setPago] = useState("efectivo");
  const [nota, setNota] = useState("");
  const [pend, start] = useTransition();
  const [esc, setEsc] = useState(false);
  const [busca, setBusca] = useState("");

  const cambiar = (p, d) => {
    const nuevo = Math.max(0, Math.min(p.stock, (q[p.id] || 0) + d));
    setQ({ ...q, [p.id]: nuevo });
  };
  const lineas = productos.filter((p) => (q[p.id] || 0) > 0);
  const nb = norm(busca);
  const visibles = nb ? productos.filter((p) => norm(p.producto + " " + p.label + " " + p.sku).includes(nb)) : productos;

  function alLeer(codigo) {
    const cod = norm(codigo).replace(/ /g, "");
    const p = productos.find((x) => norm(x.sku).replace(/ /g, "") === cod);
    if (!p) { toast.error("Codigo " + codigo + " no encontrado"); return; }
    if (p.stock === 0) { toast.error(p.producto + " esta agotado"); return; }
    if ((q[p.id] || 0) >= p.stock) { toast.error("No hay mas stock de " + p.producto); return; }
    setQ((prev) => {
      const actual = prev[p.id] || 0;
      if (actual >= p.stock) return prev;
      return { ...prev, [p.id]: actual + 1 };
    });
    toast.success(p.producto + " (" + p.label + ") agregado");
  }
  const total = lineas.reduce((s, p) => s + p.price * q[p.id], 0);

  function confirmar() {
    start(async () => {
      const r = await ventaMostradorAccion({
        pago,
        nota,
        items: lineas.map((p) => ({ id: p.id, qty: q[p.id] })),
      });
      if (r && r.error) toast.error(r.error);
      else {
        toast.success("Venta " + r.code + " registrada: " + bs(r.total));
        setQ({});
        setNota("");
      }
    });
  }

  return (
    <div className="space-y-4">
      <button type="button" onClick={() => setEsc(true)} className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-forest px-3 text-sm font-semibold text-white hover:opacity-90"><ScanLine size={20} />Escanear codigo de barras</button>
      {esc && <Escaner titulo="Escanear producto" onCodigo={alLeer} onCerrar={() => setEsc(false)} />}
      <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar producto" className="min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3 text-base focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 md:text-sm" />
      {visibles.length === 0 && <p className="text-sm text-coffee/70">No hay productos con esa busqueda.</p>}
      <ul className="space-y-2">
        {visibles.map((p) => (
          <li key={p.id} className={"flex items-center justify-between gap-3 rounded-2xl border border-beige-dark bg-white p-3 shadow-sm" + (p.stock === 0 ? " opacity-60" : "")}>
            <div className="min-w-0">
              <p className="font-semibold text-forest">{p.producto} ({p.label})</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-sm font-semibold text-coffee">{bs(p.price)}</span>
                {p.stock === 0 ? <Etiqueta clase="bg-red-100 text-red-800" punto="bg-red-500">Agotado</Etiqueta> : <Etiqueta clase="bg-green-100 text-green-800" punto="bg-green-500">Stock {p.stock}</Etiqueta>}
              </div>
            </div>
            <div className="flex shrink-0 items-center rounded-full border border-beige-dark">
              <button onClick={() => cambiar(p, -1)} disabled={pend || !(q[p.id] > 0)} className="flex h-11 w-11 items-center justify-center text-forest disabled:opacity-30" aria-label="Menos"><Minus size={18} /></button>
              <span className="w-8 text-center text-base font-bold text-forest">{q[p.id] || 0}</span>
              <button onClick={() => cambiar(p, 1)} disabled={pend || p.stock === 0} className="flex h-11 w-11 items-center justify-center text-forest disabled:opacity-30" aria-label="Mas"><Plus size={18} /></button>
            </div>
          </li>
        ))}
      </ul>

      <div className="space-y-3 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
        <label className="block text-sm font-medium text-forest">Metodo de pago
          <select value={pago} onChange={(e) => setPago(e.target.value)} className="mt-1 min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3 text-base focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 md:text-sm">
            <option value="efectivo">Efectivo</option>
            <option value="qr">QR</option>
            <option value="transferencia">Transferencia</option>
          </select>
        </label>
        <label className="block text-sm font-medium text-forest">Nota (opcional)
          <input value={nota} onChange={(e) => setNota(e.target.value)} className="mt-1 min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3 text-base focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 md:text-sm" />
        </label>
        <p className="text-xs text-coffee/70">{lineas.length} producto(s) en la venta</p>
        <p className="flex items-center justify-between border-t border-beige-dark pt-3 text-forest"><span className="text-base font-semibold">Total</span><span className="text-3xl font-bold">{bs(total)}</span></p>
        <button onClick={confirmar} disabled={pend || lineas.length === 0} className="min-h-[48px] w-full rounded-xl bg-forest px-3 text-base font-semibold text-white hover:opacity-90 disabled:opacity-50">
          {pend ? "Registrando..." : "Confirmar venta"}
        </button>
      </div>
    </div>
  );
}
