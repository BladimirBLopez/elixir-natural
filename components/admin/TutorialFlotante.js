"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { TOURS } from "./tutorial-datos";

const CLAVE = "elixir-tour-hechos";

const ICONOS = {
  home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" /></>,
  zap: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  package: <><path d="M21 8 12 3 3 8v8l9 5 9-5z" /><path d="m3 8 9 5 9-5" /><path d="M12 13v8" /></>,
  leaf: <><path d="M11 20A7 7 0 0 1 4 13c0-6 7-10 16-10 0 9-4 17-9 17z" /><path d="M4 21c2-5 5-8 9-10" /></>,
  clipboard: <><rect x="8" y="3" width="8" height="4" rx="1" /><path d="M16 5h2a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2" /><path d="M9 12h6M9 16h6" /></>,
  cart: <><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /><path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 7H6" /></>,
  wallet: <><path d="M3 7a2 2 0 0 1 2-2h13v4" /><path d="M3 7v11a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2z" /><circle cx="16" cy="14.5" r="1" /></>,
  layers: <><path d="M12 3 2 8l10 5 10-5z" /><path d="m2 13 10 5 10-5" /></>,
  lock: <><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
  image: <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="1.5" /><path d="m21 15-4.5-4.5L6 21" /></>,
  database: <><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5" /><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" /></>,
  rocket: <><path d="M5 15c-1.5 1.3-2 5-2 5s3.7-.5 5-2" /><path d="m12 15-3-3a22 22 0 0 1 2-4 12 12 0 0 1 11-5c0 3-1 8-5 11a22 22 0 0 1-5 1z" /><path d="M9 12H4s.5-3 2-4c1.5-1 5 0 5 0M12 15v5s3-.5 4-2c1-1.5 0-5 0-5" /></>,
  terminal: <><path d="m4 17 6-6-6-6" /><path d="M12 19h8" /></>,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7" /><path d="M12 17h.01" /></>,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7" /><path d="M18 14.5a6.5 6.5 0 0 1 3.5 5.5" /></>,
  settings: <><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></>,
  chevron: <path d="m9 6 6 6-6 6" />,
  check: <path d="m5 12 5 5 9-10" />,
};

function Icono({ n, className = "h-5 w-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {ICONOS[n] || ICONOS.help}
    </svg>
  );
}

