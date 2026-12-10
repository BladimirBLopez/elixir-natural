"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Escaner from "./Escaner";
import { Package, Tag, Plus, Trash2, Check, Snowflake, ChevronDown, ScanLine, Boxes, Info, Lock, Layers, FolderOpen } from "lucide-react";
import QuitarPresentacion from "./QuitarPresentacion";
import { guardarProductoCompletoAccion } from "../../app/admin/productos/guardar-actions";
import { guardarFotoAccion } from "../../app/admin/productos/foto-actions";
import FotoNueva from "./FotoNueva";
import { agregarFotoExtraAccion } from "../../app/admin/productos/fotos-extra-actions";
import { nombreModalidad } from "../../lib/comercial.mjs";

/* ---------- Estilos compartidos ---------- */
const cls = (err) =>
  "min-h-[44px] w-full rounded-xl border bg-white px-3 py-2 text-base text-coffee placeholder:text-coffee/40 focus:outline-none focus:ring-2 md:text-sm " +
  (err ? "border-red-400 focus:border-red-500 focus:ring-red-200" : "border-beige-dark focus:border-forest focus:ring-forest/20");
const campo = "mt-1 " + cls(false);
const chip = (on) =>
  "min-h-[44px] rounded-xl border px-2 text-sm font-medium transition active:scale-[0.98] " +
  (on ? "border-forest bg-forest text-white shadow-sm" : "border-beige-dark bg-white text-coffee hover:border-forest");

/* ---------- Datos y utilidades ---------- */
const num = (x) => Number(String(x).replace(",", "."));
const vacio = () => ({ id: null, label: "", price: "", cost: "", minStock: "", barcode: "", active: true, pack: "" });
const esInterno = (s) => /^(P\d+-\d+|V\d+)$/.test(s || "");
const UNIDADES = ["Unidad", "Litro", "Kilo", "Paquete"];
const OPCIONES = [
  { v: "stock", t: "Solo lo que tengo en stock", d: "Se vende mientras haya. Si se acaba, sale Agotado. Las cantidades se cargan en Compras e Inventario." },
  { v: "make_to_order", t: "Solo por encargo (48 horas)", d: "Siempre se prepara después del pedido. El cliente pide con 48 horas de anticipación." },
  { v: "scheduled", t: "Entrega programada (sábado)", d: "Pan de horno de leña: se pide de lunes a viernes y se entrega el sábado, por paquetes." },
  { v: "hybrid", t: "Stock y, si no hay, por encargo", d: "Si hay, se vende al momento. Si se acaba, el cliente lo puede encargar." },
];
const SUGERENCIAS = ["Docena", "Media docena", "Bolsa", "Caja", "Frasco", "250 ml", "500 ml", "250 g", "500 g"];

/* ---------- Componentes de apoyo ---------- */
function Tarjeta({ icon: Icon, titulo, subtitulo, children }) {
  return (
    <section className="rounded-2xl border border-beige-dark bg-white shadow-sm">
      <header className="flex items-center gap-3 border-b border-beige-dark/70 px-4 py-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest/10 text-forest">
          <Icon size={18} />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold leading-tight text-forest-dark">{titulo}</h2>
          {subtitulo && <p className="text-xs text-coffee/70">{subtitulo}</p>}
        </div>
      </header>
      <div className="space-y-4 p-4">{children}</div>
    </section>
  );
}

function Etiqueta({ texto, ayuda, error, children }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-forest">{texto}</span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs font-medium text-red-600">{error}</span>
      ) : ayuda ? (
        <span className="mt-1 block text-xs text-coffee/70">{ayuda}</span>
      ) : null}
    </label>
  );
}

function Dinero({ texto, ayuda, value, onChange, error }) {
  return (
    <Etiqueta texto={texto} ayuda={ayuda} error={error}>
      <div className="relative mt-1">
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-semibold text-coffee/60">Bs</span>
        <input className={cls(!!error) + " pl-10"} value={value} onChange={onChange} inputMode="decimal" placeholder="0" />
      </div>
    </Etiqueta>
  );
}

