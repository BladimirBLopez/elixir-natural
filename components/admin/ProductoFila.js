"use client";
import Link from "next/link";
import { useTransition } from "react";
import { toast } from "sonner";
import { Star } from "lucide-react";
import { visibleProductoAccion, moverProductoAccion, destacarProductoAccion } from "../../app/admin/productos/lista-actions";

const bs = (n) => "Bs " + Number(n).toLocaleString("es-BO");

export default function ProductoFila({ p, primero, ultimo }) {
  const [pend, start] = useTransition();
  const visible = p.status === "published";
  const destacado = !!p.featured;
  const stock = p.variantes.filter((v) => v.active).reduce((s, v) => s + Number(v.stock || 0), 0);

  function alternar() {
    start(async () => {
      const r = await visibleProductoAccion({ id: p.id, visible: !visible });
      if (r && r.error) toast.error(r.error);
      else toast.success(!visible ? "Ahora se ve en la tienda" : "Producto oculto");
    });
  }
  function estrella() {
    start(async () => {
      const r = await destacarProductoAccion({ id: p.id, destacado: !destacado });
      if (r && r.error) toast.error(r.error);
      else toast.success(!destacado ? "Destacado en la portada" : "Ya no es destacado");
    });
  }
  function mover(dir) {
    start(async () => {
      const r = await moverProductoAccion({ id: p.id, dir });
      if (r && r.error) toast.error(r.error);
    });
  }

  const flecha = "rounded-lg border border-beige-dark px-3 py-1 text-sm text-coffee disabled:opacity-30";
  return (
    <div className={"rounded-2xl border border-beige-dark bg-white p-3 shadow-sm" + (visible ? "" : " opacity-80")}>
      <div className="flex gap-3">
        {p.image_url ? (
          <img src={p.image_url} alt={p.name} className="h-16 w-16 shrink-0 rounded-xl object-cover" />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-beige text-[10px] text-coffee/60">Sin foto</div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-forest">{p.name}</p>
          <p className="text-xs text-coffee/70">{p.categoria || "Sin categoria"}</p>
          <p className={"text-xs font-semibold " + (stock === 0 ? "text-red-700" : "text-forest")}>{stock === 0 ? "Agotado" : "Stock " + stock}</p>
        </div>
        <div className="flex shrink-0 items-start gap-3">
          <button type="button" onClick={estrella} disabled={pend} aria-pressed={destacado} aria-label="Destacado" className="p-1 disabled:opacity-50">
            <Star size={22} className={destacado ? "fill-honey text-honey" : "text-coffee/40"} />
          </button>
          <button type="button" role="switch" aria-checked={visible} aria-label="Mostrar en la tienda" onClick={alternar} disabled={pend} className="flex flex-col items-center gap-1 disabled:opacity-50">
            <span className={"flex h-6 w-11 items-center rounded-full p-0.5 transition " + (visible ? "bg-forest justify-end" : "bg-beige-dark justify-start")}>
              <span className="h-5 w-5 rounded-full bg-white shadow" />
            </span>
            <span className="text-[10px] text-coffee/70">{visible ? "En la tienda" : "Oculto"}</span>
          </button>
        </div>
      </div>
      <ul className="mt-2 space-y-1 text-sm text-coffee">
        {p.variantes.map((v) => (
          <li key={v.id} className={"flex justify-between gap-2" + (v.active ? "" : " opacity-50")}>
            <span>{v.label}{v.active ? "" : " (inactivo)"}</span>
            <span className="font-semibold">{bs(v.price)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex items-center justify-between">
        <Link href={"/admin/productos/" + p.id} className="text-sm font-semibold text-honey-dark">Editar</Link>
        <div className="flex gap-2">
          <button type="button" onClick={() => mover("arriba")} disabled={pend || primero} className={flecha} aria-label="Subir">↑</button>
          <button type="button" onClick={() => mover("abajo")} disabled={pend || ultimo} className={flecha} aria-label="Bajar">↓</button>
        </div>
      </div>
    </div>
  );
}
