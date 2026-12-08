"use client";
import { useState } from "react";
import { toast } from "sonner";
import { firmarSubidaAccion } from "../../app/admin/productos/foto-actions";

export default function FotoNueva({ url, onUrl }) {
  const [subiendo, setSubiendo] = useState(false);

  async function subir(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Elige una imagen");
    if (file.size > 10 * 1024 * 1024) return toast.error("La foto pesa mas de 10 MB");
    setSubiendo(true);
    try {
      const firma = await firmarSubidaAccion();
      if (firma.error) return toast.error(firma.error);
      const fd = new FormData();
      fd.append("file", file);
      fd.append("api_key", firma.apiKey);
      fd.append("timestamp", String(firma.timestamp));
      fd.append("signature", firma.signature);
      fd.append("folder", firma.folder);
      const res = await fetch("https://api.cloudinary.com/v1_1/" + firma.cloudName + "/image/upload", { method: "POST", body: fd });
      const j = await res.json();
      if (!res.ok || !j.secure_url) return toast.error("FOT-502: Cloudinary rechazo la subida" + (j && j.error && j.error.message ? " (" + j.error.message + ")" : ""));
      onUrl(j.secure_url);
      toast.success("Foto lista. Se guarda cuando toques Guardar.");
    } catch (err) {
      toast.error("FOT-503: no se pudo subir la foto");
    } finally {
      setSubiendo(false);
    }
  }

  const vista = url ? url.replace("/upload/", "/upload/f_auto,q_auto,w_400/") : "";

  return (
    <div className="max-w-2xl space-y-3 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
      <p className="text-sm font-semibold text-forest">Foto del producto</p>
      {vista ? (
        <img src={vista} alt="Foto elegida" className="h-48 w-48 rounded-xl object-cover" />
      ) : (
        <p className="text-xs text-coffee/70">Sin foto todavia. Es opcional. Al crear el producto podras agregar hasta 5 fotos mas.</p>
      )}
      <label className="block text-sm text-coffee">
        <span className="inline-block rounded-lg bg-forest px-3 py-2 text-cream">{subiendo ? "Subiendo..." : url ? "Cambiar foto" : "Elegir foto"}</span>
        <input type="file" accept="image/*" onChange={subir} disabled={subiendo} className="hidden" />
      </label>
      {url && (
        <button type="button" onClick={() => onUrl("")} disabled={subiendo} className="text-xs text-red-700 disabled:opacity-50">Quitar foto</button>
      )}
    </div>
  );
}
