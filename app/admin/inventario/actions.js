"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSql } from "../../../lib/db";
import { exigirAdmin } from "../../../lib/guard";

const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const esquema = z.object({
  variantId: z.number().int().positive(),
  codigo: z.string().trim().min(2).max(40),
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
      error: "Revisa presentacion, codigo y cantidad"
    };
  }

  const d = ok.data;

  if (
    d.elaboracion &&
    d.vence &&
    d.vence < d.elaboracion
  ) {
    return {
      error: "El vencimiento no puede ser anterior a la elaboracion."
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
          ${d.codigo},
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
        error: "Formato no encontrado o inactivo."
      };
    }

    if (r?.resultado === "duplicado") {
      return {
        error: "Ese codigo de lote ya existe para esta presentacion."
      };
    }

    if (r?.resultado !== "creado") {
      return {
        error: "INV-501: resultado inesperado."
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
        error: "La fecha de vencimiento no es valida."
      };
    }

    return {
      error: "INV-500: no se pudo crear el lote."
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
    return { error: "Revisa cantidad y motivo (minimo 3 letras)." };
  }
  const d = ok.data;
  try {
    const sql = getSql();
    await sql`select public.registrar_merma(${d.loteId}::bigint, ${d.cantidad}::integer, ${d.motivo}::text, ${yo.id}::integer)`;
  } catch (e) {
    const m = String(e?.message || "");
    if (m.includes("MERMA_MAYOR_AL_STOCK")) return { error: "La merma es mayor al stock del lote." };
    if (m.includes("LOTE_NO_EXISTE")) return { error: "El lote no existe." };
    if (m.includes("registrar_merma")) return { error: "Falta aplicar db/19 en Neon." };
    return { error: "INV-502: no se pudo registrar la merma." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
