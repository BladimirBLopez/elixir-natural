"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { crearSeccionAccion, renombrarSeccionAccion, eliminarSeccionAccion, guardarDetallesSeccionAccion, firmarCategoriaAccion, guardarImagenCategoriaAccion } from "../../app/admin/productos/secciones/actions";

const campo = "w-full rounded-lg border border-beige-dark bg-white px-3 py-2 text-sm text-coffee";

function Fila({ c, solo }) {
  const [pend, start] = useTransition();
  const [nombre, setNombre] = useState(c.name);
  const [conf, setConf] = useState(false);
  const [foto, setFoto] = useState(c.image_url || "");
  const [desc, setDesc] = useState(c.description || "");
  const [orden, setOrden] = useState(String(c.sort_order || 0));
  function guardarTodo() {
    start(async () => {
      const r1 = await guardarDetallesSeccionAccion({ id: c.id, description: desc, sort_order: Number(orden) || 0 });
      if (r1 && r1.error) return toast.error(r1.error);
      if (nombre.trim() !== c.name) {
        const r2 = await renombrarSeccionAccion({ id: c.id, name: nombre });
        if (r2 && r2.error) return toast.error(r2.error);
      }
      toast.success("Cambios guardados");
    });
  }
  function guardarDetalles() {
    start(async () => {
      const r = await guardarDetallesSeccionAccion({ id: c.id, description: desc, sort_order: Number(orden) || 0 });
      if (r && r.error) toast.error(r.error);
      else toast.success("Detalles guardados");
    });
  }
  function subirFoto(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Elige una imagen");
    if (file.size > 10 * 1024 * 1024) return toast.error("La foto pesa más de 10 MB");
    start(async () => {
      try {
        const firma = await firmarCategoriaAccion();
        if (firma.error) return toast.error(firma.error);
        const fd = new FormData();
        fd.append("file", file);
        fd.append("api_key", firma.apiKey);
        fd.append("timestamp", String(firma.timestamp));
        fd.append("signature", firma.signature);
        fd.append("folder", firma.folder);
        const res = await fetch("https://api.cloudinary.com/v1_1/" + firma.cloudName + "/image/upload", { method: "POST", body: fd });
        const j = await res.json();
        if (!res.ok || !j.secure_url) return toast.error("SEC-505: Cloudinary rechazó la subida");
        const r = await guardarImagenCategoriaAccion({ id: c.id, url: j.secure_url });
        if (r && r.error) return toast.error(r.error);
        setFoto(r.url || "");
        toast.success("Foto de la sección guardada");
      } catch (err) {
        toast.error("SEC-506: no se pudo subir la foto");
      }
    });
  }
  function quitarFoto() {
    start(async () => {
      const r = await guardarImagenCategoriaAccion({ id: c.id, url: "" });
      if (r && r.error) toast.error(r.error);
      else { setFoto(""); toast.success("Foto quitada"); }
    });
  }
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
      <div className="mb-3 flex items-center gap-3">
        {foto ? (
          <img src={foto.replace("w_1000", "w_200")} alt={c.name} className="h-16 w-16 rounded-xl object-cover" />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-beige text-xs text-coffee/60">Sin foto</div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex min-h-[44px] cursor-pointer items-center rounded-lg bg-forest px-3 text-sm text-cream">
            {pend ? "Subiendo..." : foto ? "Cambiar foto" : "Subir foto"}
            <input type="file" accept="image/*" onChange={subirFoto} disabled={pend} className="hidden" />
          </label>
          {foto && <button type="button" onClick={quitarFoto} disabled={pend} className="min-h-[44px] text-xs font-medium text-red-700 disabled:opacity-50">Quitar foto</button>}
        </div>
      </div>
      <div className="space-y-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-forest">Nombre</label>
          <input className={campo} value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-forest">Descripción (se ve en el inicio)</label>
          <input className={campo} value={desc} maxLength={120} onChange={(e) => setDesc(e.target.value)} placeholder="Ej: Todo lo que sale del horno." />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-forest">Posición en el inicio (1 = primero)</label>
          <div className="w-24">
            <input type="number" min="0" max="999" className={campo} value={orden} onChange={(e) => setOrden(e.target.value)} />
          </div>
        </div>
        <button type="button" onClick={guardarTodo} disabled={pend || (nombre.trim() === c.name && desc.trim() === (c.description || "") && Number(orden) === (c.sort_order || 0))} className="min-h-[44px] w-full rounded-lg bg-forest px-3 py-2 text-sm font-medium text-cream disabled:opacity-40">{pend ? "Guardando..." : "Guardar cambios"}</button>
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
