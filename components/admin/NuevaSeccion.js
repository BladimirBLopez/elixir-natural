"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, X } from "lucide-react";
import { crearSeccionAccion } from "../../app/admin/productos/secciones/actions";
import { claseBoton } from "./ui";

export default function NuevaSeccion() {
  const router = useRouter();
  const [pend, start] = useTransition();
  const [abierto, setAbierto] = useState(false);
  const [nombre, setNombre] = useState("");
  const [error, setError] = useState("");

  function cerrar() {
    if (pend) return;
    setAbierto(false);
    setNombre("");
    setError("");
  }

  useEffect(() => {
    if (!abierto) return;
    const alTeclear = (e) => {
      if (e.key === "Escape" && !pend) {
        setAbierto(false);
        setNombre("");
        setError("");
      }
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [abierto, pend]);

  function crear(e) {
    e.preventDefault();
    if (pend || nombre.trim().length < 2) return;
    setError("");
    start(async () => {
      const r = await crearSeccionAccion({ name: nombre });
      if (r && r.error) {
        setError(r.error);
        toast.error(r.error);
        return;
      }
      toast.success("Sección creada");
      setAbierto(false);
      setNombre("");
      router.refresh();
    });
  }

  return (
    <>
      <button type="button" onClick={() => setAbierto(true)} className={claseBoton("principal")}>
        <Plus size={18} /> Nueva sección
      </button>

      {abierto && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Nueva sección">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={cerrar} />
          <form onSubmit={crear} className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-forest-dark">Nueva sección</h3>
              <button type="button" onClick={cerrar} aria-label="Cerrar" className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-beige">
                <X className="h-5 w-5 text-coffee/60" />
              </button>
            </div>

            <label className="mb-1 block text-sm font-medium text-coffee">Nombre de la sección</label>
            <input
              autoFocus
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              maxLength={40}
              placeholder="Ej: Cosméticos naturales"
              className="w-full rounded-xl border border-beige-dark bg-white px-4 py-3 text-sm text-coffee outline-none transition focus:border-honey"
            />
            <p className="mt-1 text-xs text-coffee/60">Mínimo 2 letras. Aparecerá en el inicio cuando tenga productos publicados.</p>
            {error && <p className="mt-2 rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}

            <div className="mt-5 flex gap-2">
              <button type="button" onClick={cerrar} disabled={pend} className={claseBoton("secundario", "flex-1")}>Cancelar</button>
              <button type="submit" disabled={pend || nombre.trim().length < 2} className={claseBoton("principal", "flex-1")}>
                {pend ? "Creando..." : "Crear"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
