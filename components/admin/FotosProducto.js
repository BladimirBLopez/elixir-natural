"use client";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { firmarSubidaAccion, guardarFotoAccion } from "../../app/admin/productos/foto-actions";
import { listarFotosExtraAccion, agregarFotoExtraAccion, quitarFotoExtraAccion } from "../../app/admin/productos/fotos-extra-actions";

const MAX_EXTRAS = 5;

async function subirACloudinary(file) {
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
  if (!res.ok || !j.secure_url) return { error: "FOT-512: Cloudinary rechazó la subida" };
  return { url: j.secure_url };
}

const mini = (u) => String(u).replace("w_1000", "w_300");

export default function FotosProducto({ id, url, nombre }) {
  const [principal, setPrincipal] = useState(url || "");
  const [extras, setExtras] = useState([]);
  const [listo, setListo] = useState(false);
  const [sel, setSel] = useState(null);
  const [pend, start] = useTransition();

  useEffect(() => {
    let vivo = true;
    listarFotosExtraAccion({ id }).then((r) => {
      if (!vivo) return;
      if (r && r.ok) setExtras(r.fotos);
      else if (r && r.error) toast.error(r.error);
      setListo(true);
    });
    return () => { vivo = false; };
  }, [id]);

  const fotos = [];
  if (principal) fotos.push({ key: "p", url: principal, esPrincipal: true });
  extras.forEach((x) => fotos.push({ key: "e" + x.id, url: x.url, extra: x }));
  const cabe = (principal ? 0 : 1) + (MAX_EXTRAS - extras.length) > 0;

  function subir(e) {
    const archivos = Array.from(e.target.files || []);
    e.target.value = "";
    if (archivos.length === 0) return;
    start(async () => {
      let p = principal;
      let lista = extras;
      for (const file of archivos) {
        if (p && lista.length >= MAX_EXTRAS) { toast.error("Ya tienes 6 fotos"); break; }
        if (!file.type.startsWith("image/")) { toast.error("Elige solo imágenes"); continue; }
        if (file.size > 10 * 1024 * 1024) { toast.error("Una foto pesa más de 10 MB"); continue; }
        try {
          const s = await subirACloudinary(file);
          if (s.error) { toast.error(s.error); break; }
          if (!p) {
            const r = await guardarFotoAccion({ id, url: s.url });
            if (r && r.error) { toast.error(r.error); break; }
            p = r.url || s.url;
            setPrincipal(p);
          } else {
            const r = await agregarFotoExtraAccion({ id, url: s.url });
            if (r && r.error) { toast.error(r.error); break; }
            lista = [...lista, r.foto];
            setExtras(lista);
          }
          toast.success("Foto agregada");
        } catch (err) {
          toast.error("FOT-513: no se pudo subir la foto");
          break;
        }
      }
    });
  }

  function quitar() {
    const f = fotos.find((x) => x.key === sel);
    if (!f) return;
    start(async () => {
      if (f.esPrincipal) {
        const r = await guardarFotoAccion({ id, url: "" });
        if (r && r.error) { toast.error(r.error); return; }
        setPrincipal("");
        setSel(null);
        if (extras.length > 0) {
          const sig = extras[0];
          const r2 = await guardarFotoAccion({ id, url: sig.url });
          if (r2 && !r2.error) {
            setPrincipal(r2.url || sig.url);
            const r3 = await quitarFotoExtraAccion({ id, fotoId: sig.id });
            if (r3 && !r3.error) setExtras((cur) => cur.filter((x) => x.id !== sig.id));
          }
        }
        toast.success("Foto quitada");
      } else {
        const r = await quitarFotoExtraAccion({ id, fotoId: f.extra.id });
        if (r && r.error) { toast.error(r.error); return; }
        setExtras((cur) => cur.filter((x) => x.id !== f.extra.id));
        setSel(null);
        toast.success("Foto quitada");
      }
    });
  }

  return (
    <div className="max-w-2xl space-y-3 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
      <p className="text-sm font-semibold text-forest">Fotos del producto</p>
      {!listo ? (
        <p className="text-xs text-coffee/70">Cargando...</p>
      ) : (
        <div className="grid grid-cols-3 gap-3">
          {fotos.map((f) => (
            <button key={f.key} type="button" onClick={() => setSel(sel === f.key ? null : f.key)} disabled={pend} className={"relative aspect-square overflow-hidden rounded-xl border-2 disabled:opacity-60 " + (sel === f.key ? "border-red-600" : "border-beige-dark")}>
              <img src={mini(f.url)} alt={nombre} className="h-full w-full object-cover" />
              {f.esPrincipal && <span className="absolute left-1 top-1 rounded-full bg-forest px-2 py-0.5 text-[11px] font-semibold text-white">Principal</span>}
            </button>
          ))}
          {cabe && (
            <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-forest text-forest">
              <span className="text-3xl leading-none">+</span>
              <span className="text-xs font-medium">{pend ? "Subiendo..." : "Agregar"}</span>
              <input type="file" accept="image/*" multiple onChange={subir} disabled={pend} className="hidden" />
            </label>
          )}
        </div>
      )}
      {listo && fotos.length === 0 && <p className="text-xs text-coffee/70">Sin fotos todavía. La primera que subas será la principal.</p>}
      {sel && (
        <button type="button" onClick={quitar} disabled={pend} className="min-h-[44px] w-full rounded-xl border border-red-300 px-3 text-sm font-semibold text-red-700 disabled:opacity-50">Quitar esta foto</button>
      )}
      {listo && fotos.length > 1 && !sel && <p className="text-xs text-coffee/70">Toca una foto para quitarla.</p>}
    </div>
  );
}
