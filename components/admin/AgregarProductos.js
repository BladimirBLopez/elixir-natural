"use client";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Plus, Search, X } from "lucide-react";
import { asignarProductoSeccionAccion } from "../../app/admin/productos/orden-inicio/actions";
import { claseBoton } from "./ui";
import { Foto } from "./miniatura";

const limpiar = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function AgregarProductos({ seccionId, seccionNombre, candidatos }) {
  const router = useRouter();
  const [pend, start] = useTransition();
  const [abierto, setAbierto] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState([]);

  const lista = useMemo(() => {
    const n = limpiar(q.trim());
    return n ? candidatos.filter((p) => limpiar(p.name).includes(n)) : candidatos;
  }, [q, candidatos]);

  function cerrar() {
    if (pend) return;
    setAbierto(false);
    setQ("");
    setSel([]);
  }

  useEffect(() => {
    if (!abierto) return;
    const alTeclear = (e) => {
      if (e.key === "Escape" && !pend) {
        setAbierto(false);
        setQ("");
        setSel([]);
      }
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [abierto, pend]);

  const alternar = (id) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  function agregar() {
    if (pend || sel.length === 0) return;
    start(async () => {
      let hechos = 0;
      for (const id of sel) {
        const r = await asignarProductoSeccionAccion({ id, categoria: seccionId });
        if (r && r.error) {
          toast.error(r.error);
          break;
        }
        hechos++;
      }
      if (hechos > 0) toast.success(hechos === 1 ? "Producto agregado" : hechos + " productos agregados");
      if (hechos === sel.length) {
        setAbierto(false);
        setQ("");
        setSel([]);
      } else {
        setSel((s) => s.slice(hechos));
      }
      router.refresh();
    });
  }

  return (
    <>
      <button type="button" onClick={() => setAbierto(true)} className={claseBoton("principal", "w-full")}>
        <Plus size={18} /> Agregar productos
      </button>

      {abierto && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Agregar productos">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={cerrar} />
          <div className="relative flex max-h-[90vh] w-full max-w-md flex-col rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-beige-dark px-6 py-4">
              <div className="min-w-0">
                <h3 className="text-lg font-semibold text-forest-dark">Agregar productos</h3>
                <p className="truncate text-xs text-coffee/60">A la sección {seccionNombre}</p>
              </div>
              <button type="button" onClick={cerrar} aria-label="Cerrar" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-beige">
                <X className="h-5 w-5 text-coffee/60" />
              </button>
            </div>

            <div className="border-b border-beige-dark px-6 py-3">
              <div className="relative">
                <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-coffee/50" />
                <input
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Buscar producto"
                  className="w-full rounded-xl border border-beige-dark bg-white py-3 pl-10 pr-4 text-sm text-coffee outline-none transition focus:border-honey"
                />
              </div>
              <p className="mt-2 text-xs text-coffee/60">Se mueven desde su sección actual y quedan al final de esta.</p>
            </div>

            <ul className="flex-1 space-y-2 overflow-y-auto px-6 py-4">
              {lista.length === 0 ? (
                <li className="py-6 text-center text-sm text-coffee/60">No hay productos con ese nombre.</li>
              ) : (
                lista.map((p) => {
                  const on = sel.includes(p.id);
                  return (
                    <li key={p.id}>
                      <button type="button" onClick={() => alternar(p.id)} disabled={pend} aria-pressed={on} className={"flex min-h-[64px] w-full items-center gap-3 rounded-xl border p-2 text-left transition " + (on ? "border-forest bg-forest/5" : "border-beige-dark bg-white hover:border-honey")}>
                        <Foto url={p.image} nombre={p.name} tam="h-12 w-12" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-coffee">{p.name}</span>
                          {p.sinSeccion ? (<span className="mt-0.5 inline-block rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">Sin sección</span>) : (<span className="block truncate text-xs text-coffee/60">Ahora en: {p.seccion}</span>)}
                        </span>
                        <span className={"flex h-6 w-6 shrink-0 items-center justify-center rounded-full border " + (on ? "border-forest bg-forest text-white" : "border-beige-dark bg-white")}>
                          {on ? <Check size={14} /> : null}
                        </span>
                      </button>
                    </li>
                  );
                })
              )}
            </ul>

            <div className="flex gap-2 border-t border-beige-dark bg-white px-6 py-4">
              <button type="button" onClick={cerrar} disabled={pend} className={claseBoton("secundario", "flex-1")}>Cancelar</button>
              <button type="button" onClick={agregar} disabled={pend || sel.length === 0} className={claseBoton("principal", "flex-1")}>
                {pend ? "Agregando..." : sel.length === 0 ? "Agregar" : sel.length === 1 ? "Agregar 1 producto" : "Agregar " + sel.length + " productos"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
