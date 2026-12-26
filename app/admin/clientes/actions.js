"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSql } from "../../../lib/db";
import { exigirAdmin } from "../../../lib/guard";

const esquema = z.object({
  id: z.coerce.number().int().positive(),
  permitido: z.enum(["si", "no"]),
});

export async function actualizarPagoDespuesAccion(formData) {
  await exigirAdmin();
  const ok = esquema.safeParse({
    id: formData.get("id"),
    permitido: formData.get("permitido"),
  });
  if (!ok.success) return { error: "Datos inválidos." };
  const sql = getSql();
  await sql`
    update customers
    set puede_pagar_despues = ${ok.data.permitido === "si"}
    where id = ${ok.data.id}
  `;
  revalidatePath("/admin/clientes");
  return { ok: true };
}
