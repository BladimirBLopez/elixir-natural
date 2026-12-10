"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { crearSeccionAccion } from "../../app/admin/productos/secciones/actions";
import { moverSeccionAccion } from "../../app/admin/productos/orden-inicio/actions";

const campo = "w-full rounded-lg border border-beige-dark bg-white px-3 py-2 text-sm text-coffee";
const flecha = "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-beige-dark bg-white text-lg text-forest disabled:opacity-30";

export default function SeccionesLista({ secciones }) {
  const router = useRouter();
  const [pend, start] = useTransition();
  const [nuevo, setNuevo] = useState("");
  function crear() {
    start(async () => {
      const r = await crearSeccionAccion({ name: nuevo });
      if (r && r.error) toast.error(r.error);
      else { setNuevo(""); toast.success("Sección creada"); router.refresh(); }
    });
  }
  function mover(id, dir) {
    start(async () => {
      const r = await moverSeccionAccion({ id, dir });
      if (r && r.error) toast.error(r.error);
      else router.refresh();
    });
  }
  return (
    <div className="max-w-2xl space-y-3">
      {secciones.map((s, i) => (
        <div key={s.id} className="flex items-center gap-2 rounded-2xl border border-beige-dark bg-white p-3 shadow-sm">
          <Link href={"/admin/productos/secciones/" + s.id} className="min-w-0 flex-1">
            <p className="truncate text-base font-semibold text-forest">{s.name}</p>
            <p className="text-xs text-coffee/70">{s.productos} {s.productos === 1 ? "producto" : "productos"} · Toca para editar</p>
            {s.description ? <p className="mt-1 truncate text-xs text-coffee/70">{s.description}</p> : null}
          </Link>
          <div className="flex gap-1">
            <button type="button" className={flecha} disabled={pend || i === 0} onClick={() => mover(s.id, "arriba")} aria-label="Subir">▲</button>
            <button type="button" className={flecha} disabled={pend || i === secciones.length - 1} onClick={() => mover(s.id, "abajo")} aria-label="Bajar">▼</button>
          </div>
        </div>
      ))}
      <div className="space-y-2 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
        <p className="text-sm font-semibold text-forest">Nueva sección</p>
        <div className="flex gap-2">
          <input className={campo} value={nuevo} onChange={(e) => setNuevo(e.target.value)} placeholder="Ej: Cosméticos naturales" />
          <button type="button" onClick={crear} disabled={pend || nuevo.trim().length < 2} className="shrink-0 rounded-lg bg-forest px-3 py-2 text-sm text-cream disabled:opacity-40">{pend ? "..." : "Crear"}</button>
        </div>
      </div>
    </div>
  );
}
