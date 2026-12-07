import { usuarioActual } from "../../../lib/guard";
import { getAjustes } from "../../../lib/settings";
import { getSql } from "../../../lib/db";
import ConfigForm from "../../../components/admin/ConfigForm";
import { PageHeader, Card } from "../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Configuracion | Admin" };

export default async function AdminConfiguracion() {
  const u = await usuarioActual();
  if (!u || u.role !== "admin") {
    return (
      <Card>
        <p className="text-sm text-coffee/70">Solo el administrador puede cambiar la configuracion.</p>
      </Card>
    );
  }
  const sql = getSql();

  const [ajustes, calendarios] = await Promise.all([
    getAjustes(),

    sql`
      SELECT
        s.id,
        s.name,
        s.production_weekday,
        s.cutoff_days_before,
        left(s.cutoff_time::text, 5) AS cutoff_time,
        s.active,

        (
          SELECT count(*)::int
          FROM public.products p
          WHERE p.production_schedule_id = s.id
        ) AS productos,

        ciclo.production_date::text AS proxima_fecha,

        to_char(
          ciclo.closes_at AT TIME ZONE 'America/La_Paz',
          'DD/MM/YYYY HH24:MI'
        ) AS proximo_cierre

      FROM public.production_schedules s

      LEFT JOIN LATERAL
        public.proximo_ciclo_produccion(
          s.production_weekday,
          s.cutoff_days_before,
          s.cutoff_time,
          now()
        ) ciclo ON true

      ORDER BY s.id
    `
  ]);
  return (
    <div className="space-y-4">
      <PageHeader title="Configuracion de la tienda" subtitle="Lo que dejes vacio no se muestra en la tienda." />
      <ConfigForm inicial={ajustes} calendarios={calendarios} />
    </div>
  );
}
