"use client";

// Ordena apenas se elige, sin tocar "Buscar"
export default function OrdenTienda({ valor, opciones }) {
  return (
    <select key={valor} name="orden" defaultValue={valor} aria-label="Ordenar productos" onChange={(e) => e.target.form.requestSubmit()}
      className="min-h-[44px] rounded-full border border-beige-dark bg-white px-4 text-base text-coffee outline-none focus:border-honey md:text-sm">
      {opciones.map((o) => <option key={o.v} value={o.v}>{o.t}</option>)}
    </select>
  );
}
