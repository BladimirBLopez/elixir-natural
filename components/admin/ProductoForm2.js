"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Escaner from "./Escaner";
import { Package, Tag, Plus, Trash2 } from "lucide-react";
import { guardarProductoCompletoAccion } from "../../app/admin/productos/guardar-actions";
import { guardarFotoAccion } from "../../app/admin/productos/foto-actions";
import FotoNueva from "./FotoNueva";
import { nombreModalidad } from "../../lib/comercial.mjs";

const campo = "mt-1 min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3 py-2 text-base text-coffee focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 md:text-sm";
const num = (x) => Number(String(x).replace(",", "."));
const vacio = () => ({ id: null, label: "", price: "", cost: "", minStock: "", barcode: "", active: true, pack: "" });
const esInterno = (s) => /^(P\d+-\d+|V\d+)$/.test(s || "");
const UNIDADES = ["Unidad", "Litro", "Kilo", "Paquete"];
const OPCIONES = [
  { v: "stock", t: "Disponible con existencias", d: "Ya está preparado y lo vendes mientras haya. Las cantidades se cargan en Compras e Inventario." },
  { v: "make_to_order", t: "Por pedido (48 horas)", d: "Lo preparas después del pedido. El cliente encarga con 48 horas de anticipación." },
  { v: "scheduled", t: "Entrega programada (sábado)", d: "Pan de horno de leña: se pide de lunes a viernes y se entrega el sábado, por paquetes." },
  { v: "hybrid", t: "Uso stock y si falta lo preparo", d: "Vendo lo que hay y, si no, lo encargan." },
];
const SUGERENCIAS = ["Docena", "Media docena", "Bolsa", "Caja", "Frasco", "250 ml", "500 ml", "250 g", "500 g"];
const chip = (on) => "min-h-[44px] rounded-xl border px-2 text-sm font-medium transition " + (on ? "border-forest bg-forest text-white" : "border-beige-dark bg-white text-coffee hover:border-forest");

function Tarjeta({ icon: Icon, titulo, children }) {
  return (
    <section className="space-y-3 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
      <h2 className="flex items-center gap-2 border-b border-beige-dark pb-2 text-sm font-semibold uppercase tracking-wide text-forest">
        <Icon size={16} /> {titulo}
      </h2>
      {children}
    </section>
  );
}

function Interruptor({ on, onChange, titulo, ayuda }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/30">
      <span>
        <span className="block text-sm font-medium text-forest">{titulo}</span>
        <span className="block text-xs text-coffee/70">{ayuda}</span>
      </span>
      <span className={"flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition " + (on ? "justify-end bg-forest" : "justify-start bg-beige-dark")}>
        <span className="h-5 w-5 rounded-full bg-white shadow" />
      </span>
    </button>
  );
}

