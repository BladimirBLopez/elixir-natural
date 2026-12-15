"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { guardarMarcaAccion, asignarProductoAccion } from "../../app/admin/finanzas/marcas-actions";
import { Boton } from "./ui";
import Modal from "./Modal";

const campo =
  "mt-1 min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3 text-base md:text-sm focus:outline-none focus:ring-2 focus:ring-forest/40";

function aNumero(t) {
  return Number(String(t).replace(",", "."));
}
function pctValido(t) {
  const s = String(t).trim();
  return s !== "" && Number.isFinite(aNumero(s));
}

function DetalleMarca({ marca, libres }) {
  const [pct, setPct] = useState(String(marca.pct));
  const [elegido, setElegido] = useState("");
  const [pend, start] = useTransition();

  function guardarPct() {
    if (!pctValido(pct)) { toast.error("Escribe un porcentaje (de 0 a 100)"); return; }
    start(async () => {
      try {
        const r = await guardarMarcaAccion({ id: marca.id, nombre: marca.name, pct: aNumero(pct) });
        if (r && r.error) toast.error(r.error);
        else toast.success("Porcentaje guardado: " + aNumero(pct) + "%");
      } catch (e) {
        toast.error("No se pudo guardar");
      }
    });
  }

  function asignar(productoId, marcaId) {
    start(async () => {
      const r = await asignarProductoAccion({ productoId, marcaId });
      if (r && r.error) toast.error(r.error);
      else {
        toast.success(marcaId ? "Producto agregado" : "Producto quitado");
        setElegido("");
      }
    });
  }

  return (
    <div className="space-y-5">
      <div>
        <label className="block text-sm font-medium text-forest">Tu ganancia (%)
          <input className={campo} value={pct} onChange={(e) => setPct(e.target.value)} inputMode="decimal" />
        </label>
        <Boton className="mt-2 w-full" onClick={guardarPct} disabled={pend}>
          {pend ? "Guardando..." : "Guardar porcentaje"}
        </Boton>
        <p className="mt-2 text-xs text-coffee/60">Vale para ventas nuevas; lo ya vendido no cambia.</p>
      </div>

      <div>
        <p className="text-sm font-semibold text-forest">Productos de esta marca ({marca.productos.length})</p>
        {marca.productos.length === 0 && <p className="mt-1 text-sm text-coffee/70">Ninguno todavia.</p>}
        <div className="mt-2 divide-y divide-beige-dark/60 rounded-xl border border-beige-dark/70">
          {marca.productos.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-3 px-3 py-2">
              <span className="min-w-0 truncate text-sm text-coffee">{p.name}</span>
              <button type="button" onClick={() => asignar(p.id, null)} disabled={pend} className="shrink-0 rounded-lg px-2 py-1 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50">
                Quitar
              </button>
            </div>
          ))}
        </div>
      </div>

      {libres.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-semibold text-forest">Agregar producto sin marca</p>
          <select className={campo} value={elegido} onChange={(e) => setElegido(e.target.value)}>
            <option value="">Elegir producto...</option>
            {libres.map((p) => (
              <option key={p.id} value={String(p.id)}>{p.name}</option>
            ))}
          </select>
          <Boton variante="secundario" className="w-full" disabled={!elegido || pend} onClick={() => asignar(libres.find((p) => String(p.id) === elegido).id, marca.id)}>
            Agregar a {marca.name}
          </Boton>
        </div>
      )}
    </div>
  );
}

export default function MarcasPanel({ marcas, libres }) {
  const [selId, setSelId] = useState(null);
  const [nueva, setNueva] = useState(false);
  const [pend, start] = useTransition();
  const [f, setF] = useState({ nombre: "", pct: "" });
  const sel = marcas.find((m) => m.id === selId) || null;

  function crear() {
    if (!pctValido(f.pct)) { toast.error("Escribe un porcentaje (de 0 a 100)"); return; }
    start(async () => {
      const r = await guardarMarcaAccion({ nombre: f.nombre, pct: aNumero(f.pct) });
      if (r && r.error) toast.error(r.error);
      else {
        toast.success("Marca creada");
        setNueva(false);
        setF({ nombre: "", pct: "" });
      }
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-coffee/70">Marcas que vendes por comision. Toca una para editar su porcentaje y sus productos.</p>
        <Boton className="shrink-0" onClick={() => setNueva(true)}>+ Nueva</Boton>
      </div>

      <div className="divide-y divide-beige-dark/60 overflow-hidden rounded-2xl border border-beige-dark/80 bg-white shadow-md shadow-black/[0.06]">
        {marcas.map((m) => (
          <button key={m.id} type="button" onClick={() => setSelId(m.id)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-beige/60">
            <span className="min-w-0">
              <span className="block truncate font-semibold text-forest">{m.name}</span>
              <span className="block text-xs text-coffee/60">{m.productos.length} {m.productos.length === 1 ? "producto" : "productos"}</span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              <span className="rounded-full bg-forest/10 px-2.5 py-1 text-sm font-bold text-forest">{m.pct}%</span>
              <span className="text-coffee/40">&rsaquo;</span>
            </span>
          </button>
        ))}
      </div>

      <Modal abierto={!!sel} onCerrar={() => setSelId(null)} titulo={sel ? sel.name : ""}>
        {sel && <DetalleMarca key={sel.id} marca={sel} libres={libres} />}
      </Modal>

      <Modal
        abierto={nueva}
        onCerrar={() => setNueva(false)}
        titulo="Nueva marca"
        pie={
          <Boton className="w-full" onClick={crear} disabled={pend}>
            {pend ? "Guardando..." : "Guardar marca"}
          </Boton>
        }
      >
        <div className="space-y-3">
          <label className="block text-sm font-medium text-forest">Nombre de la marca
            <input className={campo} value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} placeholder="Ej: Caley" />
          </label>
          <label className="block text-sm font-medium text-forest">Tu ganancia (%)
            <input className={campo} value={f.pct} onChange={(e) => setF({ ...f, pct: e.target.value })} inputMode="decimal" placeholder="Ej: 10" />
          </label>
        </div>
      </Modal>
    </div>
  );
}
