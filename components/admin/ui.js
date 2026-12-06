import Link from "next/link";

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-serif text-2xl font-bold text-forest md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-coffee/70">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Card({ children, className = "" }) {
  return (
    <div className={"rounded-2xl border border-beige-dark bg-white p-4 shadow-sm " + className}>
      {children}
    </div>
  );
}

export function StatCard({ label, value, hint, tone = "forest" }) {
  const color = tone === "alerta" ? "text-red-700" : "text-forest";
  return (
    <Card>
      <p className="text-xs font-medium uppercase tracking-wide text-coffee/60">{label}</p>
      <p className={"mt-2 text-2xl font-bold " + color}>{value}</p>
      {hint && <p className="mt-1 text-xs text-coffee/60">{hint}</p>}
    </Card>
  );
}

export function Section({ title, action, children }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-coffee/70">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function EmptyState({ title, text, icono: Icono, accion }) {
  return (
    <div className="rounded-2xl border border-dashed border-beige-dark bg-white/60 p-8 text-center">
      {Icono && (
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-beige text-forest">
          <Icono size={24} />
        </div>
      )}
      <p className="font-semibold text-forest">{title}</p>
      {text && <p className="mt-1 text-sm text-coffee/70">{text}</p>}
      {accion && <div className="mt-4 flex justify-center">{accion}</div>}
    </div>
  );
}

const VARIANTES = {
  principal: "bg-forest text-white hover:opacity-90",
  secundario: "border border-beige-dark bg-white text-forest hover:bg-beige",
  peligro: "bg-red-600 text-white hover:opacity-90",
  peligroSuave: "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100",
};

export function claseBoton(variante = "principal", extra = "") {
  return (
    "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition disabled:opacity-50 " +
    (VARIANTES[variante] || VARIANTES.principal) +
    " " +
    extra
  );
}

export function Boton({ children, variante = "principal", href, className = "", type = "button", ...resto }) {
  const clase = claseBoton(variante, className);
  if (href) {
    return (
      <Link href={href} className={clase} {...resto}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} className={clase} {...resto}>
      {children}
    </button>
  );
}

export function Etiqueta({ children, clase = "bg-beige text-coffee", punto = "bg-coffee/50" }) {
  return (
    <span className={"inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium " + clase}>
      <span className={"h-1.5 w-1.5 rounded-full " + punto} />
      {children}
    </span>
  );
}
