"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { crearSeccionAccion, renombrarSeccionAccion, eliminarSeccionAccion } from "../../app/admin/productos/secciones/actions";

const campo = "w-full rounded-lg border border-beige-dark bg-white px-3 py-2 text-sm text-coffee";

function Fila({ c, solo }) {
  const [pend, start] = useTransition();
  const [nombre, setNombre] = useState(c.name);
  const [conf, setConf] = useState(false);
  function eliminar() {
    start(async () => {
      const r = await eliminarSeccionAccion({ id: c.id });
      if (r && r.error) { toast.error(r.error); setConf(false); }
      else toast.success("Sección eliminada");
    });
  }
  function guardar() {
    start(async () => {
      const r = await renombrarSeccionAccion({ id: c.id, name: nombre });
      if (r && r.error) toast.error(r.error);
      else toast.success("Sección guardada");
    });
  }
  return (
    <div className="rounded-2xl border border-beige-dark bg-white p-3 shadow-sm">
      <div className="flex gap-2">
        <input className={campo} value={nombre} onChange={(e) => setNombre(e.target.value)} />
        <button type="button" onClick={guardar} disabled={pend || nombre.trim() === c.name} className="shrink-0 rounded-lg bg-forest px-3 py-2 text-sm text-cream disabled:opacity-40">{pend ? "..." : "Guardar"}</button>
      </div>
      <p className="mt-1 text-xs text-coffee/70">{c.productos} {c.productos === 1 ? "producto" : "productos"}</p>
      {c.productos > 0 ? (
        <p className="mt-1 text-xs text-coffee/70">Para eliminarla, primero mueve sus productos a otra sección.</p>
      ) : solo ? null : conf ? (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="text-xs text-coffee">¿Eliminar esta sección?</span>
          <button type="button" onClick={eliminar} disabled={pend} className="min-h-[44px] rounded-lg bg-red-700 px-3 text-xs font-medium text-white disabled:opacity-40">{pend ? "..." : "Sí, eliminar"}</button>
          <button type="button" onClick={() => setConf(false)} disabled={pend} className="min-h-[44px] rounded-lg border border-beige-dark px-3 text-xs text-coffee">No</button>
        </div>
      ) : (
        <button type="button" onClick={() => setConf(true)} className="mt-1 min-h-[44px] text-xs font-medium text-red-700">Eliminar sección</button>
      )}
    </div>
  );
}

export default function SeccionesPanel({ secciones }) {
  const [pend, start] = useTransition();
  const [nuevo, setNuevo] = useState("");
  function crear() {
    start(async () => {
      const r = await crearSeccionAccion({ name: nuevo });
      if (r && r.error) toast.error(r.error);
      else { setNuevo(""); toast.success("Sección creada"); }
    });
  }
  return (
    <div className="max-w-2xl space-y-4">
      <div className="space-y-2 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
        <p className="text-sm font-semibold text-forest">Nueva sección</p>
        <div className="flex gap-2">
          <input className={campo} value={nuevo} onChange={(e) => setNuevo(e.target.value)} placeholder="Ej: Cosmeticos naturales" />
          <button type="button" onClick={crear} disabled={pend || nuevo.trim().length < 2} className="shrink-0 rounded-lg bg-forest px-3 py-2 text-sm text-cream disabled:opacity-40">{pend ? "..." : "Crear"}</button>
        </div>
      </div>
      {secciones.map((c) => <Fila key={c.id + ":" + c.name} c={c} solo={secciones.length === 1} />)}
      <p className="text-xs text-coffee/70">Solo puedes eliminar una sección que no tenga productos.</p>
    </div>
  );
}
