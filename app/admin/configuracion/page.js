import { usuarioActual } from "../../../lib/guard";
import { getAjustes } from "../../../lib/settings";
import { getSql } from "../../../lib/db";
import ConfigTabs from "../../../components/admin/ConfigTabs";
import { PageHeader, Card } from "../../../components/admin/ui";
import { Settings } from "lucide-react";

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

  const [ajustes, calendarios, usuarios, semanas] = await Promise.all([
    getAjustes(),
    sql`
      SELECT
        s.id, s.name, s.production_weekday,
        s.cutoff_days_before,
        left(s.cutoff_time::text, 5) AS cutoff_time,
        s.active,
        (SELECT count(*)::int FROM public.products p WHERE p.production_schedule_id = s.id) AS productos,
        ciclo.production_date::text AS proxima_fecha,
        to_char(ciclo.closes_at AT TIME ZONE 'America/La_Paz', 'DD/MM/YYYY HH24:MI') AS proximo_cierre
      FROM public.production_schedules s
      LEFT JOIN LATERAL public.proximo_ciclo_produccion(
        s.production_weekday, s.cutoff_days_before, s.cutoff_time, now()
      ) ciclo ON true
      ORDER BY s.id
    `,
    sql`SELECT id, email, name, role, active, must_change_password, to_char(created_at, 'YYYY-MM-DD') as creado FROM users WHERE role in ('admin','staff') ORDER BY id`,
    sql`
      SELECT d::date::text AS fecha, EXISTS (SELECT 1 FROM semanas_sin_pan x WHERE x.fecha = d::date) AS cerrada,
        (SELECT count(DISTINCT i.order_id)::int FROM order_items i JOIN orders o ON o.id = i.order_id WHERE i.production_date = d::date AND i.qty_produced < i.qty AND o.status IN ('confirmado', 'preparando')) AS pedidos
      FROM production_schedules s, generate_series((now() AT TIME ZONE 'America/La_Paz')::date, (now() AT TIME ZONE 'America/La_Paz')::date + 55, interval '1 day') d
      WHERE s.id = (SELECT min(id) FROM production_schedules WHERE active) AND extract(isodow FROM d) = s.production_weekday
      ORDER BY d`
  ]);

  return (
    <div className="space-y-4">
      <PageHeader icon={Settings} title="Configuracion" subtitle="Tienda, usuarios y tu cuenta" />
      <ConfigTabs
        inicial={ajustes}
        calendarios={calendarios}
        semanas={semanas}
        usuarios={usuarios}
        yo={u}
      />
    </div>
  );
}
