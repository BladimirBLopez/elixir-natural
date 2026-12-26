"use client";
import { useRef, useState } from "react";
import { Share2, Printer } from "lucide-react";
import { toast } from "sonner";
import { claseBoton } from "./ui";

// Ver, imprimir y compartir usan el mismo PDF
export default function DocumentoPedido({ code }) {
  const [ocupado, setOcupado] = useState(false);
  const listo = useRef(null);
  const url = "/admin/pedidos/" + code + "/pdf";

  async function compartir() {
    setOcupado(true);
    try {
      let archivo = listo.current;
      listo.current = null;
      if (!archivo) {
        const r = await fetch(url);
        if (!r.ok || !r.headers.get("content-type")?.includes("pdf")) throw new Error("pdf");
        archivo = new File([await r.blob()], code + ".pdf", { type: "application/pdf" });
      }
      if (navigator.canShare?.({ files: [archivo] })) {
        try { await navigator.share({ files: [archivo], title: "Pedido " + code }); }
        catch (e) {
          // Si el PDF tardo, el celular pide tocar otra vez: ya queda preparado
          if (e.name === "NotAllowedError") { listo.current = archivo; toast.info("El PDF está listo. Toca «Compartir PDF» otra vez."); }
          else if (e.name !== "AbortError") throw e;
        }
      } else {
        const a = document.createElement("a"), enlace = URL.createObjectURL(archivo);
        a.href = enlace; a.download = archivo.name; a.click();
        setTimeout(() => URL.revokeObjectURL(enlace), 10000);
        toast.success("PDF descargado. Ya puedes enviarlo.");
      }
    } catch (e) { toast.error("No se pudo crear el PDF. Intenta otra vez."); }
    setOcupado(false);
  }

  return (
    <div className="grid grid-cols-2 gap-2">
      <button type="button" onClick={compartir} disabled={ocupado} className={claseBoton("secundario", "!px-3")}><Share2 size={18} /> {ocupado ? "Creando..." : "Compartir PDF"}</button>
      <a href={url} target="_blank" rel="noopener noreferrer" className={claseBoton("secundario", "!px-3")}><Printer size={18} /> Imprimir</a>
    </div>
  );
}