function Interruptor({ on, onChange, titulo, ayuda, icon: Icon }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={
        "flex min-h-[56px] w-full items-center gap-3 rounded-xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/30 " +
        (on ? "border-forest/40 bg-forest/5" : "border-beige-dark bg-white")
      }
    >
      {Icon && (
        <span className={"flex h-9 w-9 shrink-0 items-center justify-center rounded-xl " + (on ? "bg-forest text-white" : "bg-beige text-coffee/70")}>
          <Icon size={18} />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-forest">{titulo}</span>
        <span className="block text-xs text-coffee/70">{ayuda}</span>
      </span>
      <span className={"flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition " + (on ? "justify-end bg-forest" : "justify-start bg-beige-dark")}>
        <span className="h-5 w-5 rounded-full bg-white shadow" />
      </span>
    </button>
  );
}

/* ---------- Formulario ---------- */
export default function ProductoForm2({ producto, categories, fotoSlot, marcas = [], marcaActual = "" }) {
  const router = useRouter();
  const [pend, start] = useTransition();
  const [fotoNueva, setFotoNueva] = useState("");
  const [fotosExtra, setFotosExtra] = useState([]);
  const [escN, setEscN] = useState(null);
  const editando = !!producto;
  const [f, setF] = useState({
    name: producto ? producto.name : "",
    category: producto && producto.category_id ? String(producto.category_id) : categories[0] ? String(categories[0].id) : "",
    description: producto ? producto.description || "" : "",
    cold: producto ? !!producto.requires_cold_chain : false,
    porPedido: producto ? !!producto.por_pedido : false,
    modalidad: producto ? producto.sale_mode || (producto.por_pedido ? "hybrid" : "stock") : "stock",
    leadHours: producto && producto.lead_hours ? String(producto.lead_hours) : "24",
    marca: producto ? marcaActual : "",
  });
  const [vs, setVs] = useState(
    producto
      ? producto.variantes.map((v) => ({ id: v.id, label: v.label, price: String(v.price), cost: String(v.cost), minStock: String(v.min_stock), barcode: esInterno(v.sku) ? "" : v.sku || "", active: !!v.active, pack: v.units_per_pack ? String(v.units_per_pack) : "" }))
      : [{ ...vacio(), label: "Unidad" }]
  );
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setV = (n, k) => (e) => setVs(vs.map((v, i) => (i === n ? { ...v, [k]: e.target.value } : v)));

  /* --- Protección contra salir con cambios sin guardar --- */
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

  /* --- Guardar --- */
  function guardar() {
    start(async () => {
      const r = await guardarProductoCompletoAccion({
        id: producto ? producto.id : undefined,
        name: f.name,
        category: Number(f.category),
        brandId: f.marca ? Number(f.marca) : null,
        description: f.description,
        coldChain: f.cold,
        ...(producto?.sale_mode === "scheduled" ? {} : {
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
        if (fotosExtra.length > 0) {
          let fallos = 0;
          for (const u of fotosExtra) {
            const re = await agregarFotoExtraAccion({ id: r.id, url: u });
            if (re && re.error) fallos += 1;
          }
          if (fallos > 0) toast.error(fallos + " foto(s) extra no se guardaron. Súbelas desde la edicion del producto.");
        }
        toast.success("Producto creado. Aún no se ve en la tienda: actívalo en la lista cuando esté listo.");
        router.push("/admin/productos/" + r.id);
      }
    });
  }

  /* --- Bloques reutilizables --- */
  const unidadBloque = (v, n) => (
    <div>
      <p className="text-sm font-medium text-forest">Se vende por</p>
      <div className="mt-1 grid grid-cols-4 gap-2">
        {UNIDADES.map((o) => (
          <button key={o} type="button" onClick={() => setVs(vs.map((x, i) => (i === n ? { ...x, label: o } : x)))} className={chip(v.label === o)}>{o}</button>
        ))}
      </div>
      {UNIDADES.includes(v.label) ? (
        <button type="button" onClick={() => setVs(vs.map((x, i) => (i === n ? { ...x, label: "" } : x)))} className="mt-1 min-h-[44px] text-sm font-medium text-forest underline underline-offset-2">Otra unidad...</button>
      ) : (
        <>
          <input className={campo} list={"unidades-" + n} placeholder="Escribe o elige (ej: Docena, 1 litro)" value={v.label} onChange={setV(n, "label")} />
          <datalist id={"unidades-" + n}>{SUGERENCIAS.map((o) => <option key={o} value={o} />)}</datalist>
        </>
      )}
    </div>
  );

  const barrasBloque = (v, n) => (
    <div className="space-y-2">
      <Etiqueta texto="Código de barras (opcional)">
        <input className={campo} value={v.barcode} onChange={setV(n, "barcode")} />
      </Etiqueta>
      <div className="flex gap-2">
        <button type="button" onClick={() => setVs(vs.map((x, i) => (i === n ? { ...x, barcode: "EN" + String(Math.floor(Math.random() * 9000000000) + 1000000000) } : x)))} className="min-h-[44px] flex-1 rounded-xl border border-beige-dark bg-white px-3 text-sm font-medium text-coffee transition hover:bg-beige">Generar</button>
        <button type="button" onClick={() => setEscN(n)} className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-forest px-3 text-sm font-medium text-white transition hover:opacity-90"><ScanLine size={16} /> Escanear</button>
      </div>
    </div>
  );

  const modoVenta = producto?.sale_mode === "scheduled" ? "scheduled" : f.modalidad;
  const sinAviso = ["make_to_order", "scheduled"].includes(modoVenta);
  const sucio = JSON.stringify({ f, vs }) !== base.current;

  return (
    <div className="max-w-2xl space-y-4 pb-40">
      {!producto && (
        <div className="flex gap-2.5 rounded-xl border border-honey/40 bg-honey/10 p-3 text-sm text-coffee-dark">
          <Info size={18} className="mt-0.5 shrink-0 text-honey-dark" />
          <p>Nada se guarda hasta que toques <b>Crear producto</b>. El stock no se carga aquí: después de guardar, usa Compras o + Agregar stock en Inventario.</p>
        </div>
      )}

      {/* ---------- Datos ---------- */}
      <Tarjeta icon={Package} titulo="Datos del producto" subtitulo="Cómo lo verá el cliente en la tienda">
        <Etiqueta texto="Nombre">
          <input className={campo} value={f.name} onChange={set("name")} placeholder="Ej: Pan de molde integral" autoComplete="off" />
        </Etiqueta>
          <Etiqueta texto="Información del producto">
            <textarea rows={3} className={campo} value={f.description} onChange={set("description")} placeholder="Ingredientes, tamaño, cómo conservarlo..." />
          </Etiqueta>
      </Tarjeta>

      {fotoSlot ? fotoSlot : (
        <FotoNueva url={fotoNueva} onUrl={setFotoNueva} extras={fotosExtra} onExtras={setFotosExtra} />
      )}

      {/* ---------- Clasificación ---------- */}
      <Tarjeta icon={FolderOpen} titulo="Dónde va" subtitulo="Para que el cliente lo encuentre en la tienda">
        <div className="grid gap-4 sm:grid-cols-2">
        <Etiqueta texto="Sección de la tienda">
          <div className="relative mt-1">
            <select className={cls(false) + " appearance-none pr-10"} value={f.category} onChange={set("category")}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <ChevronDown size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-coffee/60" />
          </div>
        </Etiqueta>
        <label className="block text-sm font-medium text-forest">
          Proveedor
          <div className="relative mt-1">
            <select value={f.marca} onChange={(e) => setF((x) => ({ ...x, marca: e.target.value }))} className="min-h-[44px] w-full appearance-none rounded-xl border border-beige-dark bg-white px-3 pr-10 text-base font-normal text-coffee focus:outline-none focus:ring-2 focus:ring-forest/40 md:text-sm">
              <option value="">Sin proveedor</option>
              {marcas.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
            <ChevronDown size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-coffee/60" />
          </div>
        </label>
        </div>
      </Tarjeta>

      {/* ---------- Modalidad ---------- */}
      <Tarjeta icon={Boxes} titulo="Modalidad de venta" subtitulo={producto?.sale_mode === "scheduled" ? "Definida al crear el producto" : "Elige cómo se vende este producto"}>
        {producto?.sale_mode === "scheduled" ? (
          <div className="flex gap-3 rounded-xl border border-forest bg-forest/5 p-3 ring-1 ring-forest">
            <Lock size={18} className="mt-0.5 shrink-0 text-coffee/60" />
            <div className="space-y-1">
              <p className="font-semibold text-forest">{nombreModalidad(producto.sale_mode)}</p>
              {producto.sale_mode === "scheduled" ? (
                <p className="text-sm text-coffee/80">El calendario de producción todavía no está activo.</p>
              ) : producto.sale_mode !== "stock" ? (
                <p className="text-sm text-coffee/80">
                  Preparación mínima: {producto.lead_hours} horas.
                  {producto.lead_hours_max ? " Estimada hasta " + producto.lead_hours_max + " horas." : ""}
                </p>
              ) : (
                <p className="text-sm text-coffee/80">Se vende según lo que hay en stock.</p>
              )}
              <p className="text-xs text-coffee/60">Esta configuración no se cambia desde aquí.</p>
            </div>
          </div>
        ) : (
          <div role="radiogroup" aria-label="¿Cómo lo vendes?" className="space-y-2">
            {OPCIONES.filter((o) => !editando || o.v !== "scheduled").map((o) => {
              const on = f.modalidad === o.v;
              return (
                <button
                  key={o.v}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setF({ ...f, modalidad: o.v, leadHours: o.v === "make_to_order" ? "48" : o.v === "scheduled" ? "24" : f.leadHours })}
                  className={"flex min-h-[44px] w-full items-start gap-3 rounded-xl border p-3 text-left transition active:scale-[0.99] " + (on ? "border-forest bg-forest/5 ring-1 ring-forest" : "border-beige-dark bg-white hover:border-forest/50")}
                >
                  <span className={"mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 " + (on ? "border-forest" : "border-beige-dark")}>
                    {on && <span className="h-2.5 w-2.5 rounded-full bg-forest" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-forest">{o.t}</span>
                    <span className="mt-0.5 block text-xs leading-snug text-coffee/70">{o.d}</span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
        {producto?.sale_mode !== "scheduled" && f.modalidad === "hybrid" && (
          <Etiqueta texto="Tiempo de preparación">
            <div className="relative mt-1">
              <select className={cls(false) + " appearance-none pr-10"} value={f.leadHours} onChange={set("leadHours")}>
                {Array.from(new Set([24, 48, 72, Number(f.leadHours) || 24])).sort((x, y) => x - y).map((o) => (
                  <option key={o} value={String(o)}>{o} horas</option>
                ))}
              </select>
              <ChevronDown size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-coffee/60" />
            </div>
          </Etiqueta>
        )}
      </Tarjeta>

      {/* ---------- Precios ---------- */}
      <Tarjeta icon={Tag} titulo={vs.length > 1 ? "Formatos y precios" : "Precio"} subtitulo={vs.length > 1 ? "Cada formato tiene su propio precio" : "Cuánto cuesta y cuánto ganas"}>
        {vs.map((v, n) => {
          const p = num(v.price);
          const c = num(v.cost || 0);
          const gana = p > 0 ? p - c : null;
          const orig = v.id && producto ? producto.variantes.find((x) => x.id === v.id) : null;
          const piezas = orig ? Number(orig.units_per_pack) || 0 : 0;
          const multi = vs.length > 1;
          return (
            <div key={v.id || "n" + n} className={(multi ? "space-y-3 rounded-xl border border-beige-dark bg-beige/30 p-3" : "space-y-3") + (v.active ? "" : " opacity-60")}>
              {multi && (
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="truncate text-sm font-semibold text-forest-dark">{v.label || "Nueva presentación"}</span>
                    {!v.active && <span className="shrink-0 rounded-full bg-beige-dark px-2 py-0.5 text-xs font-medium text-coffee">Oculta</span>}
                  </div>
                  {v.id && <QuitarPresentacion productoId={producto.id} id={v.id} nombre={v.label} />}
                  {!v.id && (
                    <button type="button" aria-label="Quitar presentación" onClick={() => setVs(vs.filter((_, i) => i !== n))} className="flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-red-700 hover:bg-red-50">
                      <Trash2 size={16} /> Quitar
                    </button>
                  )}
                </div>
              )}

              {!(modoVenta === "scheduled" && !multi) && unidadBloque(v, n)}

              {piezas > 1 && (
                <p className="rounded-lg bg-beige p-2.5 text-sm font-medium text-forest">Piezas por paquete: {piezas}</p>
              )}

              {modoVenta === "scheduled" && !v.id && (
                <Etiqueta texto="¿Cuántas unidades trae cada paquete?" ayuda="El precio de abajo es por paquete completo.">
                  <input className={campo} value={v.pack} onChange={(e) => { const p = e.target.value.replace(/\D/g, ""); setVs(vs.map((x, i) => (i === n ? { ...x, pack: p, label: p ? "Paquete de " + p + " unidades" : "" } : x))); }} inputMode="numeric" placeholder="Ej: 4" />
                </Etiqueta>
              )}

              {orig && !sinAviso && orig.stock !== undefined && (
                <div className="flex items-center justify-between gap-3 rounded-lg bg-beige p-2.5 text-sm">
                  <span className="font-medium text-forest">En estante</span>
                  <span className="text-right text-coffee">
                    <b className="text-forest">{Number(orig.stock) + Number(orig.apartado || 0)}</b>
                    {Number(orig.apartado) > 0 ? " (" + orig.apartado + " apartados por pedidos)" : ""}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <Dinero texto="¿A cuánto lo vendes?" ayuda="Lo que paga el cliente" value={v.price} onChange={setV(n, "price")} />
                <Dinero texto="¿Cuánto te cuesta?" ayuda="Se actualiza con cada compra" value={v.cost} onChange={setV(n, "cost")} />
              </div>

              {gana !== null && !Number.isNaN(gana) && c > 0 && (
                <div className={"flex items-center justify-between rounded-xl px-3 py-2.5 " + (gana < 0 ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700")}>
                  <span className="text-sm font-medium">{gana < 0 ? "Pierdes" : "Ganas"}</span>
                  <span className="text-right text-base font-bold">
                    Bs {Math.abs(gana).toFixed(2).replace(/\.00$/, "")}
                    {gana >= 0 && p > 0 && <span className="ml-2 text-sm font-semibold opacity-80">{Math.round((gana / p) * 100)} %</span>}
                  </span>
                </div>
              )}

              {!sinAviso && (
                <Etiqueta texto="Aviso de poco stock" ayuda="Avísame cuando queden este número o menos">
                  <input className={campo} value={v.minStock} onChange={setV(n, "minStock")} inputMode="numeric" placeholder="0" />
                </Etiqueta>
              )}

              {multi && (
                <details className="rounded-xl border border-beige-dark bg-white px-3">
                  <summary className="flex min-h-[44px] cursor-pointer items-center justify-between text-sm font-medium text-coffee/80">
                    Agregar código de barras <ChevronDown size={16} />
                  </summary>
                  <div className="pb-3">{barrasBloque(v, n)}</div>
                </details>
              )}
            </div>
          );
        })}
        <button type="button" onClick={() => setVs([...vs, vacio()])} className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-forest/40 bg-forest/5 text-sm font-semibold text-forest transition hover:bg-forest/10">
          <Plus size={16} /> Agregar otra presentación
        </button>
      </Tarjeta>

      {/* ---------- Más opciones ---------- */}
      <details className="rounded-2xl border border-beige-dark bg-white shadow-sm">
        <summary className="flex min-h-[56px] cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest/10 text-forest"><Layers size={18} /></span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold leading-tight text-forest-dark">Más opciones</h2>
            <p className="text-xs text-coffee/70">Se pueden llenar después</p>
          </div>
          <ChevronDown size={18} className="shrink-0 text-coffee/60" />
        </summary>
        <div className="space-y-4 border-t border-beige-dark/70 p-4">
          <Interruptor icon={Snowflake} on={f.cold} onChange={(val) => setF({ ...f, cold: val })} titulo="Se entrega refrigerado" ayuda="Muestra la etiqueta Refrigerado" />
          {vs.length === 1 && barrasBloque(vs[0], 0)}
        </div>
      </details>

      {escN !== null && (
        <Escaner
          titulo="Escanear código de barras"
          onCodigo={(c) => { setVs((cur) => cur.map((x, i) => (i === escN ? { ...x, barcode: c } : x))); return "cerrar"; }}
          onCerrar={() => setEscN(null)}
        />
      )}

      {aviso && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-4 backdrop-blur-sm sm:items-center">
          <div className="w-full max-w-sm space-y-3 rounded-2xl bg-white p-5 shadow-xl">
            <div>
              <p className="text-base font-semibold text-forest-dark">Tienes cambios sin guardar</p>
              <p className="mt-1 text-sm text-coffee/80">Si sales ahora, se pierde lo que cambiaste.</p>
            </div>
            <button type="button" onClick={() => setAviso(false)} className="min-h-[48px] w-full rounded-xl bg-forest px-3 py-3 text-sm font-semibold text-white hover:opacity-90">Seguir editando</button>
            <button type="button" onClick={salirSinGuardar} className="min-h-[48px] w-full rounded-xl border border-beige-dark px-3 py-3 text-sm font-medium text-red-700 hover:bg-red-50">Salir sin guardar</button>
          </div>
        </div>
      )}

      {/* ---------- Barra de guardado ---------- */}
      <div className="fixed bottom-24 left-3 right-3 z-30 md:bottom-4 md:left-60 md:right-0 md:px-4">
        <div className="mx-auto flex max-w-2xl items-center gap-3 rounded-2xl border border-beige-dark bg-white/95 p-2 pl-4 shadow-lg backdrop-blur">
          <div className="min-w-0 flex-1 truncate text-sm font-medium text-coffee/80">
            {sucio ? (
              <span className="flex items-center gap-2"><span className="h-2 w-2 shrink-0 rounded-full bg-honey" />Cambios sin guardar</span>
            ) : editando ? (
              <span className="flex items-center gap-2"><Check size={16} className="shrink-0 text-forest" />Todo guardado</span>
            ) : (
              "Producto nuevo"
            )}
          </div>
          <button type="button" onClick={guardar} disabled={pend} className="flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-forest px-5 text-sm font-semibold text-white transition hover:opacity-90 active:scale-[0.99] disabled:opacity-50">
            {pend ? "Guardando..." : editando ? "Guardar" : "Crear"}
          </button>
        </div>
      </div>
    </div>
  );
}
