"use client";
import Link from "next/link";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Ordenable from "./Ordenable";
import { ordenarSeccionesAccion } from "../../app/admin/productos/orden-inicio/actions";

export default function SeccionesLista({ secciones }) {
  const router = useRouter();
  const [pend, start] = useTransition();
  function ordenar(ids, deshacer) {
    start(async () => {
      const r = await ordenarSeccionesAccion({ ids });
      if (r && r.error) { toast.error(r.error); deshacer(); }
      else router.refresh();
    });
  }
  return (
    <div className="max-w-2xl space-y-3">
      <Ordenable id="secciones" items={secciones} disabled={pend} onOrdenar={ordenar} render={(s, i, asa) => (
        <div className="flex items-center gap-2 rounded-2xl border border-beige-dark bg-white p-3 shadow-sm">
          {asa}
          <Link href={"/admin/productos/secciones/" + s.id} className="min-w-0 flex-1">
            <p className="truncate text-base font-semibold text-forest">{s.name}</p>
            <p className="text-xs text-coffee/70">{s.productos} {s.productos === 1 ? "producto" : "productos"} · Toca para editar</p>
            {s.description ? <p className="mt-1 truncate text-xs text-coffee/70">{s.description}</p> : null}
          </Link>
        </div>
      )} />
    </div>
  );
}
