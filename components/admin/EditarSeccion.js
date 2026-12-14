"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Pencil, X } from "lucide-react";
import { renombrarSeccionAccion, guardarDetallesSeccionAccion } from "../../app/admin/productos/secciones/actions";
import { claseBoton } from "./ui";

export default function EditarSeccion({ id, name, description, sortOrder }) {
  const router = useRouter();
  const [pend, start] = useTransition();
  const [abierto, setAbierto] = useState(false);
  const [nombre, setNombre] = useState(name);
  const [desc, setDesc] = useState(description || "");
  const [error, setError] = useState("");

  const sinCambios = nombre.trim() === name && desc.trim() === (description || "");
  const invalido = nombre.trim().length < 2;

  function abrir() {
    setNombre(name);
    setDesc(description || "");
    setError("");
    setAbierto(true);
  }
  function cerrar() {
    if (pend) return;
    setAbierto(false);
    setError("");
  }

  useEffect(() => {
    if (!abierto) return;
    const alTeclear = (e) => {
      if (e.key === "Escape" && !pend) setAbierto(false);
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [abierto, pend]);

  function guardar(e) {
    e.preventDefault();
    if (pend || sinCambios || invalido) return;
    setError("");
    start(async () => {
      if (nombre.trim() !== name) {
        const r1 = await renombrarSeccionAccion({ id, name: nombre });
        if (r1 && r1.error) { setError(r1.error); toast.error(r1.error); return; }
      }
      const r2 = await guardarDetallesSeccionAccion({ id, description: desc, sort_order: sortOrder || 0 });
      if (r2 && r2.error) { setError(r2.error); toast.error(r2.error); return; }
      toast.success("Cambios guardados");
      setAbierto(false);
      router.refresh();
    });
  }

  return (
    <>
      <button type="button" onClick={abrir} aria-label="Editar sección" title="Editar sección" className={claseBoton("secundario", "!px-0 w-12")}>
        <Pencil size={18} />
      </button>

      {abierto && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Editar sección">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={cerrar} />
          <form onSubmit={guardar} className="relative flex max-h-[90vh] w-full max-w-md flex-col rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-beige-dark px-6 py-4">
              <h3 className="text-lg font-semibold text-forest-dark">Editar sección</h3>
              <button type="button" onClick={cerrar} aria-label="Cerrar" className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-beige">
                <X className="h-5 w-5 text-coffee/60" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              <div>
                <label className="mb-1 block text-sm font-medium text-coffee">Nombre</label>
                <input
                  autoFocus
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  maxLength={40}
                  className="w-full rounded-xl border border-beige-dark bg-white px-4 py-3 text-sm text-coffee outline-none transition focus:border-honey"
                />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-sm font-medium text-coffee">Descripción</label>
                  <span className="text-xs text-coffee/60">{desc.length}/120</span>
                </div>
                <input
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  maxLength={120}
                  placeholder="Ej: Todo lo que sale del horno."
                  className="w-full rounded-xl border border-beige-dark bg-white px-4 py-3 text-sm text-coffee outline-none transition focus:border-honey"
                />
                <p className="mt-1 text-xs text-coffee/60">Se muestra debajo del nombre en el inicio de la tienda.</p>
              </div>
              {error && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}
            </div>

            <div className="flex gap-2 border-t border-beige-dark bg-white px-6 py-4">
              <button type="button" onClick={cerrar} disabled={pend} className={claseBoton("secundario", "flex-1")}>Cancelar</button>
              <button type="submit" disabled={pend || sinCambios || invalido} className={claseBoton("principal", "flex-1")}>
                {pend ? "Guardando..." : "Guardar cambios"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
