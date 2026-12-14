"use client";
import { firmarSubidaAccion } from "../../app/admin/productos/foto-actions";

/** Sube una imagen a Cloudinary y devuelve { url } o { error } */
export async function subirACloudinary(file) {
  const firma = await firmarSubidaAccion();
  if (firma.error) return { error: firma.error };
  const fd = new FormData();
  fd.append("file", file);
  fd.append("api_key", firma.apiKey);
  fd.append("timestamp", String(firma.timestamp));
  fd.append("signature", firma.signature);
  fd.append("folder", firma.folder);
  const res = await fetch(
    "https://api.cloudinary.com/v1_1/" + firma.cloudName + "/image/upload",
    { method: "POST", body: fd }
  );
  const j = await res.json();
  if (!res.ok || !j.secure_url)
    return { error: "FOT-502: Cloudinary rechazó la subida" + (j?.error?.message ? " (" + j.error.message + ")" : "") };
  return { url: j.secure_url };
}

/** Miniatura: cambia w_1000 por w_300 */
export const mini = (u) => String(u).replace("w_1000", "w_300");
