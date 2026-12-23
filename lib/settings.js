import { unstable_noStore as noStore } from "next/cache";
import { getSql } from "./db";

export const CLAVES = ["logo_url", "portada_url", "qr_pago_url", "qr_titular", "instagram", "facebook", "tiktok", "horario", "ciudad", "zona_entrega", "hero_titulo", "hero_texto", "hero_boton"];

// Lee los ajustes de la tienda. Si algo falla devuelve todo vacio (la tienda no se rompe).
export async function getAjustes() {
  noStore();
  const out = Object.fromEntries(CLAVES.map((k) => [k, ""]));
  try {
    const sql = getSql();
    const filas = await sql`select key, value from settings`;
    for (const f of filas) {
      if (CLAVES.includes(f.key)) out[f.key] = f.value || "";
    }
  } catch (e) {}
  return out;
}
