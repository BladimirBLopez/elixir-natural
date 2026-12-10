"use client";
import { useTransition } from "react";
import { toast } from "sonner";
import { moverProductoSeccionAccion, moverSeccionAccion } from "../../app/admin/productos/orden-inicio/actions";

const flecha = "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-beige-dark bg-white text-lg text-forest disabled:opacity-30";

function Flechas({ pend, primero, ultimo, onArriba, onAbajo }) {
  return (
    <div className="flex gap-1">
      <button type="button" className={flecha} disabled={pend || primero} onClick={onArriba} aria-label="Subir">▲</button>
      <button type="button" className={flecha} disabled={pend || ultimo} onClick={onAbajo} aria-label="Bajar">▼</button>
    </div>
  );
}

export default function OrdenInicio({ secciones }) {
  const [pend, start] = useTransition();
  function mover(fn, id, dir) {
    start(async () => {
      const r = await fn({ id, dir });
      if (r && r.error) toast.error(r.error);
    });
  }
  return (
    <div className="max-w-2xl space-y-4">
      {secciones.map((s, si) => {
        let vistos = 0;
        return (
          <div key={s.id} className="rounded-2xl border border-beige-dark bg-white p-3 shadow-sm">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="text-xs text-coffee/70">Sección {si + 1}</p>
                <p className="text-base font-semibold text-forest">{s.name}</p>
              </div>
              <Flechas pend={pend} primero={si === 0} ultimo={si === secciones.length - 1} onArriba={() => mover(moverSeccionAccion, s.id, "arriba")} onAbajo={() => mover(moverSeccionAccion, s.id, "abajo")} />
            </div>
            {s.productos.length === 0 ? (
              <p className="text-xs text-coffee/70">Sin productos. No se muestra en el inicio.</p>
            ) : (
              <div className="space-y-2">
                {s.productos.map((p, pi) => {
                  const visible = p.publicado && ++vistos <= 4;
                  return (
                    <div key={p.id} className={"flex items-center justify-between gap-2 rounded-xl border p-2 " + (visible ? "border-forest/40 bg-beige" : "border-beige-dark")}>
                      <div className="min-w-0">
                        <p className="truncate text-sm text-coffee">{p.name}</p>
                        {visible ? <p className="text-xs font-medium text-forest">Se ve en el inicio</p> : null}
                        {!p.publicado ? <p className="text-xs text-coffee/60">Oculto</p> : null}
                      </div>
                      <Flechas pend={pend} primero={pi === 0} ultimo={pi === s.productos.length - 1} onArriba={() => mover(moverProductoSeccionAccion, p.id, "arriba")} onAbajo={() => mover(moverProductoSeccionAccion, p.id, "abajo")} />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
