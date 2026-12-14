"use client";
import Link from "next/link";
import { useTransition } from "react";
import { toast } from "sonner";
import { Star, ArrowUp, ArrowDown } from "lucide-react";
import { visibleProductoAccion, moverProductoAccion, destacarProductoAccion } from "../../app/admin/productos/lista-actions";
import { Etiqueta, claseBoton } from "./ui";

const bs = (n) => "Bs " + Number(n).toLocaleString("es-BO");

export default function ProductoFila({ p, primero, ultimo, ordenar = true, proveedor = "" }) {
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

  const flecha = "flex h-11 w-11 items-center justify-center rounded-xl border border-beige-dark bg-white text-coffee transition-colors hover:bg-beige disabled:opacity-30";
  return (
    <div className={"rounded-2xl border border-beige-dark bg-white p-3 shadow-sm" + (visible ? "" : " opacity-80")}>
      <div className="flex items-start gap-3">
        {p.image_url ? (
          <Link href={"/admin/productos/" + p.id} aria-label={"Editar " + p.name} className="shrink-0"><img src={p.image_url} alt={p.name} className="h-16 w-16 rounded-xl object-cover" /></Link>
        ) : (
          <Link href={"/admin/productos/" + p.id} aria-label={"Editar " + p.name} className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-beige text-[10px] text-coffee/60">Sin foto</Link>
        )}
        <div className="min-w-0 flex-1">
          <Link href={"/admin/productos/" + p.id} className="block truncate font-semibold text-forest hover:underline">{p.name}</Link>
          <p className="text-xs text-coffee/70">{p.categoria || "Sin categoria"}{proveedor ? " · " + proveedor : ""}</p>
          <div className="mt-1.5">
            {stock === 0 && p.sale_mode !== "stock" ? (
              <Etiqueta clase="bg-amber-100 text-amber-800" punto="bg-amber-500">Por encargo</Etiqueta>
            ) : stock === 0 ? (
              <Etiqueta clase="bg-red-100 text-red-800" punto="bg-red-500">Agotado</Etiqueta>
            ) : (
              <Etiqueta clase="bg-green-100 text-green-800" punto="bg-green-500">Stock {stock}</Etiqueta>
            )}
          </div>
        </div>
        <button type="button" onClick={estrella} disabled={pend} aria-pressed={destacado} aria-label="Destacado" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-beige disabled:opacity-50">
          <Star size={22} className={destacado ? "fill-honey text-honey" : "text-coffee/40"} />
        </button>
      </div>

      <ul className="mt-3 divide-y divide-beige-dark border-t border-beige-dark text-sm text-coffee">
        {p.variantes.map((v) => (
          <li key={v.id} className={"flex justify-between gap-2 py-2" + (v.active ? "" : " opacity-50")}>
            <span>{v.label}{v.active ? "" : " (inactivo)"}</span>
            <span className="font-semibold">{bs(v.price)}</span>
          </li>
        ))}
      </ul>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-beige-dark pt-3">
        <button type="button" role="switch" aria-checked={visible} aria-label="Mostrar en la tienda" onClick={alternar} disabled={pend} className="flex min-h-[44px] items-center gap-2 disabled:opacity-50">
          <span className={"flex h-6 w-11 items-center rounded-full p-0.5 transition " + (visible ? "bg-forest justify-end" : "bg-beige-dark justify-start")}>
            <span className="h-5 w-5 rounded-full bg-white shadow" />
          </span>
          <span className="text-sm text-coffee">{visible ? "En la tienda" : "Oculto"}</span>
        </button>
        <div className="flex items-center gap-2">
          {ordenar && (<>
          <button type="button" onClick={() => mover("arriba")} disabled={pend || primero} className={flecha} aria-label="Subir"><ArrowUp size={18} /></button>
          <button type="button" onClick={() => mover("abajo")} disabled={pend || ultimo} className={flecha} aria-label="Bajar"><ArrowDown size={18} /></button>
          </>)}
          <Link href={"/admin/productos/" + p.id} className={claseBoton("secundario")}>Editar</Link>
        </div>
      </div>
    </div>
  );
}
