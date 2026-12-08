"use client";
import { useState } from "react";
import { toast } from "sonner";
import { firmarSubidaAccion } from "../../app/admin/productos/foto-actions";

const MAX_EXTRAS = 5;

async function subirImagen(file) {
  if (!file.type.startsWith("image/")) return { error: "Elige una imagen" };
  if (file.size > 10 * 1024 * 1024) return { error: "La foto pesa mas de 10 MB" };
  const firma = await firmarSubidaAccion();
  if (firma.error) return { error: firma.error };
  const fd = new FormData();
  fd.append("file", file);
  fd.append("api_key", firma.apiKey);
  fd.append("timestamp", String(firma.timestamp));
  fd.append("signature", firma.signature);
  fd.append("folder", firma.folder);
  const res = await fetch("https://api.cloudinary.com/v1_1/" + firma.cloudName + "/image/upload", { method: "POST", body: fd });
  const j = await res.json();
  if (!res.ok || !j.secure_url) return { error: "FOT-502: Cloudinary rechazo la subida" + (j && j.error && j.error.message ? " (" + j.error.message + ")" : "") };
  return { url: j.secure_url };
}

const mini = (u) => String(u).replace("/upload/", "/upload/f_auto,q_auto,w_300/");

export default function FotoNueva({ url, onUrl, extras = [], onExtras }) {
  const [subiendo, setSubiendo] = useState(false);

  async function subirPrincipal(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setSubiendo(true);
    try {
      const r = await subirImagen(file);
      if (r.error) return toast.error(r.error);
      onUrl(r.url);
      toast.success("Foto lista. Se guarda cuando toques Crear producto.");
    } catch (err) {
      toast.error("FOT-503: no se pudo subir la foto");
    } finally {
      setSubiendo(false);
    }
  }

  async function subirExtras(e) {
    const archivos = Array.from(e.target.files || []);
    e.target.value = "";
    const cupo = MAX_EXTRAS - extras.length;
    if (archivos.length === 0 || cupo <= 0) return;
    if (archivos.length > cupo) toast.info("Solo caben " + cupo + " foto(s) mas");
    setSubiendo(true);
    try {
      for (const file of archivos.slice(0, cupo)) {
        const r = await subirImagen(file);
        if (r.error) { toast.error(r.error); continue; }
        onExtras((cur) => (cur.length < MAX_EXTRAS ? [...cur, r.url] : cur));
      }
    } catch (err) {
      toast.error("FOT-503: no se pudo subir la foto");
    } finally {
      setSubiendo(false);
    }
  }

  const vista = url ? url.replace("/upload/", "/upload/f_auto,q_auto,w_400/") : "";

  return (
    <div className="max-w-2xl space-y-4 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
      <div className="space-y-3">
        <p className="text-sm font-semibold text-forest">Foto principal</p>
        {vista ? (
          <img src={vista} alt="Foto elegida" className="h-48 w-48 rounded-xl object-cover" />
        ) : (
          <p className="text-xs text-coffee/70">Sin foto todavia. Es opcional.</p>
        )}
        <label className="block text-sm text-coffee">
          <span className="inline-block rounded-lg bg-forest px-3 py-2 text-cream">{subiendo ? "Subiendo..." : url ? "Cambiar foto" : "Elegir foto"}</span>
          <input type="file" accept="image/*" onChange={subirPrincipal} disabled={subiendo} className="hidden" />
        </label>
        {url && (
          <button type="button" onClick={() => onUrl("")} disabled={subiendo} className="text-xs text-red-700 disabled:opacity-50">Quitar foto</button>
        )}
      </div>

      <div className="space-y-3 border-t border-beige-dark/70 pt-4">
        <p className="text-sm font-semibold text-forest">Fotos extra ({extras.length}/{MAX_EXTRAS})</p>
        {extras.length > 0 && (
          <div className="grid grid-cols-3 gap-2">
            {extras.map((u, n) => (
              <div key={u + n} className="space-y-1">
                <img src={mini(u)} alt={"Foto extra " + (n + 1)} className="aspect-square w-full rounded-xl object-cover" />
                <button type="button" onClick={() => onExtras((cur) => cur.filter((_, i) => i !== n))} disabled={subiendo} className="min-h-[36px] text-xs text-red-700 disabled:opacity-50">Quitar</button>
              </div>
            ))}
          </div>
        )}
        {extras.length < MAX_EXTRAS && (
          <label className="block text-sm text-coffee">
            <span className="inline-block rounded-lg border border-forest px-3 py-2 text-forest">{subiendo ? "Subiendo..." : "Agregar fotos"}</span>
            <input type="file" accept="image/*" multiple onChange={subirExtras} disabled={subiendo} className="hidden" />
          </label>
        )}
      </div>
    </div>
  );
}
