"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { TOURS } from "./tutorial-datos";

const CLAVE = "elixir-tour-hechos";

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

export default function TutorialFlotante() {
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

  // Al llegar a la pantalla del recorrido, lo inicia
  useEffect(() => {
    if (pendiente && pathname === pendiente.ruta) {
      const t = pendiente;
      setPendiente(null);
      setTimeout(() => { setI(0); setTour(t); }, 600);
    }
  }, [pathname, pendiente]);

  // Localiza y mide el elemento del paso actual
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

  const fila = (t) => (
    <button
      key={t.id}
      onClick={() => iniciar(t)}
      className="flex w-full items-center gap-3 rounded-xl bg-white px-3 py-2.5 text-left ring-1 ring-black/5 active:bg-beige"
    >
      <span className="text-xl">{t.icono}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-coffee-dark">{t.titulo}</span>
        <span className="block text-xs text-coffee/70">
          {t.pasos.length} pasos{actual && actual.id === t.id ? " · recomendado aquí" : ""}
        </span>
      </span>
      {hechos.includes(t.id) ? <span className="text-forest">✓</span> : <span className="text-coffee/40">›</span>}
    </button>
  );

  const panel = TOURS.filter((t) => t.grupo === "panel");
  const guias = TOURS.filter((t) => t.grupo === "guia");
  const avance = Math.round((hechos.length / TOURS.length) * 100);

  return (
    <div className="print:hidden">
      {menu && !tour && (
        <div
          data-tutorial
          role="dialog"
          aria-label="Centro de ayuda"
          className="fixed bottom-44 right-4 z-50 flex max-h-[60vh] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-2xl bg-cream shadow-2xl ring-1 ring-black/10 md:bottom-24 md:max-h-[70vh]"
        >
          <div className="bg-forest px-4 py-3 text-cream">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Centro de ayuda</h2>
              <button onClick={() => setMenu(false)} aria-label="Cerrar" className="text-2xl leading-none">×</button>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/25">
              <div className="h-full bg-honey" style={{ width: avance + "%" }} />
            </div>
            <p className="mt-1 text-xs text-cream/80">{hechos.length} de {TOURS.length} completados</p>
          </div>
          <div className="space-y-2 overflow-y-auto p-3">
            <p className="px-1 text-xs font-semibold uppercase tracking-wide text-coffee/60">Recorridos del panel</p>
            {panel.map(fila)}
            <p className="px-1 pt-2 text-xs font-semibold uppercase tracking-wide text-coffee/60">Guías técnicas</p>
            {guias.map(fila)}
            {hechos.length > 0 && (
              <button onClick={() => guardar([])} className="w-full py-2 text-xs text-coffee/60 underline">
                Reiniciar progreso
              </button>
            )}
          </div>
        </div>
      )}

      {!tour && (
        <button
          data-tutorial
          onClick={() => setMenu((v) => !v)}
          aria-label="Abrir ayuda"
          className="fixed bottom-24 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-forest text-2xl text-cream shadow-lg md:bottom-4"
        >
          {menu ? "×" : "?"}
          {sugerido && !menu && (
            <span className="absolute right-0 top-0 flex h-3.5 w-3.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-honey opacity-75" />
              <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-honey" />
            </span>
          )}
        </button>
      )}

      {tour && paso && (
        <div data-tutorial className="fixed inset-0 z-[70] touch-none">
          {rect ? (
            <div
              className="pointer-events-none fixed rounded-xl ring-2 ring-honey transition-all duration-200"
              style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h, boxShadow: "0 0 0 9999px rgba(0,0,0,0.65)" }}
            />
          ) : (
            <div className="absolute inset-0 bg-black/65" />
          )}
          <div className={"absolute left-1/2 w-[calc(100vw-2rem)] max-w-sm -translate-x-1/2 rounded-2xl bg-cream p-4 shadow-2xl " + posicion}>
            <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-beige">
              <div className="h-full bg-forest transition-all" style={{ width: ((i + 1) / total) * 100 + "%" }} />
            </div>
            <p className="text-xs font-semibold uppercase tracking-wide text-coffee/60">
              {tour.icono} {tour.titulo} · Paso {i + 1} de {total}
            </p>
            <h3 className="mt-1 text-lg font-semibold text-coffee-dark">{paso.titulo}</h3>
            <p className="mt-1 break-words text-sm text-coffee">{paso.texto}</p>
            <div className="mt-4 flex items-center justify-between gap-2">
              <button onClick={() => setTour(null)} className="px-2 py-2 text-sm text-coffee/70">Saltar</button>
              <div className="flex gap-2">
                {i > 0 && (
                  <button onClick={() => setI(i - 1)} className="rounded-full bg-beige px-4 py-2 text-sm font-medium text-coffee">
                    Atrás
                  </button>
                )}
                <button onClick={siguiente} className="rounded-full bg-forest px-5 py-2 text-sm font-semibold text-cream">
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
