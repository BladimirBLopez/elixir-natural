"use client";
import { useState } from "react";
import { Upload } from "lucide-react";
import { subirComprobante } from "../app/pedido/[code]/actions";

// Achica la captura en el celular para que suba rapido
async function preparar(archivo) {
  const bytes = await archivo.arrayBuffer();
  const h = await crypto.subtle.digest("SHA-256", bytes);
  const huella = [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
  const url = URL.createObjectURL(archivo);
  try {
    const img = await new Promise((si, no) => { const i = new Image(); i.onload = () => si(i); i.onerror = no; i.src = url; });
    const k = Math.min(1, 1400 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const x = c.getContext("2d");
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    for (const q of [0.8, 0.6, 0.4]) {
      const b64 = c.toDataURL("image/jpeg", q).split(",")[1];
      if (b64.length < 800000) return { imagen: b64, huella };
    }
  } finally { URL.revokeObjectURL(url); }
  throw new Error("grande");
}

export default function SubirComprobante({ code, digitos, alSubir }) {
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  async function elegir(e) {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    if (!archivo || ocupado) return;
    setError(""); setOcupado(true);
    try {
      const r = await subirComprobante(code, digitos, await preparar(archivo));
      if (r.ok) alSubir(r.pedido); else setError(r.mensaje);
    } catch (err) {
      setError("No se pudo subir. Elige una foto o captura de pantalla e intenta otra vez.");
    }
    setOcupado(false);
  }

  return (
    <div className="mt-3">
      <label className={"btn-primary min-h-[52px] w-full cursor-pointer text-base focus-within:ring-2 focus-within:ring-honey" + (ocupado ? " pointer-events-none opacity-60" : "")}>
        <Upload size={18} /> {ocupado ? "Subiendo..." : "Ya pagué, subir comprobante"}
        <input type="file" accept="image/*" onChange={elegir} disabled={ocupado} className="sr-only" />
      </label>
      {error && <p role="alert" className="mt-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    </div>
  );
}
