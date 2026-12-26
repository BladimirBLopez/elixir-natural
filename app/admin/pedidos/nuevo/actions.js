"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSql } from "../../../../lib/db";
import { exigirAdmin } from "../../../../lib/guard";
import { crearPedido } from "../../../../lib/services/pedidos";
import { fijarFecha } from "../../../../lib/services/fechas";

const esquema = z.object({
  customerId: z.number().int().positive().optional(),
  newCustomer: z.object({
    name: z.string().trim().min(2).max(80),
    phone: z.string().trim().min(7).max(20),
    address: z.string().trim().max(200).optional().or(z.literal("")),
  }).optional(),
  method: z.enum(["entrega", "recojo"]),
  address: z.string().trim().max(200).optional().or(z.literal("")),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
  confirmarPagado: z.boolean(),
  paymentMethod: z.enum(["efectivo", "transferencia"]).optional(),
  items: z.array(z.object({
    id: z.number().int().positive(),
    qty: z.number().int().min(1).max(50),
  })).min(1).max(30),
});

export async function crearPedidoManualAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esquema.safeParse(datos);
  if (!ok.success) return { error: "Revisa los datos del pedido." };
  const d = ok.data;
  if (d.confirmarPagado && !d.paymentMethod) return { error: "Elige cómo se recibió el pago." };
  if (!d.customerId && !d.newCustomer) return { error: "Selecciona o crea un cliente." };

  const sql = getSql();
  let cliente;
  if (d.customerId) {
    const clientes = await sql`
      select id, name, phone, address, puede_pagar_despues
      from customers
      where id = ${d.customerId}
        and phone <> 'MOSTRADOR'
      limit 1
    `;
    cliente = clientes[0];
  } else {
    let phone = d.newCustomer.phone.replace(/[^0-9]/g, "");
    if (phone.length === 11 && phone.startsWith("591")) phone = phone.slice(3);
    if (!/^[67][0-9]{7}$/.test(phone)) return { error: "El celular debe tener 8 dígitos y comenzar con 6 o 7." };

    const existentes = await sql`
      select id, name, phone, address, puede_pagar_despues
      from customers
      where right(regexp_replace(phone, '[^0-9]', '', 'g'), 8) = ${phone}
        and phone <> 'MOSTRADOR'
      order by id desc
      limit 1
    `;
    if (existentes[0]) {
      cliente = existentes[0];
    } else {
      const creados = await sql`
        insert into customers (name, phone, address)
        values (${d.newCustomer.name}, ${phone}, ${d.newCustomer.address || null})
        returning id, name, phone, address
      `;
      cliente = creados[0];
    }
  }
  if (!cliente) return { error: "El cliente seleccionado ya no está disponible." };

  let phone = String(cliente.phone).replace(/[^0-9]/g, "");
  if (phone.length === 11 && phone.startsWith("591")) phone = phone.slice(3);
  phone = cliente.phone;
  const address = d.method === "entrega" ? (d.address || cliente.address || "") : "";

  try {
    const result = await crearPedido({
      name: cliente.name,
      phone,
      email: null,
      address: address || null,
      method: d.method,
      notes: d.notes || null,
      items: d.items,
      idempotencyKey: crypto.randomUUID(),
      pagoDespues: !d.confirmarPagado && cliente.puede_pagar_despues === true,
    });
    if (!result.ok) return { error: result.mensaje || "No se pudo crear el pedido." };

    await sql`
      update orders
      set channel = 'admin', paga_hasta = null
      where id = ${result.id}
    `;

    if (d.confirmarPagado) {
      await sql.transaction([
        sql`select registrar_pago(${result.code}::text, ${d.paymentMethod}::text, null::text, ${yo.id}::int) as r`,
        sql`update orders
            set status = 'confirmado', confirmed_at = coalesce(confirmed_at, now()), updated_at = now()
            where code = ${result.code} and status = 'pendiente'`,
      ]);
      await fijarFecha(sql, result.code);
      await sql`
        insert into audit_log (user_id, action, entity, entity_id)
        values (${yo.id}, 'crear_pedido_confirmado_pagado', 'orders', ${result.code})
      `;
    } else {
      await sql`
        insert into audit_log (user_id, action, entity, entity_id)
        values (${yo.id}, 'crear_pedido_manual', 'orders', ${result.code})
      `;
    }

    revalidatePath("/admin", "layout");
    revalidatePath("/admin/pedidos");
    revalidatePath("/admin/pedidos/" + result.code);
    return { ok: true, code: result.code };
  } catch (e) {
    return { error: "No se pudo registrar el pedido. Intenta de nuevo." };
  }
}
