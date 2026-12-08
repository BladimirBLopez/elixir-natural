"use client";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { firmarSubidaAccion } from "../../app/admin/productos/foto-actions";
import { listarFotosExtraAccion, agregarFotoExtraAccion, quitarFotoExtraAccion } from "../../app/admin/productos/fotos-extra-actions";

const MAX = 5;

export default function FotosExtra({ id, nombre }) {
  const [fotos, setFotos] = useState([]);
  const [listo, setListo] = useState(false);
  const [pend, start] = useTransition();

  useEffect(() => {
    let vivo = true;
    listarFotosExtraAccion({ id }).then((r) => {
      if (!vivo) return;
      if (r && r.ok) setFotos(r.fotos);
      else if (r && r.error) toast.error(r.error);
      setListo(true);
    });
    return () => { vivo = false; };
  }, [id]);

  function subir(e) {
    const archivos = Array.from(e.target.files || []);
    e.target.value = "";
    if (archivos.length === 0) return;
    const libres = MAX - fotos.length;
    if (libres <= 0) return toast.error("Ya tienes " + MAX + " fotos extra");
    start(async () => {
      let lista = fotos;
      for (const file of archivos.slice(0, libres)) {
        if (!file.type.startsWith("image/")) { toast.error("Elige solo imágenes"); continue; }
        if (file.size > 10 * 1024 * 1024) { toast.error("Una foto pesa más de 10 MB"); continue; }
        try {
          const firma = await firmarSubidaAccion();
          if (firma.error) { toast.error(firma.error); break; }
          const fd = new FormData();
          fd.append("file", file);
          fd.append("api_key", firma.apiKey);
          fd.append("timestamp", String(firma.timestamp));
          fd.append("signature", firma.signature);
          fd.append("folder", firma.folder);
          const res = await fetch("https://api.cloudinary.com/v1_1/" + firma.cloudName + "/image/upload", { method: "POST", body: fd });
          const j = await res.json();
          if (!res.ok || !j.secure_url) { toast.error("FOT-512: Cloudinary rechazó la subida"); break; }
          const r = await agregarFotoExtraAccion({ id, url: j.secure_url });
          if (r && r.error) { toast.error(r.error); break; }
          lista = [...lista, r.foto];
          setFotos(lista);
          toast.success("Foto agregada");
        } catch (err) {
          toast.error("FOT-513: no se pudo subir la foto");
          break;
        }
      }
    });
  }

  function quitar(fotoId) {
    start(async () => {
      const r = await quitarFotoExtraAccion({ id, fotoId });
      if (r && r.error) toast.error(r.error);
      else {
        setFotos((cur) => cur.filter((x) => x.id !== fotoId));
        toast.success("Foto quitada");
      }
    });
  }

  return (
    <div className="max-w-2xl space-y-3 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
      <p className="text-sm font-semibold text-forest">Más fotos (hasta {MAX})</p>
      {!listo ? (
        <p className="text-xs text-coffee/70">Cargando...</p>
      ) : fotos.length === 0 ? (
        <p className="text-xs text-coffee/70">Sin fotos extra todavía.</p>
      ) : (
        <div className="grid grid-cols-3 gap-3">
          {fotos.map((f) => (
            <div key={f.id} className="space-y-1">
              <img src={f.url.replace("w_1000", "w_300")} alt={nombre} className="aspect-square w-full rounded-xl object-cover" />
              <button type="button" onClick={() => quitar(f.id)} disabled={pend} className="min-h-[44px] w-full text-xs font-medium text-red-700 disabled:opacity-50">Quitar</button>
            </div>
          ))}
        </div>
      )}
      {listo && fotos.length < MAX && (
        <label className="block text-sm text-coffee">
          <span className="inline-block min-h-[44px] rounded-lg bg-forest px-3 py-3 text-cream">{pend ? "Subiendo..." : "Agregar fotos"}</span>
          <input type="file" accept="image/*" multiple onChange={subir} disabled={pend} className="hidden" />
        </label>
      )}
    </div>
  );
}
