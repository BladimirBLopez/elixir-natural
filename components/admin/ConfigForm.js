"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { firmarMarcaAccion, guardarAjustesAccion, guardarImagenAjusteAccion } from "../../app/admin/configuracion/actions";
import { Boton, claseBoton } from "./ui";
import { HERO_TITULO, HERO_TEXTO, HERO_BOTON } from "../../lib/textos-inicio";

const caja = "max-w-2xl space-y-3 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm";
const campo =
  "mt-1 min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3 text-base md:text-sm text-coffee focus:outline-none focus:ring-2 focus:ring-forest/40";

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
      <p className="text-sm text-coffee/70">{ayuda}</p>
      {actual ? (
        <img src={actual} alt={titulo} className="h-40 max-w-full rounded-xl border border-beige-dark bg-beige object-contain" />
      ) : (
        <p className="text-sm text-coffee/70">Sin imagen todavia.</p>
      )}
      <div className="flex flex-wrap gap-2">
        <label className={claseBoton("principal", "cursor-pointer" + (pend ? " pointer-events-none opacity-50" : ""))}>
          {pend ? "Subiendo..." : actual ? "Cambiar imagen" : "Subir imagen"}
          <input type="file" accept="image/*" onChange={subir} disabled={pend} className="hidden" />
        </label>
        {actual && (
          <Boton variante="peligroSuave" onClick={quitar} disabled={pend}>
            Quitar imagen
          </Boton>
        )}
      </div>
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
    hero_titulo: inicial.hero_titulo || "",
    hero_texto: inicial.hero_texto || "",
    hero_boton: inicial.hero_boton || "",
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
        <p className="text-sm font-semibold text-forest">Textos del inicio</p>
        <label className="block text-sm text-coffee">Titulo (vacio = el de siempre)
          <input className={campo} value={f.hero_titulo} onChange={set("hero_titulo")} maxLength={80} placeholder={HERO_TITULO} />
        </label>
        <label className="block text-sm text-coffee">Subtitulo
          <textarea className={campo + " py-2"} rows={2} value={f.hero_texto} onChange={set("hero_texto")} maxLength={200} placeholder={HERO_TEXTO} />
        </label>
        <label className="block text-sm text-coffee">Texto del boton principal
          <input className={campo} value={f.hero_boton} onChange={set("hero_boton")} maxLength={30} placeholder={HERO_BOTON} />
        </label>
        <p className="pt-2 text-sm font-semibold text-forest">Datos de la tienda</p>
        <label className="block text-sm text-coffee">Ciudad
          <input className={campo} value={f.ciudad} onChange={set("ciudad")} />
        </label>
        <label className="block text-sm text-coffee">Zona de entrega
          <input className={campo} value={f.zona_entrega} onChange={set("zona_entrega")} />
        </label>
        <label className="block text-sm text-coffee">Horario de atencion
          <textarea className={campo + " py-2"} rows={2} value={f.horario} onChange={set("horario")} />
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
        <Boton type="submit" className="w-full sm:w-auto" disabled={pend}>
          {pend ? "Guardando..." : "Guardar datos"}
        </Boton>
      </form>
    </div>
  );
}
