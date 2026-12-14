import Link from "next/link";
import { Clock, Leaf, Mail, MapPin, ArrowUpRight } from "lucide-react";
import WhatsAppIcon from "./WhatsAppIcon";
import { TIENDA_CORTA } from "../lib/textos-tienda";

const WA = process.env.NEXT_PUBLIC_WHATSAPP || "59171312890";

export default function Footer({ a = {} }) {
  const wa = `https://wa.me/${WA}?text=${encodeURIComponent("Hola Elixir Natural, quisiera más información.")}`;

  return (
    <footer className="mt-16 bg-forest-dark text-beige">
      <div className="mx-auto max-w-6xl px-4 pb-8 pt-12">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="flex items-center gap-2 font-serif text-2xl font-bold">
              {a.logo_url ? (
                <img src={a.logo_url} alt="Elixir Natural" className="h-12 w-auto rounded-lg bg-cream p-1" />
              ) : (
                <>
                  <Leaf size={24} className="text-honey" />
                  Elixir <span className="text-honey">Natural</span>
                </>
              )}
            </p>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-beige/60">
              {TIENDA_CORTA}
            </p>
            {[["Instagram", a.instagram], ["Facebook", a.facebook], ["TikTok", a.tiktok]].filter((r) => r[1]).length > 0 && (
              <div className="mt-4 flex gap-3">
                {[["Instagram", a.instagram], ["Facebook", a.facebook], ["TikTok", a.tiktok]].filter((r) => r[1]).map((r) => (
                  <a
                    key={r[0]}
                    href={r[1]}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-forest-light/30 px-3 py-1.5 text-xs font-medium text-beige/70 transition hover:border-honey/40 hover:text-honey"
                  >
                    {r[0]}
                  </a>
                ))}
              </div>
            )}
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-widest text-honey">Navegación</h4>
            <ul className="mt-4 space-y-2.5">
              {[
                { href: "/", label: "Inicio" },
                { href: "/tienda", label: "Tienda" },
                { href: "/nosotros", label: "Nosotros" },
                { href: "/contacto", label: "Contacto" },
              ].map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-sm text-beige/70 transition hover:text-honey"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-widest text-honey">Contacto</h4>
            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <a
                  href={wa}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 rounded-lg text-beige/70 transition hover:text-honey"
                >
                  <WhatsAppIcon size={18} className="shrink-0 text-honey/70" />
                  <span>WhatsApp 71312890</span>
                </a>
              </li>
              <li>
                <a
                  href="mailto:leiva.wc@gmail.com"
                  className="flex items-center gap-2.5 rounded-lg text-beige/70 transition hover:text-honey"
                >
                  <Mail size={18} className="shrink-0 text-honey/70" />
                  <span>leiva.wc@gmail.com</span>
                </a>
              </li>
              <li className="flex items-center gap-2.5 text-beige/70">
                <MapPin size={18} className="shrink-0 text-honey/70" />
                <span>{[a.ciudad, "Bolivia"].filter(Boolean).join(", ")}</span>
              </li>
              {a.zona_entrega ? (
                <li className="pl-[30px] text-xs text-beige/50">
                  Zona de entrega: {a.zona_entrega}
                </li>
              ) : null}
              {a.horario ? (
                <li className="flex items-start gap-2.5 text-beige/70">
                  <Clock size={18} className="mt-0.5 shrink-0 text-honey/70" />
                  <span>{a.horario}</span>
                </li>
              ) : null}
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-forest-light/20 pt-5 text-center">
          <p className="text-xs text-beige/40">
            © {new Date().getFullYear()} Elixir Natural · Todos los derechos reservados
          </p>
        </div>
      </div>
    </footer>
  );
}
