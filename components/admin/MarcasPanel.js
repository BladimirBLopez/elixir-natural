"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { guardarMarcaAccion, asignarProductoAccion } from "../../app/admin/finanzas/marcas-actions";
import { Boton, Card } from "./ui";

const campo =
  "mt-1 min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3 text-base md:text-sm focus:outline-none focus:ring-2 focus:ring-forest/40";

function aNumero(t) {
  return Number(String(t).replace(",", "."));
}

function MarcaCard({ marca, libres }) {
  const [pct, setPct] = useState(String(marca.pct));
  const [elegido, setElegido] = useState("");
  const [msg, setMsg] = useState("");
  const [pend, start] = useTransition();

  function guardarPct() {
    setMsg("Guardando...");
    start(async () => {
      try {
        const r = await guardarMarcaAccion({ id: marca.id, nombre: marca.name, pct: aNumero(pct) });
        if (r && r.error) { setMsg(r.error); toast.error(r.error); }
        else { setMsg("Guardado: " + aNumero(pct) + "%"); toast.success("Porcentaje guardado"); }
      } catch (e) {
        setMsg("Error: " + (e && e.message ? e.message : "no se pudo guardar"));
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
    <Card>
      <p className="font-semibold text-forest">{marca.name}</p>
      <label className="mt-2 block text-sm font-medium text-forest">Tu ganancia (%)
        <input className={campo} value={pct} onChange={(e) => setPct(e.target.value)} inputMode="decimal" />
      </label>
      <Boton className="mt-2 w-full" onClick={guardarPct} disabled={pend}>
        {pend ? "Guardando..." : "Guardar porcentaje"}
      </Boton>
      {msg && <p className="mt-2 text-sm font-medium text-forest">{msg}</p>}

      <p className="mt-4 text-sm font-medium text-forest">Productos de esta marca</p>
      {marca.productos.length === 0 && <p className="text-sm text-coffee/70">Ninguno todavia.</p>}
      {marca.productos.map((p) => (
        <div key={p.id} className="mt-2 flex items-center justify-between gap-3">
          <span className="text-sm text-coffee">{p.name}</span>
          <Boton variante="secundario" onClick={() => asignar(p.id, null)} disabled={pend}>Quitar</Boton>
        </div>
      ))}

      {libres.length > 0 && (
        <div className="mt-3 space-y-2">
          <select className={campo} value={elegido} onChange={(e) => setElegido(e.target.value)}>
            <option value="">Elegir producto para agregar...</option>
            {libres.map((p) => (
              <option key={p.id} value={String(p.id)}>{p.name}</option>
            ))}
          </select>
          <Boton variante="secundario" className="w-full" disabled={!elegido || pend} onClick={() => asignar(libres.find((p) => String(p.id) === elegido).id, marca.id)}>
            Agregar a {marca.name}
          </Boton>
        </div>
      )}
    </Card>
  );
}

export default function MarcasPanel({ marcas, libres }) {
  const [abierto, setAbierto] = useState(false);
  const [pend, start] = useTransition();
  const [f, setF] = useState({ nombre: "", pct: "" });

  function crear() {
    start(async () => {
      const r = await guardarMarcaAccion({ nombre: f.nombre, pct: aNumero(f.pct) });
      if (r && r.error) toast.error(r.error);
      else {
        toast.success("Marca creada");
        setAbierto(false);
        setF({ nombre: "", pct: "" });
      }
    });
  }

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold text-forest">Marcas con comisión</h2>
      <p className="text-sm text-coffee/70">Para productos de otra marca que vendes por comisión. Cambiar el porcentaje o agregar productos vale para ventas nuevas; lo ya vendido no cambia.</p>
      {marcas.map((m) => (
        <MarcaCard key={m.id} marca={m} libres={libres} />
      ))}
      <Boton variante={abierto ? "secundario" : "principal"} onClick={() => setAbierto(!abierto)}>
        {abierto ? "Cerrar" : "+ Nueva marca"}
      </Boton>
      {abierto && (
        <div className="space-y-3 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
          <label className="block text-sm font-medium text-forest">Nombre de la marca
            <input className={campo} value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} placeholder="Ej: Caley" />
          </label>
          <label className="block text-sm font-medium text-forest">Tu ganancia (%)
            <input className={campo} value={f.pct} onChange={(e) => setF({ ...f, pct: e.target.value })} inputMode="decimal" placeholder="Ej: 10" />
          </label>
          <Boton className="w-full" onClick={crear} disabled={pend}>
            {pend ? "Guardando..." : "Guardar marca"}
          </Boton>
        </div>
      )}
    </div>
  );
}
