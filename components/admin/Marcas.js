"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ChevronRight, ArrowLeft, Plus, Package } from "lucide-react";
import { guardarDatosMarcaAccion, moverProductosAccion } from "../../app/admin/productos/marcas/actions";
import { Boton, Card, EmptyState } from "./ui";

const campo = "mt-1 min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3 text-base text-coffee focus:outline-none focus:ring-2 focus:ring-forest/40";
const etiqueta = "block text-sm font-medium text-forest";
const plural = (n) => n + (n === 1 ? " producto" : " productos");

export default function Marcas({ marcas, productos }) {
  const router = useRouter();
  const [pend, start] = useTransition();
  const [vista, setVista] = useState(null);
  const [form, setForm] = useState({ name: "", origin: "", pct: "0", whatsapp: "", semanal: false, directa: false });
  const [seccion, setSeccion] = useState("");
  const [texto, setTexto] = useState("");
  const [ids, setIds] = useState([]);
  const [todos, setTodos] = useState(false);

  const marca = typeof vista === "number" ? marcas.find((m) => m.id === vista) : null;
  const nombre = (id) => marcas.find((m) => m.id === id)?.name || "Sin proveedor";
  const cuenta = (id) => productos.filter((p) => (p.marca || 0) === id).length;
  const sinProv = cuenta(0);

  function abrir(v) {
    const m = marcas.find((x) => x.id === v);
    setForm({ name: m?.name || "", origin: m?.origin || "", pct: String(m?.pct ?? 0), whatsapp: m?.whatsapp || "", semanal: !!m?.semanal, directa: !!m?.directa });
    setSeccion("");
    setTexto("");
    setIds([]);
    setTodos(false);
    setVista(v);
    if (typeof window !== "undefined") window.scrollTo(0, 0);
  }

  function correr(accion, datos, listo, despues) {
    start(async () => {
      const r = await accion(datos);
      if (r && r.error) {
        toast.error(r.error);
      } else {
        toast.success(listo);
        if (despues) despues();
        router.refresh();
      }
    });
  }

  function guardar() {
    correr(
      guardarDatosMarcaAccion,
      { id: marca ? marca.id : null, ...form, pct: Number(form.pct.replace(",", ".") || 0), whatsapp: form.whatsapp.replace(/\D/g, "").replace(/^591(?=\d{8}$)/, "") },
      marca ? "Proveedor guardado" : "Proveedor creado",
      () => { if (!marca) setVista(null); }
    );
  }

  if (vista === null) {
    return (
      <div className="space-y-3">
        <Boton className="w-full" onClick={() => abrir("nuevo")}>
          <Plus size={18} />
          Nuevo proveedor
        </Boton>
        {marcas.length === 0 && (
          <EmptyState icono={Package} title="Sin proveedores" text="Crea el primero para agrupar tus productos." />
        )}
        {marcas.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => abrir(m.id)}
            className="flex min-h-[64px] w-full items-center gap-3 rounded-2xl border border-beige-dark bg-white p-3 text-left shadow-sm transition hover:bg-beige"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-beige text-lg font-bold text-forest">
              {m.name.slice(0, 1).toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold text-forest">{m.name}</span>
              <span className="block truncate text-xs text-coffee/70">
                {m.origin || "Sin lugar de elaboración"} · {plural(cuenta(m.id))}
              </span>
            </span>
            <ChevronRight size={20} className="shrink-0 text-coffee/40" />
          </button>
        ))}
        {sinProv > 0 && (
          <p className="px-2 text-center text-sm text-coffee/60">
            {plural(sinProv)} sin proveedor. Abre un proveedor para agregarlos.
          </p>
        )}
      </div>
    );
  }

  const propios = marca ? productos.filter((p) => p.marca === marca.id) : [];
  const candidatos = marca
    ? productos.filter(
        (p) =>
          (p.marca || 0) !== marca.id &&
          (todos || !p.marca) &&
          (!seccion || p.seccion === seccion) &&
          p.name.toLowerCase().includes(texto.toLowerCase())
      )
    : [];
  const secciones = [...new Set(productos.map((p) => p.seccion))];

  return (
    <div className="space-y-4">
      <button type="button" onClick={() => setVista(null)} className="flex min-h-[44px] items-center gap-2 text-sm font-semibold text-forest">
        <ArrowLeft size={18} />
        Todos los proveedores
      </button>

      <Card className="space-y-3">
        <p className="font-serif text-lg font-bold text-forest">{marca ? "Datos del proveedor" : "Nuevo proveedor"}</p>
        <label className={etiqueta}>
          Nombre
          <input className={campo} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ej: Caley" />
        </label>
        <label className={etiqueta}>
          Lugar de elaboración <span className="font-normal text-coffee/60">(opcional)</span>
          <input className={campo} value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })} placeholder="Ej: Cochabamba" />
        </label>
        <label className={etiqueta}>
          WhatsApp para enviarle pedidos <span className="font-normal text-coffee/60">(opcional)</span>
          <input className={campo} inputMode="tel" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} placeholder="8 números" />
        </label>
        <label className={etiqueta}>
          Tu porcentaje de cada venta (%)
          <input className={campo} inputMode="decimal" value={form.pct} onChange={(e) => setForm({ ...form, pct: e.target.value })} />
        </label>
        {[["semanal", "Trae todo una vez por semana", "Sus productos llegan con el pan del sábado."], ["directa", "Entrega directo al cliente", "Si el cliente recoge, te los trae a ti."]].map(([k, t, d]) => (
          <label key={k} className="flex min-h-[52px] items-center gap-3 rounded-xl border border-beige-dark px-3 py-2 text-sm">
            <input type="checkbox" className="h-5 w-5 accent-forest" checked={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.checked })} />
            <span><span className="block font-semibold text-forest">{t}</span><span className="block text-coffee/70">{d}</span></span>
          </label>
        ))}
        <Boton className="w-full" onClick={guardar} disabled={pend || form.name.trim().length < 2}>
          {pend ? "Guardando..." : marca ? "Guardar cambios" : "Crear proveedor"}
        </Boton>
        {!marca && <p className="text-xs text-coffee/60">Después de crearlo podrás agregarle productos.</p>}
      </Card>

      {marca && (
        <>
          <Card className="space-y-2">
            <p className="font-serif text-lg font-bold text-forest">Productos de {marca.name} ({propios.length})</p>
            {propios.length === 0 && <p className="text-sm text-coffee/70">Todavía no tiene productos. Agrégalos abajo.</p>}
            <ul className="divide-y divide-beige-dark">
              {propios.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-coffee">{p.name}</span>
                    <span className="block text-xs text-coffee/60">{p.seccion}</span>
                  </span>
                  <Boton variante="secundario" disabled={pend} onClick={() => correr(moverProductosAccion, { ids: [p.id], marcaId: null }, "Producto quitado")}>
                    Quitar
                  </Boton>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="space-y-3">
            <p className="font-serif text-lg font-bold text-forest">Agregar productos</p>
            <select className={campo} value={seccion} onChange={(e) => setSeccion(e.target.value)}>
              <option value="">Todas las secciones</option>
              {secciones.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <input className={campo} placeholder="Buscar producto" value={texto} onChange={(e) => setTexto(e.target.value)} />
            <button type="button" onClick={() => setTodos(!todos)} className="min-h-[44px] text-sm font-semibold text-forest underline underline-offset-2">
              {todos ? "Ver solo los que no tienen proveedor" : "Ver también los de otros proveedores"}
            </button>
            {candidatos.length === 0 ? (
              <p className="py-4 text-center text-sm text-coffee/70">{todos ? "No hay productos para mostrar." : "No hay productos sin proveedor."}</p>
            ) : (
              <ul className="max-h-96 divide-y divide-beige-dark overflow-y-auto rounded-xl border border-beige-dark">
                {candidatos.map((p) => (
                  <li key={p.id}>
                    <label className="flex min-h-[52px] items-center gap-3 px-3 py-2 text-sm text-coffee">
                      <input
                        type="checkbox"
                        className="h-5 w-5 accent-forest"
                        checked={ids.includes(p.id)}
                        onChange={() => setIds(ids.includes(p.id) ? ids.filter((i) => i !== p.id) : [...ids, p.id])}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{p.name}</span>
                        <span className="block truncate text-xs text-coffee/60">{p.seccion} · {nombre(p.marca || 0)}</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {ids.length > 0 && (
            <Boton
              className="sticky bottom-3 w-full shadow-lg"
              disabled={pend}
              onClick={() => correr(moverProductosAccion, { ids, marcaId: marca.id }, "Productos agregados", () => setIds([]))}
            >
              {pend ? "Moviendo..." : "Agregar " + ids.length + " a " + marca.name}
            </Boton>
          )}
        </>
      )}
    </div>
  );
}
