import Link from "next/link";

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-forest-dark md:text-2xl">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-coffee/60">{subtitle}</p>}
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

export function StatCard({ label, value, hint, tone = "forest", icon: Icon }) {
  const color = tone === "alerta" ? "text-red-600" : "text-forest";
  return (
    <div className="rounded-2xl border border-beige-dark bg-white p-4 shadow-sm relative">
      {Icon && (
        <span className={"absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl text-white " + (tone === "alerta" ? "bg-red-600" : "bg-forest")}>
          <Icon size={18} />
        </span>
      )}
      <p className="text-xs font-semibold uppercase tracking-wide text-coffee/50">{label}</p>
      <p className={"mt-1.5 text-3xl font-bold tracking-tight " + color}>{value}</p>
      {hint && <p className="mt-1 text-xs text-coffee/50">{hint}</p>}
    </div>
  );
}

export function Section({ title, action, children }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-coffee/50">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function EmptyState({ title, text, icono: Icono, accion }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-beige-dark bg-cream/50 p-8 text-center">
      {Icono && (
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-forest/10 text-forest">
          <Icono size={24} />
        </div>
      )}
      <p className="font-semibold text-forest">{title}</p>
      {text && <p className="mt-1 text-sm text-coffee/60">{text}</p>}
      {accion && <div className="mt-4 flex justify-center">{accion}</div>}
    </div>
  );
}

const VARIANTES = {
  principal: "bg-forest text-white shadow-md shadow-forest/20 hover:shadow-lg hover:shadow-forest/30 hover:brightness-110 active:scale-[0.97]",
  secundario: "border-2 border-beige-dark bg-white text-forest shadow-sm hover:bg-beige hover:border-forest/30 active:scale-[0.97]",
  peligro: "bg-red-600 text-white shadow-md shadow-red-600/20 hover:shadow-lg hover:brightness-110 active:scale-[0.97]",
  peligroSuave: "border-2 border-red-200 bg-red-50 text-red-700 hover:bg-red-100 active:scale-[0.97]",
};

export function claseBoton(variante = "principal", extra = "") {
  return (
    "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition-all disabled:opacity-50 " +
    (VARIANTES[variante] || VARIANTES.principal) + " " + extra
  );
}

export function Boton({ children, variante = "principal", href, className = "", type = "button", ...resto }) {
  const clase = claseBoton(variante, className);
  if (href) return <Link href={href} className={clase} {...resto}>{children}</Link>;
  return <button type={type} className={clase} {...resto}>{children}</button>;
}

export function Etiqueta({ children, clase = "bg-beige text-coffee", punto = "bg-coffee/50" }) {
  return (
    <span className={"inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ring-black/10 " + clase}>
      <span className={"h-2 w-2 rounded-full " + punto} />
      {children}
    </span>
  );
}
