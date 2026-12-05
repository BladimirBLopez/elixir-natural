"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { firmarSubidaAccion, guardarFotoAccion } from "../../app/admin/productos/foto-actions";

export default function FotoProducto({ id, url, nombre }) {
  const [actual, setActual] = useState(url);
  const [pend, start] = useTransition();

  function subir(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Elige una imagen");
    if (file.size > 10 * 1024 * 1024) return toast.error("La foto pesa mas de 10 MB");
    start(async () => {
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
        const r = await guardarFotoAccion({ id, url: j.secure_url });
        if (r && r.error) return toast.error(r.error);
        setActual(r.url || "");
        toast.success("Foto guardada");
      } catch (err) {
        toast.error("FOT-503: no se pudo subir la foto");
      }
    });
  }

  function quitar() {
    start(async () => {
      const r = await guardarFotoAccion({ id, url: "" });
      if (r && r.error) toast.error(r.error);
      else {
        setActual("");
        toast.success("Foto quitada");
      }
    });
  }

  return (
    <div className="max-w-2xl space-y-3 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
      <p className="text-sm font-semibold text-forest">Foto del producto</p>
      {actual ? (
        <img src={actual} alt={nombre} className="h-48 w-48 rounded-xl object-cover" />
      ) : (
        <p className="text-xs text-coffee/70">Sin foto todavia.</p>
      )}
      <label className="block text-sm text-coffee">
        <span className="inline-block rounded-lg bg-forest px-3 py-2 text-cream">{pend ? "Subiendo..." : actual ? "Cambiar foto" : "Subir foto"}</span>
        <input type="file" accept="image/*" onChange={subir} disabled={pend} className="hidden" />
      </label>
      {actual && (
        <button onClick={quitar} disabled={pend} className="text-xs text-red-700 disabled:opacity-50">Quitar foto</button>
      )}
    </div>
  );
}
