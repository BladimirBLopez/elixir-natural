"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { usuarioActual } from "../../../lib/guard";
import { crearVentaMostrador } from "../../../lib/services/ventas";

const esquema = z.object({
  pago: z.enum(["efectivo", "qr", "transferencia"]),
  nota: z.string().trim().max(200).optional().or(z.literal("")),
  items: z.array(z.object({ id: z.number().int().positive(), qty: z.number().int().min(1).max(500) })).min(1).max(30),
});

export async function ventaMostradorAccion(datos) {
  const yo = await usuarioActual();
  const ok = esquema.safeParse(datos);
  if (!ok.success) return { error: "Revisa los productos y el metodo de pago" };
  const r = await crearVentaMostrador({ items: ok.data.items, pago: ok.data.pago, nota: ok.data.nota || null, userId: yo.id });
  if (r.ok) {
    revalidatePath("/admin");
    revalidatePath("/admin/pedidos");
    revalidatePath("/admin/inventario");
    revalidatePath("/admin/venta-rapida");
  }
  return r;
}
