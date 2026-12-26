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

const nuevoCliente = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(7).max(20),
  address: z.string().trim().max(200).optional().or(z.literal("")),
  permitido: z.enum(["si", "no"]),
});

export async function crearClienteAccion(datos) {
  await exigirAdmin();
  const ok = nuevoCliente.safeParse(datos);
  if (!ok.success) return { error: "Revisa nombre y celular." };

  let phone = ok.data.phone.replace(/[^0-9]/g, "");
  if (phone.length === 11 && phone.startsWith("591")) phone = phone.slice(3);
  if (!/^[67][0-9]{7}$/.test(phone)) {
    return { error: "El celular debe tener 8 dígitos y comenzar con 6 o 7." };
  }

  const sql = getSql();
  const [existente] = await sql`
    select id
    from customers
    where right(regexp_replace(phone, '[^0-9]', '', 'g'), 8) = ${phone}
      and phone <> 'MOSTRADOR'
    limit 1
  `;
  if (existente) return { error: "Ya existe un cliente con ese celular." };

  await sql`
    insert into customers (name, phone, address, puede_pagar_despues)
    values (${ok.data.name}, ${phone}, ${ok.data.address || null}, ${ok.data.permitido === "si"})
  `;
  revalidatePath("/admin/clientes");
  return { ok: true };
}
