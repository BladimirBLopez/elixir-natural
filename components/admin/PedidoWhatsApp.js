import { claseBoton } from "./ui";

function numeroWa(tel) {
  const d = String(tel || "").replace(/\D/g, "");
  if (d.length === 8 && /^[67]/.test(d)) return "591" + d;
  if (d.length === 11 && d.startsWith("591")) return d;
  return null;
}

export default function PedidoWhatsApp({ code, cliente, telefono, estado, pago }) {
  if (estado === "cancelado" || estado === "entregado") return null;
  const num = numeroWa(telefono);
  if (!num) {
    return <p className="text-xs text-coffee/70">Telefono no valido para WhatsApp</p>;
  }
  const nombre = String(cliente || "").trim().split(" ")[0] || "";
  const hola = "Hola" + (nombre ? " " + nombre : "") + ", te escribimos de Elixir Natural. ";
  let titulo = "";
  let texto = "";
  if (estado === "pendiente") {
    titulo = "WhatsApp: pedido recibido";
    texto = hola + "Recibimos tu pedido " + code + ". En breve lo confirmamos.";
  } else if (pago !== "verificado") {
    titulo = "WhatsApp: cobro pendiente";
    texto = hola + "Tu pedido " + code + " está pendiente de pago. Te avisamos cómo pagar para poder entregártelo.";
  } else {
    titulo = "WhatsApp: listo para entregar";
    texto = hola + "Tu pedido " + code + " ya está listo para entregar. ¡Gracias por tu compra!";
  }
  const href = "https://wa.me/" + num + "?text=" + encodeURIComponent(texto);
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={claseBoton("secundario", "w-full sm:w-auto")}>
      {titulo}
    </a>
  );
}
