"use client";
import { useEffect, useState } from "react";
import { cargarMarcasAccion } from "../../app/admin/productos/marca-actions";

export default function SelectorMarca({ productoId, value, onCargar, onChange }) {
  const [marcas, setMarcas] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    cargarMarcasAccion(productoId)
      .then((r) => { setMarcas(r.marcas); onCargar(r.actual); })
      .catch(() => setError(true));
  }, []);

  return (
    <div>
      <p className="text-sm font-semibold text-forest-dark">Proveedor</p>
      {error && <p className="text-sm text-red-700">No se pudieron cargar las marcas.</p>}
      {!error && !marcas && <p className="text-sm text-coffee/60">Cargando...</p>}
      {marcas && (
        <div className="mt-1 flex flex-wrap gap-2">
          {[...marcas, { id: "", name: "Sin marca" }].map((m) => (
            <button key={m.id} type="button" onClick={() => onChange(m.id)} aria-pressed={value === m.id}
              className={"min-h-[44px] rounded-full border px-4 text-sm font-semibold " + (value === m.id ? "border-forest bg-forest text-white" : "border-beige-dark bg-white text-coffee")}>
              {m.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
