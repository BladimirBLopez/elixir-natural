"use client";
import { useState } from "react";
import { Download, Copy, Check, QrCode } from "lucide-react";

// Tarjeta para pagar con QR. La usan la compra recien hecha y la pagina del pedido
export default function PagoQR({ qr, total }) {
  const [copiado, setCopiado] = useState(false);
  const monto = "Bs " + Number(total).toFixed(2).replace(/\.00$/, "");

  async function copiarMonto() {
    try {
      await navigator.clipboard.writeText(String(total));
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch (err) {}
  }

  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-beige-dark bg-beige text-left shadow-sm">
      <div className="flex items-center gap-2 bg-forest px-4 py-3">
        <QrCode size={20} className="text-honey" />
        <p className="font-serif text-lg font-bold text-beige">Paga con QR</p>
      </div>
      <div className="p-4">
        <p className="text-center text-sm text-coffee/70">Monto a pagar</p>
        <p className="text-center font-serif text-4xl font-bold text-honey-dark">{monto}</p>
        <div className="mx-auto mt-4 w-fit rounded-2xl border border-beige-dark bg-white p-3">
          <img src={qr} alt="QR de pago" className="h-56 w-56 max-w-full object-contain" />
        </div>
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <a href={qr.replace("/upload/", "/upload/fl_attachment/")} className="btn-primary w-full">
            <Download size={18} /> Descargar QR
          </a>
          <button type="button" onClick={copiarMonto} className="btn-outline w-full">
            {copiado ? <Check size={18} /> : <Copy size={18} />} {copiado ? "¡Copiado!" : "Copiar monto"}
          </button>
        </div>
        <p className="mt-4 text-sm text-coffee/80">Paga el monto exacto y envíanos el comprobante por WhatsApp.</p>
      </div>
    </div>
  );
}
