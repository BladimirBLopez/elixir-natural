"use client";
import { useMemo, useState, useTransition } from "react";
import { Banknote, Check, Landmark, Minus, Plus, QrCode, ScanLine, Search, ShoppingBag, X } from "lucide-react";
import { toast } from "sonner";
import Escaner from "./Escaner";
import { miniatura } from "./miniatura";
import { claseBoton } from "./ui";
import { ventaMostradorAccion } from "../../app/admin/venta-rapida/actions";

const bs = (n) => "Bs " + Number(n).toFixed(2).replace(/\.00$/, "");
const norm = (t) => String(t || "").normalize("NFD").toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
const PAGOS = [
  { v: "efectivo", t: "Efectivo", Icon: Banknote },
  { v: "qr", t: "QR", Icon: QrCode },
  { v: "transferencia", t: "Transferencia", Icon: Landmark },
];
const campo = "min-h-[48px] w-full rounded-xl border border-beige-dark bg-white px-4 text-base text-coffee outline-none transition focus:border-forest";

export default function VentaRapida({ productos }) {
  const [q, setQ] = useState({});
  const [pago, setPago] = useState("efectivo");
  const [nota, setNota] = useState("");
  const [recibido, setRecibido] = useState("");
  const [busca, setBusca] = useState("");
  const [seccion, setSeccion] = useState("");
  const [esc, setEsc] = useState(false);
  const [cobrando, setCobrando] = useState(false);
  const [hecho, setHecho] = useState(null);
  const [pend, start] = useTransition();

  const secciones = useMemo(() => [...new Set(productos.map((p) => p.seccion))], [productos]);
  const nb = norm(busca);
  const visibles = productos.filter((p) => (!seccion || p.seccion === seccion) && (!nb || norm(p.producto + " " + p.label + " " + p.sku).includes(nb)));
  const lineas = productos.filter((p) => (q[p.id] || 0) > 0);
  const total = lineas.reduce((s, p) => s + p.price * q[p.id], 0);
  const unidades = lineas.reduce((s, p) => s + q[p.id], 0);
  const num = Number(String(recibido).replace(",", "."));
  const tieneRecibido = pago === "efectivo" && recibido !== "" && Number.isFinite(num);
  const vuelto = tieneRecibido ? num - total : null;

  function cambiar(p, d) {
    const actual = q[p.id] || 0;
    const nuevo = Math.max(0, Math.min(p.stock, actual + d));
    if (d > 0 && actual >= p.stock) toast.error("No hay más stock de " + p.producto);
    setQ((prev) => ({ ...prev, [p.id]: nuevo }));
  }

  function alLeer(codigo) {
    const cod = norm(codigo).replace(/ /g, "");
    const p = productos.find((x) => norm(x.sku).replace(/ /g, "") === cod);
    if (!p) { toast.error("Código " + codigo + " no encontrado"); return; }
    if (p.stock === 0) { toast.error(p.producto + " está agotado"); return; }
    if ((q[p.id] || 0) >= p.stock) { toast.error("No hay más stock de " + p.producto); return; }
    setQ((prev) => {
      const actual = prev[p.id] || 0;
      if (actual >= p.stock) return prev;
      return { ...prev, [p.id]: actual + 1 };
    });
    toast.success(p.producto + " (" + p.label + ") agregado");
  }

  function cerrarCobro() {
    if (pend) return;
    setCobrando(false);
  }

  function nuevaVenta() {
    setHecho(null);
    setCobrando(false);
    setPago("efectivo");
    setRecibido("");
  }

  function confirmar() {
    if (pend || lineas.length === 0) return;
    start(async () => {
      const r = await ventaMostradorAccion({
        pago,
        nota,
        items: lineas.map((p) => ({ id: p.id, qty: q[p.id] })),
      });
      if (r && r.error) { toast.error(r.error); return; }
      setHecho({ code: r.code, total: r.total, pago, vuelto: tieneRecibido && num >= r.total ? num - r.total : null });
      setQ({});
      setNota("");
    });
  }

  const rapidos = [10, 20, 50, 100, 200].filter((m) => m >= total);

  return (
    <div className="space-y-4 pb-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-coffee/50" />
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar producto" className={campo + " pl-10"} />
        </div>
        <button type="button" onClick={() => setEsc(true)} aria-label="Escanear código de barras" title="Escanear código de barras" className={claseBoton("principal", "!px-0 w-12 shrink-0")}>
          <ScanLine size={22} />
        </button>
      </div>
      {esc && <Escaner titulo="Escanear producto" onCodigo={alLeer} onCerrar={() => setEsc(false)} />}

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {["", ...secciones].map((s) => (
          <button key={s || "todos"} type="button" onClick={() => setSeccion(s)} className={"inline-flex min-h-[44px] shrink-0 items-center rounded-full border px-4 text-sm font-medium transition " + (seccion === s ? "border-forest bg-forest text-white" : "border-beige-dark bg-white text-coffee")}>
            {s || "Todos"}
          </button>
        ))}
      </div>

      {visibles.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-beige-dark bg-white p-6 text-center text-sm text-coffee/70">No hay productos con esa búsqueda.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {visibles.map((p) => {
            const n = q[p.id] || 0;
            const sin = p.stock === 0;
            const src = miniatura(p.image, 400);
            return (
              <li key={p.id} className={"relative flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm " + (n > 0 ? "border-forest ring-2 ring-forest/20" : "border-beige-dark") + (sin ? " opacity-60" : "")}>
                <button type="button" onClick={() => cambiar(p, 1)} disabled={pend || sin} aria-label={"Agregar " + p.producto} className="block w-full text-left disabled:cursor-not-allowed">
                  <span className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-beige">
                    {src ? <img src={src} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" /> : <span className="font-serif text-4xl text-honey-dark">{p.producto.charAt(0).toUpperCase()}</span>}
                  </span>
                  <span className="block p-3">
                    <span className="line-clamp-2 block text-sm font-semibold leading-tight text-forest">{p.producto}</span>
                    {p.label !== "Unidad" ? <span className="block truncate text-xs text-coffee/70">{p.label}</span> : null}
                    <span className="mt-1 block text-base font-bold text-forest">{bs(p.price)}</span>
                  </span>
                </button>
                {sin ? (
                  <span className="absolute left-2 top-2 rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white">Sin stock</span>
                ) : p.stock <= 5 ? (
                  <span className="absolute left-2 top-2 rounded-full bg-honey px-2 py-0.5 text-[11px] font-semibold text-coffee-dark">Quedan {p.stock}</span>
                ) : null}
                {n > 0 ? (
                  <div className="mt-auto flex items-center justify-between border-t border-beige-dark bg-beige/60 px-1">
                    <button type="button" onClick={() => cambiar(p, -1)} disabled={pend} aria-label="Menos" className="flex h-11 w-11 items-center justify-center text-forest"><Minus size={18} /></button>
                    <span className="text-lg font-bold text-forest">{n}</span>
                    <button type="button" onClick={() => cambiar(p, 1)} disabled={pend || n >= p.stock} aria-label="Más" className="flex h-11 w-11 items-center justify-center text-forest disabled:opacity-30"><Plus size={18} /></button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {lineas.length > 0 && !hecho ? (
        <div className="sticky bottom-[4.5rem] z-30 md:bottom-3 flex items-center gap-3 rounded-2xl border border-forest/20 bg-white p-3 shadow-xl">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-forest/10 text-forest"><ShoppingBag size={22} /></span>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-coffee/70">{unidades} {unidades === 1 ? "unidad" : "unidades"}</p>
            <p className="text-2xl font-bold leading-tight text-forest">{bs(total)}</p>
          </div>
          <button type="button" onClick={() => setCobrando(true)} className={claseBoton("principal", "shrink-0")}>Cobrar</button>
        </div>
      ) : null}

      {(cobrando || hecho) && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Cobrar venta">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={hecho ? undefined : cerrarCobro} />
          {hecho ? (
            <div className="relative w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-xl">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-forest/10 text-forest"><Check size={36} /></span>
              <p className="mt-3 text-xl font-bold text-forest-dark">Venta cobrada</p>
              <p className="text-sm text-coffee/70">{hecho.code} · {PAGOS.find((x) => x.v === hecho.pago)?.t}</p>
              <p className="mt-3 text-4xl font-bold text-forest">{bs(hecho.total)}</p>
              {hecho.vuelto !== null ? (
                <p className="mt-3 rounded-xl bg-honey/20 p-3 text-lg font-bold text-forest">Vuelto: {bs(hecho.vuelto)}</p>
              ) : null}
              <button type="button" onClick={nuevaVenta} className={claseBoton("principal", "mt-5 w-full")}>Nueva venta</button>
            </div>
          ) : (
            <div className="relative flex max-h-[92vh] w-full max-w-md flex-col rounded-2xl bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-beige-dark px-5 py-3">
                <h3 className="text-lg font-semibold text-forest-dark">Cobrar</h3>
                <button type="button" onClick={cerrarCobro} aria-label="Cerrar" className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-beige"><X className="h-5 w-5 text-coffee/60" /></button>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                <ul className="divide-y divide-beige-dark rounded-xl border border-beige-dark">
                  {lineas.map((p) => (
                    <li key={p.id} className="flex items-center gap-2 p-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-coffee">{p.producto}{p.label !== "Unidad" ? " (" + p.label + ")" : ""}</p>
                        <p className="text-xs text-coffee/70">{bs(p.price)} c/u</p>
                      </div>
                      <div className="flex items-center rounded-full border border-beige-dark">
                        <button type="button" onClick={() => cambiar(p, -1)} disabled={pend} aria-label="Menos" className="flex h-11 w-11 items-center justify-center text-forest"><Minus size={16} /></button>
                        <span className="w-6 text-center text-sm font-bold text-forest">{q[p.id]}</span>
                        <button type="button" onClick={() => cambiar(p, 1)} disabled={pend || q[p.id] >= p.stock} aria-label="Más" className="flex h-11 w-11 items-center justify-center text-forest disabled:opacity-30"><Plus size={16} /></button>
                      </div>
                      <p className="w-16 text-right text-sm font-bold text-forest">{bs(p.price * q[p.id])}</p>
                    </li>
                  ))}
                </ul>

                <p className="flex items-center justify-between text-forest"><span className="text-base font-semibold">Total</span><span className="text-4xl font-bold">{bs(total)}</span></p>

                <div>
                  <p className="mb-2 text-sm font-medium text-forest">Método de pago</p>
                  <div className="grid grid-cols-3 gap-2">
                    {PAGOS.map(({ v, t, Icon }) => (
                      <button key={v} type="button" onClick={() => setPago(v)} aria-pressed={pago === v} className={"flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-xl border-2 text-sm font-semibold transition " + (pago === v ? "border-forest bg-forest/5 text-forest" : "border-beige-dark bg-white text-coffee")}>
                        <Icon size={22} />{t}
                      </button>
                    ))}
                  </div>
                </div>

                {pago === "efectivo" ? (
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-forest">Efectivo recibido (opcional)
                      <input value={recibido} onChange={(e) => setRecibido(e.target.value.replace(/[^0-9.,]/g, ""))} inputMode="decimal" placeholder="Ej: 100" className={campo + " mt-1"} />
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => setRecibido(String(total))} className="min-h-[44px] rounded-full border border-beige-dark px-4 text-sm font-medium text-coffee">Exacto</button>
                      {rapidos.map((m) => (
                        <button key={m} type="button" onClick={() => setRecibido(String(m))} className="min-h-[44px] rounded-full border border-beige-dark px-4 text-sm font-medium text-coffee">{m}</button>
                      ))}
                    </div>
                    {vuelto !== null ? (
                      vuelto >= 0 ? (
                        <p className="rounded-xl bg-honey/20 p-3 text-lg font-bold text-forest">Vuelto: {bs(vuelto)}</p>
                      ) : (
                        <p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">Falta {bs(-vuelto)}</p>
                      )
                    ) : null}
                  </div>
                ) : null}

                <label className="block text-sm font-medium text-forest">Nota (opcional)
                  <input value={nota} onChange={(e) => setNota(e.target.value)} maxLength={200} className={campo + " mt-1"} />
                </label>
              </div>

              <div className="flex gap-2 border-t border-beige-dark bg-white px-5 py-4">
                <button type="button" onClick={cerrarCobro} disabled={pend} className={claseBoton("secundario", "flex-1")}>Volver</button>
                <button type="button" onClick={confirmar} disabled={pend || lineas.length === 0 || (vuelto !== null && vuelto < 0)} className={claseBoton("principal", "flex-[2]")}>
                  {pend ? "Registrando..." : "Confirmar venta"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
