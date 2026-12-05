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

export function EmptyState({ title, text }) {
  return (
    <div className="rounded-2xl border border-dashed border-beige-dark bg-white/60 p-8 text-center">
      <p className="font-semibold text-forest">{title}</p>
      {text && <p className="mt-1 text-sm text-coffee/70">{text}</p>}
    </div>
  );
}
