import { getAjustes } from "./settings";

// Imagen para compartir (1200x630) hecha desde la portada de Configuracion.
// Quita transformaciones previas de Cloudinary para no duplicarlas.
export async function ogImagen() {
  const aj = await getAjustes();
  const p = String(aj.portada_url || "");
  if (!p) return null;
  const i = p.indexOf("/upload/");
  if (i === -1) return { url: p, width: 1200, height: 630 };
  const base = p.slice(0, i + 8);
  let resto = p.slice(i + 8);
  const seg = resto.split("/")[0];
  if (!/^v\d+$/.test(seg) && /[_,]/.test(seg)) resto = resto.slice(seg.length + 1);
  return { url: base + "c_fill,g_auto,w_1200,h_630,q_auto,f_jpg/" + resto, width: 1200, height: 630 };
}
