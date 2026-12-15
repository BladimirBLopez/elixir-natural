"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Escaner from "./Escaner";
import { Package, Tag, Plus, Trash2, Check, Snowflake, ChevronDown, ScanLine, Boxes, Info, Lock, FolderOpen, Eye, EyeOff } from "lucide-react";
import QuitarPresentacion from "./QuitarPresentacion";
import { guardarProductoCompletoAccion } from "../../app/admin/productos/guardar-actions";
import { guardarFotoAccion } from "../../app/admin/productos/foto-actions";
import FotoNueva from "./FotoNueva";
import { agregarFotoExtraAccion } from "../../app/admin/productos/fotos-extra-actions";
import { nombreModalidad } from "../../lib/comercial.mjs";
import { cls, campo, chip, Tarjeta, CampoTexto, Dinero, Interruptor, Select } from "./form-ui";

const num = (x) => Number(String(x).replace(",", "."));
const vacio = () => ({ id: null, label: "", price: "", cost: "", minStock: "", barcode: "", active: true, pack: "" });
const esInterno = (s) => /^(P\d+-\d+|V\d+)$/.test(s || "");
const UNIDADES = ["Unidad", "Litro", "Kilo", "Paquete"];
const OPCIONES = [
  { v: "stock", t: "Solo stock", d: "Se vende mientras haya." },
  { v: "make_to_order", t: "Por encargo (48h)", d: "Se prepara despues del pedido." },
  { v: "scheduled", t: "Programada (sabado)", d: "Se pide en la semana, se entrega el sabado." },
];
const SUGERENCIAS = ["Docena", "Media docena", "Bolsa", "Caja", "Frasco", "250 ml", "500 ml", "250 g", "500 g"];

