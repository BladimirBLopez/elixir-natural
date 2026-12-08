"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSql } from "../../../lib/db";
import { exigirAdmin } from "../../../lib/guard";

const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

function codigoAuto() {
  const hoy = new Date(Date.now() - 4 * 3600 * 1000).toISOString().slice(0, 10).replace(/-/g, "");
  const azar = Math.random().toString(36).slice(2, 5).toUpperCase();
  return "T" + hoy + "-" + azar;
}
const esquema = z.object({
  variantId: z.number().int().positive(),
  codigo: z.string().trim().max(40).refine((c) => c.length === 0 || c.length >= 2),
  cantidad: z.number().int().min(1).max(100000),
  elaboracion: fecha.optional().or(z.literal("")),
  vence: fecha.optional().or(z.literal("")),
  notas: z.string().trim().max(200).optional().or(z.literal("")),
});

export async function crearLoteAccion(datos) {
  const yo = await exigirAdmin();

  const ok = esquema.safeParse(datos);

  if (!ok.success) {
    return {
      error: "Revisa el producto y la cantidad. Si escribes nombre de tanda, mínimo 2 letras."
    };
  }

  const d = ok.data;

  if (
    d.elaboracion &&
    d.vence &&
    d.vence < d.elaboracion
  ) {
    return {
      error: "La fecha de vencimiento no puede ser antes de la fecha en que se preparó."
    };
  }

  try {
    const sql = getSql();

    const filas = await sql`
      WITH variante_valida AS (
        SELECT id
        FROM public.variants
        WHERE id = ${d.variantId}
        AND active = true
        FOR SHARE
      ),

      lote AS (
        INSERT INTO public.batches (
          variant_id,
          batch_code,
          produced_on,
          expires_on,
          qty_initial,
          qty_available,
          storage_notes
        )
        SELECT
          id,
          ${d.codigo || codigoAuto()},
          ${d.elaboracion || null}::date,
          ${d.vence || null}::date,
          ${d.cantidad}::integer,
          ${d.cantidad}::integer,
          ${d.notas || null}
        FROM variante_valida

        ON CONFLICT (variant_id, batch_code)
        DO NOTHING

        RETURNING
          id,
          variant_id,
          batch_code,
          qty_initial
      ),

      movimiento AS (
        INSERT INTO public.stock_movements (
          variant_id,
          batch_id,
          type,
          qty,
          reason,
          ref_type,
          ref_id,
          user_id
        )
        SELECT
          variant_id,
          id,
          'entrada',
          qty_initial,
          'Lote nuevo ' || batch_code,
          'batch',
          id,
          ${yo.id}
        FROM lote

        RETURNING batch_id
      ),

      auditoria AS (
        INSERT INTO public.audit_log (
          user_id,
          action,
          entity,
          entity_id,
          detail
        )
        SELECT
          ${yo.id},
          'crear_lote',
          'batches',
          l.id::text,
          jsonb_build_object(
            'codigo', l.batch_code,
            'cantidad', l.qty_initial,
            'variant_id', l.variant_id
          )
        FROM lote l
        JOIN movimiento m
          ON m.batch_id = l.id

        RETURNING entity_id
      )

      SELECT
        CASE
          WHEN EXISTS (
            SELECT 1 FROM auditoria
          ) THEN 'creado'

          WHEN NOT EXISTS (
            SELECT 1 FROM variante_valida
          ) THEN 'variante_invalida'

          ELSE 'duplicado'
        END AS resultado,

        (SELECT id FROM lote) AS lote_id
    `;

    const r = filas[0];

    if (r?.resultado === "variante_invalida") {
      return {
        error: "Ese producto no existe o está desactivado."
      };
    }

    if (r?.resultado === "duplicado") {
      return {
        error: "Ya hay una tanda con ese nombre para este producto. Escribe otro o déjalo vacío."
      };
    }

    if (r?.resultado !== "creado") {
      return {
        error: "No se pudo guardar (INV-501). Avisa al administrador."
      };
    }

  } catch (e) {

    if (["22007", "22008"].includes(e?.code)) {
      return {
        error: "Revisa las fechas ingresadas."
      };
    }

    if (e?.constraint === "batches_dates_valid") {
      return {
        error: "La fecha de vencimiento no es válida."
      };
    }

    return {
      error: "No se pudo agregar el stock (INV-500). Avisa al administrador."
    };
  }

  revalidatePath("/", "layout");

  return { ok: true };
}

const esquemaMerma = z.object({
  loteId: z.number().int().positive(),
  cantidad: z.number().int().min(1).max(100000),
  motivo: z.string().trim().min(3).max(200),
});

export async function registrarMermaAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esquemaMerma.safeParse(datos);
  if (!ok.success) {
    return { error: "Revisa la cantidad y escribe el motivo (mínimo 3 letras)." };
  }
  const d = ok.data;
  try {
    const sql = getSql();
    await sql`select public.registrar_merma(${d.loteId}::bigint, ${d.cantidad}::integer, ${d.motivo}::text, ${yo.id}::integer)`;
  } catch (e) {
    const m = String(e?.message || "");
    if (m.includes("MERMA_MAYOR_AL_STOCK")) return { error: "Es más de lo que queda en esa tanda." };
    if (m.includes("LOTE_NO_EXISTE")) return { error: "Esa tanda no existe." };
    if (m.includes("registrar_merma")) return { error: "Falta aplicar db/19 en Neon." };
    return { error: "No se pudo guardar (INV-502). Avisa al administrador." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

const esquemaAjuste = z.object({
  motivo: z.string().trim().min(3).max(200),
  items: z.array(z.object({
    loteId: z.number().int().positive(),
    contado: z.number().int().min(0).max(1000000),
  })).min(1).max(100),
});

export async function ajustarInventarioAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esquemaAjuste.safeParse(datos);
  if (!ok.success) {
    return { error: "Revisa los números y escribe el motivo (mínimo 3 letras)." };
  }
  const d = ok.data;
  try {
    const sql = getSql();
    const items = d.items.map((i) => ({ batch_id: i.loteId, contado: i.contado }));
    await sql`select public.ajustar_inventario(${yo.id}::integer, ${d.motivo}::text, ${JSON.stringify(items)}::jsonb)`;
  } catch (e) {
    const m = String(e?.message || "");
    if (m.includes("CONTEO_MENOR_AL_APARTADO")) return { error: "Contaste menos de lo que ya está apartado por pedidos. Revisa esa tanda o los pedidos." };
    if (m.includes("SIN_CAMBIOS")) return { error: "No cambiaste ningún número." };
    if (m.includes("LOTE_BLOQUEADO")) return { error: "Una tanda está bloqueada y no se puede corregir." };
    if (m.includes("LOTE_NO_EXISTE")) return { error: "Una tanda ya no existe. Recarga la página." };
    if (m.includes("LOTE_REPETIDO")) return { error: "Una tanda está repetida. Recarga la página." };
    if (m.includes("CANTIDAD_INVALIDA")) return { error: "Hay un número inválido. Usa 0 o más." };
    if (m.includes("MOTIVO_OBLIGATORIO")) return { error: "Falta el motivo." };
    return { error: "No se pudo guardar el conteo (INV-503). Avisa al administrador." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
