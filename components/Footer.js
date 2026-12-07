import Link from "next/link";
import { Clock, Leaf, Mail, MapPin } from "lucide-react";
import WhatsAppIcon from "./WhatsAppIcon";
import { TIENDA_TITULO, TIENDA_DESC, TIENDA_CORTA } from "../lib/textos-tienda";

const WA = process.env.NEXT_PUBLIC_WHATSAPP || "59171312890";

export default function Footer({ a = {} }) {
  const wa = `https://wa.me/${WA}?text=${encodeURIComponent("Hola Elixir Natural, quisiera más información.")}`;
  return (
    <footer className="mt-16 bg-forest-dark text-beige">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <p className="flex items-center gap-2 font-serif text-2xl font-bold">
            {a.logo_url ? <img src={a.logo_url} alt="Elixir Natural" className="h-12 w-auto rounded-lg bg-cream p-1" /> : <><Leaf size={24} className="text-honey" /> Elixir <span className="text-honey">Natural</span></>}
          </p>
          <p className="mt-3 max-w-xs text-sm text-beige-dark">
            {TIENDA_CORTA}
          </p>
        </div>
        <div>
          <h4 className="text-sm font-semibold uppercase tracking-widest text-honey">Enlaces</h4>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link href="/" className="transition hover:text-honey">Inicio</Link></li>
            <li><Link href="/tienda" className="transition hover:text-honey">Tienda</Link></li>
            <li><Link href="/nosotros" className="transition hover:text-honey">Nosotros</Link></li>
            <li><Link href="/contacto" className="transition hover:text-honey">Contacto</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold uppercase tracking-widest text-honey">Atención al cliente</h4>
          <ul className="mt-4 space-y-3 text-sm">
            <li>
              <a href={wa} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 transition hover:text-honey">
                <WhatsAppIcon size={18} className="text-honey" /> WhatsApp 71312890
              </a>
            </li>
            <li>
              <a href="mailto:leiva.wc@gmail.com" className="flex items-center gap-2 transition hover:text-honey">
                <Mail size={18} className="text-honey" /> leiva.wc@gmail.com
              </a>
            </li>
            <li className="flex items-center gap-2"><MapPin size={18} className="text-honey" /> {[a.ciudad, "Bolivia"].filter(Boolean).join(", ")}</li>
            {a.zona_entrega ? <li className="pl-7 text-beige-dark">Entrega: {a.zona_entrega}</li> : null}
            {a.horario ? <li className="flex items-start gap-2"><Clock size={18} className="mt-0.5 shrink-0 text-honey" /> {a.horario}</li> : null}
            {[["Instagram", a.instagram], ["Facebook", a.facebook], ["TikTok", a.tiktok]].filter((r) => r[1]).map((r) => (
              <li key={r[0]}><a href={r[1]} target="_blank" rel="noopener noreferrer" className="transition hover:text-honey">{r[0]}</a></li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-forest-light py-4 text-center text-xs text-beige-dark">
        © {new Date().getFullYear()} Elixir Natural. Todos los derechos reservados.
      </div>
    </footer>
  );
}