const norm = (t) => (t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

function visible(el) {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.right > 0 && r.left < window.innerWidth;
}

function buscar(paso) {
  try {
    if (paso.sel) {
      const l = [...document.querySelectorAll(paso.sel)].filter((e) => visible(e) && !e.closest("[data-tutorial]"));
      if (l.length) return l[0];
    }
    if (paso.ver) {
      const q = norm(paso.ver);
      const l = [...document.querySelectorAll("h1,h2,h3,button,a,label,span,p,input")].filter((e) => {
        if (e.closest("[data-tutorial]") || !visible(e)) return false;
        const c = norm(e.tagName === "INPUT" ? e.placeholder : e.textContent);
        return c.length < 90 && c.startsWith(q);
      });
      if (l.length) return l[0];
    }
  } catch (e) {}
  return null;
}

function tourActual(pathname) {
  if (!pathname) return null;
  let mejor = null;
  for (const t of TOURS) {
    if (!t.ruta) continue;
    const ok = pathname === t.ruta || (t.ruta !== "/admin" && pathname.startsWith(t.ruta + "/"));
    if (ok && (!mejor || t.ruta.length > mejor.ruta.length)) mejor = t;
  }
  return mejor;
}

export default function TutorialFlotante({ conBoton = true }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [tour, setTour] = useState(null);
  const [i, setI] = useState(0);
  const [rect, setRect] = useState(null);
  const [hechos, setHechos] = useState([]);
  const [pendiente, setPendiente] = useState(null);

  useEffect(() => {
    try { setHechos(JSON.parse(localStorage.getItem(CLAVE) || "[]")); } catch (e) {}
  }, []);

  useEffect(() => {
    if (!menu) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [menu]);

  function guardar(lista) {
    setHechos(lista);
    try { localStorage.setItem(CLAVE, JSON.stringify(lista)); } catch (e) {}
  }
  function marcar(id) {
    if (!hechos.includes(id)) guardar([...hechos, id]);
  }
  function iniciar(t) {
    setMenu(false);
    if (t.ruta && pathname !== t.ruta) {
      setPendiente(t);
      router.push(t.ruta);
    } else {
      setI(0);
      setTour(t);
    }
  }
  function siguiente() {
    if (i < tour.pasos.length - 1) setI(i + 1);
    else { marcar(tour.id); setTour(null); }
  }

  useEffect(() => {
    if (pendiente && pathname === pendiente.ruta) {
      const t = pendiente;
      setPendiente(null);
      setTimeout(() => { setI(0); setTour(t); }, 600);
    }
  }, [pathname, pendiente]);

  useEffect(() => {
    if (!tour) { setRect(null); return; }
    const paso = tour.pasos[i];
    const medir = () => {
      const el = buscar(paso);
      if (!el) { setRect(null); return; }
      const r = el.getBoundingClientRect();
      setRect({ x: r.left - 6, y: r.top - 6, w: r.width + 12, h: r.height + 12 });
    };
    const el0 = buscar(paso);
    if (el0) el0.scrollIntoView({ block: "center" });
    const t1 = setTimeout(medir, 120);
    const t2 = setTimeout(medir, 500);
    window.addEventListener("resize", medir);
    window.addEventListener("scroll", medir, true);
    return () => {
      clearTimeout(t1); clearTimeout(t2);
      window.removeEventListener("resize", medir);
      window.removeEventListener("scroll", medir, true);
    };
  }, [tour, i]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") { setMenu(false); setTour(null); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const actual = tourActual(pathname);
  const sugerido = actual && !hechos.includes(actual.id);
  const paso = tour ? tour.pasos[i] : null;
  const total = tour ? tour.pasos.length : 0;
  const abajoDelCentro = tour && rect && rect.y + rect.h / 2 > window.innerHeight / 2;
  const posicion = !rect ? "top-1/2 -translate-y-1/2" : abajoDelCentro ? "top-4" : "bottom-4";
  const avance = Math.round((hechos.length / TOURS.length) * 100);

  const fila = (t) => {
    const listo = hechos.includes(t.id);
    return (
      <button
        key={t.id}
        onClick={() => iniciar(t)}
        className="flex w-full items-center gap-3 rounded-2xl bg-white px-3 py-3 text-left shadow-sm ring-1 ring-slate-200 active:bg-slate-50"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          <Icono n={t.icono} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold text-slate-800">{t.titulo}</span>
          <span className="block text-xs text-slate-500">{t.pasos.length} pasos</span>
        </span>
        {listo ? (
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white">
            <Icono n="check" className="h-3.5 w-3.5" />
          </span>
        ) : (
          <Icono n="chevron" className="h-5 w-5 text-slate-300" />
        )}
      </button>
    );
  };

  const panel = TOURS.filter((t) => t.grupo === "panel");

  return (
    <div className="print:hidden">
      {menu && !tour && (
        <div data-tutorial className="fixed inset-0 z-[60]">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setMenu(false)} />
          <div
            role="dialog"
            aria-label="Centro de ayuda"
            className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-slate-50 shadow-2xl"
          >
            <div className="bg-white px-5 pb-4 pt-2 shadow-sm">
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200" />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Centro de ayuda</h2>
                  <p className="text-sm text-slate-500">Aprende el panel paso a paso</p>
                </div>
                <button onClick={() => setMenu(false)} aria-label="Cerrar" className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                  <Icono n="close" className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: avance + "%" }} />
                </div>
                <span className="text-xs font-medium text-slate-500">{hechos.length}/{TOURS.length}</span>
              </div>
            </div>

            <div className="space-y-2 overflow-y-auto px-4 pb-6 pt-4">
              {actual && (
                <button
                  onClick={() => iniciar(actual)}
                  className="mb-3 flex w-full items-center gap-3 rounded-2xl bg-emerald-700 p-4 text-left text-white shadow-md active:bg-emerald-800"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
                    <Icono n={actual.icono} className="h-6 w-6" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-medium uppercase tracking-wide text-emerald-100">Recomendado para esta pantalla</span>
                    <span className="block truncate text-base font-semibold">{actual.titulo}</span>
                  </span>
                  <span className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800">
                    {hechos.includes(actual.id) ? "Repetir" : "Comenzar"}
                  </span>
                </button>
              )}
              <p className="px-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Recorridos del panel</p>
              {panel.map(fila)}
              {hechos.length > 0 && (
                <button onClick={() => guardar([])} className="w-full py-3 text-xs text-slate-500 underline">
                  Reiniciar progreso
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {conBoton && !tour && !menu && (
        <button
          data-tutorial
          onClick={() => setMenu(true)}
          aria-label="Abrir ayuda"
          className="fixed bottom-28 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-700 text-white shadow-lg ring-4 ring-white/80 active:scale-95 md:bottom-6"
        >
          <Icono n="help" className="h-6 w-6" />
          {sugerido && (
            <span className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-amber-400" />
            </span>
          )}
        </button>
      )}

      {tour && paso && (
        <div data-tutorial className="fixed inset-0 z-[70] touch-none">
          {rect ? (
            <div
              className="pointer-events-none fixed rounded-xl ring-2 ring-amber-400 transition-all duration-200"
              style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h, boxShadow: "0 0 0 9999px rgba(15,23,42,0.7)" }}
            />
          ) : (
            <div className="absolute inset-0 bg-slate-900/70" />
          )}
          <div className={"absolute left-1/2 w-[calc(100vw-2rem)] max-w-sm -translate-x-1/2 rounded-2xl bg-white p-4 shadow-2xl " + posicion}>
            <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: ((i + 1) / total) * 100 + "%" }} />
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <Icono n={tour.icono} className="h-4 w-4" />
              </span>
              {tour.titulo} · Paso {i + 1} de {total}
            </div>
            <h3 className="mt-2 text-lg font-bold text-slate-900">{paso.titulo}</h3>
            <p className="mt-1 break-words text-sm leading-relaxed text-slate-600">{paso.texto}</p>
            <div className="mt-4 flex items-center justify-between gap-2">
              <button onClick={() => setTour(null)} className="px-2 py-2 text-sm text-slate-500">Saltar</button>
              <div className="flex gap-2">
                {i > 0 && (
                  <button onClick={() => setI(i - 1)} className="rounded-full bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700">
                    Atrás
                  </button>
                )}
                <button onClick={siguiente} className="rounded-full bg-emerald-700 px-5 py-2 text-sm font-semibold text-white">
                  {i === total - 1 ? "Finalizar" : "Siguiente"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
