"use server";
import { z } from "zod";
import { crearPedido } from "../../lib/services/pedidos";

const esquema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(7).max(20),
  email: z.string().trim().max(120).optional().or(z.literal("")),
  address: z.string().trim().max(200).optional().or(z.literal("")),
  method: z.enum(["entrega", "recojo"]),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
  items: z.array(z.object({ id: z.number().int().positive(), qty: z.number().int().min(1).max(50) })).min(1).max(30),
});

export async function crearPedidoAccion(datos) {
  const p = esquema.safeParse(datos);
  if (!p.success) {
    return { ok: false, codigo: "PED-002", mensaje: "Revisa los datos del formulario." };
  }
  const d = p.data;
  return await crearPedido({
    name: d.name,
    phone: d.phone,
    email: d.email || null,
    address: d.address || null,
    method: d.method,
    notes: d.notes || null,
    items: d.items,
  });
}
