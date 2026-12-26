import { claseBoton } from "./ui";
import { mensajeWhatsApp } from "../../lib/pedido-flujo.mjs";

function numeroWa(tel) {
  const d = String(tel || "").replace(/\D/g, "");
  if (d.length === 8 && /^[67]/.test(d)) return "591" + d;
  if (d.length === 11 && d.startsWith("591")) return d;
  return null;
}

export default function PedidoWhatsApp({ code, cliente, telefono, estado, pago, metodo, porElaborar, total, alRecoger, pagoDespues, comprobante }) {
  const m = mensajeWhatsApp({ code, cliente, estado, pago, metodo, porElaborar, total, alRecoger, pagoDespues, comprobante });
  if (!m) return null;
  const num = numeroWa(telefono);
  if (!num) {
    return <p className="text-xs text-coffee/70">Telefono no valido para WhatsApp</p>;
  }
  const href = "https://wa.me/" + num + "?text=" + encodeURIComponent(m.texto);
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={claseBoton("secundario", "w-full sm:w-auto")}>
      {m.titulo}
    </a>
  );
}