export default function ProductoForm2({ producto, categories, fotoSlot }) {
  const router = useRouter();
  const [pend, start] = useTransition();
  const [fotoNueva, setFotoNueva] = useState("");
  const [escN, setEscN] = useState(null);
  const editando = !!producto;
  const [f, setF] = useState({
    name: producto ? producto.name : "",
    category: producto && producto.category_id ? String(producto.category_id) : categories[0] ? String(categories[0].id) : "",
    description: producto ? producto.description || "" : "",
    cold: producto ? !!producto.requires_cold_chain : false,
    porPedido: producto ? !!producto.por_pedido : false,
    modalidad: producto ? (producto.por_pedido ? "hybrid" : "stock") : "stock",
    leadHours: producto && producto.lead_hours ? String(producto.lead_hours) : "24",
  });
  const [vs, setVs] = useState(
    producto
      ? producto.variantes.map((v) => ({ id: v.id, label: v.label, price: String(v.price), cost: String(v.cost), minStock: String(v.min_stock), barcode: esInterno(v.sku) ? "" : v.sku || "", active: !!v.active, pack: v.units_per_pack ? String(v.units_per_pack) : "" }))
      : [{ ...vacio(), label: "Unidad" }]
  );
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setV = (n, k) => (e) => setVs(vs.map((v, i) => (i === n ? { ...v, [k]: e.target.value } : v)));
  

  const base = useRef(JSON.stringify({ f, vs }));
  const ult = useRef({ f, vs });
  ult.current = { f, vs };
  const [aviso, setAviso] = useState(false);
  const destino = useRef(null);
  const trampa = useRef(false);
  useEffect(() => {
    const sucio = () => JSON.stringify(ult.current) !== base.current;
    function armar() {
      if (!trampa.current) {
        window.history.pushState({ pf: 1 }, "", window.location.href);
        trampa.current = true;
      }
    }
    const t = setInterval(() => { if (sucio()) armar(); }, 400);
    function antes(e) {
      if (sucio()) { e.preventDefault(); e.returnValue = ""; }
    }
    function atras() {
      if (sucio()) {
        window.history.pushState({ pf: 1 }, "", window.location.href);
        destino.current = "atras";
        setAviso(true);
      } else {
        if (trampa.current) { trampa.current = false; window.history.back(); }
      }
    }
    function clic(e) {
      if (!sucio()) return;
      const a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
      if (!a || a.target === "_blank") return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || url.href === window.location.href) return;
      e.preventDefault();
      e.stopPropagation();
      destino.current = url.href;
      setAviso(true);
    }
    window.addEventListener("beforeunload", antes);
    window.addEventListener("popstate", atras);
    document.addEventListener("click", clic, true);
    return () => {
      clearInterval(t);
      window.removeEventListener("beforeunload", antes);
      window.removeEventListener("popstate", atras);
      document.removeEventListener("click", clic, true);
    };
  }, []);

  function salirSinGuardar() {
    base.current = JSON.stringify(ult.current);
    setAviso(false);
    const d = destino.current;
    if (d === "atras") { const t = trampa.current; trampa.current = false; window.history.go(t ? -2 : -1); }
    else if (d) window.location.href = d;
  }

  function guardar() {
    start(async () => {
      const r = await guardarProductoCompletoAccion({
        id: producto ? producto.id : undefined,
        name: f.name,
        category: Number(f.category),
        description: f.description,
        coldChain: f.cold,
        ...(producto?.sale_mode ? {} : {
          porPedido: f.modalidad !== "stock",
          modalidad: f.modalidad,
          leadHours: Number(f.leadHours) || 24,
        }),
        featured: producto ? !!producto.featured : false,
        variants: vs.map((v) => ({ id: v.id || undefined, label: v.label, price: num(v.price), cost: num(v.cost || 0), minStock: num(v.minStock || 0), barcode: v.barcode, active: v.active, ...(num(v.pack) > 0 ? { unitsPerPack: num(v.pack) } : {}) })),
      });
      if (r && r.error) { toast.error(r.error); return; }
      base.current = JSON.stringify({ f, vs });
      if (editando) { toast.success("Producto guardado"); router.refresh(); }
      else {
        if (fotoNueva) {
          const rf = await guardarFotoAccion({ id: r.id, url: fotoNueva });
          if (rf && rf.error) toast.error(rf.error + " Sube la foto desde la edicion del producto.");
        }
        toast.success("Producto creado. Aún no se ve en la tienda: actívalo en la lista cuando esté listo.");
        router.push("/admin/productos/" + r.id);
      }
    });
  }

  const unidadBloque = (v, n) => (
              <div className="block text-sm font-medium text-forest">¿Cómo se vende?
                <span className="mt-1 grid grid-cols-4 gap-2">
                  {UNIDADES.map((o) => (
                    <button key={o} type="button" onClick={() => setVs(vs.map((x, i) => (i === n ? { ...x, label: o } : x)))} className={chip(v.label === o)}>{o}</button>
                  ))}
                  
                </span>
                {UNIDADES.includes(v.label) && (
                  <button type="button" onClick={() => setVs(vs.map((x, i) => (i === n ? { ...x, label: "" } : x)))} className="mt-1 min-h-[44px] text-sm font-medium text-forest underline">Otra unidad...</button>
                )}
                {!UNIDADES.includes(v.label) && (
                  <>
                    <input className={campo} list={"unidades-" + n} placeholder="Escribe o elige (ej: Docena, 1 litro)" value={v.label} onChange={setV(n, "label")} />
                    <datalist id={"unidades-" + n}>{SUGERENCIAS.map((o) => <option key={o} value={o} />)}</datalist>
                  </>
                )}
              </div>
  );
  const barrasBloque = (v, n) => (
                  <label className="block text-xs font-medium text-forest">Código de barras (opcional)
                    <input className={campo} value={v.barcode} onChange={setV(n, "barcode")} />
                  <span className="mt-2 flex gap-2">
                    <button type="button" onClick={() => setVs(vs.map((x, i) => (i === n ? { ...x, barcode: "EN" + String(Math.floor(Math.random() * 9000000000) + 1000000000) } : x)))} className="min-h-[44px] flex-1 rounded-xl border border-beige-dark bg-white px-3 text-sm font-medium text-coffee hover:bg-beige">Generar</button>
                    <button type="button" onClick={() => setEscN(n)} className="min-h-[44px] flex-1 rounded-xl bg-forest px-3 text-sm font-medium text-white hover:opacity-90">Escanear</button>
                  </span>
                  </label>
  );

  const modoVenta = producto?.sale_mode || f.modalidad;
  const sinAviso = ["make_to_order", "scheduled"].includes(modoVenta);
  return (
    <div className="max-w-2xl space-y-4 pb-20">
      {fotoSlot ? fotoSlot : (
        <FotoNueva url={fotoNueva} onUrl={setFotoNueva} />
      )}

      <Tarjeta icon={Package} titulo="Datos">
        <label className="block text-sm font-medium text-forest">Nombre
          <input className={campo} value={f.name} onChange={set("name")} />
        </label>
        
        
        <label className="block text-sm font-medium text-forest">Sección de la tienda
          <select className={campo} value={f.category} onChange={set("category")}>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        
        {!producto && (
          <p className="rounded-lg bg-beige p-2 text-xs text-coffee/80">Nada se guarda hasta que toques Crear producto. El stock no se carga aquí: después de guardar, usa Compras o + Agregar stock en Inventario.</p>
        )}
        {producto?.sale_mode ? (
  <div className="space-y-2 rounded-xl border border-beige-dark bg-beige/40 p-3">
    <p className="text-xs font-semibold uppercase text-coffee/70">
      Modalidad comercial
    </p>

    <p className="font-semibold text-forest">
      {nombreModalidad(producto.sale_mode)}
    </p>

    {producto.sale_mode === "scheduled" ? (
      <p className="text-sm text-coffee/80">
        El calendario de producción todavía no está activo.
      </p>
    ) : producto.sale_mode !== "stock" ? (
      <p className="text-sm text-coffee/80">
        Preparación mínima: {producto.lead_hours} horas.
        {producto.lead_hours_max
          ? " Estimada hasta " + producto.lead_hours_max + " horas."
          : ""}
      </p>
    ) : (
      <p className="text-sm text-coffee/80">
        Se vende según lo que hay en stock.
      </p>
    )}

    <p className="text-xs text-coffee/70">
      Esta configuración no se cambia desde aquí.
    </p>
  </div>
) : (
  <div className="space-y-2">
          <p className="text-sm font-medium text-forest">¿Cómo lo vendes?</p>
          {OPCIONES.filter((o) => o.v !== "hybrid" || f.modalidad === "hybrid").map((o) => (
            <button key={o.v} type="button" onClick={() => setF({ ...f, modalidad: o.v, leadHours: o.v === "make_to_order" ? "48" : o.v === "scheduled" ? "24" : f.leadHours })} className={"block min-h-[44px] w-full rounded-xl border p-3 text-left " + (f.modalidad === o.v ? "border-forest bg-forest/10" : "border-beige-dark bg-white")}>
              <span className="block text-sm font-semibold text-forest">{o.t}</span>
              <span className="block text-xs text-coffee/70">{o.d}</span>
            </button>
          ))}
        </div>
)}
        {!producto?.sale_mode && f.modalidad === "hybrid" && (
          <label className="block text-sm font-medium text-forest">Tiempo de preparación
            <select className={campo} value={f.leadHours} onChange={set("leadHours")}>
              {Array.from(new Set([24, 48, 72, Number(f.leadHours) || 24])).sort((x, y) => x - y).map((o) => (
                <option key={o} value={String(o)}>{o} horas</option>
              ))}
            </select>
          </label>
        )}
      <details open={!!producto} className="rounded-xl border border-beige-dark p-3"><summary className="flex min-h-[44px] cursor-pointer items-center text-sm font-medium text-forest">Más opciones (se pueden llenar después)</summary><div className="mt-2 space-y-3">{vs.length === 1 && modoVenta !== "scheduled" && unidadBloque(vs[0], 0)}{vs.length === 1 && barrasBloque(vs[0], 0)}<label className="block text-sm font-medium text-forest">Descripción
          <textarea rows={3} className={campo} value={f.description} onChange={set("description")} />
        </label>
        <Interruptor on={f.cold} onChange={(val) => setF({ ...f, cold: val })} titulo="Se entrega refrigerado" ayuda="Muestra la etiqueta Refrigerado" /></div></details>
      </Tarjeta>

      <Tarjeta icon={Tag} titulo={vs.length > 1 ? "Formatos y precios" : "Precio"}>
        {vs.map((v, n) => {
          const p = num(v.price);
          const c = num(v.cost || 0);
          const gana = p > 0 ? p - c : null;
          return (
            <div key={v.id || "n" + n} className={"space-y-2 rounded-xl border border-beige-dark p-3" + (v.active ? "" : " opacity-60")}>
              {vs.length > 1 && unidadBloque(v, n)}

  {(producto?.variantes.find(
    (x) => x.id === v.id
  )?.units_per_pack || 0) > 1 && (
    <p className="rounded-lg bg-beige p-2 text-sm font-medium text-forest">
      Piezas por paquete: {producto.variantes.find(
        (x) => x.id === v.id
      ).units_per_pack}
    </p>
  )}
              {modoVenta === "scheduled" && !v.id && (
                <label className="block text-xs font-medium text-forest">¿Cuántas unidades trae cada paquete?
                  <input className={campo} value={v.pack} onChange={(e) => { const p = e.target.value.replace(/\D/g, ""); setVs(vs.map((x, i) => (i === n ? { ...x, pack: p, label: p ? "Paquete de " + p + " unidades" : "" } : x))); }} inputMode="numeric" placeholder="Ej: 4" />
                  <span className="block font-normal text-coffee/70">El precio de abajo es por paquete completo.</span>
                </label>
              )}
              {v.id && producto && !sinAviso && (() => {
                const o = producto.variantes.find((x) => x.id === v.id);
                return o && o.stock !== undefined ? (
                  <p className="rounded-lg bg-beige p-2 text-sm font-medium text-forest">
                    En estante: {Number(o.stock) + Number(o.apartado || 0)}
                    {Number(o.apartado) > 0 ? " (" + o.apartado + " apartados por pedidos)" : ""}
                  </p>
                ) : null;
              })()}
              <div className="grid grid-cols-2 gap-2">
                <label className="block text-xs font-medium text-forest">¿A cuánto lo vendes? (Bs)
                  <input className={campo} value={v.price} onChange={setV(n, "price")} inputMode="decimal" />
                </label>
                <label className="block text-xs font-medium text-forest">¿Cuánto te cuesta? (Bs)<span className="block font-normal text-coffee/70">Se actualiza con cada compra</span>
                  <input className={campo} value={v.cost} onChange={setV(n, "cost")} inputMode="decimal" />
                </label>
              </div>
              {gana !== null && !Number.isNaN(gana) && (
                <p className={"rounded-xl p-2 text-center text-sm font-bold " + (gana < 0 ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700")}>
                  {gana < 0 ? "Pierdes" : "Ganas"} Bs {Math.abs(gana).toFixed(2).replace(/\.00$/, "")}
                  {gana >= 0 && p > 0 ? " · " + Math.round((gana / p) * 100) + " %" : ""}
                </p>
              )}
              <details open className={"text-sm" + (sinAviso && vs.length === 1 ? " hidden" : "")}>
                <summary className={"flex min-h-[44px] cursor-pointer items-center text-sm font-medium text-coffee/80" + (sinAviso ? " hidden" : "")}>Aviso de poco stock</summary>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <label className={"block text-xs font-medium text-forest" + (sinAviso ? " hidden" : "")}>Avísame cuando queden este número o menos
                    <input className={campo} value={v.minStock} onChange={setV(n, "minStock")} inputMode="numeric" />
                  </label>
                  {vs.length > 1 && (<details className="col-span-2"><summary className="flex min-h-[44px] cursor-pointer items-center text-sm font-medium text-coffee/80">Agregar código de barras</summary>{barrasBloque(v, n)}</details>)}
                </div>
              </details>
              <div className="flex items-center justify-between">
                {v.id ? (
                  <span />
                ) : vs.length > 1 ? (
                  <button type="button" onClick={() => setVs(vs.filter((_, i) => i !== n))} className="flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-red-700"><Trash2 size={16} /> Quitar presentación</button>
                ) : <span />}
              </div>
            </div>
          );
        })}
        <button type="button" onClick={() => setVs([...vs, vacio()])} className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-beige-dark bg-white text-sm font-semibold text-forest hover:bg-beige"><Plus size={16} /> Agregar otra presentación</button>
      </Tarjeta>

      {escN !== null && (
        <Escaner
          titulo="Escanear código de barras"
          onCodigo={(c) => { setVs((cur) => cur.map((x, i) => (i === escN ? { ...x, barcode: c } : x))); return "cerrar"; }}
          onCerrar={() => setEscN(null)}
        />
      )}
      {aviso && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-sm space-y-3 rounded-2xl bg-white p-5 shadow-xl">
            <p className="font-semibold text-forest">Tienes cambios sin guardar</p>
            <p className="text-sm text-coffee/80">Si sales ahora, se pierde lo que cambiaste.</p>
            <button type="button" onClick={() => setAviso(false)} className="min-h-[44px] w-full rounded-xl bg-forest px-3 py-3 text-sm font-semibold text-white">Seguir editando</button>
            <button type="button" onClick={salirSinGuardar} className="min-h-[44px] w-full rounded-xl border border-beige-dark px-3 py-3 text-sm font-medium text-red-700">Salir sin guardar</button>
          </div>
        </div>
      )}
      <div className="fixed inset-x-0 bottom-16 z-30 border-t border-beige-dark bg-cream/95 p-3 backdrop-blur md:bottom-0 md:left-60">
        <button type="button" onClick={guardar} disabled={pend} className="mx-auto block min-h-[48px] w-full max-w-2xl rounded-xl bg-forest px-3 py-3 text-base font-semibold text-white hover:opacity-90 disabled:opacity-50">
          {pend ? "Guardando..." : editando ? "Guardar cambios" : "Crear producto"}
        </button>
      </div>
    </div>
  );
}
