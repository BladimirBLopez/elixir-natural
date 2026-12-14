"use client";
import { ChevronDown } from "lucide-react";

export const cls = (err) =>
  "min-h-[44px] w-full rounded-xl border bg-cream px-3 py-2 text-base text-coffee placeholder:text-coffee/40 focus:outline-none focus:ring-2 md:text-sm " +
  (err ? "border-red-400 focus:border-red-500 focus:ring-red-200" : "border-beige-dark focus:border-forest focus:ring-forest/20");

export const campo = "mt-1 " + cls(false);

export const chip = (on) =>
  "min-h-[44px] rounded-xl border px-2 text-sm font-bold transition active:scale-[0.97] " +
  (on ? "border-forest bg-forest text-white shadow-md shadow-forest/20" : "border-beige-dark bg-cream text-coffee hover:border-forest/50 hover:bg-beige");

export function Tarjeta({ icon: Icon, titulo, subtitulo, children }) {
  return (
    <section className="rounded-2xl border border-beige-dark/80 bg-white shadow-md shadow-black/[0.06]">
      <header className="flex items-center gap-3 border-b border-beige-dark/60 bg-beige/30 px-4 py-3 rounded-t-2xl">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest/10 text-forest">
          <Icon size={18} />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-bold leading-tight text-forest-dark">{titulo}</h2>
          {subtitulo && <p className="text-xs text-coffee/60">{subtitulo}</p>}
        </div>
      </header>
      <div className="space-y-4 p-4">{children}</div>
    </section>
  );
}

export function CampoTexto({ texto, ayuda, error, children }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-forest-dark">{texto}</span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs font-medium text-red-600">{error}</span>
      ) : ayuda ? (
        <span className="mt-1 block text-xs text-coffee/60">{ayuda}</span>
      ) : null}
    </label>
  );
}

export function Dinero({ texto, ayuda, value, onChange, error }) {
  return (
    <CampoTexto texto={texto} ayuda={ayuda} error={error}>
      <div className="relative mt-1">
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-bold text-forest/60">Bs</span>
        <input className={cls(!!error) + " pl-10"} value={value} onChange={onChange} inputMode="decimal" placeholder="0" />
      </div>
    </CampoTexto>
  );
}

export function Interruptor({ on, onChange, titulo, ayuda, icon: Icon }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={
        "flex min-h-[56px] w-full items-center gap-3 rounded-xl border-2 p-3 text-left transition-all active:scale-[0.98] " +
        (on ? "border-forest/40 bg-forest/5 shadow-sm" : "border-beige-dark bg-cream hover:border-forest/30")
      }
    >
      {Icon && (
        <span className={"flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors " + (on ? "bg-forest text-white" : "bg-beige-dark/50 text-coffee/60")}>
          <Icon size={18} />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-forest-dark">{titulo}</span>
        <span className="block text-xs text-coffee/60">{ayuda}</span>
      </span>
      <span className={"flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-all " + (on ? "justify-end bg-forest shadow-inner" : "justify-start bg-beige-dark")}>
        <span className={"h-6 w-6 rounded-full bg-white shadow-md transition-transform"} />
      </span>
    </button>
  );
}

export function Select({ texto, value, onChange, children, ayuda }) {
  return (
    <CampoTexto texto={texto} ayuda={ayuda}>
      <div className="relative mt-1">
        <select className={cls(false) + " appearance-none pr-10 font-medium"} value={value} onChange={onChange}>
          {children}
        </select>
        <ChevronDown size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-coffee/50" />
      </div>
    </CampoTexto>
  );
}
