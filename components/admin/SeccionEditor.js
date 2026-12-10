"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { renombrarSeccionAccion, guardarDetallesSeccionAccion, eliminarSeccionAccion } from "../../app/admin/productos/secciones/actions";
import { moverProductoSeccionAccion } from "../../app/admin/productos/orden-inicio/actions";

const campo = "w-full rounded-lg border border-beige-dark bg-white px-3 py-2 text-sm text-coffee";
const flecha = "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-beige-dark bg-white text-lg text-forest disabled:opacity-30";

export default function SeccionEditor({ seccion, productos, solo }) {
  const router = useRouter();
  const [pend, start] = useTransition();
  const [nombre, setNombre] = useState(seccion.name);
  const [desc, setDesc] = useState(seccion.description || "");
  const [conf, setConf] = useState(false);
  const sinCambios = nombre.trim() === seccion.name && desc.trim() === (seccion.description || "");

  function guardar() {
    start(async () => {
      if (nombre.trim() !== seccion.name) {
        const r1 = await renombrarSeccionAccion({ id: seccion.id, name: nombre });
        if (r1 && r1.error) return toast.error(r1.error);
      }
      const r2 = await guardarDetallesSeccionAccion({ id: seccion.id, description: desc, sort_order: seccion.sort_order || 0 });
      if (r2 && r2.error) return toast.error(r2.error);
      toast.success("Cambios guardados");
      router.refresh();
    });
  }
  function mover(id, dir) {
    start(async () => {
      const r = await moverProductoSeccionAccion({ id, dir });
      if (r && r.error) toast.error(r.error);
      else router.refresh();
    });
  }
  function eliminar() {
    start(async () => {
      const r = await eliminarSeccionAccion({ id: seccion.id });
      if (r && r.error) { toast.error(r.error); setConf(false); }
      else { toast.success("Sección eliminada"); router.push("/admin/productos/secciones"); }
    });
  }

  let vistos = 0;
  return (
    <div className="max-w-2xl space-y-4">
      <div className="space-y-3 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
        <div>
          <label className="mb-1 block text-xs font-semibold text-forest">Nombre</label>
          <input className={campo} value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-forest">Descripción (se ve en el inicio)</label>
          <input className={campo} value={desc} maxLength={120} onChange={(e) => setDesc(e.target.value)} placeholder="Ej: Todo lo que sale del horno." />
        </div>
        <button type="button" onClick={guardar} disabled={pend || sinCambios || nombre.trim().length < 2} className="min-h-[44px] w-full rounded-lg bg-forest px-3 py-2 text-sm font-medium text-cream disabled:opacity-40">{pend ? "Guardando..." : "Guardar cambios"}</button>
      </div>

      <div className="space-y-2 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
        <p className="text-sm font-semibold text-forest">Productos de esta sección</p>
        <p className="text-xs text-coffee/70">Los primeros 4 se ven en el inicio. Usa las flechas para ordenarlos.</p>
        {productos.length === 0 ? (
          <p className="text-xs text-coffee/70">Esta sección no tiene productos. No se muestra en el inicio.</p>
        ) : (
          productos.map((p, i) => {
            const visible = p.publicado && ++vistos <= 4;
            return (
              <div key={p.id} className={"flex items-center justify-between gap-2 rounded-xl border p-2 " + (visible ? "border-forest/40 bg-beige" : "border-beige-dark")}>
                <div className="min-w-0">
                  <p className="truncate text-sm text-coffee">{p.name}</p>
                  {visible ? <p className="text-xs font-medium text-forest">Se ve en el inicio</p> : null}
                  {!p.publicado ? <p className="text-xs text-coffee/60">Oculto</p> : null}
                </div>
                <div className="flex gap-1">
                  <button type="button" className={flecha} disabled={pend || i === 0} onClick={() => mover(p.id, "arriba")} aria-label="Subir">▲</button>
                  <button type="button" className={flecha} disabled={pend || i === productos.length - 1} onClick={() => mover(p.id, "abajo")} aria-label="Bajar">▼</button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {productos.length === 0 && !solo ? (
        <div className="rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
          {conf ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-coffee">¿Eliminar esta sección?</span>
              <button type="button" onClick={eliminar} disabled={pend} className="min-h-[44px] rounded-lg bg-red-700 px-3 text-sm font-medium text-white disabled:opacity-40">{pend ? "..." : "Sí, eliminar"}</button>
              <button type="button" onClick={() => setConf(false)} disabled={pend} className="min-h-[44px] rounded-lg border border-beige-dark px-3 text-sm text-coffee">No</button>
            </div>
          ) : (
            <button type="button" onClick={() => setConf(true)} className="min-h-[44px] text-sm font-medium text-red-700">Eliminar sección</button>
          )}
        </div>
      ) : (
        <p className="text-xs text-coffee/70">Para eliminar una sección, primero mueve sus productos a otra.</p>
      )}
    </div>
  );
}
