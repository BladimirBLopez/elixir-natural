"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { firmarMarcaAccion, guardarAjustesAccion, guardarImagenAjusteAccion } from "../../app/admin/configuracion/actions";

const caja = "max-w-2xl space-y-3 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm";
const campo = "mt-1 w-full rounded-xl border border-beige-dark bg-white px-3 py-2 text-sm text-coffee";

function ImagenAjuste({ clave, titulo, ayuda, url }) {
  const [actual, setActual] = useState(url);
  const [pend, start] = useTransition();

  function subir(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Elige una imagen");
    if (file.size > 10 * 1024 * 1024) return toast.error("La imagen pesa mas de 10 MB");
    start(async () => {
      try {
        const firma = await firmarMarcaAccion();
        if (firma.error) return toast.error(firma.error);
        const fd = new FormData();
        fd.append("file", file);
        fd.append("api_key", firma.apiKey);
        fd.append("timestamp", String(firma.timestamp));
        fd.append("signature", firma.signature);
        fd.append("folder", firma.folder);
        const res = await fetch("https://api.cloudinary.com/v1_1/" + firma.cloudName + "/image/upload", { method: "POST", body: fd });
        const j = await res.json();
        if (!res.ok || !j.secure_url) return toast.error("CFG-503: Cloudinary rechazo la subida");
        const r = await guardarImagenAjusteAccion({ clave, url: j.secure_url });
        if (r && r.error) return toast.error(r.error);
        setActual(r.url || "");
        toast.success("Imagen guardada");
      } catch (err) {
        toast.error("CFG-504: no se pudo subir la imagen");
      }
    });
  }

  function quitar() {
    start(async () => {
      const r = await guardarImagenAjusteAccion({ clave, url: "" });
      if (r && r.error) toast.error(r.error);
      else {
        setActual("");
        toast.success("Imagen quitada");
      }
    });
  }

  return (
    <div className={caja}>
      <p className="text-sm font-semibold text-forest">{titulo}</p>
      <p className="text-xs text-coffee/70">{ayuda}</p>
      {actual ? (
        <img src={actual} alt={titulo} className="h-40 max-w-full rounded-xl border border-beige-dark bg-beige object-contain" />
      ) : (
        <p className="text-xs text-coffee/70">Sin imagen todavia.</p>
      )}
      <label className="block text-sm text-coffee">
        <span className="inline-block rounded-lg bg-forest px-3 py-2 text-cream">{pend ? "Subiendo..." : actual ? "Cambiar imagen" : "Subir imagen"}</span>
        <input type="file" accept="image/*" onChange={subir} disabled={pend} className="hidden" />
      </label>
      {actual && (
        <button type="button" onClick={quitar} disabled={pend} className="text-xs text-red-700 disabled:opacity-50">Quitar imagen</button>
      )}
    </div>
  );
}

export default function ConfigForm({ inicial }) {
  const [f, setF] = useState({
    instagram: inicial.instagram,
    facebook: inicial.facebook,
    tiktok: inicial.tiktok,
    horario: inicial.horario,
    ciudad: inicial.ciudad,
    zona_entrega: inicial.zona_entrega,
  });
  const [pend, start] = useTransition();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  function guardar(e) {
    e.preventDefault();
    start(async () => {
      const r = await guardarAjustesAccion(f);
      if (r && r.error) toast.error(r.error);
      else toast.success("Configuracion guardada");
    });
  }

  return (
    <div className="space-y-4">
      <ImagenAjuste clave="logo_url" titulo="Logo" ayuda="Mejor con fondo transparente o claro." url={inicial.logo_url} />
      <ImagenAjuste clave="portada_url" titulo="Imagen de portada" ayuda="Foto grande para la portada de la tienda. Mejor horizontal." url={inicial.portada_url} />
      <form onSubmit={guardar} className={caja}>
        <p className="text-sm font-semibold text-forest">Datos de la tienda</p>
        <label className="block text-sm text-coffee">Ciudad
          <input className={campo} value={f.ciudad} onChange={set("ciudad")} />
        </label>
        <label className="block text-sm text-coffee">Zona de entrega
          <input className={campo} value={f.zona_entrega} onChange={set("zona_entrega")} />
        </label>
        <label className="block text-sm text-coffee">Horario de atencion
          <textarea className={campo} rows={2} value={f.horario} onChange={set("horario")} />
        </label>
        <label className="block text-sm text-coffee">Instagram (enlace completo)
          <input className={campo} value={f.instagram} onChange={set("instagram")} inputMode="url" placeholder="https://" />
        </label>
        <label className="block text-sm text-coffee">Facebook (enlace completo)
          <input className={campo} value={f.facebook} onChange={set("facebook")} inputMode="url" placeholder="https://" />
        </label>
        <label className="block text-sm text-coffee">TikTok (enlace completo)
          <input className={campo} value={f.tiktok} onChange={set("tiktok")} inputMode="url" placeholder="https://" />
        </label>
        <button type="submit" disabled={pend} className="rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-cream disabled:opacity-60">
          {pend ? "Guardando..." : "Guardar"}
        </button>
      </form>
    </div>
  );
}
