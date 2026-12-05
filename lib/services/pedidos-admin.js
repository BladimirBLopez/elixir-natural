import { getSql } from "../db";

export async function listarPedidos() {
  const sql = getSql();
  const [ords, items, pays] = await Promise.all([
    sql`select o.id, o.code, o.status, o.created_at, o.delivery_method, o.delivery_address, c.name as cliente from orders o join customers c on c.id = o.customer_id order by o.id desc limit 200`,
    sql`select order_id, product_name, variant_label, unit_price, qty from order_items order by id`,
    sql`select distinct on (order_id) order_id, status from payments order by order_id, id desc`,
  ]);
  return ords.map((o) => ({
    id: o.code,
    estado: o.status,
    cliente: o.cliente,
    fecha: new Date(o.created_at).toLocaleString("es-BO", { timeZone: "America/La_Paz" }),
    pago: (pays.find((p) => p.order_id === o.id) || { status: "pendiente" }).status,
    entrega: o.delivery_method === "recojo" ? "Recojo" : "Entrega: " + (o.delivery_address || "sin direccion"),
    items: items
      .filter((i) => i.order_id === o.id)
      .map((i) => ({ producto: i.product_name, presentacion: i.variant_label, precio: Number(i.unit_price), cantidad: i.qty })),
  }));
}

export async function obtenerPedido(code) {
  const sql = getSql();
  const ords = await sql`select o.id, o.code, o.status, o.created_at, o.delivery_method, o.delivery_address, o.notes, c.name as cliente, c.phone from orders o join customers c on c.id = o.customer_id where o.code = ${code} limit 1`;
  const o = ords[0];
  if (!o) return null;
  const [items, pays] = await Promise.all([
    sql`select product_name, variant_label, unit_price, qty from order_items where order_id = ${o.id} order by id`,
    sql`select status from payments where order_id = ${o.id} order by id desc limit 1`,
  ]);
  return {
    id: o.code,
    estado: o.status,
    cliente: o.cliente,
    telefono: o.phone,
    entrega: o.delivery_method === "recojo" ? "Recojo" : "Entrega: " + (o.delivery_address || "sin direccion"),
    fecha: new Date(o.created_at).toLocaleString("es-BO", { timeZone: "America/La_Paz" }),
    pago: pays[0] ? pays[0].status : "pendiente",
    nota: o.notes || "",
    items: items.map((i) => ({ producto: i.product_name, presentacion: i.variant_label, precio: Number(i.unit_price), cantidad: i.qty })),
  };
}
