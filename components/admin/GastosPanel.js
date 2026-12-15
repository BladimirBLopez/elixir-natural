"use client";
import { useState } from "react";
import GastoForm from "./GastoForm";
import GastoAnular from "./GastoAnular";
import Modal from "./Modal";
import { Card, EmptyState, Etiqueta } from "./ui";

const bs = (n) => "Bs " + Number(n).toFixed(2).replace(/\.00$/, "");

export default function GastosPanel({ gastos, total }) {
  const [selId, setSelId] = useState(null);
  const sel = gastos.find((g) => g.id === selId) || null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-coffee/50">Total del mes</p>
          <p className="text-2xl font-bold text-forest">{bs(total)}</p>
        </div>
        <GastoForm />
      </div>

      {gastos.length === 0 ? (
        <EmptyState title="Sin gastos" text="Registra el primero con + Nuevo gasto." />
      ) : (
        <div className="divide-y divide-beige-dark/60 overflow-hidden rounded-2xl border border-beige-dark/80 bg-white shadow-md shadow-black/[0.06]">
          {gastos.map((g) => (
            <button key={g.id} type="button" onClick={() => setSelId(g.id)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-beige/60">
              <span className="min-w-0">
                <span className={"block truncate font-semibold text-forest" + (g.anulado ? " line-through opacity-60" : "")}>{g.category}</span>
                <span className="block truncate text-xs text-coffee/60">{g.fecha}{g.description ? " · " + g.description : ""}</span>
              </span>
              <span className={"shrink-0 font-semibold text-forest" + (g.anulado ? " line-through opacity-60" : "")}>{bs(g.amount)}</span>
            </button>
          ))}
        </div>
      )}

      <Modal abierto={!!sel} onCerrar={() => setSelId(null)} titulo={sel ? sel.category : ""}>
        {sel && (
          <div className="space-y-3">
            <p className="text-3xl font-bold text-forest">{bs(sel.amount)}</p>
            <p className="text-sm text-coffee/70">Fecha: {sel.fecha}</p>
            {sel.description ? <p className="text-sm text-coffee/70">Detalle: {sel.description}</p> : null}
            {sel.anulado ? (
              <div className="space-y-2">
                <Etiqueta clase="bg-red-50 text-red-800" punto="bg-red-600">Anulado</Etiqueta>
                {sel.motivo ? <p className="text-sm text-coffee">Motivo: {sel.motivo}</p> : null}
              </div>
            ) : (
              <GastoAnular id={sel.id} />
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
