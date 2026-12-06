import { Mail, MessageCircle, Phone } from "lucide-react";
import { ogImagen } from "../../lib/og";

export async function generateMetadata() {
  const img = await ogImagen();
  const d = "Escríbenos por WhatsApp, llamada o correo para pedidos, consultas o coordinar tu entrega de Elixir Natural.";
  return {
    title: "Contacto | Elixir Natural",
    description: d,
    alternates: { canonical: "/contacto" },
    openGraph: { title: "Contacto | Elixir Natural", description: d, ...(img ? { images: [img] } : {}) },
  };
}

const WA = process.env.NEXT_PUBLIC_WHATSAPP || "59171312890";

export default function Contacto() {
  const href = `https://wa.me/${WA}?text=${encodeURIComponent("Hola Elixir Natural, quisiera hacer una consulta.")}`;
  const card = "flex items-center gap-4 rounded-2xl border border-beige-dark bg-white p-5 transition hover:border-honey";
  return (
    <section className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-serif text-4xl font-bold text-forest">Contacto</h1>
      <p className="mt-3 text-coffee/80">Escríbenos para pedidos, consultas o coordinar tu entrega.</p>
      <div className="mt-8 space-y-3">
        <a href={href} target="_blank" rel="noopener noreferrer" className={card}>
          <MessageCircle className="text-[#25D366]" size={28} />
          <div><p className="font-semibold text-forest">WhatsApp</p><p className="text-sm text-coffee/70">71312890</p></div>
        </a>
        <a href="tel:+59171312890" className={card}>
          <Phone className="text-forest" size={28} />
          <div><p className="font-semibold text-forest">Llamar</p><p className="text-sm text-coffee/70">71312890</p></div>
        </a>
        <a href="mailto:leiva.wc@gmail.com" className={card}>
          <Mail className="text-forest" size={28} />
          <div><p className="font-semibold text-forest">Correo</p><p className="text-sm text-coffee/70">leiva.wc@gmail.com</p></div>
        </a>
      </div>
    </section>
  );
}
