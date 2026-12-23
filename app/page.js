import Link from "next/link";
import ProductCard from "../components/ProductCard";
import WhatsAppIcon from "../components/WhatsAppIcon";
import { ArrowRight, ChevronDown, Clock, Leaf } from "lucide-react";
import { WHATSAPP, getHomeSections, getProducts, getProximoPan } from "../lib/catalog";
import { getAjustes } from "../lib/settings";
import { dia } from "../lib/pedido-flujo.mjs";
import { HERO_TITULO, HERO_TEXTO, HERO_BOTON } from "../lib/textos-inicio";

export const metadata = { alternates: { canonical: "/" } };

const PASOS = [
  { t: "Elige", d: "Agrega tus productos al carrito." },
  { t: "Paga con QR", d: "Sube la captura de tu pago." },
  { t: "Recibe o recoge", d: "Te escribimos para acordar la hora." },
];

const PREGUNTAS = [
  { q: "¿Cuánto cuesta el envío?", a: "Depende de dónde estés en Santa Cruz. Lo coordinamos contigo por WhatsApp y se paga aparte. Si recoges tu pedido, no pagas envío." },
  { q: "¿Cuándo llega mi pedido?", a: "Al comprar ves la fecha estimada de tus productos, antes de pagar. Queda confirmada con tu pago." },
  { q: "¿Cuánto tarda el kéfir?", a: "Lo preparamos por encargo, en 24 a 48 horas." },
  { q: "¿Puedo pedir pan cualquier día?", a: "Sí. Si pides antes del cierre, llega ese sábado en la tarde. Si pides después, llega el sábado siguiente." },
];

function Titulo({ children, href, enlace }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <h2 className="font-serif text-2xl font-bold leading-tight text-forest md:text-3xl">{children}</h2>
      {href && (
        <Link href={href} className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 text-sm font-semibold text-forest underline-offset-4 hover:underline">
          {enlace} <ArrowRight size={16} />
        </Link>
      )}
    </div>
  );
}

const Rejilla = ({ productos }) => (
  <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
    {productos.map((p) => <ProductCard key={p.id} p={p} ocultarDestacado />)}
  </div>
);

export default async function Home() {
  const [cats, productos, aj, pan] = await Promise.all([getHomeSections(), getProducts(), getAjustes(), getProximoPan()]);
  const conProductos = cats.filter((c) => productos.some((p) => p.categorySlug === c.slug));
  const seVende = (p) => p.saleMode !== "stock" || p.variants.some((v) => v.stock > 0);
  // Lo que se puede comprar va primero; se completa hasta 4 para que la fila no quede coja
  const marcados = productos.filter((p) => p.featured);
  const destacados = [...marcados.filter(seVende), ...productos.filter((p) => !p.featured && p.saleMode !== "scheduled" && p.image && seVende(p))].slice(0, 4);
  const delSabado = pan ? productos.filter((p) => p.saleMode === "scheduled" && p.categorySlug === "panaderia-y-reposteria" && !destacados.includes(p)).slice(0, 4) : [];
  const cierra = pan && new Date(pan.cierra);
  const zona = { timeZone: "America/La_Paz" };
  const wa = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Hola Elixir Natural, quisiera más información.")}`;

  return (
    <>
      <section className="relative overflow-hidden bg-forest-dark text-beige">
        {aj.portada_url && (
          <>
            <img src={aj.portada_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-forest-dark/70" />
          </>
        )}
        <div className="relative mx-auto max-w-6xl px-4 py-10 md:py-20">
          <h1 className="max-w-xl font-serif text-4xl font-bold leading-tight text-white md:text-5xl">{aj.hero_titulo || HERO_TITULO}</h1>
          <p className="mt-3 max-w-md text-base text-beige">{aj.hero_texto || HERO_TEXTO}</p>
          <Link href="/tienda" className="mt-6 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-honey px-7 text-base font-semibold text-forest-dark transition hover:bg-honey-light active:scale-95">
            {aj.hero_boton || HERO_BOTON} <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {conProductos.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-10">
          <h2 className="sr-only">Categorías</h2>
          <ul className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 scrollbar-hide md:mx-0 md:grid md:auto-cols-fr md:grid-flow-col md:gap-5 md:overflow-visible md:px-0">
            {conProductos.map((c) => (
              <li key={c.id} className="w-28 shrink-0 md:w-auto">
                <Link href={c.href} className="group block text-center">
                  <span className="flex aspect-square items-center justify-center overflow-hidden rounded-2xl border border-beige-dark bg-white">
                    {c.image ? <img src={c.image} alt="" loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" /> : <Leaf size={32} className="text-forest" />}
                  </span>
                  <span className="mt-2 block text-sm font-semibold leading-snug text-forest">{c.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {destacados.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-10 md:py-14">
          <Titulo href="/tienda" enlace="Ver todo">Destacados</Titulo>
          <Rejilla productos={destacados} />
        </section>
      )}

      {delSabado.length > 0 && (
        <section className="bg-beige">
          <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
            <Titulo href="/tienda?categoria=panaderia-y-reposteria" enlace="Ver panadería">Pan artesanal para el {dia(pan.dia)}</Titulo>
            <p className="-mt-2 mb-5 flex items-center gap-2 text-sm font-semibold text-coffee">
              <Clock size={16} className="shrink-0" /> Pide hasta el {cierra.toLocaleDateString("es-BO", { ...zona, weekday: "long", day: "numeric" })} a las {cierra.toLocaleTimeString("es-BO", { ...zona, hour: "2-digit", minute: "2-digit", hour12: false })}
            </p>
            <Rejilla productos={delSabado} />
          </div>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-4 py-10 md:py-14">
        <Titulo>Cómo comprar</Titulo>
        <ol className="grid gap-5 md:grid-cols-3">
          {PASOS.map((s, i) => (
            <li key={s.t} className="flex gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest text-base font-bold text-beige">{i + 1}</span>
              <div>
                <h3 className="text-base font-bold text-forest">{s.t}</h3>
                <p className="mt-0.5 text-sm text-coffee">{s.d}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-3xl px-4 pb-4">
        <Titulo>Preguntas frecuentes</Titulo>
        <div className="divide-y divide-beige-dark rounded-2xl border border-beige-dark bg-white">
          {PREGUNTAS.map((f) => (
            <details key={f.q} className="group px-5">
              <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 text-base font-semibold text-forest [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown size={18} className="shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <p className="pb-4 text-sm leading-relaxed text-coffee">{f.a}</p>
            </details>
          ))}
        </div>
        <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-outline mt-5 w-full">
          <WhatsAppIcon size={18} /> ¿Otra duda? Escríbenos
        </a>
      </section>
    </>
  );
}
