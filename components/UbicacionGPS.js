"use client";
import { useState } from "react";
import { MapPin, Check } from "lucide-react";

export const enlaceMapa = (u) => "https://www.google.com/maps?q=" + u;

// Opcional: agrega el punto exacto. El permiso se pide solo al tocar el boton
export default function UbicacionGPS({ valor, alCambiar }) {
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState("");

  function buscar() {
    if (!navigator.geolocation) return setError("Este equipo no tiene ubicación. Con la dirección es suficiente.");
    setBuscando(true); setError("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setBuscando(false); alCambiar(coords.latitude.toFixed(6) + "," + coords.longitude.toFixed(6)); },
      () => { setBuscando(false); setError("No pudimos ver tu ubicación. Con la dirección es suficiente."); },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  }

  if (valor) return (
    <div className="flex min-h-[48px] items-center gap-3 rounded-xl bg-forest/10 px-4 text-sm text-forest">
      <Check size={18} className="shrink-0" />
      <span className="flex-1 font-semibold">Ubicación agregada</span>
      <a href={enlaceMapa(valor)} target="_blank" rel="noopener noreferrer" className="py-3 underline underline-offset-4">Ver</a>
      <button type="button" onClick={() => alCambiar("")} className="py-3 underline underline-offset-4">Quitar</button>
    </div>
  );
  return (
    <div>
      <button type="button" onClick={buscar} disabled={buscando} className="btn-outline w-full disabled:opacity-60">
        <MapPin size={18} /> {buscando ? "Buscando..." : "Usar mi ubicación actual"}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-coffee">{error}</p>}
    </div>
  );
}
