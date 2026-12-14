"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { eliminarSeccionAccion } from "../../app/admin/productos/secciones/actions";
import Ordenable from "./Ordenable";
import AgregarProductos from "./AgregarProductos";
import { Foto } from "./miniatura";
import { ordenarProductosSeccionAccion, quitarProductoSeccionAccion } from "../../app/admin/productos/orden-inicio/actions";

export default function SeccionEditor({ seccion, productos, candidatos, solo }) {
  const router = useRouter();
  const [pend, start] = useTransition();
  const [conf, setConf] = useState(false);
  const [quitando, setQuitando] = useState(null);

  function ordenar(ids, deshacer) {
    start(async () => {
      const r = await ordenarProductosSeccionAccion({ categoria: seccion.id, ids });
      if (r && r.error) { toast.error(r.error); deshacer(); }
      else router.refresh();
    });
  }
  function quitar(id) {
    start(async () => {
      const r = await quitarProductoSeccionAccion({ id });
      if (r && r.error) return toast.error(r.error);
      toast.success("Producto quitado y oculto de la tienda");
      setQuitando(null);
      router.refresh();
    });
  }
  function eliminar() {
    start(async () => {
      const r = await eliminarSeccionAccion({ id: seccion.id });
      if (r && r.error) { toast.error(r.error); setConf(false); }
      else { toast.success("Sección eliminada"); router.push("/admin/productos/secciones"); }
    });
  }

  return (
    <div className="max-w-2xl space-y-4">
      <div className="space-y-2 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
        <p className="text-sm font-semibold text-forest">Productos de esta sección ({productos.length})</p>
        <p className="text-xs text-coffee/70">Los primeros 4 se ven en el inicio. Arrástralos desde ≡.</p>
        {productos.length === 0 ? (
          <p className="text-xs text-coffee/70">Esta sección no tiene productos. No se muestra en el inicio.</p>
        ) : (
          <Ordenable id="productos" items={productos} disabled={pend} onOrdenar={ordenar} render={(p, i, asa, lista) => {
            const visible = p.publicado && lista.slice(0, i + 1).filter((x) => x.publicado).length <= 4;
            return (
              <div className={"rounded-xl border p-2 " + (visible ? "border-forest/40 bg-beige" : "border-beige-dark")}>
                <div className="flex items-center gap-2">
                  {asa}
                  <Foto url={p.image} nombre={p.name} tam="h-12 w-12" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-coffee">{p.name}</p>
                    {visible ? <p className="text-xs font-medium text-forest">Se ve en el inicio</p> : null}
                    {!p.publicado ? <p className="text-xs text-coffee/60">Oculto</p> : null}
                  </div>
                  {quitando !== p.id ? (
                    <button type="button" onClick={() => setQuitando(p.id)} disabled={pend} aria-label={"Quitar " + p.name + " de esta sección"} title="Quitar de la sección y ocultar de la tienda" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-red-700 transition hover:bg-red-50 disabled:opacity-40">
                      <Trash2 size={18} />
                    </button>
                  ) : null}
                </div>
                {quitando === p.id ? (
                  <div className="mt-2 space-y-2 rounded-lg bg-red-50 p-3">
                    <p className="text-sm text-red-800">Se quita de esta sección y se oculta de la tienda. No se borra: queda en borrador sin sección.</p>
                    <div className="flex gap-2">
                      <button type="button" disabled={pend} onClick={() => quitar(p.id)} className="min-h-[44px] flex-1 rounded-lg bg-red-700 px-3 text-sm font-medium text-white disabled:opacity-40">{pend ? "..." : "Quitar y ocultar"}</button>
                      <button type="button" disabled={pend} onClick={() => setQuitando(null)} className="min-h-[44px] rounded-lg border border-beige-dark bg-white px-3 text-sm text-coffee">Cancelar</button>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          }} />
        )}
      </div>

      {candidatos.length > 0 ? (
        <div className="space-y-2 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
          <p className="text-sm font-semibold text-forest">Agregar productos</p>
          <p className="text-xs text-coffee/70">Elige uno o varios con su foto. Se mueven desde su sección actual.</p>
          <AgregarProductos seccionId={seccion.id} seccionNombre={seccion.name} candidatos={candidatos} />
        </div>
      ) : null}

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
        <p className="text-xs text-coffee/70">Para eliminar una sección, primero quita o mueve sus productos.</p>
      )}
    </div>
  );
}
