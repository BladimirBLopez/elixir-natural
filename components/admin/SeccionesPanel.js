"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { crearSeccionAccion, renombrarSeccionAccion } from "../../app/admin/productos/secciones/actions";

const campo = "w-full rounded-lg border border-beige-dark bg-white px-3 py-2 text-sm text-coffee";

function Fila({ c }) {
  const [pend, start] = useTransition();
  const [nombre, setNombre] = useState(c.name);
  function guardar() {
    start(async () => {
      const r = await renombrarSeccionAccion({ id: c.id, name: nombre });
      if (r && r.error) toast.error(r.error);
      else toast.success("Seccion guardada");
    });
  }
  return (
    <div className="rounded-2xl border border-beige-dark bg-white p-3 shadow-sm">
      <div className="flex gap-2">
        <input className={campo} value={nombre} onChange={(e) => setNombre(e.target.value)} />
        <button type="button" onClick={guardar} disabled={pend || nombre.trim() === c.name} className="shrink-0 rounded-lg bg-forest px-3 py-2 text-sm text-cream disabled:opacity-40">{pend ? "..." : "Guardar"}</button>
      </div>
      <p className="mt-1 text-xs text-coffee/70">{c.productos} {c.productos === 1 ? "producto" : "productos"}</p>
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
      else { setNuevo(""); toast.success("Seccion creada"); }
    });
  }
  return (
    <div className="max-w-2xl space-y-4">
      <div className="space-y-2 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
        <p className="text-sm font-semibold text-forest">Nueva seccion</p>
        <div className="flex gap-2">
          <input className={campo} value={nuevo} onChange={(e) => setNuevo(e.target.value)} placeholder="Ej: Cosmeticos naturales" />
          <button type="button" onClick={crear} disabled={pend || nuevo.trim().length < 2} className="shrink-0 rounded-lg bg-forest px-3 py-2 text-sm text-cream disabled:opacity-40">{pend ? "..." : "Crear"}</button>
        </div>
      </div>
      {secciones.map((c) => <Fila key={c.id + ":" + c.name} c={c} />)}
      <p className="text-xs text-coffee/70">Las secciones no se borran: si una sobra, cambiale el nombre.</p>
    </div>
  );
}
