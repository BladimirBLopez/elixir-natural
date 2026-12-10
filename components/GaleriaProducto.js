"use client";
import { useState } from "react";

export default function GaleriaProducto({ nombre, principal, extras, children }) {
  const todas = [principal, ...(extras || [])].filter(Boolean);
  const [n, setN] = useState(0);
  const actual = todas.length > 0 ? todas[Math.min(n, todas.length - 1)] : null;
  return (
    <div>
      <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-3xl border border-beige-dark bg-beige shadow-lg">
        {actual ? (
          <img src={actual} alt={nombre} className="h-full w-full object-cover" />
        ) : (
          <span className="font-serif text-8xl text-honey-dark/60">{nombre ? nombre[0] : ""}</span>
        )}
        {children ? <div className="absolute left-3 top-3 flex flex-col items-start gap-1">{children}</div> : null}
      </div>
      {todas.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {todas.map((u, i) => (
            <button key={u + i} type="button" onClick={() => setN(i)} aria-label={"Ver foto " + (i + 1)} aria-current={i === n} className={"h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition " + (i === n ? "border-forest" : "border-beige-dark opacity-80 hover:opacity-100")}>
              <img src={u.replace("w_1000", "w_160")} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
