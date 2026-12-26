"use server";
import { after } from "next/server";
import { headers } from "next/headers";
import { getSql } from "../../../lib/db";
import { getAjustes } from "../../../lib/settings";
import { cargarPedidoCliente } from "../../../lib/services/pedido-cliente";
import { avisarTienda } from "../../../lib/services/correo-pedido";

// Comprueba codigo y celular. Maximo 5 fallos por pedido cada 15 minutos (usa la misma tabla del login)
async function comprobar(code, ultimos4) {
  const codigo = String(code || "").trim().toUpperCase();
  const digitos = String(ultimos4 || "");
  if (!/^PED-[0-9]{4,}$/.test(codigo) || !/^[0-9]{4}$/.test(digitos)) {
    return { mensaje: "Ingresa los últimos 4 dígitos de tu celular." };
  }
  const sql = getSql();
  const llave = "pedido:" + codigo;
  const fallos = await sql`select count(*)::int as n from login_attempts where email = ${llave} and success = false and created_at > now() - interval '15 minutes'`;
  if (fallos[0].n >= 5) return { mensaje: "Demasiados intentos. Espera 15 minutos e intenta de nuevo." };
  const [o] = await sql`select o.id from orders o join customers c on c.id = o.customer_id where o.code = ${codigo} and right(c.phone, 4) = ${digitos} limit 1`;
  if (!o) {
    const ip = ((await headers()).get("x-forwarded-for") || "").split(",")[0].trim() || null;
    await sql`insert into login_attempts (email, ip, success) values (${llave}, ${ip}, false)`;
    return { mensaje: "No encontramos ese pedido. Verifica el código y los últimos 4 dígitos." };
  }
  return { id: o.id, codigo };
}

async function respuesta(codigo) {
  const pedido = await cargarPedidoCliente(codigo);
  if (pedido.tarea !== "cobrar") return { ok: true, pedido };
  const a = await getAjustes();
  return { ok: true, pedido: { ...pedido, qr: a.qr_pago_url, titular: a.qr_titular } };
}

export async function buscarPedido(code, ultimos4) {
  const c = await comprobar(code, ultimos4);
  return c.id ? await respuesta(c.codigo) : { ok: false, mensaje: c.mensaje };
}

export async function subirComprobante(code, ultimos4, datos) {
  const c = await comprobar(code, ultimos4);
  if (!c.id) return { ok: false, mensaje: c.mensaje };
  const imagen = Buffer.from(String(datos?.imagen || "").slice(0, 900001), "base64").toString("base64"), huella = String(datos?.huella || "");
  // "/9j/" es el comienzo de toda foto JPG
  if (!/^\/9j\/[A-Za-z0-9+/=]+$/.test(imagen) || imagen.length > 900000 || !/^[0-9a-f]{64}$/.test(huella)) {
    return { ok: false, mensaje: "Ese archivo no sirve. Sube una foto o captura de pantalla." };
  }
  const sql = getSql();
  // Guarda el comprobante y detiene el plazo de 24 horas
  const [k] = await sql`
    with o as (
      select id from orders where id = ${c.id}
        and (
          (status = 'pendiente' and not pago_al_recoger)
          or (status in ('confirmado', 'preparando', 'enviado', 'entregado') and pago_despues)
        )
        and not exists (select 1 from payments p where p.order_id = ${c.id} and p.status = 'verificado')
        and (select count(*) from comprobantes x where x.order_id = ${c.id}) < 5
        and not exists (select 1 from comprobantes x where x.order_id = ${c.id} and x.estado = 'pendiente')
    ), para as (update orders set paga_hasta = null where id in (select id from o) returning id)
    insert into comprobantes (order_id, imagen, huella) select id, decode(${imagen}, 'base64'), ${huella} from para returning id`;
  const r = await respuesta(c.codigo);
  if (!k) {
    // Ya habia llegado (por ejemplo, se corto la conexion al responder): sigue adelante en vez de quedarse en el QR
    if (r.pedido.tarea === "revisar_pago" || r.pedido.pagado >= r.pedido.total) return r;
    return { ok: false, mensaje: "Este pedido ya no recibe comprobantes. Escríbenos por WhatsApp." };
  }
  after(() => avisarTienda({
    titulo: r.pedido.nombre.split(" ")[0] + " subió su comprobante",
    lineas: [c.codigo + " · Bs " + r.pedido.total, "Mira tu banco. Si el dinero llegó completo, confirma el pago."],
    ruta: "/admin/pedidos/" + c.codigo, llave: "comprobante-" + k.id, accion: "Revisar comprobante",
  }));
  return r;
}
