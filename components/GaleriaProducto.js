"use client";
import { useState } from "react";

export default function GaleriaProducto({ nombre, principal, extras }) {
  const todas = [principal, ...(extras || [])].filter(Boolean);
  const [n, setN] = useState(0);
  if (todas.length === 0) {
    return <span className="font-serif text-8xl text-honey-dark/60">{nombre ? nombre[0] : ""}</span>;
  }
  const actual = todas[Math.min(n, todas.length - 1)];
  return (
    <>
      <img src={actual} alt={nombre} className="h-full w-full object-cover" />
      {todas.length > 1 && (
        <div className="absolute inset-x-0 bottom-2 z-10 flex justify-center gap-2 px-2">
          {todas.map((u, i) => (
            <button key={u + i} type="button" onClick={() => setN(i)} aria-label={"Ver foto " + (i + 1)} className={"h-12 w-12 overflow-hidden rounded-lg border-2 bg-white shadow " + (i === n ? "border-forest" : "border-white/80")}>
              <img src={u.replace("w_1000", "w_160")} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </>
  );
}
