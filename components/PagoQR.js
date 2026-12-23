"use client";
import { useEffect, useState } from "react";
import { Download, Copy, Check, AlertCircle } from "lucide-react";
import SubirComprobante from "./SubirComprobante";

const paso = "font-semibold text-forest";

// Pantalla de pago del pedido: guardar el QR, pagar y subir la captura
export default function PagoQR({ pedido, digitos, alSubir }) {
  const { qr, total, code } = pedido;
  const [copiado, setCopiado] = useState(false);
  const [foto, setFoto] = useState(null);
  const monto = "Bs " + Number(total).toFixed(2).replace(/\.00$/, "");

  // En iPhone una descarga va a Archivos. Compartir la imagen permite guardarla en Fotos
  useEffect(() => {
    if (!/iPhone|iPad|iPod/.test(navigator.userAgent) || !navigator.canShare) return;
    let vivo = true;
    fetch(qr).then((r) => (r.ok ? r.blob() : null)).then((b) => {
      if (!b || !vivo) return;
      const f = new File([b], "qr-elixir-natural." + (b.type.split("/")[1] || "jpg").replace("jpeg", "jpg"), { type: b.type });
      if (navigator.canShare({ files: [f] })) setFoto(f);
    }).catch(() => {});
    return () => { vivo = false; };
  }, [qr]);

  function guardar(e) {
    if (!foto) return;
    e.preventDefault();
    navigator.share({ files: [foto] }).catch(() => {});
  }

  async function copiarMonto() {
    try {
      await navigator.clipboard.writeText(String(total));
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch (err) {}
  }

  return (
    <>
      {pedido.rechazado && (
        <div role="alert" className="mt-5 flex gap-3 rounded-2xl bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle size={20} className="shrink-0" />
          <p><strong className="block">{pedido.titulo}</strong>{pedido.detalle}</p>
        </div>
      )}
      <div className="mt-6 text-center">
        <p className="text-sm text-coffee">Total a pagar</p>
        <p className="font-serif text-5xl font-bold text-forest">{monto}</p>
        {pedido.metodo === "entrega" && <p className="mt-1 text-sm text-coffee">No incluye el envío</p>}
      </div>

      <ol className="mt-6 divide-y divide-beige-dark rounded-2xl border border-beige-dark px-4">
        <li className="py-5">
          <p className={paso}>1. Guarda el QR</p>
          <img src={qr} alt="QR de pago" className="mx-auto mt-3 h-56 w-56 max-w-full object-contain" />
          {pedido.titular && <p className="mt-2 text-center text-sm text-coffee">A nombre de <strong>{pedido.titular}</strong></p>}
          <a href={qr.replace("/upload/", "/upload/fl_attachment/")} onClick={guardar} className="btn-outline mt-3 w-full">
            <Download size={18} /> Guardar QR
          </a>
        </li>
        <li className="py-5">
          <p className={paso}>2. Paga en la app de tu banco</p>
          <div className="mt-1 flex items-center justify-between gap-3">
            <p className="text-sm text-coffee">Escribe <strong>{monto}</strong> como monto.</p>
            <button type="button" onClick={copiarMonto} className="flex min-h-[44px] shrink-0 items-center gap-1.5 text-sm font-semibold text-forest underline underline-offset-4">
              {copiado ? <Check size={16} /> : <Copy size={16} />} {copiado ? "Copiado" : "Copiar"}
            </button>
          </div>
        </li>
        <li className="py-5">
          <p className={paso}>3. Sube la captura</p>
          <SubirComprobante code={code} digitos={digitos} alSubir={alSubir} />
        </li>
      </ol>
    </>
  );
}