export default function ProductoForm2({ producto, categories, fotoSlot, marcas = [], marcaActual = "" }) {
  const router = useRouter();
  const [pend, start] = useTransition();
  const [fotoNueva, setFotoNueva] = useState("");
  const [fotosExtra, setFotosExtra] = useState([]);
  const [escN, setEscN] = useState(null);
  const [abierta, setAbierta] = useState(null);
  const [pcts, setPcts] = useState({});
  const editando = !!producto;
  const [f, setF] = useState({
    name: producto ? producto.name : "",
    category: producto?.category_id ? String(producto.category_id) : categories[0] ? String(categories[0].id) : "",
    description: producto ? producto.description || "" : "",
    cold: producto ? !!producto.requires_cold_chain : false,
    modalidad: producto ? producto.sale_mode || (producto.por_pedido ? "make_to_order" : "stock") : "stock",
    leadHours: producto?.lead_hours ? String(producto.lead_hours) : "24",
    marca: producto ? marcaActual : "",
  });
  const [vs, setVs] = useState(
    producto
      ? producto.variantes.map((v) => ({ id: v.id, label: v.label, price: String(v.price), cost: String(v.cost), minStock: String(v.min_stock), barcode: esInterno(v.sku) ? "" : v.sku || "", active: !!v.active, pack: v.units_per_pack ? String(v.units_per_pack) : "" }))
      : [{ ...vacio(), label: "Unidad" }]
  );
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setV = (n, k) => (e) => setVs(vs.map((v, i) => (i === n ? { ...v, [k]: e.target.value } : v)));
  const precioDe = (costo, pct) => String(Math.round(costo * (1 + pct / 100) * 2) / 2);
  const cambiarCosto = (n, t) => {
    const c = num(t || 0); const pt = pcts[n]; const q = num(pt);
    setVs(vs.map((v, i) => (i === n ? { ...v, cost: t, ...(c > 0 && pt !== undefined && pt !== "" && q >= 0 ? { price: precioDe(c, q) } : {}) } : v)));
  };
  const cambiarPct = (n, t) => {
    setPcts({ ...pcts, [n]: t });
    const c = num(vs[n].cost || 0); const q = num(t);
    if (c > 0 && t !== "" && q >= 0) setVs(vs.map((v, i) => (i === n ? { ...v, price: precioDe(c, q) } : v)));
  };
  const cambiarPrecio = (n, t) => {
    const r = { ...pcts }; delete r[n]; setPcts(r);
    setVs(vs.map((v, i) => (i === n ? { ...v, price: t } : v)));
  };
  const base = useRef(JSON.stringify({ f, vs }));
  const ult = useRef({ f, vs });
  ult.current = { f, vs };
  const [aviso, setAviso] = useState(false);
  const destino = useRef(null);
  const trampa = useRef(false);
  useEffect(() => {
    const sucio = () => JSON.stringify(ult.current) !== base.current;
    function armar() { if (!trampa.current) { window.history.pushState({ pf: 1 }, "", window.location.href); trampa.current = true; } }
    const t = setInterval(() => { if (sucio()) armar(); }, 400);
    function antes(e) { if (sucio()) { e.preventDefault(); e.returnValue = ""; } }
    function atras() { if (sucio()) { window.history.pushState({ pf: 1 }, "", window.location.href); destino.current = "atras"; setAviso(true); } else { if (trampa.current) { trampa.current = false; window.history.back(); } } }
    function clic(e) { if (!sucio()) return; const a = e.target?.closest?.("a[href]"); if (!a || a.target === "_blank") return; const url = new URL(a.href, window.location.href); if (url.origin !== window.location.origin || url.href === window.location.href) return; e.preventDefault(); e.stopPropagation(); destino.current = url.href; setAviso(true); }
    window.addEventListener("beforeunload", antes); window.addEventListener("popstate", atras); document.addEventListener("click", clic, true);
    return () => { clearInterval(t); window.removeEventListener("beforeunload", antes); window.removeEventListener("popstate", atras); document.removeEventListener("click", clic, true); };
  }, []);
  function salirSinGuardar() { base.current = JSON.stringify(ult.current); setAviso(false); const d = destino.current; if (d === "atras") { const t = trampa.current; trampa.current = false; window.history.go(t ? -2 : -1); } else if (d) window.location.href = d; }
  function guardar() {
    start(async () => {
      const r = await guardarProductoCompletoAccion({
        id: producto ? producto.id : undefined, name: f.name, category: Number(f.category), brandId: f.marca ? Number(f.marca) : null, description: f.description, coldChain: f.cold,
        ...(producto?.sale_mode === "scheduled" ? {} : { porPedido: f.modalidad !== "stock", modalidad: f.modalidad, leadHours: Number(f.leadHours) || 24 }),
        featured: producto ? !!producto.featured : false,
        variants: vs.map((v) => ({ id: v.id || undefined, label: v.label, price: num(v.price), cost: num(v.cost || 0), minStock: num(v.minStock || 0), barcode: v.barcode, active: v.active, ...(num(v.pack) > 0 ? { unitsPerPack: num(v.pack) } : {}) })),
      });
      if (r?.error) { toast.error(r.error); return; }
      base.current = JSON.stringify({ f, vs });
      if (editando) { toast.success("Producto guardado"); router.refresh(); }
      else {
        if (fotoNueva) { const rf = await guardarFotoAccion({ id: r.id, url: fotoNueva }); if (rf?.error) toast.error(rf.error + " Sube la foto desde la edicion."); }
        if (fotosExtra.length > 0) { let fallos = 0; for (const u of fotosExtra) { const re = await agregarFotoExtraAccion({ id: r.id, url: u }); if (re?.error) fallos += 1; } if (fallos > 0) toast.error(fallos + " foto(s) extra no se guardaron."); }
        toast.success("Producto creado"); router.push("/admin/productos/" + r.id);
      }
    });
  }
  const modoVenta = producto?.sale_mode === "scheduled" ? "scheduled" : f.modalidad;
  const sinAviso = ["make_to_order", "scheduled"].includes(modoVenta);
  const sucio = JSON.stringify({ f, vs }) !== base.current;
  const catNombre = categories.find((c) => String(c.id) === f.category)?.name || "";
  const marcaNombre = marcas.find((m) => String(m.id) === f.marca)?.name || "";
  const clasifResumen = [catNombre, marcaNombre].filter(Boolean).join(" . ") || "Sin asignar";
  const modResumen = OPCIONES.find((o) => o.v === f.modalidad)?.t || nombreModalidad(modoVenta);
  const activas = vs.filter((v) => v.active).length;
  const precios = vs.filter((v) => v.active && num(v.price) > 0);
  const precioMin = precios.length ? Math.min(...precios.map((v) => num(v.price))) : 0;
  const precioMax = precios.length ? Math.max(...precios.map((v) => num(v.price))) : 0;
  const resumenPrecio = precioMin === precioMax ? (precioMin > 0 ? "Bs " + precioMin : "") : "Bs " + precioMin + " - " + precioMax;

  return (
    <div className="max-w-2xl space-y-4 pb-40">
      {!producto && (
        <div className="flex gap-2.5 rounded-xl border border-honey/40 bg-honey/10 p-3 text-sm text-coffee-dark">
          <Info size={18} className="mt-0.5 shrink-0 text-honey-dark" />
          <p>Nada se guarda hasta que toques <b>Crear</b>.</p>
        </div>
      )}
      <Tarjeta icon={Package} titulo="Producto">
        <CampoTexto texto="Nombre">
          <input className={campo} value={f.name} onChange={set("name")} placeholder="Ej: Pan de molde integral" autoComplete="off" />
        </CampoTexto>
        <CampoTexto texto="Descripcion">
          <textarea rows={2} className={campo} value={f.description} onChange={set("description")} placeholder="Ingredientes, tamano, como conservarlo..." />
        </CampoTexto>
        <Interruptor icon={Snowflake} on={f.cold} onChange={(val) => setF({ ...f, cold: val })} titulo="Refrigerado" ayuda="Muestra etiqueta al cliente" />
      </Tarjeta>
      {fotoSlot ? fotoSlot : (<FotoNueva url={fotoNueva} onUrl={setFotoNueva} extras={fotosExtra} onExtras={setFotosExtra} />)}
      <details className="rounded-2xl border border-beige-dark bg-white shadow-sm" open={!editando}>
        <summary className="flex min-h-[56px] cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest/10 text-forest"><FolderOpen size={18} /></span>
          <div className="min-w-0 flex-1"><h2 className="text-base font-semibold leading-tight text-forest-dark">Categoria</h2><p className="text-xs text-coffee/70">{clasifResumen}</p></div>
          <ChevronDown size={18} className="shrink-0 text-coffee/60" />
        </summary>
        <div className="space-y-4 border-t border-beige-dark/70 p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Select texto="Seccion" value={f.category} onChange={set("category")}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
            <Select texto="Proveedor" value={f.marca} onChange={(e) => setF((x) => ({ ...x, marca: e.target.value }))}><option value="">Sin proveedor</option>{marcas.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</Select>
          </div>
        </div>
      </details>
      <details className="rounded-2xl border border-beige-dark bg-white shadow-sm" open={!editando}>
        <summary className="flex min-h-[56px] cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest/10 text-forest"><Boxes size={18} /></span>
          <div className="min-w-0 flex-1"><h2 className="text-base font-semibold leading-tight text-forest-dark">Modalidad</h2><p className="text-xs text-coffee/70">{modResumen}</p></div>
          <ChevronDown size={18} className="shrink-0 text-coffee/60" />
        </summary>
        <div className="space-y-4 border-t border-beige-dark/70 p-4">
          {producto?.sale_mode === "scheduled" ? (
            <div className="flex gap-3 rounded-xl border border-forest bg-forest/5 p-3"><Lock size={18} className="mt-0.5 shrink-0 text-coffee/60" /><div><p className="font-semibold text-forest">{nombreModalidad(producto.sale_mode)}</p><p className="text-xs text-coffee/60">No se cambia desde aqui.</p></div></div>
          ) : (
            <div role="radiogroup" className="space-y-2">
              {OPCIONES.filter((o) => !editando || o.v !== "scheduled").map((o) => {
                const on = f.modalidad === o.v;
                return (<button key={o.v} type="button" role="radio" aria-checked={on} onClick={() => setF({ ...f, modalidad: o.v, leadHours: o.v === "make_to_order" ? "48" : o.v === "scheduled" ? "24" : f.leadHours })} className={"flex min-h-[44px] w-full items-start gap-3 rounded-xl border p-3 text-left " + (on ? "border-forest bg-forest/5 ring-1 ring-forest" : "border-beige-dark bg-white")}><span className={"mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 " + (on ? "border-forest" : "border-beige-dark")}>{on && <span className="h-2.5 w-2.5 rounded-full bg-forest" />}</span><span><span className="block text-sm font-semibold text-forest">{o.t}</span><span className="block text-xs text-coffee/70">{o.d}</span></span></button>);
              })}
            </div>
          )}
          
        </div>
      </details>
      <Tarjeta icon={Tag} titulo="Presentaciones" subtitulo={editando ? (activas + " activa" + (activas !== 1 ? "s" : "") + (resumenPrecio ? " . " + resumenPrecio : "")) : undefined}>
        {vs.map((v, n) => {
          const p = num(v.price); const c = num(v.cost || 0); const gana = p > 0 ? p - c : null;
          const orig = v.id && producto ? producto.variantes.find((x) => x.id === v.id) : null;
          const piezas = orig ? Number(orig.units_per_pack) || 0 : 0;
          const multi = vs.length > 1;
          const expandida = abierta === n || !editando || !v.id;
          if (editando && v.id && !expandida) {
            const stockNum = orig ? Number(orig.stock) : 0;
            const apartado = orig ? Number(orig.apartado || 0) : 0;
            return (<button key={v.id} type="button" onClick={() => setAbierta(n)} className={"flex min-h-[56px] w-full items-center gap-3 rounded-xl border p-3 text-left transition-all " + (v.active ? "border-beige-dark bg-white hover:border-forest/40" : "border-beige-dark/60 bg-beige/40 opacity-70 hover:opacity-90")}><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><span className="text-sm font-semibold text-forest-dark">{v.label || "Sin nombre"}</span>{!v.active && <span className="rounded bg-coffee/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-coffee/60">Oculta</span>}{piezas > 1 && <span className="rounded bg-forest/10 px-1.5 py-0.5 text-[10px] font-bold text-forest">{piezas} pzas</span>}</div><div className="mt-0.5 flex items-center gap-3 text-xs text-coffee/60"><span className="font-bold text-forest">Bs {num(v.price)}</span>{!sinAviso && <span>Stock: <span className={stockNum <= 0 ? "font-bold text-red-600" : stockNum <= Number(v.minStock || 0) ? "font-bold text-honey-dark" : "font-bold text-forest"}>{stockNum}</span>{apartado > 0 ? " (" + apartado + " apt.)" : ""}</span>}</div></div><ChevronDown size={16} className="shrink-0 text-coffee/40" /></button>);
          }
          return (
            <div key={v.id || "n" + n} className={"space-y-3 rounded-xl border p-3 " + (v.active ? "border-beige-dark bg-white" : "border-beige-dark/60 bg-beige/30")}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {editando && v.id && <button type="button" onClick={() => setAbierta(null)} className="text-coffee/40 hover:text-coffee"><ChevronDown size={16} className="rotate-180" /></button>}
                  <span className="text-sm font-semibold text-forest-dark">{v.label || (v.id ? "Sin nombre" : "Nueva presentacion")}</span>
                </div>
                <div className="flex items-center gap-1">
                  {v.id && (<button type="button" onClick={() => setVs(vs.map((x, i) => (i === n ? { ...x, active: !x.active } : x)))} title={v.active ? "Visible en tienda" : "Oculta de la tienda"} className={"flex min-h-[36px] items-center gap-1.5 rounded-lg px-2 text-xs font-medium transition " + (v.active ? "text-forest hover:bg-forest/10" : "text-coffee/50 hover:bg-beige")}>{v.active ? <Eye size={15} /> : <EyeOff size={15} />}{v.active ? "Visible" : "Oculta"}</button>)}
                  {multi && (v.id ? <QuitarPresentacion productoId={producto.id} id={v.id} nombre={v.label} /> : (<button type="button" onClick={() => setVs(vs.filter((_, i) => i !== n))} className="flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-medium text-red-700 hover:bg-red-50"><Trash2 size={14} /> Quitar</button>))}
                </div>
              </div>
              {orig && !sinAviso && orig.stock !== undefined && (<div className={"flex items-center justify-between rounded-lg p-2.5 text-sm " + (Number(orig.stock) <= 0 ? "bg-red-50" : Number(orig.stock) <= Number(v.minStock || 0) ? "bg-honey/10" : "bg-forest/5")}><span className="text-coffee/70">En estante</span><span className={"font-bold " + (Number(orig.stock) <= 0 ? "text-red-600" : Number(orig.stock) <= Number(v.minStock || 0) ? "text-honey-dark" : "text-forest")}>{Number(orig.stock) + Number(orig.apartado || 0)}{Number(orig.apartado) > 0 ? " (" + orig.apartado + " apartados)" : ""}</span></div>)}
              {(<div><p className="text-sm font-medium text-forest">Se vende por</p><div className="mt-1 grid grid-cols-4 gap-2">{UNIDADES.map((o) => (<button key={o} type="button" onClick={() => setVs(vs.map((x, i) => (i === n ? { ...x, label: o } : x)))} className={chip(v.label === o)}>{o}</button>))}</div>{UNIDADES.includes(v.label) ? (<button type="button" onClick={() => setVs(vs.map((x, i) => (i === n ? { ...x, label: "" } : x)))} className="mt-1 min-h-[44px] text-sm font-medium text-forest underline underline-offset-2">Otra unidad...</button>) : (<><input className={campo} list={"u-" + n} placeholder="Ej: Docena, 1 litro" value={v.label} onChange={setV(n, "label")} /><datalist id={"u-" + n}>{SUGERENCIAS.map((o) => <option key={o} value={o} />)}</datalist></>)}</div>)}
              {(v.label === "Paquete" || Number(v.pack) > 1) && <CampoTexto texto="Piezas por paquete" ayuda="Cuantas unidades trae cada paquete"><input className={campo} value={v.pack} onChange={(e) => { const p = e.target.value.replace(/\D/g, ""); setVs(vs.map((x, i) => (i === n ? { ...x, pack: p } : x))); }} inputMode="numeric" placeholder="Ej: 4" /></CampoTexto>}
              {editando ? <div className="grid grid-cols-3 gap-2"><Dinero texto="Costo" ayuda="Tu costo" value={v.cost} onChange={(e) => cambiarCosto(n, e.target.value)} /><CampoTexto texto="Recargo %" ayuda="Sobre el costo"><div className="relative mt-1"><input className={campo} value={pcts[n] !== undefined ? pcts[n] : (c > 0 && p > 0 ? String(Math.round(((p - c) / c) * 100)) : "")} onChange={(e) => cambiarPct(n, e.target.value)} inputMode="decimal" placeholder="0" /></div></CampoTexto><Dinero texto="Precio" ayuda="Lo que paga el cliente" value={v.price} onChange={(e) => cambiarPrecio(n, e.target.value)} /></div> : <Dinero texto="Precio" ayuda="Lo que paga el cliente" value={v.price} onChange={setV(n, "price")} />}
              {editando && gana !== null && !Number.isNaN(gana) && c > 0 && (<div className={"flex items-center justify-between rounded-xl px-3 py-2 " + (gana < 0 ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700")}><span className="text-sm">{gana < 0 ? "Pierdes" : "Ganas"}</span><span className="font-bold">Bs {Math.abs(gana).toFixed(2).replace(/\.00$/, "")}</span></div>)}
              {editando && !sinAviso && (<CampoTexto texto="Alerta stock bajo"><input className={campo} value={v.minStock} onChange={setV(n, "minStock")} inputMode="numeric" placeholder="0" /></CampoTexto>)}
              <details className="rounded-xl border border-beige-dark/50 px-3"><summary className="flex min-h-[40px] cursor-pointer items-center justify-between text-xs font-medium text-coffee/60">Codigo de barras {v.barcode ? ". " + v.barcode : ""} <ChevronDown size={14} /></summary><div className="space-y-2 pb-3"><CampoTexto texto="Codigo de barras"><input className={campo} value={v.barcode} onChange={setV(n, "barcode")} /></CampoTexto><div className="flex gap-2"><button type="button" onClick={() => setVs(vs.map((x, i) => (i === n ? { ...x, barcode: "EN" + String(Math.floor(Math.random() * 9000000000) + 1000000000) } : x)))} className="min-h-[44px] flex-1 rounded-xl border border-beige-dark bg-white px-3 text-sm font-medium text-coffee">Generar</button><button type="button" onClick={() => setEscN(n)} className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-forest px-3 text-sm font-medium text-white"><ScanLine size={16} /> Escanear</button></div></div></details>
            </div>);
        })}
        <button type="button" onClick={() => { setVs([...vs, vacio()]); setAbierta(vs.length); }} className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-forest/40 bg-forest/5 text-sm font-semibold text-forest active:scale-[0.98]"><Plus size={16} /> Agregar presentacion</button>
        {vs.length > 1 && (<p className="rounded-lg bg-beige/60 p-2 text-center text-xs text-coffee/60">Cada presentacion tiene su precio y se muestra por separado en la tienda</p>)}
      </Tarjeta>
      {escN !== null && (<Escaner titulo="Escanear codigo" onCodigo={(c) => { setVs((cur) => cur.map((x, i) => (i === escN ? { ...x, barcode: c } : x))); return "cerrar"; }} onCerrar={() => setEscN(null)} />)}
      {aviso && (<div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-4 backdrop-blur-sm sm:items-center"><div className="w-full max-w-sm space-y-3 rounded-2xl bg-white p-5 shadow-xl"><p className="text-base font-semibold text-forest-dark">Cambios sin guardar</p><p className="text-sm text-coffee/80">Si sales, se pierde lo que cambiaste.</p><button type="button" onClick={() => setAviso(false)} className="min-h-[48px] w-full rounded-xl bg-forest px-3 py-3 text-sm font-semibold text-white">Seguir editando</button><button type="button" onClick={salirSinGuardar} className="min-h-[48px] w-full rounded-xl border border-beige-dark px-3 py-3 text-sm text-red-700">Salir sin guardar</button></div></div>)}
      <div className="fixed bottom-24 left-3 right-3 z-30 md:bottom-4 md:left-60 md:right-0 md:px-4"><div className="mx-auto flex max-w-2xl items-center gap-3 rounded-2xl border border-beige-dark bg-white/95 p-2 pl-4 shadow-lg backdrop-blur"><div className="min-w-0 flex-1 truncate text-sm font-medium text-coffee/80">{sucio ? (<span className="flex items-center gap-2"><span className="h-2 w-2 shrink-0 rounded-full bg-honey" />Sin guardar</span>) : editando ? (<span className="flex items-center gap-2"><Check size={16} className="shrink-0 text-forest" />Guardado</span>) : "Nuevo producto"}</div><button type="button" onClick={guardar} disabled={pend} className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl bg-forest px-5 text-sm font-semibold text-white disabled:opacity-50">{pend ? "Guardando..." : editando ? "Guardar" : "Crear"}</button></div></div>
    </div>
  );
}
