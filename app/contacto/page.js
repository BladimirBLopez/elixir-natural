import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { getAjustes } from "../../lib/settings";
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

export default async function Contacto() {
  const a = await getAjustes();
  const redes = [["Instagram", a.instagram], ["Facebook", a.facebook], ["TikTok", a.tiktok]].filter((r) => r[1]);
  const hayDatos = a.ciudad || a.zona_entrega || a.horario || redes.length > 0;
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
      {hayDatos ? (
        <div className="mt-6 space-y-3 rounded-2xl border border-beige-dark bg-beige p-5 text-sm text-coffee/80">
          <p className="font-serif text-xl font-bold text-forest">Dónde y cuándo</p>
          {a.ciudad ? <p className="flex items-start gap-3"><MapPin size={18} className="mt-0.5 shrink-0 text-forest" /> {a.ciudad}, Bolivia</p> : null}
          {a.zona_entrega ? <p className="pl-8">Entrega: {a.zona_entrega}</p> : null}
          {a.horario ? <p className="flex items-start gap-3"><Clock size={18} className="mt-0.5 shrink-0 text-forest" /> {a.horario}</p> : null}
          {redes.length > 0 ? (
            <p className="flex flex-wrap gap-x-4 gap-y-1 pl-8">
              {redes.map((r) => (
                <a key={r[0]} href={r[1]} target="_blank" rel="noopener noreferrer" className="font-medium text-forest underline">{r[0]}</a>
              ))}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
